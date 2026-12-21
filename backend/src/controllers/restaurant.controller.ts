import { Request, Response } from "express";

import Restaurant from "../models/Restaurant.js";
import {
  createRestaurantSchema,
  updateRestaurantSchema,
} from "../validators/restaurant.validator.js";

// ==========================================
// CREATE RESTAURANT
// POST /api/restaurants
// ==========================================

export const createRestaurant = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = createRestaurantSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid restaurant data",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const restaurant = await Restaurant.create({
      ...validation.data,
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: "Restaurant created successfully",
      data: {
        restaurant,
      },
    });
  } catch (error) {
    console.error("Create restaurant error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// GET ALL RESTAURANTS
// GET /api/restaurants
// ==========================================

export const getRestaurants = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const restaurants = await Restaurant.find({
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .select("-__v");

    res.status(200).json({
      success: true,
      message: "Restaurants retrieved successfully",
      results: restaurants.length,
      data: {
        restaurants,
      },
    });
  } catch (error) {
    console.error("Get restaurants error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// GET RESTAURANT BY ID
// GET /api/restaurants/:id
// ==========================================

export const getRestaurantById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid restaurant ID",
      });
      return;
    }

    const restaurant = await Restaurant.findOne({
      _id: id,
      isActive: true,
    }).select("-__v");

    if (!restaurant) {
      res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Restaurant retrieved successfully",
      data: {
        restaurant,
      },
    });
  } catch (error) {
    console.error("Get restaurant by ID error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// UPDATE RESTAURANT
// PATCH /api/restaurants/:id
// ==========================================

export const updateRestaurant = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid restaurant ID",
      });
      return;
    }

    const validation = updateRestaurantSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid restaurant data",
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

    const restaurant = await Restaurant.findOneAndUpdate(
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
    ).select("-__v");

    if (!restaurant) {
      res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Restaurant updated successfully",
      data: {
        restaurant,
      },
    });
  } catch (error) {
    console.error("Update restaurant error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// DELETE RESTAURANT
// DELETE /api/restaurants/:id
// ==========================================

export const deleteRestaurant = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid restaurant ID",
      });
      return;
    }

    const restaurant = await Restaurant.findOneAndUpdate(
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

    if (!restaurant) {
      res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Restaurant deleted successfully",
    });
  } catch (error) {
    console.error("Delete restaurant error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
