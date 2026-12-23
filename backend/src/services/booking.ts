import type { ClientSession, Types } from "mongoose";
import Reservation from "../models/Reservation.js";
import { Invoice, Order, Notification } from "../models/Commerce.js";
import { ApiError } from "../lib/http.js";
export async function lockReservation(
  id: string | Types.ObjectId,
  session: ClientSession,
  customer?: string,
) {
  const item = await Reservation.findOneAndUpdate(
    { _id: id, ...(customer ? { customer } : {}) },
    { $inc: { version: 1 } },
    { new: true, session },
  );
  if (!item) throw new ApiError(404, "Reservation not found");
  return item;
}
export async function notify(
  session: ClientSession,
  customer: string | Types.ObjectId,
  reservation: string | Types.ObjectId,
  type: string,
  message: string,
  staff = true,
) {
  await Notification.create(
    [
      { user: customer, reservation, type, message },
      ...(staff
        ? [
            { role: "staff" as const, reservation, type, message },
            { role: "admin" as const, reservation, type, message },
          ]
        : []),
    ],
    { session, ordered: true },
  );
}
export async function cancelRelated(
  reservation: Types.ObjectId,
  session: ClientSession,
) {
  await Order.updateOne(
    { reservation, status: { $ne: "completed" } },
    { $set: { status: "cancelled" } },
    { session },
  );
  const invoice = await Invoice.findOne({ reservation }).session(session);
  if (invoice) {
    invoice.voided = true;
    if (invoice.status === "paid") invoice.refundStatus = "requested";
    await invoice.save({ session });
  }
}
