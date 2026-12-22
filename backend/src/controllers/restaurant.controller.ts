import type { Request, Response } from "express";
import Restaurant from "../models/Restaurant.js";
import Reservation from "../models/Reservation.js";
import { Review } from "../models/Commerce.js";
import {
  createRestaurantSchema,
  updateRestaurantSchema,
} from "../validators/restaurant.validator.js";
import { ApiError, idSchema, ok, tx } from "../lib/http.js";
import { ACTIVE_RESERVATIONS } from "../lib/rules.js";
export const createRestaurant = async (req: Request, res: Response) => {
  const input = createRestaurantSchema.parse(req.body);
  if (input.openingTime === input.closingTime)
    throw new ApiError(400, "Opening and closing times must differ");
  ok(
    res,
    {
      restaurant: await Restaurant.create({
        ...input,
        createdBy: req.user!.id,
      }),
    },
    201,
  );
};
export const getRestaurants = async (_req: Request, res: Response) => {
  const restaurants = await Restaurant.find({ isActive: true })
    .sort({ createdAt: -1 })
    .lean();
  const ratings = await Review.aggregate([
    { $match: { visible: true } },
    {
      $group: {
        _id: "$restaurant",
        rating: { $avg: "$stars" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);
  const byId = new Map(ratings.map((r) => [String(r._id), r]));
  ok(res, {
    restaurants: restaurants.map((r) => ({
      ...r,
      rating: byId.get(String(r._id))?.rating ?? null,
      reviewCount: byId.get(String(r._id))?.reviewCount ?? 0,
    })),
  });
};
export const getRestaurantById = async (req: Request, res: Response) => {
  const restaurant = await Restaurant.findOne({
    _id: idSchema.parse(req.params.id),
    isActive: true,
  }).lean();
  if (!restaurant) throw new ApiError(404, "Restaurant not found");
  const ratings = await Review.aggregate([
    { $match: { restaurant: restaurant._id, visible: true } },
    {
      $group: {
        _id: null,
        rating: { $avg: "$stars" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);
  ok(res, {
    restaurant: {
      ...restaurant,
      rating: ratings[0]?.rating ?? null,
      reviewCount: ratings[0]?.reviewCount ?? 0,
    },
  });
};
async function mutate(
  id: string,
  input: ReturnType<typeof updateRestaurantSchema.parse>,
) {
  return tx(async (session) => {
    const item = await Restaurant.findOneAndUpdate(
      { _id: id },
      { $inc: { bookingVersion: 1 } },
      { new: true, session },
    );
    if (!item) throw new ApiError(404, "Restaurant not found");
    if (
      input.isActive === false ||
      input.openingTime !== undefined ||
      input.closingTime !== undefined
    ) {
      if (
        await Reservation.exists({
          restaurant: id,
          status: { $in: ACTIVE_RESERVATIONS },
          endAt: { $gt: new Date() },
        }).session(session)
      )
        throw new ApiError(
          409,
          "Active bookings must be resolved before changing hours or deactivating restaurant",
        );
    }
    if (
      (input.openingTime ?? item.openingTime) ===
      (input.closingTime ?? item.closingTime)
    )
      throw new ApiError(400, "Opening and closing times must differ");
    item.set(input);
    await item.save({ session });
    return item;
  });
}
export const updateRestaurant = async (req: Request, res: Response) => {
  const input = updateRestaurantSchema.parse(req.body);
  if (!Object.keys(input).length)
    throw new ApiError(400, "No fields to update");
  ok(res, { restaurant: await mutate(idSchema.parse(req.params.id), input) });
};
export const deleteRestaurant = async (req: Request, res: Response) =>
  ok(res, {
    restaurant: await mutate(idSchema.parse(req.params.id), {
      isActive: false,
    }),
  });
