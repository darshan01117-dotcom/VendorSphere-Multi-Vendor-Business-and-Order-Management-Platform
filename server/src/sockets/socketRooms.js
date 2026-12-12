import { ADMIN_ROOM, getUserRoom, getVendorRoom } from "./socketEvents.js";

/**
 * Computes strictly server-derived room memberships for an authenticated socket.
 * Clients cannot subscribe to arbitrary rooms.
 */
export function resolveAuthorizedRooms(user, vendorProfile = null) {
  if (!user?._id) return [];

  const rooms = new Set([getUserRoom(user._id)]);

  if (user.role === "vendor" && vendorProfile?._id) {
    rooms.add(getVendorRoom(vendorProfile._id));
  }

  if (user.role === "admin") {
    rooms.add(ADMIN_ROOM);
  }

  return Array.from(rooms);
}

/**
 * Joins only the verified server-authorized rooms for the connected user.
 */
export function joinAuthorizedRooms(socket) {
  const rooms = resolveAuthorizedRooms(socket.user, socket.vendorProfile);
  if (rooms.length > 0) {
    socket.join(rooms);
  }
  socket.data.authorizedRooms = rooms;
  return rooms;
}

/**
 * Rejects any client-attempted manual room join/subscription calls cleanly.
 */
export function guardUnauthorizedRoomRequests(socket) {
  const blockedRoomEvents = ["join", "join-room", "joinRoom", "room:join", "subscribe"];
  for (const evt of blockedRoomEvents) {
    socket.on(evt, (_payload, callback) => {
      const denial = {
        ok: false,
        code: "FORBIDDEN_ROOM_JOIN",
        message: "Room memberships are assigned strictly by the server after authentication.",
      };
      if (typeof callback === "function") {
        callback(denial);
      } else {
        socket.emit("socket:error", denial);
      }
    });
  }
}
