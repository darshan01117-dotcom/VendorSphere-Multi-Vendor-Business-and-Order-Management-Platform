import { z } from "zod";

export const registerBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Email is required.")
      .email("Provide a valid email address."),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{10,15}$/, "Provide a valid phone number.")
      .optional(),
    accountType: z
      .enum(["customer", "vendor"], {
        errorMap: () => ({
          message: "Account type must be either customer or vendor.",
        }),
      })
      .default("customer"),
    businessName: z
      .string()
      .trim()
      .min(2, "Business name must be at least 2 characters.")
      .max(100, "Business name cannot exceed 100 characters.")
      .optional(),
    businessCategory: z
      .string()
      .trim()
      .min(2, "Business category must be at least 2 characters.")
      .max(60, "Business category cannot exceed 60 characters.")
      .optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters.")
      .regex(/[A-Za-z]/, "Password must include at least one letter.")
      .regex(/[0-9]/, "Password must include at least one number."),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, "Email is required.")
      .email("Provide a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters."),
  })
  .strict();

export const forgotPasswordBodySchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, "Registered email is required.")
      .email("Provide a valid email address."),
  })
  .strict();

export const resetPasswordBodySchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(16, "Reset token is invalid or missing.")
      .max(256, "Reset token format invalid."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters.")
      .regex(/[A-Za-z]/, "Password must include at least one letter.")
      .regex(/[0-9]/, "Password must include at least one number."),
  })
  .strict();

export const updateProfileBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters.")
      .optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{10,15}$/, "Provide a valid phone number.")
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one profile field to update.",
  });
