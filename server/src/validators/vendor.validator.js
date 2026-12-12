import { z } from "zod";

export const vendorIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid vendor ID.").max(64),
  })
  .strict();

export const vendorDocIdParamSchema = z
  .object({
    docId: z.string().trim().min(2, "Invalid document ID.").max(64),
  })
  .strict();

export const vendorSlugParamSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2, "Invalid vendor slug.")
      .max(120)
      .regex(/^[a-z0-9-]+$/, "Vendor slug must contain lowercase letters, numbers, or hyphens."),
  })
  .strict();

export const vendorQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    category: z.string().trim().max(60).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

const businessAddressInputSchema = z
  .object({
    addressLine: z.string().trim().max(200).optional(),
    city: z.string().trim().max(60).optional(),
    state: z.string().trim().max(60).optional(),
    postalCode: z
      .string()
      .trim()
      .refine((v) => !v || /^[0-9]{6}$/.test(v), "Postal code must be 6 digits.")
      .optional(),
    country: z.string().trim().max(60).optional(),
  })
  .strict();

const contactInfoInputSchema = z
  .object({
    email: z
      .string()
      .trim()
      .refine((v) => !v || /^\S+@\S+\.\S+$/.test(v), "Provide a valid contact email.")
      .optional(),
    phone: z
      .string()
      .trim()
      .refine(
        (v) => !v || /^[0-9+\-\s()]{10,15}$/.test(v),
        "Provide a valid phone number."
      )
      .optional(),
  })
  .strict();

export const vendorApplicationBodySchema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(2, "Business name must be at least 2 characters.")
      .max(100, "Business name cannot exceed 100 characters."),
    category: z
      .string()
      .trim()
      .min(2, "Business category is required.")
      .max(60, "Category cannot exceed 60 characters."),
    address: z
      .string()
      .trim()
      .min(5, "Business address must be at least 5 characters.")
      .max(250, "Address cannot exceed 250 characters.")
      .optional(),
    businessAddress: businessAddressInputSchema.optional(),
    contactInfo: contactInfoInputSchema.optional(),
    description: z
      .string()
      .trim()
      .min(10, "Business description must be at least 10 characters.")
      .max(800, "Description cannot exceed 800 characters."),
  })
  .strict();

export const vendorProfileUpdateBodySchema = vendorApplicationBodySchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one vendor profile field to update.",
  });

export const vendorResubmitBodySchema = z
  .object({
    businessName: z.string().trim().min(2).max(100).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    address: z.string().trim().min(5).max(250).optional(),
    businessAddress: businessAddressInputSchema.optional(),
    contactInfo: contactInfoInputSchema.optional(),
    description: z.string().trim().min(10).max(800).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const vendorDocUploadBodySchema = z
  .object({
    docType: z
      .string()
      .trim()
      .min(2, "Document type must be at least 2 characters.")
      .max(80, "Document type cannot exceed 80 characters.")
      .default("Business Verification Document"),
  })
  .strict();
