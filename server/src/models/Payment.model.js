import mongoose from "mongoose";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "../constants/domain.js";

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Parent order reference is required."],
      unique: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required."],
      index: true,
    },
    amountPaise: {
      type: Number,
      required: [true, "Payment amount in paise is required."],
      min: [0, "Payment amount cannot be negative."],
      validate: {
        validator: Number.isInteger,
        message: "amountPaise must be a whole integer.",
      },
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "Pending",
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "simulated",
    },
    providerType: {
      type: String,
      enum: ["academic_simulator", "cod_simulator"],
      default: "academic_simulator",
    },
    transactionReference: {
      type: String,
      required: [true, "Transaction reference is required."],
      unique: true,
      trim: true,
    },
    isSimulated: {
      type: Boolean,
      default: true,
      immutable: true,
    },
    failureReason: {
      type: String,
      trim: true,
      default: null,
    },
    paymentDetailsSummary: {
      channelLabel: { type: String, trim: true, default: "Simulated Checkout" },
      referenceHint: { type: String, trim: true, default: "Academic Demo Gateway" },
    },
    paidAt: {
      type: Date,
      default: null,
    },
    failedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ customerId: 1, createdAt: -1 });

export const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
