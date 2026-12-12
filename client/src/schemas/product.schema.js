import { z } from "zod";

export const productFormSchema = z
  .object({
    productName: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters.")
      .max(120, "Product name cannot exceed 120 characters."),
    categoryId: z
      .string()
      .trim()
      .min(2, "Please select a category."),
    sku: z
      .string()
      .trim()
      .max(40, "SKU cannot exceed 40 characters.")
      .refine(
        (val) => !val || /^[A-Za-z0-9-_]{2,40}$/.test(val),
        "SKU must be 2–40 alphanumeric, hyphen, or underscore characters."
      )
      .optional(),
    shortDescription: z
      .string()
      .trim()
      .max(240, "Short description cannot exceed 240 characters.")
      .optional(),
    priceRupees: z.coerce
      .number({ invalid_type_error: "Enter a valid price in INR." })
      .min(1, "Minimum price is ₹1.")
      .max(5000000, "Price exceeds maximum threshold."),
    compareAtPriceRupees: z
      .union([z.literal(""), z.coerce.number().min(1, "Compare-at price must be at least ₹1.")])
      .optional(),
    stock: z.coerce
      .number({ invalid_type_error: "Enter stock as a whole number." })
      .int("Stock must be a whole number.")
      .min(0, "Stock cannot be negative.")
      .max(100000, "Stock quantity is too large."),
    lowStockThreshold: z.coerce
      .number({ invalid_type_error: "Enter threshold as a whole number." })
      .int("Threshold must be a whole number.")
      .min(0, "Threshold cannot be negative.")
      .max(1000, "Threshold cannot exceed 1000.")
      .default(5),
    productStatus: z.enum(["Active", "Draft", "Archived"]).default("Active"),
    description: z
      .string()
      .trim()
      .min(10, "Product description must be at least 10 characters.")
      .max(3000, "Product description cannot exceed 3000 characters."),
  })
  .superRefine((data, ctx) => {
    if (
      data.compareAtPriceRupees !== "" &&
      data.compareAtPriceRupees !== undefined &&
      Number(data.compareAtPriceRupees) < Number(data.priceRupees)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compareAtPriceRupees"],
        message: "Compare-at price must be greater than or equal to selling price.",
      });
    }
  });

export const stockUpdateSchema = z.object({
  stock: z.coerce
    .number({ invalid_type_error: "Enter stock as a whole number." })
    .int("Stock must be a whole number.")
    .min(0, "Stock cannot be negative.")
    .max(100000, "Stock quantity is too large."),
  lowStockThreshold: z.coerce
    .number({ invalid_type_error: "Enter threshold as a whole number." })
    .int("Threshold must be a whole number.")
    .min(0, "Threshold cannot be negative.")
    .max(1000, "Threshold cannot exceed 1000."),
  reason: z.string().trim().max(200, "Reason cannot exceed 200 characters.").optional(),
});

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(60, "Category name cannot exceed 60 characters."),
  description: z
    .string()
    .trim()
    .max(400, "Description cannot exceed 400 characters.")
    .optional(),
  image: z.string().trim().max(300, "Image URL is too long.").optional(),
  isActive: z.boolean().default(true),
});
