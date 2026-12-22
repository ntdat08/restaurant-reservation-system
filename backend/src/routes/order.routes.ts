import { Router } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { ApiError, idSchema, ok, paging, tx } from "../lib/http.js";
import { ORDER_STATUSES } from "../lib/rules.js";
import { Menu, Order, Invoice } from "../models/Commerce.js";
import Restaurant from "../models/Restaurant.js";
import { lockReservation, notify } from "../services/booking.js";
const router = Router();
router.use(authenticate);
const input = z
  .object({
    reservation: idSchema,
    items: z
      .array(
        z
          .object({
            menu: idSchema,
            quantity: z.number().int().min(1).max(50),
            note: z.string().trim().max(300).default(""),
          })
          .strict(),
      )
      .min(1)
      .max(30),
  })
  .strict()
  .refine(
    (x) => new Set(x.items.map((i) => i.menu)).size === x.items.length,
    "Duplicate menu items",
  );
router.put("/preorder", authorize("customer"), async (req, res) => {
  const data = input.parse(req.body);
  const order = await tx(async (session) => {
    const r = await lockReservation(data.reservation, session, req.user!.id);
    if (r.status !== "pending" || r.startAt <= new Date())
      throw new ApiError(409, "Only future pending bookings can be edited");
    if (await Invoice.exists({ reservation: r._id }).session(session))
      throw new ApiError(409, "Invoice issued; order is locked");
    if (
      !(await Restaurant.findOneAndUpdate(
        { _id: r.restaurant, isActive: true },
        { $inc: { bookingVersion: 1 } },
        { session },
      ))
    )
      throw new ApiError(409, "Restaurant unavailable");
    const existing = await Order.findOne({ reservation: r._id }).session(
      session,
    );
    if (existing && existing.status !== "pending")
      throw new ApiError(409, "Order is already being processed or cancelled");
    const menus = await Menu.find({
      _id: { $in: data.items.map((i) => i.menu) },
      restaurant: r.restaurant,
      isActive: true,
      isAvailable: true,
    }).session(session);
    const byId = new Map(menus.map((m) => [String(m._id), m]));
    const items = data.items.map((i) => {
      const m = byId.get(i.menu);
      if (!m)
        throw new ApiError(
          409,
          "Menu item unavailable or belongs to another restaurant",
        );
      return { ...i, name: m.name, unitPrice: m.price };
    });
    const total = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    if (total > 500000000) throw new ApiError(400, "Order total too high");
    const value = await Order.findOneAndUpdate(
      { reservation: r._id },
      {
        $set: {
          customer: r.customer,
          restaurant: r.restaurant,
          items,
          total,
          status: "pending",
        },
      },
      { upsert: true, new: true, session, runValidators: true },
    );
    await notify(
      session,
      r.customer,
      r._id,
      "order.updated",
      "Đơn đặt món đã được lưu.",
    );
    return value;
  });
  ok(res, { order });
});
router.get("/", async (req, res) => {
  const q = paging
    .extend({
      reservation: idSchema.optional(),
      status: z.enum(ORDER_STATUSES).optional(),
    })
    .parse(req.query);
  const filter = {
    ...(req.user!.role === "customer" ? { customer: req.user!.id } : {}),
    ...(q.reservation ? { reservation: q.reservation } : {}),
    ...(q.status ? { status: q.status } : {}),
  };
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Order.countDocuments(filter),
  ]);
  ok(res, { orders, total });
});
router.get("/:id", async (req, res) => {
  const order = await Order.findOne({
    _id: idSchema.parse(req.params.id),
    ...(req.user!.role === "customer" ? { customer: req.user!.id } : {}),
  });
  if (!order) throw new ApiError(404, "Order not found");
  ok(res, { order });
});
const nextStates: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready"],
  ready: ["completed"],
  completed: [],
  cancelled: [],
};
router.patch("/:id/status", authorize("staff", "admin"), async (req, res) => {
  const id = idSchema.parse(req.params.id),
    { status } = z
      .object({ status: z.enum(ORDER_STATUSES) })
      .strict()
      .parse(req.body);
  const order = await tx(async (session) => {
    const current = await Order.findById(id).session(session);
    if (!current) throw new ApiError(404, "Order not found");
    const r = await lockReservation(current.reservation, session);
    if (current.status === status) return current;
    if (!nextStates[current.status ?? "pending"]?.includes(status))
      throw new ApiError(409, "Invalid order transition");
    if (status === "cancelled") {
      if (await Invoice.exists({ reservation: r._id }).session(session))
        throw new ApiError(
          409,
          "Cancel the reservation to cancel an invoiced order",
        );
    } else {
      if (
        r.status !== "confirmed" ||
        !(await Invoice.exists({
          reservation: r._id,
          status: "paid",
          voided: false,
        }).session(session))
      )
        throw new ApiError(
          409,
          "Confirmed reservation and advance payment required",
        );
      if (status === "completed" && !r.checkedInAt)
        throw new ApiError(409, "Check-in required");
    }
    current.status = status;
    await current.save({ session });
    await notify(
      session,
      r.customer,
      r._id,
      "order." + status,
      "Trạng thái đơn món: " + status,
    );
    return current;
  });
  ok(res, { order });
});
export default router;
