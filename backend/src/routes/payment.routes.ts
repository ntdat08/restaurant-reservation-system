import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { ApiError, idSchema, ok, paging, tx } from "../lib/http.js";
import { Invoice, Payment, Order } from "../models/Commerce.js";
import Restaurant from "../models/Restaurant.js";
import { lockReservation, notify } from "../services/booking.js";
import { invoiceAmounts, PAYMENT_STATUSES } from "../lib/rules.js";
import {
  canonical,
  dateCode,
  fieldString,
  gatewayConfig,
  mac,
  parseDateCode,
  paymentUrl,
  refundRequestFields,
  refundResponseFields,
  validMac,
  VNPAY_TRANSACTION_URL,
  queryRequestFields,
  verifyQueryResult,
  type VerifiedPaymentResult,
} from "../lib/vnpay.js";
import { paymentResultOrigin, paymentResultUrl, verifiedReturnReference } from "../lib/payment-return.js";
export const invoiceRoutes = Router();
invoiceRoutes.use(authenticate);
invoiceRoutes.post("/", authorize("customer"), async (req, res) => {
  const { reservation } = z
    .object({ reservation: idSchema })
    .strict()
    .parse(req.body);
  const invoice = await tx(async (session) => {
    const r = await lockReservation(reservation, session, req.user!.id);
    const existing = await Invoice.findOne({ reservation: r._id }).session(
      session,
    );
    if (existing) return existing;
    if (r.status !== "pending" || r.startAt <= new Date())
      throw new ApiError(409, "Reservation cannot be invoiced");
    const restaurant = await Restaurant.findById(r.restaurant).session(session);
    if (!restaurant) throw new ApiError(404, "Restaurant not found");
    const order = await Order.findOne({
      reservation: r._id,
      status: { $ne: "cancelled" },
    }).session(session);
    const bookingFee = r.bookingFee ?? restaurant.bookingFee ?? 50000,
      mode = r.paymentMode ?? restaurant.paymentMode ?? "deposit",
      deposit = r.depositAmount ?? restaurant.depositAmount ?? 50000,
      orderTotal = order?.total ?? 0;
    const amounts = invoiceAmounts(bookingFee, orderTotal, mode, deposit);
    if (amounts.amountDue < 10000)
      throw new ApiError(409, "Advance amount too low");
    const [value] = await Invoice.create(
      [
        {
          reservation: r._id,
          customer: r.customer,
          restaurant: r.restaurant,
          order: order?._id,
          bookingFee,
          orderTotal,
          mode,
          ...amounts,
        },
      ],
      { session },
    );
    return value;
  });
  ok(res, { invoice });
});
const scope = (user: { id: string; role: string }) =>
  user.role === "customer" ? { customer: user.id } : {};
invoiceRoutes.get("/", async (req, res) => {
  const q = paging
    .extend({
      reservation: idSchema.optional(),
      status: z.enum(PAYMENT_STATUSES).optional(),
    })
    .parse(req.query);
  const filter = {
    ...scope(req.user!),
    ...(q.reservation ? { reservation: q.reservation } : {}),
    ...(q.status ? { status: q.status } : {}),
  };
  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Invoice.countDocuments(filter),
  ]);
  ok(res, { invoices, total });
});
invoiceRoutes.get("/:id", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const invoice = await Invoice.findOne({
    _id: idSchema.parse(req.params.id),
    ...scope(req.user!),
  });
  if (!invoice) throw new ApiError(404, "Invoice not found");
  ok(res, { invoice });
});
invoiceRoutes.post(
  "/:id/refund-request",
  authorize("customer"),
  async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const invoice = await tx(async (session) => {
      const value = await Invoice.findOne({
        _id: id,
        customer: req.user!.id,
      }).session(session);
      if (!value) throw new ApiError(404, "Invoice not found");
      const r = await lockReservation(value.reservation, session, req.user!.id);
      if (
        !["cancelled", "rejected"].includes(r.status) ||
        value.status !== "paid"
      )
        throw new ApiError(
          409,
          "Refund requires cancelled/rejected paid booking",
        );
      if (value.refundStatus === "none") {
        value.refundStatus = "requested";
        await value.save({ session });
        await notify(
          session,
          r.customer,
          r._id,
          "refund.requested",
          "Yêu cầu hoàn tiền đang được tiếp nhận.",
        );
      }
      return value;
    });
    ok(res, { invoice });
  },
);

// Exactly one final write per payment attempt, whether IPN or authenticated QueryDr wins.
async function applyPaymentResult(id: string, amount: string, result: VerifiedPaymentResult) {
  return tx(async (session) => {
    const p = await Payment.findById(id).session(session);
    if (!p) return { RspCode: "01", Message: "Order not found" };
    const r = await lockReservation(p.reservation, session);
    const invoice = await Invoice.findById(p.invoice).session(session);
    if (!invoice) return { RspCode: "01", Message: "Order not found" };
    if (amount !== String(p.amount * 100) || p.amount !== invoice.amountDue)
      return { RspCode: "04", Message: "Invalid amount" };
    if (p.status !== "processing" || invoice.status !== "processing") {
      // A contradictory gateway result requires investigation, never silently acknowledge it.
      if ((p.status === "failed" && result.status === "paid") ||
          (p.status === "paid" && result.status === "failed"))
        return { RspCode: "99", Message: "Conflicting final gateway status" };
      return { RspCode: "02", Message: "Order already confirmed" };
    }
    if (String(invoice.currentPayment) !== String(p._id))
      return { RspCode: "02", Message: "Attempt is not current" };
    if (result.status === "paid") {
      if (!result.paidAt || !result.transactionNo || !result.gatewayPayDate)
        return { RspCode: "99", Message: "Invalid gateway data" };
      p.transactionNo = result.transactionNo;
      p.paidAt = result.paidAt;
      p.gatewayPayDate = result.gatewayPayDate;
      if (invoice.voided || r.status === "cancelled" || r.status === "rejected" || r.startAt <= new Date()) {
        invoice.voided = true;
        invoice.refundStatus = "requested";
      }
    }
    p.status = result.status;
    p.gatewayCode = result.gatewayCode;
    invoice.status = result.status;
    await p.save({ session });
    await invoice.save({ session });
    await notify(session, r.customer, r._id, "payment." + p.status,
      p.status === "paid" ? "Đã ghi nhận thanh toán qua VNPAY." : "Thanh toán không thành công.");
    return { RspCode: "00", Message: "Confirm Success" };
  });
}

export const paymentRoutes = Router();
// Provider is authenticated by HMAC, merchant code, reference and exact amount, not JWT.
paymentRoutes.get("/vnpay/ipn", async (req, res) => {
  let config;
  try {
    config = gatewayConfig();
  } catch {
    res.json({ RspCode: "99", Message: "Gateway unavailable" });
    return;
  }
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.query)) {
    if (!k.startsWith("vnp_") || typeof v !== "string") {
      res.json({ RspCode: "97", Message: "Invalid signature" });
      return;
    }
    params[k] = v;
  }
  if (
    !validMac(canonical(params), params.vnp_SecureHash ?? "", config.secret) ||
    params.vnp_TmnCode !== config.tmnCode
  ) {
    res.json({ RspCode: "97", Message: "Invalid signature" });
    return;
  }
  if (!/^[a-f0-9]{24}$/i.test(params.vnp_TxnRef ?? "")) {
    res.json({ RspCode: "01", Message: "Order not found" });
    return;
  }
  try {
    let result: VerifiedPaymentResult;
    if (params.vnp_ResponseCode === "00" && params.vnp_TransactionStatus === "00") {
      const paidAt = parseDateCode(params.vnp_PayDate ?? "");
      if (!paidAt || !/^\d{1,15}$/.test(params.vnp_TransactionNo ?? "") || /^0+$/.test(params.vnp_TransactionNo ?? "")) {
        res.json({ RspCode: "99", Message: "Invalid gateway data" });
        return;
      }
      result = { status: "paid", gatewayCode: "00", paidAt, transactionNo: params.vnp_TransactionNo, gatewayPayDate: params.vnp_PayDate };
    } else if (params.vnp_TransactionStatus === "02" && /^\d{2}$/.test(params.vnp_ResponseCode ?? "") && params.vnp_ResponseCode !== "00") {
      result = { status: "failed", gatewayCode: params.vnp_ResponseCode };
    } else {
      res.json({ RspCode: "99", Message: "Unresolved gateway status" });
      return;
    }
    const reply = await applyPaymentResult(params.vnp_TxnRef, params.vnp_Amount ?? "", result);
    res.json(reply);
  } catch (e) {
    console.error("IPN error", e instanceof Error ? e.name : "unknown");
    res.json({ RspCode: "99", Message: "Unknown error" });
  }
});
// Verified browser return selects the destination only. IPN/QueryDr remain the
// only paths that settle a payment. Older attempts and native clients keep the fallback.
paymentRoutes.get("/vnpay/return", async (req, res) => {
  res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  const origin = paymentResultOrigin();
  const reference = origin && verifiedReturnReference(req.query);
  if (origin && reference) {
    try {
      const attempt = await Payment.findById(reference.paymentId)
        .select("amount method returnToWeb")
        .maxTimeMS(3000)
        .lean();
      if (attempt?.method === "vnpay" && attempt.returnToWeb &&
          reference.amount === String(attempt.amount * 100)) {
        res.redirect(303, paymentResultUrl(origin, reference.paymentId));
        return;
      }
    } catch {
      // Database unavailable: do not report failure/success or expose internal details.
    }
  }
  res.type("html").send(
    '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VNPAY Sandbox</title></head><body><main><h1>Đã trở về từ VNPAY Sandbox</h1><p>Trang này không xác nhận đã thanh toán. Hãy đóng trang hoặc quay lại ứng dụng, mở hóa đơn và chọn Kiểm tra trạng thái. Không thanh toán lại khi giao dịch còn đang xử lý.</p></main></body></html>'
  );
});
paymentRoutes.use(authenticate);
paymentRoutes.post("/checkout", authorize("customer"), async (req, res) => {
  gatewayConfig();
  const { invoice: invoiceId, returnToWeb } = z
    .object({ invoice: idSchema, returnToWeb: z.boolean().optional() })
    .strict()
    .parse(req.body);
  const payment = await tx(async (session) => {
    const invoice = await Invoice.findOne({
      _id: invoiceId,
      customer: req.user!.id,
    }).session(session);
    if (!invoice) throw new ApiError(404, "Invoice not found");
    const r = await lockReservation(invoice.reservation, session, req.user!.id);
    if (invoice.voided || r.status !== "pending" || r.startAt <= new Date())
      throw new ApiError(409, "Invoice no longer payable");
    if (invoice.status === "processing") {
      const p = await Payment.findById(invoice.currentPayment).session(session);
      if (!p || !p.expiresAt || p.expiresAt <= new Date())
        throw new ApiError(
          409,
          "Expired unresolved attempt; contact staff for reconciliation",
        );
      return p;
    }
    if (!["unpaid", "failed"].includes(invoice.status ?? ""))
      throw new ApiError(409, "Invoice already paid/refunded");
    const now = new Date(),
      expiry = new Date(Math.min(+now + 15 * 60000, +r.startAt));
    if (+expiry - +now < 60000)
      throw new ApiError(409, "Insufficient time to pay");
    const id = new mongoose.Types.ObjectId();
    const clientIp = req.ip?.replace(/^::ffff:/, "") || "127.0.0.1";
    const checkoutUrl = paymentUrl(
      String(id),
      invoice.amountDue,
      clientIp === "::1" ? "127.0.0.1" : clientIp,
      now,
      expiry,
    );
    const [p] = await Payment.create(
      [
        {
          _id: id,
          invoice: invoice._id,
          reservation: r._id,
          customer: r.customer,
          amount: invoice.amountDue,
          status: "processing",
          expiresAt: expiry,
          gatewayCreateDate: dateCode(now),
          checkoutUrl,
          returnToWeb: returnToWeb === true,
        },
      ],
      { session },
    );
    invoice.currentPayment = p._id;
    invoice.status = "processing";
    await invoice.save({ session });
    return p;
  });
  ok(res, { payment, checkoutUrl: payment.checkoutUrl });
});
// Customer may query only their own payment; Staff/Admin can reconcile any.
paymentRoutes.post("/:id/query", async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const filter = { _id: id, ...scope(req.user!) };
  const p = await Payment.findOne(filter);
  if (!p) throw new ApiError(404, "Không tìm thấy giao dịch.");
  if (p.status !== "processing") {
    ok(res, { payment: p, resolved: true });
    return;
  }
  const config = gatewayConfig();
  const serverIp = process.env.VNPAY_SERVER_IP?.trim();
  if (!serverIp || !isIP(serverIp))
    throw new ApiError(503, "Chưa cấu hình IP máy chủ để đối soát VNPAY.");
  if (!p.gatewayCreateDate)
    throw new ApiError(409, "Thiếu thông tin giao dịch gốc. Liên hệ nhân viên để đối soát.");
  const now = new Date();
  const claimed = await Payment.findOneAndUpdate(
    { ...filter, status: "processing", $or: [
      { lastQueryAt: { $exists: false } }, { lastQueryAt: { $lt: new Date(+now - 30000) } }
    ] },
    { $set: { lastQueryAt: now } },
    { new: true },
  );
  if (!claimed) {
    const current = await Payment.findOne(filter);
    if (current && current.status !== "processing") {
      ok(res, { payment: current, resolved: true });
      return;
    }
    throw new ApiError(429, "Vui lòng đợi 30 giây trước khi truy vấn lại VNPAY.");
  }
  const data: Record<string, string> = {
    vnp_RequestId: randomUUID().replace(/-/g, ""),
    vnp_Version: "2.1.0",
    vnp_Command: "querydr",
    vnp_TmnCode: config.tmnCode,
    vnp_TxnRef: id,
    vnp_TransactionDate: p.gatewayCreateDate,
    vnp_CreateDate: dateCode(now),
    vnp_IpAddr: serverIp,
    vnp_OrderInfo: "Kiem tra dat ban " + id,
  };
  data.vnp_SecureHash = mac(fieldString(queryRequestFields, data), config.secret);
  let result: VerifiedPaymentResult | null = null;
  try {
    const response = await fetch(VNPAY_TRANSACTION_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data), signal: AbortSignal.timeout(15000),
    });
    if (response.ok)
      result = verifyQueryResult(await response.json(), {
        tmnCode: config.tmnCode, secret: config.secret, id, amount: p.amount,
        expired: !!p.expiresAt && p.expiresAt <= new Date(),
      });
  } catch { /* Uncertain: retain processing, never unlock a retry. */ }
  if (result) {
    const applied = await applyPaymentResult(id, String(p.amount * 100), result);
    if (!["00", "02"].includes(applied.RspCode))
      throw new ApiError(409, "Kết quả chưa thể ghi nhận. Liên hệ nhân viên.");
  }
  const payment = await Payment.findOne(filter);
  ok(res, { payment, resolved: !!payment && payment.status !== "processing" });
});
paymentRoutes.get("/", async (req, res) => {
  const q = paging
    .extend({
      invoice: idSchema.optional(),
      status: z.enum(PAYMENT_STATUSES).optional(),
    })
    .parse(req.query);
  const filter = {
    ...scope(req.user!),
    ...(q.invoice ? { invoice: q.invoice } : {}),
    ...(q.status ? { status: q.status } : {}),
  };
  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Payment.countDocuments(filter),
  ]);
  ok(res, { payments, total });
});
paymentRoutes.get("/:id", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const payment = await Payment.findOne({
    _id: idSchema.parse(req.params.id),
    ...scope(req.user!),
  });
  if (!payment) throw new ApiError(404, "Payment not found");
  ok(res, { payment });
});
// Claim refund transaction BEFORE making external request. Uncertain result is blocked
// for manual reconciliation, never automatically reissued (prevents duplicate refunds).
paymentRoutes.post("/:id/refund", authorize("admin"), async (req, res) => {
  const id = idSchema.parse(req.params.id),
    config = gatewayConfig();
  const serverIp = process.env.VNPAY_SERVER_IP?.trim();
  if (!serverIp || !isIP(serverIp))
    throw new ApiError(503, "VNPAY_SERVER_IP required for refunds");
  const { payment, requestId } = await tx(async (session) => {
    const p = await Payment.findById(id).session(session);
    if (!p) throw new ApiError(404, "Payment not found");
    await lockReservation(p.reservation, session);
    const i = await Invoice.findById(p.invoice).session(session);
    if (
      !i ||
      i.refundStatus !== "requested" ||
      p.status !== "paid" ||
      !p.transactionNo ||
      !p.gatewayPayDate ||
      !p.gatewayCreateDate ||
      String(i.currentPayment) !== id
    )
      throw new ApiError(409, "Refund not eligible or already submitted");
    const requestId = randomUUID().replace(/-/g, "");
    p.refundRequestId = requestId;
    i.refundStatus = "processing";
    await p.save({ session });
    await i.save({ session });
    return { payment: p, requestId };
  });
  const data: Record<string, string> = {
    vnp_RequestId: requestId,
    vnp_Version: "2.1.0",
    vnp_Command: "refund",
    vnp_TmnCode: config.tmnCode,
    vnp_TransactionType: "02",
    vnp_TxnRef: id,
    vnp_Amount: String(payment.amount * 100),
    vnp_TransactionNo: payment.transactionNo!,
    vnp_TransactionDate: payment.gatewayCreateDate!,
    vnp_CreateBy: req.user!.id,
    vnp_CreateDate: dateCode(new Date()),
    vnp_IpAddr: serverIp,
    vnp_OrderInfo: "Hoan tien dat ban " + id,
  };
  data.vnp_SecureHash = mac(
    fieldString(refundRequestFields, data),
    config.secret,
  );
  let verified = false,
    result: Record<string, unknown> = {};
  try {
    const response = await fetch(VNPAY_TRANSACTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) {
      result = (await response.json()) as Record<string, unknown>;
      verified =
        validMac(
          fieldString(refundResponseFields, result),
          String(result.vnp_SecureHash ?? ""),
          config.secret,
        ) &&
        result.vnp_Command === "refund" &&
        result.vnp_TmnCode === config.tmnCode &&
        String(result.vnp_TxnRef) === id &&
        String(result.vnp_Amount) === String(payment.amount * 100) &&
        String(result.vnp_TransactionType) === "02" &&
        String(result.vnp_ResponseCode) === "00" &&
        String(result.vnp_TransactionStatus) === "00" &&
        /^\d{1,15}$/.test(String(result.vnp_TransactionNo ?? "")) &&
        !/^0+$/.test(String(result.vnp_TransactionNo ?? ""));
    }
  } catch {
    /* unknown outcome: no automatic retries */
  }
  const invoice = await tx(async (session) => {
    const p = await Payment.findById(id).session(session);
    if (!p) throw new ApiError(404, "Payment not found");
    const r = await lockReservation(p.reservation, session);
    const i = await Invoice.findById(p.invoice).session(session);
    if (
      !i ||
      p.refundRequestId !== requestId ||
      i.refundStatus !== "processing"
    )
      throw new ApiError(409, "Refund state changed");
    if (verified) {
      p.status = "refunded";
      p.refundedAt = new Date();
      p.refundTransactionNo = String(result.vnp_TransactionNo ?? "");
      i.status = "refunded";
      i.refundStatus = "refunded";
      await p.save({ session });
    } else i.refundStatus = "review";
    await i.save({ session });
    await notify(
      session,
      r.customer,
      r._id,
      "refund." + i.refundStatus,
      verified
        ? "Đã hoàn tiền qua VNPAY."
        : "Yêu cầu hoàn tiền cần đối soát với VNPAY.",
    );
    return i;
  });
  ok(res, { invoice, verified }, verified ? 200 : 202);
});
