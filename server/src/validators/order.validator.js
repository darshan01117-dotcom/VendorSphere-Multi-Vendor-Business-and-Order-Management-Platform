import { z } from "zod";
import { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "../constants/domain.js";

export const orderIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid order ID.").max(64),
  })
  .strict();

export const orderQuerySchema = z
  .object({
    orderStatus: z.enum(["all", ...ORDER_STATUSES]).optional(),
    paymentStatus: z.enum(["all", ...PAYMENT_STATUSES]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

const shippingAddressObjectSchema = z
  .object({
    label: z.string().trim().max(30).optional(),
    fullName: z.string().trim().min(2).max(80),
    phone: z.string().trim().regex(/^[0-9+\-\s()]{10,15}$/, "Invalid phone number."),
    addressLine: z.string().trim().min(5).max(200),
    addressLine2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(60),
    state: z.string().trim().min(2).max(60),
    postalCode: z.string().trim().regex(/^[0-9]{6}$/, "Enter a 6-digit postal code."),
    country: z.string().trim().min(2).max(60).default("India"),
  })
  .strict();

export const checkoutBodySchema = z
  .object({
    addressId: z.string().trim().min(2).max(64).optional(),
    shippingAddress: shippingAddressObjectSchema.optional(),
    couponCode: z.string().trim().max(32).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).default("simulated"),
    paymentOutcome: z.enum(["success", "failure"]).default("success"),
    simulationHint: z.string().trim().max(60).optional(),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!data.addressId && !data.shippingAddress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["shippingAddress"],
        message: "Provide a saved addressId or full shippingAddress details.",
      });
    }
  });

export const createOrderBodySchema = checkoutBodySchema;

export const cancelOrderBodySchema = z
  .object({
    reason: z.string().trim().min(5, "Cancellation reason must be at least 5 characters.").max(300).optional(),
  })
  .strict();

export const returnOrderBodySchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(5, "Return reason must be at least 5 characters.")
      .max(300, "Return reason cannot exceed 300 characters."),
  })
  .strict();
