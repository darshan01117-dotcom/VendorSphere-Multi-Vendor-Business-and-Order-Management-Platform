import mongoose from "mongoose";
import { NOTIFICATION_TYPES } from "../constants/domain.js";

export const NOTIFICATION_ENTITY_TYPES = Object.freeze([
  "Order",
  "VendorOrder",
  "Product",
  "VendorProfile",
  "Payment",
  "User",
  "System",
]);

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Target user reference is required."],
    },
    title: {
      type: String,
      required: [true, "Notification title is required."],
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: [true, "Notification message is required."],
      trim: true,
      maxlength: 500,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      default: "system",
    },
    relatedEntityType: {
      type: String,
      enum: NOTIFICATION_ENTITY_TYPES,
      default: "System",
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    relatedOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Preserve Phase 10 links when only relatedOrderId is provided
notificationSchema.pre("validate", function syncLegacyOrderEntity() {
  if (!this.relatedEntityId && this.relatedOrderId) {
    this.relatedEntityId = this.relatedOrderId;
    if (!this.relatedEntityType || this.relatedEntityType === "System") {
      this.relatedEntityType = "Order";
    }
  }
});

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
