import { z } from "zod";
import { ORDER_STATUSES } from "../constants/domain.js";

export const vendorOrderIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid vendor order ID.").max(64),
  })
  .strict();

export const vendorOrderQuerySchema = z
  .object({
    status: z.enum(["all", ...ORDER_STATUSES]).optional(),
    search: z.string().trim().max(80).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

export const updateVendorOrderStatusBodySchema = z
  .object({
    status: z.enum(ORDER_STATUSES, {
      errorMap: () => ({ message: "Invalid target order status." }),
    }),
    note: z.string().trim().max(300).optional(),
    trackingInfo: z
      .object({
        carrier: z.string().trim().max(80).optional(),
        trackingNumber: z.string().trim().max(80).optional(),
        notes: z.string().trim().max(200).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
