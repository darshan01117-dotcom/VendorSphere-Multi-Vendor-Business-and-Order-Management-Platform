import { Server } from "socket.io";
import { buildAllowedOrigins } from "../config/cors.js";
import { env } from "../config/env.js";
import { registerNotificationEmitter } from "../services/notification.service.js";
import { socketAuthMiddleware } from "./socketAuth.js";
import {
  getUserRoom,
  SOCKET_SERVER_EVENTS,
} from "./socketEvents.js";
import { registerSocketHandlers } from "./socketHandlers.js";
import { joinAuthorizedRooms } from "./socketRooms.js";

let ioInstance = null;

export function getIO() {
  return ioInstance;
}

export function emitToRoom(room, eventName, payload) {
  if (!ioInstance || !room || !eventName) return false;
  ioInstance.to(room).emit(eventName, payload);
  return true;
}

export function emitToUser(userId, eventName, payload) {
  if (!userId) return false;
  return emitToRoom(getUserRoom(userId), eventName, payload);
}

/**
 * Attaches an authenticated Socket.IO Server to the existing Node HTTP server
 * and binds the persist-first notification dispatcher.
 */
export function initializeSocketServer(httpServer, { clientUrl = env.CLIENT_URL } = {}) {
  const allowedOrigins = buildAllowedOrigins(clientUrl);

  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Socket.IO CORS blocked origin: ${origin}`), false);
      },
      credentials: true,
      methods: ["GET", "POST"],
    },
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  io.use(socketAuthMiddleware);

  io.on("connection", (socket) => {
    const rooms = joinAuthorizedRooms(socket);
    registerSocketHandlers(io, socket);
    if (env.NODE_ENV === "development") {
      console.log(`[Socket] Connected user=${socket.data?.userId} rooms=${rooms.join(",")}`);
    }
  });

  ioInstance = io;

  registerNotificationEmitter((event) => {
    if (!ioInstance || !event) return;

    if (event.kind === "notification:read") {
      emitToUser(event.userId, SOCKET_SERVER_EVENTS.NOTIFICATION_READ, {
        notificationId: event.notificationId,
        notification: event.notification,
        unreadCount: event.unreadCount,
      });
      return;
    }

    if (event.kind === "notification:read-all") {
      emitToUser(event.userId, SOCKET_SERVER_EVENTS.NOTIFICATION_READ_ALL, {
        modifiedCount: event.modifiedCount,
        unreadCount: 0,
      });
      return;
    }

    // Default: newly persisted notification
    if (event.userId && event.notification) {
      emitToUser(event.userId, SOCKET_SERVER_EVENTS.NOTIFICATION_NEW, {
        notification: event.notification,
        unreadCount: event.unreadCount,
      });
    }

    if (event.socketEvent) {
      const targetRooms =
        Array.isArray(event.extraRooms) && event.extraRooms.length > 0
          ? Array.from(new Set(event.extraRooms.filter(Boolean)))
          : event.userId
          ? [getUserRoom(event.userId)]
          : [];

      for (const room of targetRooms) {
        emitToRoom(room, event.socketEvent, {
          notification: event.notification,
          ...(event.eventPayload || {}),
        });
      }
    }
  });

  return io;
}

export async function closeSocketServer() {
  registerNotificationEmitter(null);
  if (!ioInstance) return;
  const active = ioInstance;
  ioInstance = null;
  await new Promise((resolve) => active.close(resolve));
}
