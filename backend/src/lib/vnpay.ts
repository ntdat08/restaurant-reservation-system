import { createHmac, timingSafeEqual } from "node:crypto";
import { ApiError } from "./http.js";
import { localDateTime } from "./rules.js";
export const VNPAY_PAYMENT_URL =
  "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
export const VNPAY_TRANSACTION_URL =
  "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction";
export function gatewayConfig() {
  const tmnCode = process.env.VNPAY_TMN_CODE?.trim(),
    secret = process.env.VNPAY_HASH_SECRET?.trim(),
    returnUrl = process.env.VNPAY_RETURN_URL?.trim();
  if (!tmnCode || !secret || !returnUrl)
    throw new ApiError(503, "VNPAY Sandbox not configured");
  if (!/^[a-z0-9]{8}$/i.test(tmnCode))
    throw new ApiError(503, "VNPAY_TMN_CODE phải gồm 8 ký tự chữ/số.");
  try {
    const url = new URL(returnUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.hash || url.search)
      throw new Error("invalid URL");
  } catch {
    throw new ApiError(503, "VNPAY_RETURN_URL cần là URL HTTPS công khai hợp lệ.");
  }
  return { tmnCode, secret, returnUrl };
}
const encode = (str: string) =>
  encodeURIComponent(str)
    .replace(/%20/g, "+")
    .replace(
      /[!'()*]/g,
      (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
    );
export function canonical(params: Record<string, string>) {
  return Object.keys(params)
    .filter((k) => k !== "vnp_SecureHash" && k !== "vnp_SecureHashType")
    .sort()
    .map((k) => encode(k) + "=" + encode(params[k]))
    .join("&");
}
export const mac = (data: string, secret: string) =>
  createHmac("sha512", secret).update(data, "utf8").digest("hex");
export function validMac(data: string, signature: string, secret: string) {
  if (!/^[a-f0-9]{128}$/i.test(signature)) return false;
  return timingSafeEqual(
    Buffer.from(mac(data, secret), "hex"),
    Buffer.from(signature, "hex"),
  );
}
export function dateCode(date: Date) {
  return localDateTime(date).replace(/[-T:]/g, "");
}
export function parseDateCode(code: string) {
  if (!/^\d{14}$/.test(code)) return null;
  const d = new Date(
    code.slice(0, 4) +
      "-" +
      code.slice(4, 6) +
      "-" +
      code.slice(6, 8) +
      "T" +
      code.slice(8, 10) +
      ":" +
      code.slice(10, 12) +
      ":" +
      code.slice(12, 14) +
      "+07:00",
  );
  return !isNaN(+d) && dateCode(d) === code ? d : null;
}
export function paymentUrl(
  id: string,
  amount: number,
  ip: string,
  now: Date,
  expiry: Date,
) {
  const c = gatewayConfig();
  const params = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: c.tmnCode,
    vnp_Amount: String(amount * 100),
    vnp_CurrCode: "VND",
    vnp_TxnRef: id,
    vnp_OrderInfo: "Thanh toan dat ban " + id,
    vnp_OrderType: "other",
    vnp_Locale: "vn",
    vnp_ReturnUrl: c.returnUrl,
    vnp_IpAddr: ip,
    vnp_CreateDate: dateCode(now),
    vnp_ExpireDate: dateCode(expiry),
  };
  const query = canonical(params);
  return (
    VNPAY_PAYMENT_URL + "?" + query + "&vnp_SecureHash=" + mac(query, c.secret)
  );
}
export const refundRequestFields = [
  "vnp_RequestId",
  "vnp_Version",
  "vnp_Command",
  "vnp_TmnCode",
  "vnp_TransactionType",
  "vnp_TxnRef",
  "vnp_Amount",
  "vnp_TransactionNo",
  "vnp_TransactionDate",
  "vnp_CreateBy",
  "vnp_CreateDate",
  "vnp_IpAddr",
  "vnp_OrderInfo",
];
export const refundResponseFields = [
  "vnp_ResponseId",
  "vnp_Command",
  "vnp_ResponseCode",
  "vnp_Message",
  "vnp_TmnCode",
  "vnp_TxnRef",
  "vnp_Amount",
  "vnp_BankCode",
  "vnp_PayDate",
  "vnp_TransactionNo",
  "vnp_TransactionType",
  "vnp_TransactionStatus",
  "vnp_OrderInfo",
];
export const fieldString = (
  fields: string[],
  params: Record<string, unknown>,
) => fields.map((k) => String(params[k] ?? "")).join("|");

export const queryRequestFields = [
  "vnp_RequestId", "vnp_Version", "vnp_Command", "vnp_TmnCode",
  "vnp_TxnRef", "vnp_TransactionDate", "vnp_CreateDate", "vnp_IpAddr",
  "vnp_OrderInfo",
];
export const queryResponseFields = [
  ...refundResponseFields, "vnp_PromotionCode", "vnp_PromotionAmount",
];

export type VerifiedPaymentResult = {
  status: "paid" | "failed";
  gatewayCode: string;
  transactionNo?: string;
  gatewayPayDate?: string;
  paidAt?: Date;
};

// QueryDr response code 00 means the QUERY succeeded, not necessarily that money moved.
export function verifyQueryResult(
  value: unknown,
  expected: { tmnCode: string; secret: string; id: string; amount: number; expired: boolean },
): VerifiedPaymentResult | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (
    !validMac(fieldString(queryResponseFields, data), String(data.vnp_SecureHash ?? ""), expected.secret) ||
    data.vnp_Command !== "querydr" ||
    data.vnp_TmnCode !== expected.tmnCode ||
    data.vnp_TxnRef !== expected.id ||
    String(data.vnp_Amount) !== String(expected.amount * 100) ||
    String(data.vnp_TransactionType) !== "01" ||
    String(data.vnp_ResponseCode) !== "00"
  ) return null;
  if (String(data.vnp_TransactionStatus) === "00") {
    const transactionNo = String(data.vnp_TransactionNo ?? "");
    const gatewayPayDate = String(data.vnp_PayDate ?? "");
    const paidAt = parseDateCode(gatewayPayDate);
    if (!paidAt || !/^\d{1,15}$/.test(transactionNo) || /^0+$/.test(transactionNo)) return null;
    return { status: "paid", gatewayCode: "00", transactionNo, gatewayPayDate, paidAt };
  }
  // Only an explicitly failed transaction, after checkout expiry, can unlock a new attempt.
  if (String(data.vnp_TransactionStatus) === "02" && expected.expired)
    return { status: "failed", gatewayCode: "02" };
  return null; // 91 / unknown / reversing / pending must never imply failed or paid.
}
