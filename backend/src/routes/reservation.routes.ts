import { Router } from "express";
import {
  createReservation,
  getMyReservations,
  getMyReservationById,
  listReservations,
  getReservation,
  changeReservation,
  checkIn,
} from "../controllers/reservation.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
const router = Router();
router.use(authenticate);
router.post("/", authorize("customer"), createReservation);
router.get("/my-reservations", authorize("customer"), getMyReservations);
router.get("/my-reservations/:id", authorize("customer"), getMyReservationById);
router.get("/", authorize("staff", "admin"), listReservations);
router.get("/:id", authorize("staff", "admin"), getReservation);
router.patch("/:id/status", changeReservation);
router.post("/:id/check-in", authorize("staff", "admin"), checkIn);
export default router;
