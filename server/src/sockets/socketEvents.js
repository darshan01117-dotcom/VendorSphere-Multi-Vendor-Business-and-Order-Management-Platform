export const SOCKET_SERVER_EVENTS = Object.freeze({
  NOTIFICATION_NEW: "notification:new",
  NOTIFICATION_READ: "notification:read",
  NOTIFICATION_READ_ALL: "notification:read-all",
  ORDER_PLACED: "order:placed",
  ORDER_STATUS_UPDATED: "order:status-updated",
  VENDOR_ORDER_RECEIVED: "vendor:order-received",
  VENDOR_APPLICATION_UPDATED: "vendor:application-updated",
  PRODUCT_STOCK_LOW: "product:stock-low",
});

export const SOCKET_CLIENT_EVENTS = Object.freeze({
  NOTIFICATION_MARK_READ: "notification:mark-read",
  NOTIFICATION_MARK_ALL_READ: "notification:mark-all-read",
});

export function getUserRoom(userId) {
  return `user:${String(userId)}`;
}

export function getVendorRoom(vendorId) {
  return `vendor:${String(vendorId)}`;
}

export const ADMIN_ROOM = "admin";
