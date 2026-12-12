import { z } from "zod";

function normalizeAddressAlias(val) {
  if (!val || typeof val !== "object" || Array.isArray(val)) return val;
  if (val.addressLine1 !== undefined && val.addressLine === undefined) {
    const { addressLine1, ...rest } = val;
    return { ...rest, addressLine: addressLine1 };
  }
  return val;
}

export const addressIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid address ID.").max(64),
  })
  .strict();

const addressObjectSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, "Address label cannot be empty.")
      .max(30, "Address label cannot exceed 30 characters.")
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
      .max(200, "Address line 1 cannot exceed 200 characters."),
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
      .regex(/^[0-9]{6}$/, "Postal code must be exactly 6 digits."),
    country: z
      .string()
      .trim()
      .min(2, "Country is required.")
      .max(60, "Country cannot exceed 60 characters.")
      .default("India"),
    isDefault: z.boolean().default(false),
  })
  .strict();

export const createAddressBodySchema = z.preprocess(
  normalizeAddressAlias,
  addressObjectSchema
);

const partialAddressObjectSchema = addressObjectSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one address field to update.",
  });

export const updateAddressBodySchema = z.preprocess(
  normalizeAddressAlias,
  partialAddressObjectSchema
);
