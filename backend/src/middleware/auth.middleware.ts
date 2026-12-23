import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";

// Mở rộng Request để lưu thông tin người dùng đã xác thực
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: "customer" | "staff" | "admin";
      };
    }
  }
}

// Xác thực JWT
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    // Kiểm tra Authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not defined");
    }

    // Giải mã và xác thực token
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !mongoose.isValidObjectId(decoded.sub)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    // Kiểm tra tài khoản trong database
    const user = await User.findById(decoded.sub).select("+tokenVersion");

    if (!user || !user.isActive || decoded.version !== (user.tokenVersion ?? 0)) {
      res.status(401).json({
        success: false,
        message: "User not found or account inactive",
      });
      return;
    }

    // Gắn thông tin người dùng vào request
    req.user = {
      id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: "Authentication token has expired",
      });
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    console.error("Authentication error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

import type { UserRole } from "../models/User.js";

// ==========================================
// AUTHORIZE USER BY ROLE
// ==========================================

export const authorize = (...allowedRoles: UserRole[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    // Kiểm tra người dùng đã xác thực chưa
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    // Kiểm tra vai trò người dùng
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
      });
      return;
    }

    next();
  };
};
