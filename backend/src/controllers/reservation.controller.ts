import { Request, Response } from "express";
import mongoose from "mongoose";

import Reservation from "../models/Reservation.js";
import Restaurant from "../models/Restaurant.js";
import Table from "../models/Table.js";

import { createReservationSchema } from "../validators/reservation.validator.js";

const RESERVATION_DURATION_MS = 2 * 60 * 60 * 1000;

// Create a reservation
export const createReservation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validation = createReservationSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const { restaurant, table, startAt, guestCount, note } =
      validation.data;

    const startTime = new Date(startAt);
    const endTime = new Date(
      startTime.getTime() + RESERVATION_DURATION_MS
    );

    // Check restaurant
    const restaurantData = await Restaurant.findOne({
      _id: restaurant,
      isActive: true,
    });

    if (!restaurantData) {
      res.status(404).json({
        success: false,
        message: "Restaurant not found or inactive",
      });
      return;
    }

    // Check table
    const tableData = await Table.findOne({
      _id: table,
      restaurant,
      isActive: true,
      status: "available",
    });

    if (!tableData) {
      res.status(404).json({
        success: false,
        message: "Table not found or unavailable",
      });
      return;
    }

    // Check capacity
    if (guestCount > tableData.capacity) {
      res.status(400).json({
        success: false,
        message: "Guest count exceeds table capacity",
      });
      return;
    }

    // Check restaurant opening hours
    const toMinutes = (time: string): number => {
      const [hours, minutes] = time.split(":").map(Number);
      return hours * 60 + minutes;
    };

    const reservationStartMinutes =
      startTime.getHours() * 60 + startTime.getMinutes();

    const reservationEndMinutes =
      reservationStartMinutes + 120;

    const openingMinutes = toMinutes(restaurantData.openingTime);
    const closingMinutes = toMinutes(restaurantData.closingTime);

    if (
      reservationStartMinutes < openingMinutes ||
      reservationEndMinutes > closingMinutes
    ) {
      res.status(400).json({
        success: false,
        message: "Reservation time is outside restaurant opening hours",
      });
      return;
    }

    // Check overlapping reservations
    const overlappingReservation = await Reservation.findOne({
      table,
      status: {
        $in: ["pending", "confirmed"],
      },
      startAt: {
        $lt: endTime,
      },
      endAt: {
        $gt: startTime,
      },
    });

    if (overlappingReservation) {
      res.status(409).json({
        success: false,
        message: "This table is already reserved for the selected time",
      });
      return;
    }

    // Create reservation
    const reservation = await Reservation.create({
      restaurant,
      table,
      customer: req.user.id,
      startAt: startTime,
      endAt: endTime,
      guestCount,
      note,
      status: "pending",
    });

    const populatedReservation = await Reservation.findById(
      reservation._id
    )
      .populate("restaurant", "name address")
      .populate("table", "tableNumber capacity location")
      .populate("customer", "fullName email");

    res.status(201).json({
      success: true,
      message: "Reservation created successfully",
      data: {
        reservation: populatedReservation,
      },
    });
  } catch (error) {
    console.error("Create reservation error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create reservation",
    });
  }
};

// Get reservations belonging to the logged-in customer
export const getMyReservations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const reservations = await Reservation.find({
      customer: req.user.id,
    })
      .populate("restaurant", "name address")
      .populate("table", "tableNumber capacity location")
      .sort({ startAt: -1 });

    res.status(200).json({
      success: true,
      message: "Reservations retrieved successfully",
      results: reservations.length,
      data: {
        reservations,
      },
    });
  } catch (error) {
    console.error("Get my reservations error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve reservations",
    });
  }
};

// Get reservation details belonging to the logged-in customer
export const getMyReservationById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const reservationId = req.params.id;
    if (
    typeof reservationId !== "string" ||
    !mongoose.Types.ObjectId.isValid(reservationId)
    ) {
  res.status(400).json({
    success: false,
    message: "Invalid reservation ID",
  });
  return;
}

    const reservation = await Reservation.findOne({
      _id: reservationId,
      customer: req.user.id,
    })
      .populate("restaurant", "name address")
      .populate("table", "tableNumber capacity location");

    if (!reservation) {
      res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Reservation retrieved successfully",
      data: {
        reservation,
      },
    });
  } catch (error) {
    console.error("Get reservation details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve reservation",
    });
  }
};
