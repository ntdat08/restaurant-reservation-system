import { z } from "zod";

export const createReservationSchema = z.object({
  restaurant: z
    .string()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid restaurant ID"),

  table: z
    .string()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid table ID"),

  startAt: z
    .string()
    .datetime({ offset: true, message: "Invalid reservation date and time" })
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      "Reservation time must be in the future"
    ),

  guestCount: z
    .number()
    .int("Guest count must be an integer")
    .min(1, "At least one guest is required")
    .max(30, "Guest count cannot exceed 30"),

  note: z
    .string()
    .trim()
    .max(500, "Note cannot exceed 500 characters")
    .optional(),
});

export type CreateReservationInput = z.infer<
  typeof createReservationSchema
>;
