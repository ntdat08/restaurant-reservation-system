import { Router } from "express";

import {
  createTable,
  getTables,
  getTableById,
  updateTable,
  deleteTable,
} from "../controllers/table.controller.js";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

const router = Router();

// ==========================================
// PUBLIC ROUTES
// ==========================================

// GET /api/tables
// GET /api/tables?restaurant=RESTAURANT_ID
router.get("/", getTables);

// GET /api/tables/:id
router.get("/:id", getTableById);

// ==========================================
// ADMIN ROUTES
// ==========================================

// POST /api/tables
router.post(
  "/",
  authenticate,
  authorize("admin"),
  createTable
);

// PATCH /api/tables/:id
router.patch(
  "/:id",
  authenticate,
  authorize("admin"),
  updateTable
);

// DELETE /api/tables/:id
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  deleteTable
);

export default router;
