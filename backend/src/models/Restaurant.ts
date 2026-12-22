import mongoose, { Schema } from "mongoose";

// ==========================================
// RESTAURANT INTERFACE
// ==========================================

export interface IRestaurant {
  name: string;
  category?: string;
  price?: number;
  bookingVersion: number;
  bookingFee: number;
  depositAmount: number;
  paymentMode: "deposit" | "full";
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
    category: { type: String, trim: true, default: "Khác", maxlength: 100 },
    price: { type: Number, min: 0, default: 0 },
    bookingVersion: { type: Number, default: 0, select: false },
    bookingFee: { type: Number, min: 10000, default: 50000 },
    depositAmount: { type: Number, min: 10000, default: 50000 },
    paymentMode: { type: String, enum: ["deposit", "full"], default: "deposit" },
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
