import { z } from "zod";

export const addressSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Address label is required.")
    .max(30, "Label cannot exceed 30 characters.")
    .default("Home"),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(80, "Full name cannot exceed 80 characters."),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{10,15}$/, "Enter a valid 10–15 digit phone number."),
  addressLine: z
    .string()
    .trim()
    .min(5, "Address line 1 must be at least 5 characters.")
    .max(200, "Address cannot exceed 200 characters."),
  addressLine2: z
    .string()
    .trim()
    .max(200, "Address line 2 cannot exceed 200 characters.")
    .optional(),
  city: z
    .string()
    .trim()
    .min(2, "City is required.")
    .max(60, "City cannot exceed 60 characters."),
  state: z
    .string()
    .trim()
    .min(2, "State is required.")
    .max(60, "State cannot exceed 60 characters."),
  postalCode: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, "Enter a valid 6-digit postal code."),
  country: z
    .string()
    .trim()
    .min(2, "Country is required.")
    .max(60, "Country cannot exceed 60 characters.")
    .default("India"),
  isDefault: z.boolean().default(false),
});
