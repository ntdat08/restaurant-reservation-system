import { z } from "zod";

export const createTableSchema = z.object({
  restaurant: z
    .string()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid restaurant ID"),

  tableNumber: z
    .string()
    .trim()
    .min(1, "Table number is required")
    .max(20, "Table number is too long"),

  capacity: z
    .number()
    .int("Capacity must be an integer")
    .min(1, "Capacity must be at least 1")
    .max(30, "Capacity cannot exceed 30"),

  location: z
    .string()
    .trim()
    .max(100, "Location is too long")
    .optional(),

  description: z
    .string()
    .trim()
    .max(500, "Description is too long")
    .optional(),

  status: z
    .enum(["available", "maintenance"])
    .optional(),
});

export const updateTableSchema = z
  .object({
    tableNumber: z
      .string()
      .trim()
      .min(1, "Table number is required")
      .max(20, "Table number is too long")
      .optional(),

    capacity: z
      .number()
      .int("Capacity must be an integer")
      .min(1, "Capacity must be at least 1")
      .max(30, "Capacity cannot exceed 30")
      .optional(),

    location: z
      .string()
      .trim()
      .max(100, "Location is too long")
      .optional(),

    description: z
      .string()
      .trim()
      .max(500, "Description is too long")
      .optional(),

    status: z
      .enum(["available", "maintenance"])
      .optional(),

    isActive: z.boolean().optional(),
  })
  .strict();

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;
