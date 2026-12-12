import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Notification } from "../models/Notification.model.js";
import { User } from "../models/User.model.js";
import { ADMIN_ROOM, getUserRoom } from "../sockets/socketEvents.js";
import { ApiError } from "../utils/ApiError.js";

let realtimeEmitter = null;

/**
 * Registers the Phase 11 Socket.IO real-time broadcast handler.
 * Notifications are always persisted to MongoDB BEFORE invoking real-time delivery.
 */
export function registerNotificationEmitter(emitterFn) {
  realtimeEmitter = typeof emitterFn === "function" ? emitterFn : null;
}

function safeEmit(payload) {
  if (!realtimeEmitter) return;
  try {
    realtimeEmitter(payload);
  } catch (err) {
    // Never abort database/business operations if socket delivery encounters a disconnected client
    if (process.env.NODE_ENV !== "test") {
      console.warn("[Notification Emit Warning]", err?.message);
    }
  }
}

export async function createPersistentNotification({
  userId,
  title,
  message,
  type = "system",
  relatedEntityType = null,
  relatedEntityId = null,
  relatedOrderId = null,
  metadata = {},
  socketEvent = null,
  extraRooms = [],
  eventPayload = {},
}) {
  if (!userId || !mongoose.isValidObjectId(userId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Valid recipient userId is required.");
  }

  const resolvedEntityId = relatedEntityId || relatedOrderId || null;
  const resolvedEntityType =
    relatedEntityType || (relatedOrderId ? "Order" : "System");

  const created = await Notification.create({
    userId,
    title,
    message,
    type,
    relatedEntityType: resolvedEntityType,
    relatedEntityId: resolvedEntityId,
    relatedOrderId,
    metadata,
  });

  const unreadCount = await Notification.countDocuments({ userId, isRead: false });

  safeEmit({
    kind: "notification:new",
    userId: String(userId),
    notification: created.toJSON(),
    unreadCount,
    socketEvent,
    extraRooms: extraRooms.length > 0 ? extraRooms : [getUserRoom(userId)],
    eventPayload,
  });

  return created;
}

export async function notifyActiveAdmins({
  title,
  message,
  type = "vendor",
  relatedEntityType = "System",
  relatedEntityId = null,
  relatedOrderId = null,
  metadata = {},
  socketEvent = null,
  eventPayload = {},
}) {
  const admins = await User.find({ role: "admin", isActive: true, accountStatus: "active" })
    .select("_id")
    .lean();

  if (!admins.length) return [];

  const createdList = await Promise.all(
    admins.map((admin, idx) =>
      createPersistentNotification({
        userId: admin._id,
        title,
        message,
        type,
        relatedEntityType,
        relatedEntityId,
        relatedOrderId,
        metadata,
        // Emit domain room event once on the first admin notification to avoid duplicate admin-room broadcasts
        socketEvent: idx === 0 ? socketEvent : null,
        extraRooms: idx === 0 && socketEvent ? [ADMIN_ROOM] : [],
        eventPayload,
      })
    )
  );
  return createdList;
}

export async function listUserNotifications(userId, query = {}) {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 15, 1), 50);
  const skip = (page - 1) * limit;
  const filter = { userId };

  if (query.unreadOnly === "true") {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function markNotificationRead(notificationId, userId) {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Invalid notification ID.");
  }

  const notification = await Notification.findById(notificationId).lean();
  if (!notification) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Notification not found.");
  }
  if (String(notification.userId) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, "You may only update your own notifications.");
  }

  const updated = await Notification.findByIdAndUpdate(
    notificationId,
    { $set: { isRead: true } },
    { returnDocument: "after" }
  ).lean();

  const unreadCount = await Notification.countDocuments({ userId, isRead: false });

  safeEmit({
    kind: "notification:read",
    userId: String(userId),
    notificationId: String(notificationId),
    notification: updated,
    unreadCount,
  });

  return { notification: updated, unreadCount };
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true } }
  );

  const modifiedCount = result.modifiedCount || 0;
  safeEmit({
    kind: "notification:read-all",
    userId: String(userId),
    modifiedCount,
    unreadCount: 0,
  });

  return { modifiedCount, unreadCount: 0 };
}
