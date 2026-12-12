import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as notificationService from "../services/notification.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getMyNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.listUserNotifications(req.user._id, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Notifications fetched", data);
});

export const markAsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markNotificationRead(req.params.id, req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "Notification marked as read", data);
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAllNotificationsRead(req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "All notifications marked as read", data);
});
