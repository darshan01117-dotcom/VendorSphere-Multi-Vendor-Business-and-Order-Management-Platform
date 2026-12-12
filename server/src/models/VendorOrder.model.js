import crypto from "node:crypto";
import mongoose from "mongoose";
import { ORDER_STATUSES } from "../constants/domain.js";

const vendorOrderItemSnapshotSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, default: "" },
    unitPricePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "unitPricePaise must be an integer." },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: "quantity must be an integer." },
    },
    lineTotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "lineTotalPaise must be an integer." },
    },
    image: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const fulfilmentAddressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    addressLine: { type: String, trim: true, default: "" },
    addressLine2: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    postalCode: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "India" },
  },
  { _id: false }
);

const trackingInfoSchema = new mongoose.Schema(
  {
    carrier: { type: String, trim: true, default: "" },
    trackingNumber: { type: String, trim: true, default: "" },
    dispatchedAt: { type: Date, default: null },
    notes: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    note: { type: String, trim: true, default: "" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const vendorOrderSchema = new mongoose.Schema(
  {
    vendorOrderNumber: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Parent order reference is required."],
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorProfile",
      required: [true, "Vendor reference is required."],
    },
    vendorName: {
      type: String,
      trim: true,
      default: "",
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required."],
    },
    shippingAddress: {
      type: fulfilmentAddressSnapshotSchema,
      default: null,
    },
    productSnapshots: {
      type: [vendorOrderItemSnapshotSchema],
      default: [],
    },
    subtotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "subtotalPaise must be an integer." },
    },
    commissionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    commissionAmountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "commissionAmountPaise must be an integer." },
    },
    vendorEarningsPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "vendorEarningsPaise must be an integer." },
    },
    fulfilmentStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Pending",
    },
    stockDeducted: {
      type: Boolean,
      default: true,
    },
    stockRestored: {
      type: Boolean,
      default: false,
    },
    trackingInfo: {
      type: trackingInfoSchema,
      default: () => ({}),
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

vendorOrderSchema.pre("validate", function () {
  if (!this.vendorOrderNumber) {
    const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
    this.vendorOrderNumber = `VO-${Date.now().toString().slice(-6)}-${rand}`;
  }
});

vendorOrderSchema.index({ orderId: 1, vendorId: 1 }, { unique: true });
vendorOrderSchema.index({ vendorId: 1, fulfilmentStatus: 1, createdAt: -1 });

export const VendorOrder = mongoose.model("VendorOrder", vendorOrderSchema);
export default VendorOrder;
