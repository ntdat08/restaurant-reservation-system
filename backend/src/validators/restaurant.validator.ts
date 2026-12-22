import { z } from "zod";

// ==========================================
// CREATE RESTAURANT VALIDATOR
// ==========================================

export const createRestaurantSchema = z.object({
  category: z.string().trim().min(1).max(100).optional(),
  price: z.number().int().min(0).max(100000000).optional(),
  bookingFee: z.number().int().min(10000).max(10000000).optional(),
  depositAmount: z.number().int().min(10000).max(10000000).optional(),
  paymentMode: z.enum(["full", "deposit"]).optional(),
  name: z
    .string()
    .trim()
    .min(2, "Restaurant name must contain at least 2 characters")
    .max(150, "Restaurant name is too long"),

  description: z
    .string()
    .trim()
    .max(1000, "Description is too long")
    .optional(),

  address: z
    .string()
    .trim()
    .min(5, "Address is required"),

  phone: z
    .string()
    .trim()
    .min(8, "Phone number is invalid")
    .max(15, "Phone number is too long"),

  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .toLowerCase()
    .optional()
    .or(z.literal("")),

  images: z
    .array(z.string().url("Invalid image URL"))
    .optional(),

  openingTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Opening time must use HH:mm format"
    ),

  closingTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Closing time must use HH:mm format"
    ),
});

// ==========================================
// UPDATE RESTAURANT VALIDATOR
// ==========================================

export const updateRestaurantSchema = createRestaurantSchema
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  });

// ==========================================
// TYPES
// ==========================================

export type CreateRestaurantInput = z.infer<
  typeof createRestaurantSchema
>;

export type UpdateRestaurantInput = z.infer<
  typeof updateRestaurantSchema
>;
