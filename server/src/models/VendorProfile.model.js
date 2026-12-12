import mongoose from "mongoose";
import { VENDOR_APPROVAL_STATUSES } from "../constants/domain.js";
import { toSlug } from "../utils/slug.js";

const verificationDocumentSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      required: [true, "Document type is required."],
      trim: true,
      maxlength: 80,
    },
    fileName: {
      type: String,
      required: [true, "Stored filename is required."],
      trim: true,
    },
    originalName: {
      type: String,
      trim: true,
      default: "",
    },
    fileUrl: {
      type: String,
      required: [true, "Private document route reference is required."],
      trim: true,
    },
    mimeType: {
      type: String,
      trim: true,
      default: "application/pdf",
    },
    sizeBytes: {
      type: Number,
      default: 0,
      min: 0,
    },
    storageProvider: {
      type: String,
      enum: ["local", "cloud_adapter"],
      default: "local",
    },
    storageKey: {
      type: String,
      trim: true,
      default: "",
    },
    checksum: {
      type: String,
      trim: true,
      default: "",
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const applicationHistorySchema = new mongoose.Schema(
  {
    fromStatus: {
      type: String,
      default: null,
    },
    toStatus: {
      type: String,
      enum: VENDOR_APPROVAL_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorRole: {
      type: String,
      enum: ["admin", "vendor", "customer", "system"],
      default: "system",
    },
    remark: {
      type: String,
      trim: true,
      default: "",
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const vendorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owning user reference is required."],
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, "Business name is required."],
      unique: true,
      trim: true,
      minlength: [2, "Business name must be at least 2 characters."],
      maxlength: [100, "Business name cannot exceed 100 characters."],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Business description is required."],
      trim: true,
      minlength: [10, "Description must be at least 10 characters."],
      maxlength: [800, "Description cannot exceed 800 characters."],
    },
    category: {
      type: String,
      required: [true, "Primary category is required."],
      trim: true,
    },
    contactInfo: {
      email: {
        type: String,
        lowercase: true,
        trim: true,
        default: null,
      },
      phone: {
        type: String,
        trim: true,
        default: null,
      },
    },
    businessAddress: {
      addressLine: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      postalCode: { type: String, trim: true, default: "" },
      country: { type: String, trim: true, default: "India" },
    },
    logo: {
      type: String,
      trim: true,
      default: null,
    },
    approvalStatus: {
      type: String,
      enum: {
        values: VENDOR_APPROVAL_STATUSES,
        message: "Invalid vendor approval status.",
      },
      default: "Pending",
    },
    verificationDocuments: {
      type: [verificationDocumentSchema],
      default: [],
    },
    applicationHistory: {
      type: [applicationHistorySchema],
      default: [],
    },
    adminRemarks: {
      type: String,
      trim: true,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    commissionRate: {
      type: Number,
      min: [0, "Commission rate cannot be negative."],
      max: [100, "Commission rate cannot exceed 100%."],
      default: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

vendorProfileSchema.pre("validate", function () {
  if (!this.slug && this.businessName) {
    this.slug = toSlug(this.businessName);
  }
});

vendorProfileSchema.virtual("isApproved").get(function () {
  return this.approvalStatus === "Approved" && this.isActive;
});

vendorProfileSchema.index({ approvalStatus: 1, isActive: 1, createdAt: -1 });
vendorProfileSchema.index({ businessName: "text", description: "text", category: "text" });

export const VendorProfile = mongoose.model("VendorProfile", vendorProfileSchema);
export default VendorProfile;
