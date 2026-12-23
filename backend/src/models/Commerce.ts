import mongoose, { Schema } from "mongoose";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "../lib/rules.js";
const ref = (model: string) => ({
  type: Schema.Types.ObjectId,
  ref: model,
  required: true,
});
const money = {
  type: Number,
  required: true,
  min: 0,
  max: 1000000000,
  validate: Number.isSafeInteger,
};
const options = { timestamps: true } as const;
const menuSchema = new Schema(
  {
    restaurant: ref("Restaurant"),
    name: { type: String, required: true, maxlength: 150 },
    description: { type: String, default: "", maxlength: 1000 },
    image: { type: String, default: "" },
    category: { type: String, required: true, maxlength: 100 },
    price: money,
    isAvailable: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  options,
);
menuSchema.index({ restaurant: 1, category: 1, isActive: 1 });
export const Menu = mongoose.model("Menu", menuSchema);
const itemSchema = new Schema(
  {
    menu: ref("Menu"),
    name: { type: String, required: true },
    unitPrice: money,
    quantity: { type: Number, required: true, min: 1, max: 50 },
    note: { type: String, default: "", maxlength: 300 },
  },
  { _id: false },
);
const orderSchema = new Schema(
  {
    reservation: { ...ref("Reservation"), unique: true },
    customer: ref("User"),
    restaurant: ref("Restaurant"),
    items: { type: [itemSchema], required: true },
    total: money,
    status: { type: String, enum: ORDER_STATUSES, default: "pending" },
  },
  options,
);
orderSchema.index({ customer: 1, createdAt: -1 });
export const Order = mongoose.model("Order", orderSchema);
const invoiceSchema = new Schema(
  {
    reservation: { ...ref("Reservation"), unique: true },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    customer: ref("User"),
    restaurant: ref("Restaurant"),
    bookingFee: money,
    orderTotal: money,
    total: money,
    amountDue: money,
    balanceDue: money,
    mode: { type: String, enum: ["full", "deposit"], required: true },
    currency: { type: String, default: "VND" },
    status: { type: String, enum: PAYMENT_STATUSES, default: "unpaid" },
    voided: { type: Boolean, default: false },
    currentPayment: { type: Schema.Types.ObjectId, ref: "Payment" },
    refundStatus: {
      type: String,
      enum: ["none", "requested", "processing", "refunded", "review"],
      default: "none",
    },
  },
  options,
);
invoiceSchema.index({ customer: 1, createdAt: -1 });
export const Invoice = mongoose.model("Invoice", invoiceSchema);
const paymentSchema = new Schema(
  {
    invoice: ref("Invoice"),
    reservation: ref("Reservation"),
    customer: ref("User"),
    amount: money,
    method: { type: String, default: "vnpay" },
    currency: { type: String, default: "VND" },
    status: { type: String, enum: PAYMENT_STATUSES, default: "processing" },
    gatewayCreateDate: String,
    transactionNo: String,
    paidAt: Date,
    gatewayPayDate: String,
    gatewayCode: String,
    lastQueryAt: Date,
    checkoutUrl: String,
    // Optional navigation preference; old attempts stay compatible.
    returnToWeb: { type: Boolean, default: false },
    expiresAt: Date,
    refundRequestId: String,
    refundTransactionNo: String,
    refundedAt: Date,
  },
  options,
);
paymentSchema.index(
  { transactionNo: 1 },
  {
    unique: true,
    partialFilterExpression: { transactionNo: { $type: "string" } },
  },
);
paymentSchema.index(
  { invoice: 1 },
  { unique: true, partialFilterExpression: { status: "processing" } },
);
paymentSchema.index({ customer: 1, createdAt: -1 });
export const Payment = mongoose.model("Payment", paymentSchema);
const reviewSchema = new Schema(
  {
    reservation: { ...ref("Reservation"), unique: true },
    restaurant: ref("Restaurant"),
    customer: ref("User"),
    stars: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
      validate: Number.isInteger,
    },
    comment: { type: String, maxlength: 1000, default: "" },
    visible: { type: Boolean, default: true },
  },
  options,
);
reviewSchema.index({ restaurant: 1, visible: 1, createdAt: -1 });
export const Review = mongoose.model("Review", reviewSchema);
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    role: { type: String, enum: ["staff", "admin"] },
    type: { type: String, required: true },
    message: { type: String, required: true },
    reservation: { type: Schema.Types.ObjectId, ref: "Reservation" },
    readBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  options,
);
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ role: 1, createdAt: -1 });
export const Notification = mongoose.model("Notification", notificationSchema);
