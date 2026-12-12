import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required."],
    },
    label: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "Home",
    },
    fullName: {
      type: String,
      required: [true, "Recipient name is required."],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required."],
      trim: true,
    },
    addressLine: {
      type: String,
      required: [true, "Address line 1 is required."],
      trim: true,
      minlength: 5,
      maxlength: 200,
    },
    addressLine2: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    city: {
      type: String,
      required: [true, "City is required."],
      trim: true,
    },
    state: {
      type: String,
      required: [true, "State is required."],
      trim: true,
    },
    postalCode: {
      type: String,
      required: [true, "Postal code is required."],
      trim: true,
      match: [/^[0-9]{6}$/, "Postal code must be 6 digits."],
    },
    country: {
      type: String,
      trim: true,
      default: "India",
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

addressSchema.index({ customerId: 1, isDefault: -1, createdAt: -1 });

export const Address = mongoose.model("Address", addressSchema);
export default Address;
