import { z } from "zod";

export const reviewIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid review ID.").max(64),
  })
  .strict();

export const reviewQuerySchema = z
  .object({
    sort: z.enum(["newest", "rating_desc", "rating_asc"]).default("newest"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(30).default(10),
  })
  .strict();

export const createReviewBodySchema = z
  .object({
    productId: z.string().trim().min(2, "Product ID is required.").max(64),
    rating: z
      .number({ invalid_type_error: "Rating must be a whole number from 1 to 5." })
      .int("Rating must be an integer between 1 and 5.")
      .min(1, "Minimum rating is 1 star.")
      .max(5, "Maximum rating is 5 stars."),
    title: z
      .string()
      .trim()
      .max(100, "Review title cannot exceed 100 characters.")
      .optional(),
    comment: z
      .string()
      .trim()
      .min(5, "Review comment must be at least 5 characters.")
      .max(1000, "Review comment cannot exceed 1000 characters."),
  })
  .strict();

export const updateReviewBodySchema = z
  .object({
    rating: z
      .number({ invalid_type_error: "Rating must be a whole number from 1 to 5." })
      .int("Rating must be an integer between 1 and 5.")
      .min(1, "Minimum rating is 1 star.")
      .max(5, "Maximum rating is 5 stars.")
      .optional(),
    title: z
      .string()
      .trim()
      .max(100, "Review title cannot exceed 100 characters.")
      .optional(),
    comment: z
      .string()
      .trim()
      .min(5, "Review comment must be at least 5 characters.")
      .max(1000, "Review comment cannot exceed 1000 characters.")
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide rating, title, or comment to update.",
  });
