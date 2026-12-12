import mongoose from "mongoose";
import { COUPON_DISCOUNT_TYPES } from "../constants/domain.js";

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Coupon code is required."],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    discountType: {
      type: String,
      enum: COUPON_DISCOUNT_TYPES,
      required: [true, "Discount type is required."],
    },
    discountValue: {
      type: Number,
      required: [true, "Discount value is required."],
      min: [1, "Discount value must be positive."],
      validate: {
        validator: Number.isInteger,
        message: "discountValue must be a whole integer.",
      },
    },
    minimumOrderAmountPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "minimumOrderAmountPaise must be an integer.",
      },
    },
    expiryDate: {
      type: Date,
      required: [true, "Expiry date is required."],
    },
    usageLimit: {
      type: Number,
      default: 100,
      min: 1,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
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

couponSchema.index({ isActive: 1, expiryDate: 1 });

export const Coupon = mongoose.model("Coupon", couponSchema);
export default Coupon;
