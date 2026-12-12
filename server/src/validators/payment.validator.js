import { z } from "zod";
import { PAYMENT_METHODS } from "../constants/domain.js";

export const paymentIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid payment ID.").max(64),
  })
  .strict();

export const simulatePaymentBodySchema = z
  .object({
    orderId: z.string().trim().min(2, "Order ID is required.").max(64),
    paymentMethod: z.enum(PAYMENT_METHODS).default("simulated"),
    paymentOutcome: z.enum(["success", "failure"]).default("success"),
    simulationHint: z.string().trim().max(60).optional(),
  })
  .strict();
