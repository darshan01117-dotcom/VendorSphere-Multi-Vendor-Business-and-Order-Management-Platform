import { Router } from "express";
import * as notificationController from "../controllers/notification.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from "../validators/notification.validator.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validateRequest({ query: listNotificationsQuerySchema }),
  notificationController.getMyNotifications
);
router.patch("/read-all", notificationController.markAllAsRead);
router.patch(
  "/:id/read",
  validateRequest({ params: notificationIdParamSchema }),
  notificationController.markAsRead
);

export default router;
