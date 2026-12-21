import { Router } from "express";

import {
  createReservation,
  getMyReservations,
  getMyReservationById,
} from "../controllers/reservation.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// All reservation routes require authentication.
router.use(authenticate);

// Customer creates a reservation.
router.post("/", createReservation);

// Customer views their own reservations.
router.get("/my-reservations", getMyReservations);

// Customer views one of their reservations.
router.get("/my-reservations/:id", getMyReservationById);

export default router;
