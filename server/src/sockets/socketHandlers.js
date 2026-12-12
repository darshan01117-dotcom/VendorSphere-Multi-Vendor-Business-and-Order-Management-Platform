import { env } from "../config/env.js";
import * as notificationService from "../services/notification.service.js";
import { socketMarkReadPayloadSchema } from "../validators/notification.validator.js";
import {
  SOCKET_CLIENT_EVENTS,
  SOCKET_SERVER_EVENTS,
} from "./socketEvents.js";
import { guardUnauthorizedRoomRequests } from "./socketRooms.js";

/**
 * Registers validated client-originated Socket.IO listeners on an authenticated socket.
 * Clients cannot broadcast arbitrary notifications or join unauthorized rooms.
 */
export function registerSocketHandlers(_io, socket) {
  guardUnauthorizedRoomRequests(socket);

  // Prevent clients from spoofing server-to-client events directly
  const serverReservedEvents = Object.values(SOCKET_SERVER_EVENTS);
  for (const evt of serverReservedEvents) {
    socket.on(evt, (_payload, callback) => {
      const denial = {
        ok: false,
        code: "FORBIDDEN_EVENT",
        message: `Event "${evt}" is server-emitted only.`,
      };
      if (typeof callback === "function") callback(denial);
    });
  }

  socket.on(SOCKET_CLIENT_EVENTS.NOTIFICATION_MARK_READ, async (payload, callback) => {
    try {
      const parsed = socketMarkReadPayloadSchema.safeParse(payload || {});
      if (!parsed.success) {
        const err = {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid notification payload.",
        };
        if (typeof callback === "function") return callback(err);
        return socket.emit("socket:error", err);
      }

      const data = await notificationService.markNotificationRead(
        parsed.data.notificationId,
        socket.user._id
      );
      if (typeof callback === "function") {
        return callback({ ok: true, data });
      }
      return undefined;
    } catch (error) {
      const err = {
        ok: false,
        code: error?.statusCode === 403 ? "FORBIDDEN" : "MARK_READ_FAILED",
        message: error?.message || "Failed to mark notification as read.",
      };
      if (typeof callback === "function") return callback(err);
      return socket.emit("socket:error", err);
    }
  });

  socket.on(SOCKET_CLIENT_EVENTS.NOTIFICATION_MARK_ALL_READ, async (_payload, callback) => {
    try {
      const data = await notificationService.markAllNotificationsRead(socket.user._id);
      if (typeof callback === "function") {
        return callback({ ok: true, data });
      }
      return undefined;
    } catch (error) {
      const err = {
        ok: false,
        code: "MARK_ALL_READ_FAILED",
        message: error?.message || "Failed to mark all notifications as read.",
      };
      if (typeof callback === "function") return callback(err);
      return socket.emit("socket:error", err);
    }
  });

  socket.on("error", (err) => {
    if (env.NODE_ENV !== "test") {
      console.error(`[Socket Error] user=${socket.data?.userId}:`, err?.message);
    }
  });

  socket.on("disconnect", (reason) => {
    socket.removeAllListeners();
    if (env.NODE_ENV === "development") {
      console.log(`[Socket] Disconnected user=${socket.data?.userId} (${reason})`);
    }
  });
}
