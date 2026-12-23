import type { Request, Response } from "express";
import { z } from "zod";
import Table from "../models/Table.js";
import Restaurant from "../models/Restaurant.js";
import Reservation from "../models/Reservation.js";
import {
  createTableSchema,
  updateTableSchema,
} from "../validators/table.validator.js";
import { ApiError, idSchema, iso, ok, tx } from "../lib/http.js";
import { ACTIVE_RESERVATIONS, DURATION_MS, withinHours } from "../lib/rules.js";
export const createTable = async (req: Request, res: Response) => {
  const input = createTableSchema.parse(req.body);
  const table = await tx(async (session) => {
    const r = await Restaurant.findOneAndUpdate(
      { _id: input.restaurant, isActive: true },
      { $inc: { bookingVersion: 1 } },
      { session },
    );
    if (!r) throw new ApiError(404, "Restaurant not found");
    const [t] = await Table.create([input], { session });
    return t;
  });
  ok(res, { table }, 201);
};
export const getTables = async (req: Request, res: Response) => {
  const q = z
    .object({
      restaurant: idSchema.optional(),
      startAt: iso.optional(),
      guestCount: z.coerce.number().int().min(1).max(30).optional(),
    })
    .parse(req.query);
  const restaurants = await Restaurant.find({
    ...(q.restaurant ? { _id: q.restaurant } : {}),
    isActive: true,
  });
  const startAt = q.startAt ? new Date(q.startAt) : undefined,
    endAt = startAt ? new Date(+startAt + DURATION_MS) : undefined;
  if (startAt && startAt <= new Date())
    throw new ApiError(400, "Reservation must be in the future");
  const eligible = restaurants
    .filter(
      (r) =>
        !startAt || withinHours(startAt, endAt!, r.openingTime, r.closingTime),
    )
    .map((r) => r._id);
  const filter: Record<string, unknown> = {
    isActive: true,
    restaurant: { $in: eligible },
  };
  if (q.startAt || q.guestCount) filter.status = "available";
  if (q.guestCount) filter.capacity = { $gte: q.guestCount };
  if (startAt) {
    const occupied = await Reservation.distinct("table", {
      restaurant: { $in: eligible },
      status: { $in: ACTIVE_RESERVATIONS },
      startAt: { $lt: endAt },
      endAt: { $gt: startAt },
    });
    filter._id = { $nin: occupied };
  }
  ok(res, {
    tables: await Table.find(filter)
      .populate("restaurant", "name address")
      .sort({ tableNumber: 1 }),
  });
};
export const getTableById = async (req: Request, res: Response) => {
  const table = await Table.findOne({
    _id: idSchema.parse(req.params.id),
    isActive: true,
  });
  if (
    !table ||
    !(await Restaurant.exists({ _id: table.restaurant, isActive: true }))
  )
    throw new ApiError(404, "Table not found");
  ok(res, { table });
};
async function mutate(
  id: string,
  input: ReturnType<typeof updateTableSchema.parse>,
) {
  return tx(async (session) => {
    const table = await Table.findOneAndUpdate(
      { _id: id },
      { $inc: { bookingVersion: 1 } },
      { session, new: true },
    );
    if (!table) throw new ApiError(404, "Table not found");
    if (
      input.isActive === false ||
      input.status === "maintenance" ||
      (input.capacity !== undefined && input.capacity < table.capacity)
    ) {
      if (
        await Reservation.exists({
          table: id,
          status: { $in: ACTIVE_RESERVATIONS },
          endAt: { $gt: new Date() },
        }).session(session)
      )
        throw new ApiError(
          409,
          "Resolve active bookings before changing table availability or capacity",
        );
    }
    table.set(input);
    await table.save({ session });
    return table;
  });
}
export const updateTable = async (req: Request, res: Response) => {
  const input = updateTableSchema.parse(req.body);
  if (!Object.keys(input).length)
    throw new ApiError(400, "No fields to update");
  ok(res, { table: await mutate(idSchema.parse(req.params.id), input) });
};
export const deleteTable = async (req: Request, res: Response) =>
  ok(res, {
    table: await mutate(idSchema.parse(req.params.id), { isActive: false }),
  });
