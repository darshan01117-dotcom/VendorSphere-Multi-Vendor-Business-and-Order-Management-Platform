import { z } from "zod";

export const vendorApplicationSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters.")
    .max(100, "Business name cannot exceed 100 characters."),
  category: z
    .string()
    .trim()
    .min(2, "Primary business category is required.")
    .max(60, "Category cannot exceed 60 characters."),
  address: z
    .string()
    .trim()
    .min(5, "Business address must be at least 5 characters.")
    .max(200, "Business address cannot exceed 200 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Business description must be at least 10 characters.")
    .max(500, "Business description cannot exceed 500 characters."),
});
