import { Router } from "express";

import {
  createRestaurant,
  getRestaurants,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
} from "../controllers/restaurant.controller.js";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

const router = Router();

// ==========================================
// PUBLIC ROUTES
// ==========================================

// GET /api/restaurants
router.get("/", getRestaurants);

// GET /api/restaurants/:id
router.get("/:id", getRestaurantById);

// ==========================================
// ADMIN ROUTES
// ==========================================

// POST /api/restaurants
router.post(
  "/",
  authenticate,
  authorize("admin"),
  createRestaurant
);

// PATCH /api/restaurants/:id
router.patch(
  "/:id",
  authenticate,
  authorize("admin"),
  updateRestaurant
);

// DELETE /api/restaurants/:id
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  deleteRestaurant
);

export default router;
