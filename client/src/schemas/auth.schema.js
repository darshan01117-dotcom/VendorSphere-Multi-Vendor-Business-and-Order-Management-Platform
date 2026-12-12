import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters."),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(80, "Full name cannot exceed 80 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
  accountType: z.enum(["customer", "vendor"], {
    errorMap: () => ({ message: "Account type must be Customer or Vendor." }),
  }),
  businessName: z
    .string()
    .trim()
    .max(100, "Business name cannot exceed 100 characters.")
    .optional(),
  businessCategory: z
    .string()
    .trim()
    .max(60, "Business category cannot exceed 60 characters.")
    .optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters.")
    .regex(/[A-Za-z]/, "Password must contain at least one letter.")
    .regex(/[0-9]/, "Password must contain at least one number."),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Registered email is required.")
    .email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(16, "Enter the valid password reset token.")
      .max(256, "Token format invalid."),
    password: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters.")
      .regex(/[A-Za-z]/, "Password must contain at least one letter.")
      .regex(/[0-9]/, "Password must contain at least one number."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
