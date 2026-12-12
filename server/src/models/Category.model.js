import mongoose from "mongoose";
import { toSlug } from "../utils/slug.js";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required."],
      unique: true,
      trim: true,
      minlength: [2, "Category name must be at least 2 characters."],
      maxlength: [60, "Category name cannot exceed 60 characters."],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [400, "Description cannot exceed 400 characters."],
      default: "",
    },
    image: {
      type: String,
      trim: true,
      default: null,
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

categorySchema.pre("validate", function () {
  if (!this.slug && this.name) {
    this.slug = toSlug(this.name);
  }
});

categorySchema.index({ isActive: 1, name: 1 });

export const Category = mongoose.model("Category", categorySchema);
export default Category;
