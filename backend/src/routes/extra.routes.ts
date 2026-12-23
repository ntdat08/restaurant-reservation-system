import { Router } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import {
  ApiError,
  idSchema,
  text,
  paging,
  ok,
  searchRegex,
  tx,
} from "../lib/http.js";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Reservation from "../models/Reservation.js";
import Table from "../models/Table.js";
import {
  Menu,
  Review,
  Notification,
  Invoice,
  Payment,
} from "../models/Commerce.js";
import { RESERVATION_STATUSES, PAYMENT_STATUSES } from "../lib/rules.js";
import { lockReservation } from "../services/booking.js";

export const menuRoutes = Router();
const menuInput = z
  .object({
    restaurant: idSchema,
    name: text(150),
    description: z.string().trim().max(1000).optional(),
    image: z.string().url().max(2000).or(z.literal("")).optional(),
    category: text(100),
    price: z.number().int().min(1).max(10000000),
    isAvailable: z.boolean().optional(),
  })
  .strict();
menuRoutes.get("/", async (req, res) => {
  const q = paging
    .extend({
      restaurant: idSchema.optional(),
      category: text(100).optional(),
      search: text(100).optional(),
      available: z.enum(["true", "false"]).optional(),
    })
    .parse(req.query);
  const active = (
    await Restaurant.find({
      isActive: true,
      ...(q.restaurant ? { _id: q.restaurant } : {}),
    }).select("_id")
  ).map((r) => r._id);
  const filter = {
    restaurant: { $in: active },
    isActive: true,
    ...(q.category ? { category: q.category } : {}),
    ...(q.search ? { name: searchRegex(q.search) } : {}),
    ...(q.available ? { isAvailable: q.available === "true" } : {}),
  };
  const [menus, total] = await Promise.all([
    Menu.find(filter)
      .sort({ category: 1, name: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Menu.countDocuments(filter),
  ]);
  ok(res, { menus, total, page: q.page, limit: q.limit });
});
menuRoutes.post("/", authenticate, authorize("admin"), async (req, res) => {
  const data = menuInput.parse(req.body);
  const menu = await tx(async (session) => {
    if (
      !(await Restaurant.findOneAndUpdate(
        { _id: data.restaurant, isActive: true },
        { $inc: { bookingVersion: 1 } },
        { session },
      ))
    )
      throw new ApiError(404, "Restaurant not found");
    const [m] = await Menu.create([data], { session });
    return m;
  });
  ok(res, { menu }, 201);
});
menuRoutes.get("/:id", async (req, res) => {
  const menu = await Menu.findOne({
    _id: idSchema.parse(req.params.id),
    isActive: true,
  });
  if (
    !menu ||
    !(await Restaurant.exists({ _id: menu.restaurant, isActive: true }))
  )
    throw new ApiError(404, "Menu item not found");
  ok(res, { menu });
});
async function mutateMenu(id: string, data: Record<string, unknown>) {
  return tx(async (session) => {
    const menu = await Menu.findOne({ _id: id, isActive: true }).session(
      session,
    );
    if (!menu) throw new ApiError(404, "Menu item not found");
    await Restaurant.updateOne(
      { _id: menu.restaurant },
      { $inc: { bookingVersion: 1 } },
      { session },
    );
    menu.set(data);
    await menu.save({ session });
    return menu;
  });
}
menuRoutes.patch("/:id", authenticate, authorize("admin"), async (req, res) => {
  const data = menuInput.omit({ restaurant: true }).partial().parse(req.body);
  if (!Object.keys(data).length) throw new ApiError(400, "No fields to update");
  ok(res, { menu: await mutateMenu(idSchema.parse(req.params.id), data) });
});
menuRoutes.delete("/:id", authenticate, authorize("admin"), async (req, res) =>
  ok(res, {
    menu: await mutateMenu(idSchema.parse(req.params.id), {
      isActive: false,
      isAvailable: false,
    }),
  }),
);

export const reviewRoutes = Router();
reviewRoutes.get("/", async (req, res) => {
  const q = paging.extend({ restaurant: idSchema }).parse(req.query);
  const filter = { restaurant: q.restaurant, visible: true };
  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("customer", "fullName")
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Review.countDocuments(filter),
  ]);
  ok(res, { reviews, total });
});
reviewRoutes.post(
  "/",
  authenticate,
  authorize("customer"),
  async (req, res) => {
    const data = z
      .object({
        reservation: idSchema,
        stars: z.number().int().min(1).max(5),
        comment: z.string().trim().max(1000).default(""),
      })
      .strict()
      .parse(req.body);
    const review = await tx(async (session) => {
      const r = await lockReservation(data.reservation, session, req.user!.id);
      if (r.status !== "completed")
        throw new ApiError(409, "Only completed reservations can be reviewed");
      const [value] = await Review.create(
        [{ ...data, customer: r.customer, restaurant: r.restaurant }],
        { session },
      );
      return value;
    });
    ok(res, { review }, 201);
  },
);
reviewRoutes.get(
  "/manage",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    const q = paging.parse(req.query);
    ok(res, {
      reviews: await Review.find()
        .populate("customer", "fullName")
        .sort({ createdAt: -1 })
        .skip((q.page - 1) * q.limit)
        .limit(q.limit),
    });
  },
);
reviewRoutes.patch(
  "/:id",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    const { visible } = z
      .object({ visible: z.boolean() })
      .strict()
      .parse(req.body);
    const review = await Review.findByIdAndUpdate(
      idSchema.parse(req.params.id),
      { $set: { visible } },
      { new: true },
    );
    if (!review) throw new ApiError(404, "Review not found");
    ok(res, { review });
  },
);

export const notificationRoutes = Router();
notificationRoutes.use(authenticate);
const notificationFilter = (user: {
  id: string;
  role: "customer" | "staff" | "admin";
}) => ({
  $or: [
    { user: user.id },
    ...(user.role === "customer" ? [] : [{ role: user.role }]),
  ],
});
notificationRoutes.get("/", async (req, res) => {
  const q = paging.parse(req.query);
  const notifications = await Notification.find(notificationFilter(req.user!))
    .sort({ createdAt: -1 })
    .skip((q.page - 1) * q.limit)
    .limit(q.limit)
    .lean();
  ok(res, {
    notifications: notifications.map(({ readBy, ...n }) => ({
      ...n,
      isRead: readBy.some((id) => String(id) === req.user!.id),
    })),
    unread: await Notification.countDocuments({
      ...notificationFilter(req.user!),
      readBy: { $ne: req.user!.id },
    }),
  });
});
notificationRoutes.patch("/:id/read", async (req, res) => {
  const result = await Notification.updateOne(
    { _id: idSchema.parse(req.params.id), ...notificationFilter(req.user!) },
    { $addToSet: { readBy: req.user!.id } },
  );
  if (!result.matchedCount) throw new ApiError(404, "Notification not found");
  ok(res, { read: true });
});

export const adminRoutes = Router();
adminRoutes.use(authenticate, authorize("admin"));
adminRoutes.get("/users", async (req, res) => {
  const q = paging
    .extend({
      role: z.enum(["customer", "staff", "admin"]).optional(),
      search: text(100).optional(),
      active: z.enum(["true", "false"]).optional(),
    })
    .parse(req.query);
  const f = {
    ...(q.role ? { role: q.role } : {}),
    ...(q.active ? { isActive: q.active === "true" } : {}),
    ...(q.search
      ? {
          $or: [
            { fullName: searchRegex(q.search) },
            { email: searchRegex(q.search) },
          ],
        }
      : {}),
  };
  const [users, total] = await Promise.all([
    User.find(f)
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    User.countDocuments(f),
  ]);
  ok(res, { users, total });
});
adminRoutes.patch("/users/:id", async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const data = z
    .object({
      role: z.enum(["customer", "staff"]).optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .parse(req.body);
  if (!Object.keys(data).length) throw new ApiError(400, "No fields to update");
  const user = await User.findOneAndUpdate(
    { _id: id, role: { $ne: "admin" } },
    { $set: data, $inc: { tokenVersion: 1 } },
    { new: true, runValidators: true },
  );
  if (!user)
    throw new ApiError(
      404,
      "Customer/staff not found; admin accounts protected",
    );
  ok(res, { user });
});
adminRoutes.get("/restaurants", async (_req, res) =>
  ok(res, { restaurants: await Restaurant.find().sort({ createdAt: -1 }) }),
);
adminRoutes.get("/tables", async (req, res) => {
  const { restaurant } = z
    .object({ restaurant: idSchema.optional() })
    .parse(req.query);
  ok(res, {
    tables: await Table.find(restaurant ? { restaurant } : {}).sort({
      tableNumber: 1,
    }),
  });
});
adminRoutes.get("/overview", async (req, res) => {
  const q = z
    .object({
      from: z.string().datetime({ offset: true }).optional(),
      to: z.string().datetime({ offset: true }).optional(),
    })
    .parse(req.query);
  const range = {
    ...(q.from ? { $gte: new Date(q.from) } : {}),
    ...(q.to ? { $lt: new Date(q.to) } : {}),
  };
  if (q.from && q.to && new Date(q.from) >= new Date(q.to))
    throw new ApiError(400, "Invalid range");
  const rf = Object.keys(range).length ? { startAt: range } : {};
  const pf = Object.keys(range).length ? { createdAt: range } : {};
  const paidFilter = Object.keys(range).length ? { paidAt: range } : {};
  const refundFilter = Object.keys(range).length ? { refundedAt: range } : {};
  const [
    totalUsers,
    totalCustomers,
    totalStaff,
    totalRestaurants,
    activeRestaurants,
    totalTables,
    activeTables,
    reservations,
    transactions,
    received,
    refunded,
    daily,
    monthly,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "customer" }),
    User.countDocuments({ role: "staff" }),
    Restaurant.countDocuments(),
    Restaurant.countDocuments({ isActive: true }),
    Table.countDocuments(),
    Table.countDocuments({ isActive: true }),
    Reservation.aggregate([
      { $match: rf },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: pf },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { ...paidFilter, status: { $in: ["paid", "refunded"] } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Payment.aggregate([
      { $match: { ...refundFilter, status: "refunded" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Payment.aggregate([
      { $match: { ...paidFilter, status: { $in: ["paid", "refunded"] } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$paidAt",
              timezone: "Asia/Ho_Chi_Minh",
            },
          },
          revenue: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate([
      { $match: { ...paidFilter, status: { $in: ["paid", "refunded"] } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$paidAt",
              timezone: "Asia/Ho_Chi_Minh",
            },
          },
          revenue: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);
  const reservationStatuses = Object.fromEntries(
    RESERVATION_STATUSES.map((s) => [
      s,
      reservations.find((r) => r._id === s)?.count ?? 0,
    ]),
  );
  const paymentStatuses = Object.fromEntries(
    PAYMENT_STATUSES.map((s) => [
      s,
      transactions.find((r) => r._id === s)?.count ?? 0,
    ]),
  );
  const grossRevenue = received[0]?.total ?? 0,
    refundedRevenue = refunded[0]?.total ?? 0;
  ok(res, {
    overview: {
      totalUsers,
      totalCustomers,
      totalStaff,
      totalRestaurants,
      activeRestaurants,
      totalTables,
      activeTables,
      totalReservations: reservations.reduce((a, r) => a + r.count, 0),
      pendingReservations: reservationStatuses.pending,
      confirmedReservations: reservationStatuses.confirmed,
      completedReservations: reservationStatuses.completed,
      reservationStatuses,
      paymentStatuses,
      grossRevenue,
      refundedRevenue,
      totalRevenue: grossRevenue - refundedRevenue,
      daily,
      monthly,
    },
  });
});
