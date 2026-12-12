import { z } from "zod";

export const ANALYTICS_PRESETS = Object.freeze([
  "today",
  "7d",
  "30d",
  "90d",
  "this_month",
  "this_year",
  "custom",
]);

export const ANALYTICS_GRANULARITIES = Object.freeze([
  "daily",
  "weekly",
  "monthly",
  "yearly",
]);

const isoDateRegex = /^\d{4}-\d{2}-\d{2}(T.*)?$/;

export const analyticsQuerySchema = z
  .object({
    preset: z.enum(ANALYTICS_PRESETS).optional(),
    startDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "startDate must be a valid YYYY-MM-DD or ISO date string.")
      .optional(),
    endDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "endDate must be a valid YYYY-MM-DD or ISO date string.")
      .optional(),
    granularity: z.enum(ANALYTICS_GRANULARITIES).optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.startDate && Number.isNaN(Date.parse(data.startDate))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["startDate"],
        message: "Invalid startDate.",
      });
    }
    if (data.endDate && Number.isNaN(Date.parse(data.endDate))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Invalid endDate.",
      });
    }
    if (data.startDate && data.endDate) {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      if (start > end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["startDate"],
          message: "startDate cannot be later than endDate.",
        });
      }
      const diffDays = (end - start) / (1000 * 60 * 60 * 24);
      if (diffDays > 730) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["endDate"],
          message: "Date range cannot exceed 730 days.",
        });
      }
    }
  });
