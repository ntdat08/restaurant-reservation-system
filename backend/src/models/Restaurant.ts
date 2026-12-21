import mongoose, { Schema } from "mongoose";

// ==========================================
// RESTAURANT INTERFACE
// ==========================================

export interface IRestaurant {
  name: string;
  description?: string;
  address: string;
  phone: string;
  email?: string;
  images: string[];
  openingTime: string;
  closingTime: string;
  isActive: boolean;
  createdBy: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

// ==========================================
// RESTAURANT SCHEMA
// ==========================================

const restaurantSchema = new Schema<IRestaurant>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
    },

    images: {
      type: [String],
      default: [],
    },

    openingTime: {
      type: String,
      required: true,
      default: "08:00",
    },

    closingTime: {
      type: String,
      required: true,
      default: "22:00",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// EXPORT MODEL
// ==========================================

const Restaurant = mongoose.model<IRestaurant>(
  "Restaurant",
  restaurantSchema
);

export default Restaurant;
