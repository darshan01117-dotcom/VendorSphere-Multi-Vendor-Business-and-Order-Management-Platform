import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

function resolveSocketOrigin() {
  try {
    return new URL(API_URL).origin;
  } catch {
    return "http://localhost:5000";
  }
}

let socketInstance = null;

export const socketService = {
  getSocket() {
    return socketInstance;
  },

  connect() {
    if (socketInstance) {
      if (!socketInstance.connected) {
        socketInstance.connect();
      }
      return socketInstance;
    }

    socketInstance = io(resolveSocketOrigin(), {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    return socketInstance;
  },

  disconnect() {
    if (!socketInstance) return;
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  },

  on(eventName, handler) {
    if (!socketInstance || !eventName || typeof handler !== "function") {
      return () => {};
    }
    socketInstance.on(eventName, handler);
    return () => {
      socketInstance?.off(eventName, handler);
    };
  },

  emit(eventName, payload, callback) {
    if (!socketInstance?.connected) return false;
    socketInstance.emit(eventName, payload, callback);
    return true;
  },
};
