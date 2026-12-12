import mongoose from "mongoose";
import {
  PRODUCT_APPROVAL_STATUSES,
  PRODUCT_LIFECYCLE_STATUSES,
} from "../constants/domain.js";
import { toSlug } from "../utils/slug.js";

const productMediaItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    originalName: { type: String, trim: true, default: "" },
    storageKey: { type: String, trim: true, default: null },
    mimeType: { type: String, trim: true, default: null },
    sizeBytes: { type: Number, default: 0, min: 0 },
    storageProvider: {
      type: String,
      enum: ["local", "static", "external", "cloud_adapter"],
      default: "static",
    },
    isPrimary: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const productSpecificationSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    value: { type: String, required: true, trim: true, maxlength: 160 },
  },
  { _id: false }
);

const inventoryHistorySchema = new mongoose.Schema(
  {
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    delta: { type: Number, required: true },
    reason: { type: String, trim: true, default: "Stock update" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const moderationHistorySchema = new mongoose.Schema(
  {
    fromStatus: { type: String, default: null },
    toStatus: { type: String, enum: PRODUCT_APPROVAL_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    remark: { type: String, trim: true, default: "" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorProfile",
      required: [true, "Vendor reference is required."],
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category reference is required."],
    },
    productName: {
      type: String,
      required: [true, "Product name is required."],
      trim: true,
      minlength: [2, "Product name must be at least 2 characters."],
      maxlength: [120, "Product name cannot exceed 120 characters."],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      required: [true, "SKU is required."],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [40, "SKU cannot exceed 40 characters."],
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: [240, "Short description cannot exceed 240 characters."],
      default: "",
    },
    description: {
      type: String,
      required: [true, "Product description is required."],
      trim: true,
      minlength: [10, "Description must be at least 10 characters."],
      maxlength: [3000, "Description cannot exceed 3000 characters."],
    },
    pricePaise: {
      type: Number,
      required: [true, "Price in paise is required."],
      min: [100, "Price must be at least 100 paise."],
      validate: {
        validator: Number.isInteger,
        message: "pricePaise must be stored safely as a whole integer.",
      },
    },
    compareAtPricePaise: {
      type: Number,
      default: null,
      min: [100, "Compare-at price must be at least 100 paise."],
      validate: {
        validator: (val) => val === null || val === undefined || Number.isInteger(val),
        message: "compareAtPricePaise must be an integer or null.",
      },
    },
    stock: {
      type: Number,
      required: [true, "Stock quantity is required."],
      min: [0, "Stock cannot be negative."],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "stock must be a whole integer.",
      },
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: [0, "Low stock threshold cannot be negative."],
      validate: {
        validator: Number.isInteger,
        message: "lowStockThreshold must be a whole integer.",
      },
    },
    salesCount: {
      type: Number,
      min: [0, "Sales count cannot be negative."],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "salesCount must be a whole integer.",
      },
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 5,
        message: "A product can have at most 5 images.",
      },
    },
    primaryImage: {
      type: String,
      trim: true,
      default: null,
    },
    mediaGallery: {
      type: [productMediaItemSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 5,
        message: "Media gallery cannot exceed 5 images.",
      },
    },
    specifications: {
      type: [productSpecificationSchema],
      default: [],
    },
    productStatus: {
      type: String,
      enum: PRODUCT_LIFECYCLE_STATUSES,
      default: "Active",
    },
    approvalStatus: {
      type: String,
      enum: {
        values: PRODUCT_APPROVAL_STATUSES,
        message: "Approval status must be Pending, Approved, Rejected, or Suspended.",
      },
      default: "Pending",
    },
    rejectionReason: {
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
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    averageRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    reviewCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    inventoryHistory: {
      type: [inventoryHistorySchema],
      default: [],
    },
    moderationHistory: {
      type: [moderationHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.pre("validate", function () {
  if (!this.slug && this.productName) {
    this.slug = toSlug(this.productName);
  }
  if (!this.sku && this.slug) {
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    this.sku = `VS-${this.slug.slice(0, 8).toUpperCase().replace(/[^A-Z0-9]/g, "")}-${suffix}`;
  }

  // Keep mediaGallery, images[], and primaryImage synchronized consistently
  if (Array.isArray(this.mediaGallery) && this.mediaGallery.length > 0) {
    const primaryItem =
      this.mediaGallery.find((item) => item.isPrimary) || this.mediaGallery[0];
    this.mediaGallery.forEach((item) => {
      item.isPrimary = String(item._id) === String(primaryItem._id);
    });
    const ordered = [
      primaryItem.url,
      ...this.mediaGallery
        .filter((item) => String(item._id) !== String(primaryItem._id))
        .map((item) => item.url),
    ];
    this.images = ordered.slice(0, 5);
    this.primaryImage = ordered[0] || null;
  } else if (Array.isArray(this.images) && this.images.length > 0) {
    this.primaryImage = this.images[0];
    this.mediaGallery = this.images.map((url, idx) => ({
      url,
      storageProvider: url.startsWith("/uploads/")
        ? "local"
        : url.startsWith("/images/")
        ? "static"
        : "external",
      isPrimary: idx === 0,
    }));
  } else {
    this.primaryImage = null;
  }

  if (!this.shortDescription && this.description) {
    this.shortDescription = this.description.slice(0, 140);
  }

  this.isActive = this.productStatus === "Active";
});

productSchema.virtual("priceRupees").get(function () {
  return typeof this.pricePaise === "number"
    ? Number((this.pricePaise / 100).toFixed(2))
    : 0;
});

productSchema.virtual("stockState").get(function () {
  if (this.stock <= 0) return "Out of Stock";
  if (this.stock <= (this.lowStockThreshold ?? 5)) return "Low Stock";
  return "In Stock";
});

productSchema.index({ vendorId: 1, isActive: 1, approvalStatus: 1, productStatus: 1 });
productSchema.index({ categoryId: 1, pricePaise: 1, averageRating: -1 });
productSchema.index({ isFeatured: -1, salesCount: -1, createdAt: -1 });
productSchema.index({ productName: "text", shortDescription: "text", description: "text", sku: "text" });

export const Product = mongoose.model("Product", productSchema);
export default Product;
