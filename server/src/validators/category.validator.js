import { z } from "zod";

export const categoryIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid category ID.").max(64),
  })
  .strict();

export const categorySlugParamSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2, "Invalid category slug.")
      .max(80)
      .regex(/^[a-z0-9-]+$/, "Category slug must contain lowercase letters, numbers, or hyphens."),
  })
  .strict();

export const categoryQuerySchema = z
  .object({
    search: z.string().trim().max(60).optional(),
    isActive: z.enum(["true", "false"]).optional(),
    sort: z.enum(["name_asc", "name_desc", "newest", "products_desc"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export const createCategoryBodySchema = z
  .object({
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
    image: z.string().trim().max(300).optional(),
    isActive: z.boolean().default(true),
  })
  .strict();

export const updateCategoryBodySchema = createCategoryBodySchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one category field to update.",
  });
