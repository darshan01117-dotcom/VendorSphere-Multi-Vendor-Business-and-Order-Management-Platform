import { z } from "zod";
import {
  ACCOUNT_STATUSES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  USER_ROLES,
  VENDOR_APPROVAL_STATUSES,
} from "../constants/domain.js";
import { REMARK_REQUIRED_STATUSES } from "../constants/vendorWorkflow.js";

export const adminVendorIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid vendor ID.").max(64),
  })
  .strict();

export const adminVendorDocParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid vendor ID.").max(64),
    docId: z.string().trim().min(2, "Invalid document ID.").max(64),
  })
  .strict();

export const adminUserIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid user ID.").max(64),
  })
  .strict();

export const adminVendorQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    approvalStatus: z.enum(["all", ...VENDOR_APPROVAL_STATUSES]).optional(),
    category: z.string().trim().max(60).optional(),
    sort: z.enum(["newest", "oldest", "name_asc"]).default("newest"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

export const adminUpdateVendorStatusSchema = z
  .object({
    status: z.enum(VENDOR_APPROVAL_STATUSES, {
      errorMap: () => ({ message: "Invalid target vendor approval status." }),
    }),
    remark: z.string().trim().max(500, "Remark cannot exceed 500 characters.").optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      REMARK_REQUIRED_STATUSES.includes(data.status) &&
      (!data.remark || data.remark.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["remark"],
        message: `A clear remark (at least 5 characters) is required when marking a vendor as ${data.status}.`,
      });
    }
  });

export const adminUserQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    role: z.enum(["all", ...USER_ROLES]).optional(),
    accountStatus: z.enum(["all", ...ACCOUNT_STATUSES]).optional(),
    isActive: z.enum(["true", "false"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export const adminUpdateUserStatusSchema = z
  .object({
    isActive: z.boolean().optional(),
    accountStatus: z.enum(ACCOUNT_STATUSES).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict()
  .refine(
    (data) => data.isActive !== undefined || data.accountStatus !== undefined,
    { message: "Provide isActive or accountStatus to update." }
  );

export const adminActivityQuerySchema = z
  .object({
    entityType: z.string().trim().max(50).optional(),
    action: z.string().trim().max(80).optional(),
    userId: z.string().trim().max(64).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const adminOrderIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Invalid order ID.").max(64),
  })
  .strict();

export const adminOrderQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    orderStatus: z.enum(["all", ...ORDER_STATUSES]).optional(),
    paymentStatus: z.enum(["all", ...PAYMENT_STATUSES]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export const adminOrderOverrideBodySchema = z
  .object({
    orderStatus: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    vendorOrderId: z.string().trim().min(2).max(64).optional(),
    reason: z
      .string()
      .trim()
      .min(5, "Administrative override reason must be at least 5 characters.")
      .max(500),
  })
  .strict()
  .refine(
    (data) => data.orderStatus !== undefined || data.paymentStatus !== undefined,
    { message: "Provide orderStatus or paymentStatus to override." }
  );
