import { z } from "zod";
import {
  PRODUCT_APPROVAL_STATUSES,
  PRODUCT_LIFECYCLE_STATUSES,
} from "../constants/domain.js";

export const productIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid product ID.").max(64),
  })
  .strict();

export const productImageParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid product ID.").max(64),
    imageId: z.string().trim().min(2, "Invalid image ID.").max(64),
  })
  .strict();

export const productSlugParamSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2, "Invalid product slug.")
      .max(140)
      .regex(/^[a-z0-9-]+$/, "Product slug must contain lowercase letters, numbers, or hyphens."),
  })
  .strict();

export const productQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    vendorSearch: z.string().trim().max(100).optional(),
    category: z.string().trim().max(60).optional(),
    vendorId: z.string().trim().max(64).optional(),
    minPrice: z.coerce.number().int().min(0).optional(),
    maxPrice: z.coerce.number().int().min(0).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    inStock: z.enum(["true", "false"]).optional(),
    featured: z.enum(["true", "false"]).optional(),
    sort: z
      .enum(["newest", "price_asc", "price_desc", "popularity", "rating_desc"])
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export const vendorProductQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    category: z.string().trim().max(60).optional(),
    approvalStatus: z.enum(["all", ...PRODUCT_APPROVAL_STATUSES]).optional(),
    productStatus: z.enum(["all", ...PRODUCT_LIFECYCLE_STATUSES]).optional(),
    stockState: z.enum(["all", "in_stock", "low_stock", "out_of_stock"]).optional(),
    sort: z.enum(["newest", "oldest", "price_asc", "price_desc", "stock_asc"]).default("newest"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export const adminProductQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    vendorId: z.string().trim().max(64).optional(),
    category: z.string().trim().max(64).optional(),
    approvalStatus: z.enum(["all", ...PRODUCT_APPROVAL_STATUSES]).optional(),
    productStatus: z.enum(["all", ...PRODUCT_LIFECYCLE_STATUSES]).optional(),
    stockState: z.enum(["all", "in_stock", "low_stock", "out_of_stock"]).optional(),
    featured: z.enum(["all", "true", "false"]).optional(),
    sort: z.enum(["newest", "oldest", "price_asc", "price_desc", "stock_asc"]).default("newest"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

const specificationItemSchema = z
  .object({
    label: z.string().trim().min(1, "Spec label is required.").max(60),
    value: z.string().trim().min(1, "Spec value is required.").max(160),
  })
  .strict();

const productBaseFields = {
  productName: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters.")
    .max(120, "Product name cannot exceed 120 characters."),
  categoryId: z.string().trim().min(2, "Category ID is required.").max(64),
  sku: z
    .string()
    .trim()
    .min(2, "SKU must be at least 2 characters.")
    .max(40, "SKU cannot exceed 40 characters.")
    .regex(/^[A-Za-z0-9-_]+$/, "SKU may contain letters, numbers, hyphens, or underscores.")
    .optional(),
  shortDescription: z
    .string()
    .trim()
    .max(240, "Short description cannot exceed 240 characters.")
    .optional(),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(3000, "Description cannot exceed 3000 characters."),
  pricePaise: z
    .number({ invalid_type_error: "Price (in paise) must be an integer." })
    .int("Price must be represented in whole paise.")
    .min(100, "Price must be at least 100 paise (₹1)."),
  compareAtPricePaise: z
    .number({ invalid_type_error: "Compare-at price must be an integer in paise." })
    .int("Compare-at price must be represented in whole paise.")
    .min(100, "Compare-at price must be at least 100 paise (₹1).")
    .nullable()
    .optional(),
  stock: z
    .number({ invalid_type_error: "Stock must be a whole number." })
    .int("Stock must be a whole number.")
    .min(0, "Stock cannot be negative."),
  lowStockThreshold: z
    .number({ invalid_type_error: "Low-stock threshold must be a whole number." })
    .int("Low-stock threshold must be a whole number.")
    .min(0, "Low-stock threshold cannot be negative.")
    .max(1000, "Low-stock threshold cannot exceed 1000.")
    .optional(),
  images: z.array(z.string().trim().min(1)).max(5).optional(),
  specifications: z.array(specificationItemSchema).max(12).optional(),
  productStatus: z.enum(PRODUCT_LIFECYCLE_STATUSES).optional(),
};

export const createProductBodySchema = z
  .object(productBaseFields)
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.compareAtPricePaise !== null &&
      data.compareAtPricePaise !== undefined &&
      data.compareAtPricePaise < data.pricePaise
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compareAtPricePaise"],
        message: "Compare-at price must be greater than or equal to the selling price.",
      });
    }
  });

export const updateProductBodySchema = z
  .object({
    ...productBaseFields,
    resubmit: z.boolean().optional(),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one product field to update.",
  });

export const updateProductStockBodySchema = z
  .object({
    stock: z
      .number({ invalid_type_error: "Stock must be a whole number." })
      .int("Stock must be a whole number.")
      .min(0, "Stock cannot be negative."),
    lowStockThreshold: z
      .number({ invalid_type_error: "Low-stock threshold must be a whole number." })
      .int("Low-stock threshold must be a whole number.")
      .min(0, "Low-stock threshold cannot be negative.")
      .max(1000)
      .optional(),
    reason: z.string().trim().max(200).optional(),
  })
  .strict();

export const adminProductModerationBodySchema = z
  .object({
    approvalStatus: z.enum(PRODUCT_APPROVAL_STATUSES).optional(),
    rejectionReason: z.string().trim().max(500).optional(),
    productStatus: z.enum(PRODUCT_LIFECYCLE_STATUSES).optional(),
    isFeatured: z.boolean().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.approvalStatus === undefined &&
      data.productStatus === undefined &&
      data.isFeatured === undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide approvalStatus, productStatus, or isFeatured to update.",
      });
    }

    if (
      (data.approvalStatus === "Rejected" || data.approvalStatus === "Suspended") &&
      (!data.rejectionReason || data.rejectionReason.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message: `A clear reason (at least 5 characters) is required when marking a product as ${data.approvalStatus}.`,
      });
    }
  });
