import { z } from "zod";

export const reviewFormSchema = z.object({
  rating: z.coerce
    .number({ invalid_type_error: "Select a rating between 1 and 5." })
    .int("Rating must be a whole star value.")
    .min(1, "Select at least 1 star.")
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
});
