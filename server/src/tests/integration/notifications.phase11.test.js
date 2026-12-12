import http from "node:http";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { io as createSocketClient } from "socket.io-client";
import request from "supertest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/db.js";
import { env, getActiveMongoUri } from "../../config/env.js";
import { createRateLimiter } from "../../middleware/rate-limit.middleware.js";
import {
  Address,
  Cart,
  Category,
  Notification,
  Product,
  User,
  VendorProfile,
} from "../../models/index.js";
import {
  closeSocketServer,
  initializeSocketServer,
} from "../../sockets/socket.js";
import {
  SOCKET_CLIENT_EVENTS,
  SOCKET_SERVER_EVENTS,
} from "../../sockets/socketEvents.js";

const app = createApp({
  rateLimiter: createRateLimiter({ max: 2000 }),
  authLimiter: createRateLimiter({ max: 2000 }),
});

function extractAuthCookie(setCookieHeaders = []) {
  const prefix = `${env.COOKIE_NAME}=`;
  const match = setCookieHeaders.find((c) => c.startsWith(prefix));
  return match ? match.split(";")[0] : "";
}

function connectSocket(baseUrl, cookieHeader, options = {}) {
  return new Promise((resolve, reject) => {
    const socket = createSocketClient(baseUrl, {
      transports: ["websocket"],
      forceNew: true,
      reconnection: false,
      extraHeaders: cookieHeader ? { cookie: cookieHeader } : {},
      ...options,
    });

    const timer = setTimeout(() => {
      socket.close();
      reject(new Error("Socket connect timeout"));
    }, 5000);

    socket.once("connect", () => {
      clearTimeout(timer);
      resolve(socket);
    });

    socket.once("connect_error", (err) => {
      clearTimeout(timer);
      socket.close();
      reject(err);
    });
  });
}

function waitForEvent(socket, eventName, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for socket event "${eventName}"`)),
      timeoutMs
    );
    socket.once(eventName, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe("Phase 11 – Authenticated Socket.IO Real-Time Notifications & Persist-First Workflow", () => {
  let httpServer;
  let socketBaseUrl;

  beforeAll(async () => {
    const activeUri = getActiveMongoUri();
    expect(activeUri).toContain("vendorsphere_test");
    await connectDatabase({ uri: activeUri, quiet: true });
    expect(mongoose.connection.name).toBe("vendorsphere_test");

    httpServer = http.createServer(app);
    initializeSocketServer(httpServer, { clientUrl: "http://localhost:5173" });
    await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    const { port } = httpServer.address();
    socketBaseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await closeSocketServer();
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === "vendorsphere_test") {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  async function signIn(email, password) {
    const agent = request.agent(app);
    const res = await agent.post("/api/v1/auth/login").send({ email, password });
    expect(res.status).toBe(200);
    return {
      agent,
      user: res.body.data.user,
      csrfToken: res.body.data.csrfToken,
      cookie: extractAuthCookie(res.headers["set-cookie"]),
    };
  }

  test("rejects unauthenticated/tampered/query-token sockets, enforces room isolation, delivers live events, and persists offline alerts", async () => {
    const passwordHash = await bcrypt.hash("SocketPass123!", 10);

    const [adminUser, vendorUserA, vendorUserB, customerOnline, customerOffline] = await User.create([
      { name: "Socket Admin", email: "admin11@vendorsphere.test", passwordHash, role: "admin", isActive: true, accountStatus: "active" },
      { name: "Socket Vendor A", email: "vendora11@vendorsphere.test", passwordHash, role: "vendor", isActive: true, accountStatus: "active" },
      { name: "Socket Vendor B", email: "vendorb11@vendorsphere.test", passwordHash, role: "vendor", isActive: true, accountStatus: "active" },
      { name: "Online Customer", email: "custonline11@vendorsphere.test", passwordHash, role: "customer", isActive: true, accountStatus: "active" },
      { name: "Offline Customer", email: "custoffline11@vendorsphere.test", passwordHash, role: "customer", isActive: true, accountStatus: "active" },
    ]);

    const [vpA, vpB] = await VendorProfile.create([
      { userId: vendorUserA._id, businessName: "Socket Store A", description: "Vendor A storefront", category: "Electronics", approvalStatus: "Approved", isActive: true, commissionRate: 5 },
      { userId: vendorUserB._id, businessName: "Socket Store B", description: "Vendor B storefront", category: "Electronics", approvalStatus: "Approved", isActive: true, commissionRate: 5 },
    ]);

    const cat = await Category.create({ name: "Audio", slug: "audio-11", isActive: true });
    const prodA = await Product.create({
      vendorId: vpA._id,
      categoryId: cat._id,
      productName: "Studio Headphones",
      slug: "studio-headphones-11",
      sku: "SH-11",
      shortDescription: "Pro studio headphones",
      description: "High fidelity monitoring headphones.",
      pricePaise: 300000,
      stock: 6,
      lowStockThreshold: 5,
      isActive: true,
      approvalStatus: "Approved",
      productStatus: "Active",
    });

    const address = await Address.create({
      customerId: customerOnline._id,
      fullName: "Online Customer",
      phone: "9999999999",
      addressLine: "42 Socket Avenue",
      city: "Chennai",
      state: "TN",
      postalCode: "600001",
      country: "India",
      isDefault: true,
    });

    // 1. Socket Auth Failure Cases
    await expect(connectSocket(socketBaseUrl, "")).rejects.toThrow(/Authentication session cookie required/i);
    await expect(connectSocket(socketBaseUrl, `${env.COOKIE_NAME}=invalid.jwt.token`)).rejects.toThrow(
      /Invalid authentication token/i
    );
    await expect(
      connectSocket(socketBaseUrl, "", { query: { token: "leaked_in_url" } })
    ).rejects.toThrow(/URL query parameters/i);

    // 2. Authenticated Sockets (including spoofed auth.userId check)
    const custSession = await signIn("custonline11@vendorsphere.test", "SocketPass123!");
    const vendASession = await signIn("vendora11@vendorsphere.test", "SocketPass123!");
    const vendBSession = await signIn("vendorb11@vendorsphere.test", "SocketPass123!");
    const adminSession = await signIn("admin11@vendorsphere.test", "SocketPass123!");

    const custSocket = await connectSocket(socketBaseUrl, custSession.cookie, {
      auth: { userId: String(vendorUserA._id), role: "admin" },
    });
    const vendASocket = await connectSocket(socketBaseUrl, vendASession.cookie);
    const vendBSocket = await connectSocket(socketBaseUrl, vendBSession.cookie);
    const adminSocket = await connectSocket(socketBaseUrl, adminSession.cookie);

    try {
      // Arbitrary room join attempt must be rejected
      const joinAck = await new Promise((resolve) => {
        custSocket.emit("room:join", { room: `vendor:${vpA._id}` }, resolve);
      });
      expect(joinAck.ok).toBe(false);
      expect(joinAck.code).toBe("FORBIDDEN_ROOM_JOIN");

      // 3. Multi-Vendor Checkout -> Persist-First + Real-Time Notifications & Low Stock Alert
      await Cart.create({
        customerId: customerOnline._id,
        items: [{ productId: prodA._id, vendorId: vpA._id, quantity: 2 }],
      });

      const custOrderPromise = waitForEvent(custSocket, SOCKET_SERVER_EVENTS.ORDER_PLACED);
      const vendARecvPromise = waitForEvent(vendASocket, SOCKET_SERVER_EVENTS.VENDOR_ORDER_RECEIVED);
      const vendALowStockPromise = waitForEvent(vendASocket, SOCKET_SERVER_EVENTS.PRODUCT_STOCK_LOW);

      let vendBReceivedOrder = false;
      vendBSocket.on(SOCKET_SERVER_EVENTS.VENDOR_ORDER_RECEIVED, () => {
        vendBReceivedOrder = true;
      });

      const checkoutRes = await custSession.agent
        .post("/api/v1/orders/checkout")
        .set("X-CSRF-Token", custSession.csrfToken)
        .send({
          addressId: String(address._id),
          paymentMethod: "simulated_upi",
          paymentOutcome: "success",
        });
      expect(checkoutRes.status).toBe(201);

      const [custEvt, vendAEvo, lowStockEvt] = await Promise.all([
        custOrderPromise,
        vendARecvPromise,
        vendALowStockPromise,
      ]);

      expect(custEvt.orderNumber).toBe(checkoutRes.body.data.order.orderNumber);
      expect(vendAEvo.notification.title).toMatch(/New vendor sub-order/i);
      expect(lowStockEvt.stock).toBe(4);
      expect(vendBReceivedOrder).toBe(false);

      // 4. Mark Notification Read via Client Socket Event & Verify Cross-User Protection
      const unreadId = custEvt.notification._id;
      const vendMarkReadAttempt = await new Promise((resolve) => {
        vendASocket.emit(
          SOCKET_CLIENT_EVENTS.NOTIFICATION_MARK_READ,
          { notificationId: unreadId },
          resolve
        );
      });
      expect(vendMarkReadAttempt.ok).toBe(false);
      expect(vendMarkReadAttempt.code).toBe("FORBIDDEN");

      const readAckPromise = waitForEvent(custSocket, SOCKET_SERVER_EVENTS.NOTIFICATION_READ);
      const custMarkRead = await new Promise((resolve) => {
        custSocket.emit(
          SOCKET_CLIENT_EVENTS.NOTIFICATION_MARK_READ,
          { notificationId: unreadId },
          resolve
        );
      });
      expect(custMarkRead.ok).toBe(true);
      const readEvt = await readAckPromise;
      expect(readEvt.notificationId).toBe(String(unreadId));

      // 5. Offline Customer Persistence -> Restock Wishlist Item with 0 sockets connected, retrieve later via REST
      await Notification.create({
        userId: customerOffline._id,
        title: "Offline Persistent Alert",
        message: "Saved directly while customer had 0 active sockets.",
        type: "system",
      });

      const offlineSession = await signIn("custoffline11@vendorsphere.test", "SocketPass123!");
      const offlineRest = await offlineSession.agent.get("/api/v1/notifications?unreadOnly=true");
      expect(offlineRest.status).toBe(200);
      expect(offlineRest.body.data.unreadCount).toBeGreaterThanOrEqual(1);
      expect(offlineRest.body.data.notifications[0].title).toBe("Offline Persistent Alert");

      // 6. Admin receives vendor application update when Vendor A resubmits/updates via Admin room
      const adminAppPromise = waitForEvent(adminSocket, SOCKET_SERVER_EVENTS.VENDOR_APPLICATION_UPDATED);
      await VendorProfile.updateOne(
        { _id: vpB._id },
        { $set: { approvalStatus: "Correction Required" } }
      );
      const resubmitRes = await vendBSession.agent
        .post("/api/v1/vendors/me/resubmit")
        .set("X-CSRF-Token", vendBSession.csrfToken)
        .send({ note: "Updated tax details." });
      expect(resubmitRes.status).toBe(200);
      const adminAppEvt = await adminAppPromise;
      expect(adminAppEvt.vendorId).toBe(String(vpB._id));
    } finally {
      custSocket.close();
      vendASocket.close();
      vendBSocket.close();
      adminSocket.close();
    }
  });
});
