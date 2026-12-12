# Socket.IO Real-Time Architecture (VendorSphere)

1. **Authentication (`socketAuth.js`):** Verifies the signed `HttpOnly` cookie (`vendorsphere_token`) against MongoDB (`User` & `VendorProfile`), blocks URL query tokens (`?token=...`), ignores client-supplied `userId`/`role`, and rejects suspended/inactive accounts.
2. **Room Security (`socketRooms.js`):** Assigns server-verified rooms (`user:<userId>`, `vendor:<vendorId>`, `admin`) and rejects client `room:join` / `join` / `subscribe` attempts (`FORBIDDEN_ROOM_JOIN`).
3. **Client Event Validation (`socketHandlers.js`):** Validates `notification:mark-read` and `notification:mark-all-read` via Zod and enforces ownership before emitting updates.
4. **Graceful Shutdown:** `server.js` closes Socket.IO, HTTP server, and MongoDB cleanly on `SIGINT` / `SIGTERM`.
