import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required."],
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorProfile",
      required: [true, "Vendor reference is required."],
    },
    quantity: {
      type: Number,
      required: [true, "Item quantity is required."],
      min: [1, "Quantity must be at least 1."],
      max: [100, "Quantity cannot exceed 100 per item."],
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole integer.",
      },
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required."],
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

cartSchema.methods.getTotalUnits = function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
};

export const Cart = mongoose.model("Cart", cartSchema);
export default Cart;
