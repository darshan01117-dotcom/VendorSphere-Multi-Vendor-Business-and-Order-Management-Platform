import { z } from "zod";

export const notificationIdParamSchema = z
  .object({
    id: z.string().trim().min(2, "Notification ID is required.").max(64),
  })
  .strict();

export const listNotificationsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
    unreadOnly: z.enum(["true", "false"]).optional(),
  })
  .strict();

export const socketMarkReadPayloadSchema = z
  .object({
    notificationId: z.string().trim().min(2, "Notification ID is required.").max(64),
  })
  .strict();
