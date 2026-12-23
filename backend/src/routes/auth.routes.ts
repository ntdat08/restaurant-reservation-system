import { Router, type RequestHandler } from "express";
import { register, login, getMe } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import User from "../models/User.js";
import { z } from "zod";
import { ok, ApiError } from "../lib/http.js";
const router = Router();
const attempts = new Map<string, { count: number; expires: number }>();
const throttle: RequestHandler = (req, _res, next) => {
  const now = Date.now();
  for (const [k, v] of attempts) if (v.expires <= now) attempts.delete(k);
  const key = req.ip ?? "unknown",
    value = attempts.get(key) ?? { count: 0, expires: now + 60000 };
  if (++value.count > 12) {
    next(new ApiError(429, "Too many authentication requests"));
    return;
  }
  attempts.set(key, value);
  next();
};
router.post("/register", throttle, register);
router.post("/login", throttle, login);
router.get("/me", authenticate, getMe);
router.patch("/me", authenticate, async (req, res) => {
  const data = z
    .object({
      fullName: z.string().trim().min(2).max(100).optional(),
      phone: z.string().trim().max(20).optional(),
    })
    .strict()
    .parse(req.body);
  if (!Object.keys(data).length) throw new ApiError(400, "No fields to update");
  const user = await User.findByIdAndUpdate(
    req.user!.id,
    { $set: data },
    { new: true },
  );
  if (!user) throw new ApiError(404, "User not found");
  ok(res, {
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
    },
  });
});
// All existing sessions for this account are revoked.
router.post("/logout", authenticate, async (req, res) => {
  await User.updateOne({ _id: req.user!.id }, { $inc: { tokenVersion: 1 } });
  ok(res, { loggedOut: true });
});
export default router;
