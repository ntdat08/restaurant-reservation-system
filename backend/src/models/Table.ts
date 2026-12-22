import mongoose, { Schema } from "mongoose";

export type TableStatus = "available" | "maintenance";

export interface ITable {
  bookingVersion: number;
  restaurant: mongoose.Types.ObjectId;
  tableNumber: string;
  capacity: number;
  location?: string;
  description?: string;
  status: TableStatus;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const tableSchema = new Schema<ITable>(
  {
    bookingVersion: { type: Number, default: 0, select: false },
    restaurant: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },

    tableNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 30,
    },

    location: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    status: {
      type: String,
      enum: ["available", "maintenance"],
      default: "available",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// A restaurant cannot have duplicate active table numbers.
tableSchema.index(
  { restaurant: 1, tableNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isActive: true,
    },
  }
);

const Table = mongoose.model<ITable>("Table", tableSchema);

export default Table;
