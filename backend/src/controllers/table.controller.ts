import { Request, Response } from "express";
import mongoose from "mongoose";

import Table from "../models/Table.js";
import Restaurant from "../models/Restaurant.js";

import {
  createTableSchema,
  updateTableSchema,
} from "../validators/table.validator.js";

// ==========================================
// CREATE TABLE
// POST /api/tables
// ==========================================

export const createTable = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = createTableSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid table data",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const {
      restaurant: restaurantId,
      ...tableData
    } = validation.data;

    const restaurant = await Restaurant.findOne({
      _id: restaurantId,
      isActive: true,
    });

    if (!restaurant) {
      res.status(404).json({
        success: false,
        message: "Restaurant not found or inactive",
      });
      return;
    }

    const table = await Table.create({
      ...tableData,
      restaurant: new mongoose.Types.ObjectId(restaurantId),
    });

    res.status(201).json({
      success: true,
      message: "Table created successfully",
      data: {
        table,
      },
    });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "Table number already exists in this restaurant",
      });
      return;
    }

    console.error("Create table error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// GET ALL TABLES
// GET /api/tables
// ==========================================

export const getTables = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const filter: {
      isActive: boolean;
      restaurant?: string;
    } = {
      isActive: true,
    };

    const { restaurant } = req.query;

    if (restaurant !== undefined) {
      if (
        typeof restaurant !== "string" ||
        !mongoose.Types.ObjectId.isValid(restaurant)
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid restaurant ID",
        });
        return;
      }

      filter.restaurant = restaurant;
    }

    const tables = await Table.find(filter)
      .populate("restaurant", "name address")
      .sort({ createdAt: -1 })
      .select("-__v");

    res.status(200).json({
      success: true,
      message: "Tables retrieved successfully",
      results: tables.length,
      data: {
        tables,
      },
    });
  } catch (error) {
    console.error("Get tables error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// GET TABLE BY ID
// GET /api/tables/:id
// ==========================================

export const getTableById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (
      typeof id !== "string" ||
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
      return;
    }

    const table = await Table.findOne({
      _id: id,
      isActive: true,
    })
      .populate("restaurant", "name address")
      .select("-__v");

    if (!table) {
      res.status(404).json({
        success: false,
        message: "Table not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Table retrieved successfully",
      data: {
        table,
      },
    });
  } catch (error) {
    console.error("Get table by ID error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// UPDATE TABLE
// PATCH /api/tables/:id
// ==========================================

export const updateTable = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (
      typeof id !== "string" ||
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
      return;
    }

    const validation = updateTableSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid table data",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    if (Object.keys(validation.data).length === 0) {
      res.status(400).json({
        success: false,
        message: "At least one field is required",
      });
      return;
    }

    const table = await Table.findOneAndUpdate(
      {
        _id: id,
        isActive: true,
      },
      {
        $set: validation.data,
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("restaurant", "name address")
      .select("-__v");

    if (!table) {
      res.status(404).json({
        success: false,
        message: "Table not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Table updated successfully",
      data: {
        table,
      },
    });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "Table number already exists in this restaurant",
      });
      return;
    }

    console.error("Update table error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// DELETE TABLE (SOFT DELETE)
// DELETE /api/tables/:id
// ==========================================

export const deleteTable = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (
      typeof id !== "string" ||
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
      return;
    }

    const table = await Table.findOneAndUpdate(
      {
        _id: id,
        isActive: true,
      },
      {
        $set: {
          isActive: false,
        },
      },
      {
        new: true,
      }
    );

    if (!table) {
      res.status(404).json({
        success: false,
        message: "Table not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Table deleted successfully",
    });
  } catch (error) {
    console.error("Delete table error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
