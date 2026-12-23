import type { ErrorRequestHandler, Response } from "express";
import mongoose, { type ClientSession } from "mongoose";
import { z } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const fail = (status: number, message: string): never => {
  throw new ApiError(status, message);
};
export const idSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid ID");
export const iso = z.string().datetime({ offset: true });
export const text = (max = 200) => z.string().trim().min(1).max(max);
export const searchRegex = (value: string) =>
  new RegExp(value.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&"), "i");
export const paging = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
export function ok(res: Response, data: object, status = 200) {
  res.status(status).json({ success: true, data });
}
export async function tx<T>(
  work: (session: ClientSession) => Promise<T>,
): Promise<T> {
  return mongoose.connection.transaction(work);
}
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    res.status(err.status).json({ success: false, message: err.message });
    return;
  }
  if (err instanceof z.ZodError) {
    res
      .status(400)
      .json({
        success: false,
        message: "Validation failed",
        errors: err.flatten().fieldErrors,
      });
    return;
  }
  if (
    err instanceof mongoose.Error.ValidationError ||
    err instanceof mongoose.Error.CastError
  ) {
    res.status(400).json({ success: false, message: "Invalid data" });
    return;
  }
  if (err?.code === 11000) {
    res.status(409).json({ success: false, message: "Duplicate resource" });
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ success: false, message: "Invalid JSON" });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ success: false, message: "Request too large" });
    return;
  }
  console.error("API error", err?.name, err?.code);
  res.status(500).json({ success: false, message: "Internal server error" });
};
