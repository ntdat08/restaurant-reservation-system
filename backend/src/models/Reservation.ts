import mongoose, { Schema } from "mongoose";

export type ReservationStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed";

export interface IReservation {
  version: number;
  checkedInAt?: Date;
  checkedInBy?: mongoose.Types.ObjectId;
  statusReason?: string;
  bookingFee?: number;
  depositAmount?: number;
  paymentMode?: "deposit" | "full";
  restaurant: mongoose.Types.ObjectId;
  table: mongoose.Types.ObjectId;
  customer: mongoose.Types.ObjectId;
  startAt: Date;
  endAt: Date;
  guestCount: number;
  note?: string;
  status: ReservationStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

const reservationSchema = new Schema<IReservation>(
  {
    version: { type: Number, default: 0, select: false },
    checkedInAt: Date,
    checkedInBy: { type: Schema.Types.ObjectId, ref: "User" },
    statusReason: { type: String, maxlength: 300 },
    bookingFee: Number,
    depositAmount: Number,
    paymentMode: { type: String, enum: ["deposit", "full"] },
    restaurant: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    table: {
      type: Schema.Types.ObjectId,
      ref: "Table",
      required: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    guestCount: {
      type: Number,
      required: true,
      min: 1,
      max: 30,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "rejected",
        "cancelled",
        "completed",
      ],
      default: "pending",
    },
  },
  { timestamps: true }
);

// Index hỗ trợ tìm kiếm lịch đặt bàn theo bàn và thời gian.
reservationSchema.index({
  table: 1,
  startAt: 1,
  endAt: 1,
  status: 1,
});

// Index hỗ trợ truy vấn lịch đặt của khách hàng.
reservationSchema.index({
  customer: 1,
  startAt: -1,
});

const Reservation = mongoose.model<IReservation>(
  "Reservation",
  reservationSchema
);

export default Reservation;
