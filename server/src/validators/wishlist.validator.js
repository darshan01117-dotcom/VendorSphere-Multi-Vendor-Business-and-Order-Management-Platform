import { z } from "zod";

export const wishlistProductParamSchema = z
  .object({
    productId: z.string().trim().min(2, "Invalid product ID.").max(64),
  })
  .strict();

export const addWishlistItemBodySchema = z
  .object({
    productId: z.string().trim().min(2, "Product ID is required.").max(64),
  })
  .strict();
