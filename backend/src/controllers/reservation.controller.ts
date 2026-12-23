import type { Request, Response } from "express";
import { z } from "zod";
import Reservation from "../models/Reservation.js";
import Restaurant from "../models/Restaurant.js";
import Table from "../models/Table.js";
import User from "../models/User.js";
import { Invoice, Order } from "../models/Commerce.js";
import {
  ApiError,
  idSchema,
  iso,
  ok,
  paging,
  searchRegex,
  tx,
} from "../lib/http.js";
import {
  ACTIVE_RESERVATIONS,
  DURATION_MS,
  RESERVATION_STATUSES,
  withinHours,
} from "../lib/rules.js";
import { cancelRelated, lockReservation, notify } from "../services/booking.js";
import { createReservationSchema } from "../validators/reservation.validator.js";
const populate = ["restaurant", "table", "customer"].map((path) => ({
  path,
  select:
    path === "restaurant"
      ? "name address images"
      : path === "table"
        ? "tableNumber capacity location"
        : "fullName email phone",
}));
export const createReservation = async (req: Request, res: Response) => {
  const input = createReservationSchema.parse(req.body);
  const startAt = new Date(input.startAt),
    endAt = new Date(startAt.getTime() + DURATION_MS);
  const item = await tx(async (session) => {
    // Write common documents BEFORE reading conflict predicate. Concurrent attempts and
    // administrative edits contend on the same documents; Mongo retries write conflicts.
    const restaurant = await Restaurant.findOneAndUpdate(
      { _id: input.restaurant, isActive: true },
      { $inc: { bookingVersion: 1 } },
      { new: true, session },
    );
    if (!restaurant)
      throw new ApiError(404, "Restaurant not found or inactive");
    const table = await Table.findOneAndUpdate(
      {
        _id: input.table,
        restaurant: restaurant._id,
        isActive: true,
        status: "available",
      },
      { $inc: { bookingVersion: 1 } },
      { new: true, session },
    );
    if (!table) throw new ApiError(409, "Table unavailable");
    if (
      startAt.getTime() <= Date.now() ||
      !withinHours(
        startAt,
        endAt,
        restaurant.openingTime,
        restaurant.closingTime,
      )
    )
      throw new ApiError(
        400,
        "Reservation outside opening hours or in the past",
      );
    if (input.guestCount > table.capacity)
      throw new ApiError(400, "Guest count exceeds table capacity");
    if (
      await Reservation.exists({
        table: table._id,
        status: { $in: ACTIVE_RESERVATIONS },
        startAt: { $lt: endAt },
        endAt: { $gt: startAt },
      }).session(session)
    )
      throw new ApiError(409, "Table already reserved for this time");
    const [created] = await Reservation.create(
      [
        {
          ...input,
          startAt,
          endAt,
          customer: req.user!.id,
          status: "pending",
          bookingFee: restaurant.bookingFee ?? 50000,
          depositAmount: restaurant.depositAmount ?? 50000,
          paymentMode: restaurant.paymentMode ?? "deposit",
        },
      ],
      { session },
    );
    await notify(
      session,
      req.user!.id,
      created._id,
      "reservation.created",
      "Yêu cầu đặt bàn mới đang chờ xác nhận.",
    );
    return created;
  });
  ok(
    res,
    { reservation: await Reservation.findById(item._id).populate(populate) },
    201,
  );
};
export const getMyReservations = async (req: Request, res: Response) => {
  const reservations = await Reservation.find({ customer: req.user!.id })
    .populate(populate)
    .sort({ startAt: -1 });
  ok(res, { reservations });
};
export const getMyReservationById = async (req: Request, res: Response) => {
  const reservation = await Reservation.findOne({
    _id: idSchema.parse(req.params.id),
    customer: req.user!.id,
  }).populate(populate);
  if (!reservation) throw new ApiError(404, "Reservation not found");
  ok(res, { reservation });
};
export const listReservations = async (req: Request, res: Response) => {
  const q = paging
    .extend({
      status: z.enum(RESERVATION_STATUSES).optional(),
      restaurant: idSchema.optional(),
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      search: z.string().max(100).optional(),
    })
    .parse(req.query);
  const filter: Record<string, unknown> = {};
  if (q.status) filter.status = q.status;
  if (q.restaurant) filter.restaurant = q.restaurant;
  if (q.date) {
    const start = new Date(q.date + "T00:00:00+07:00");
    if (
      isNaN(+start) ||
      new Date(+start + 7 * 3600000).toISOString().slice(0, 10) !== q.date
    )
      throw new ApiError(400, "Invalid date");
    filter.startAt = { $gte: start, $lt: new Date(+start + 86400000) };
  }
  if (q.search) {
    const exp = searchRegex(q.search);
    const users = await User.find({
      $or: [{ fullName: exp }, { email: exp }, { phone: exp }],
    }).select("_id");
    filter.customer = { $in: users.map((u) => u._id) };
  }
  const [reservations, total] = await Promise.all([
    Reservation.find(filter)
      .populate(populate)
      .sort({ startAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Reservation.countDocuments(filter),
  ]);
  ok(res, { reservations, total, page: q.page, limit: q.limit });
};
export const getReservation = async (req: Request, res: Response) => {
  const reservation = await Reservation.findById(
    idSchema.parse(req.params.id),
  ).populate(populate);
  if (!reservation) throw new ApiError(404, "Reservation not found");
  ok(res, { reservation });
};
export const changeReservation = async (req: Request, res: Response) => {
  const id = idSchema.parse(req.params.id);
  const { status, reason } = z
    .object({
      status: z.enum(["confirmed", "rejected", "cancelled", "completed"]),
      reason: z.string().trim().max(300).optional(),
    })
    .strict()
    .parse(req.body);
  const customer = req.user!.role === "customer";
  if (customer && status !== "cancelled") throw new ApiError(403, "Forbidden");
  const result = await tx(async (session) => {
    const item = await lockReservation(
      id,
      session,
      customer ? req.user!.id : undefined,
    );
    if (item.status === status) return item;
    if (status === "confirmed") {
      if (item.status !== "pending" || item.startAt <= new Date())
        throw new ApiError(409, "Cannot confirm reservation");
      const invoice = await Invoice.findOne({
        reservation: item._id,
        status: "paid",
        voided: false,
      }).session(session);
      if (!invoice)
        throw new ApiError(
          409,
          "Advance payment is required before confirmation",
        );
    } else if (status === "rejected") {
      if (item.status !== "pending")
        throw new ApiError(409, "Only pending reservations can be rejected");
    } else if (status === "cancelled") {
      if (
        !ACTIVE_RESERVATIONS.some((s) => s === item.status) ||
        item.checkedInAt ||
        (customer && item.startAt <= new Date())
      )
        throw new ApiError(409, "Cannot cancel reservation");
    } else {
      if (item.status !== "confirmed" || !item.checkedInAt)
        throw new ApiError(
          409,
          "A confirmed reservation must be checked in first",
        );
      const unfinished = await Order.exists({
        reservation: item._id,
        status: { $nin: ["cancelled", "completed"] },
      }).session(session);
      if (unfinished) throw new ApiError(409, "Complete the order first");
    }
    item.status = status;
    item.statusReason = reason;
    await item.save({ session });
    if (status === "rejected" || status === "cancelled")
      await cancelRelated(item._id, session);
    await notify(
      session,
      item.customer,
      item._id,
      "reservation." + status,
      "Trạng thái đặt bàn: " +
        {
          confirmed: "đã xác nhận",
          rejected: "bị từ chối",
          cancelled: "đã hủy",
          completed: "hoàn thành",
        }[status],
    );
    return item;
  });
  ok(res, {
    reservation: await Reservation.findById(result._id).populate(populate),
  });
};
export const checkIn = async (req: Request, res: Response) => {
  const id = idSchema.parse(req.params.id);
  await tx(async (session) => {
    const item = await lockReservation(id, session);
    if (item.status !== "confirmed")
      throw new ApiError(409, "Reservation must be confirmed");
    if (item.checkedInAt) return;
    const now = new Date();
    if (+now < +item.startAt - 30 * 60000 || now >= item.endAt)
      throw new ApiError(409, "Check-in outside allowed window");
    item.checkedInAt = now;
    item.checkedInBy = new (await import("mongoose")).default.Types.ObjectId(
      req.user!.id,
    );
    await item.save({ session });
    await notify(
      session,
      item.customer,
      item._id,
      "reservation.checkin",
      "Khách đã check-in.",
    );
  });
  ok(res, { reservation: await Reservation.findById(id).populate(populate) });
};
