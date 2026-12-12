import mongoose from "mongoose";
import { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "../constants/domain.js";

const productSnapshotSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorProfile",
      required: true,
    },
    vendorName: { type: String, trim: true, default: "" },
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

const shippingAddressSnapshotSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: "Home" },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    addressLine: { type: String, required: true, trim: true },
    addressLine2: { type: String, trim: true, default: "" },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, default: "India" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required."],
    },
    orderNumber: {
      type: String,
      required: [true, "Order number is required."],
      unique: true,
      uppercase: true,
      trim: true,
    },
    subOrders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "VendorOrder",
      },
    ],
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    shippingAddress: {
      type: shippingAddressSnapshotSchema,
      required: [true, "Shipping address snapshot is required."],
    },
    productSnapshots: {
      type: [productSnapshotSchema],
      default: [],
    },
    subtotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "subtotalPaise must be an integer." },
    },
    shippingFeePaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "shippingFeePaise must be an integer." },
    },
    discountPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "discountPaise must be an integer." },
    },
    couponCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
    },
    totalAmountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "totalAmountPaise must be an integer." },
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "simulated",
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "Pending",
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Pending",
    },
    stockDeducted: {
      type: Boolean,
      default: true,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: null,
    },
    returnReason: {
      type: String,
      trim: true,
      default: null,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index(
  { customerId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  }
);

export const Order = mongoose.model("Order", orderSchema);
export default Order;
