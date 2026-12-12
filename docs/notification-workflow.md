# VendorSphere Notification Workflow

- **Persist First, Emit Second:** `createPersistentNotification` writes to MongoDB `notifications` BEFORE invoking the Socket.IO emitter so offline users always receive notifications via `GET /api/v1/notifications`.
- **Events (`socketEvents.js`):** `notification:new`, `notification:read`, `notification:read-all`, `order:placed`, `order:status-updated`, `vendor:order-received`, `vendor:application-updated`, `product:stock-low`.
