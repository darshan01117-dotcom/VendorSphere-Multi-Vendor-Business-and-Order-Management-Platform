import { z } from "zod";

export const cartItemIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid cart item ID.").max(64),
  })
  .strict();

export const addCartItemBodySchema = z
  .object({
    productId: z.string().trim().min(2, "Product ID is required.").max(64),
    quantity: z
      .number({ invalid_type_error: "Quantity must be an integer." })
      .int("Quantity must be a whole number.")
      .min(1, "Quantity must be at least 1.")
      .max(100, "Quantity cannot exceed 100 units per item."),
  })
  .strict();

export const updateCartItemBodySchema = z
  .object({
    quantity: z
      .number({ invalid_type_error: "Quantity must be an integer." })
      .int("Quantity must be a whole number.")
      .min(1, "Quantity must be at least 1.")
      .max(100, "Quantity cannot exceed 100 units per item."),
  })
  .strict();
