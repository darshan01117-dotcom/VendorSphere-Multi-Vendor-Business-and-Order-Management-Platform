import request from "supertest";
import { createApp } from "../../app.js";
import { createRateLimiter } from "../../middleware/rate-limit.middleware.js";
import { stripMongoOperators } from "../../utils/sanitize.js";

const app = createApp({
  rateLimiter: createRateLimiter({ max: 1000 }),
  authLimiter: createRateLimiter({ max: 1000 }),
});

describe("Security: API Authorization, Admin Escalation & Sanitization", () => {
  test("unauthenticated requests are rejected with 401 across protected endpoints", async () => {
    const endpoints = [
      "/api/v1/auth/me",
      "/api/v1/cart",
      "/api/v1/orders/my",
      "/api/v1/vendor-orders/my",
      "/api/v1/notifications",
      "/api/v1/admin/dashboard",
      "/api/v1/admin/analytics/overview",
    ];
    for (const ep of endpoints) {
      const res = await request(app).get(ep);
      expect(res.status).toBe(401);
    }
  });

  test("public registration rejects admin accountType escalation", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "Escalation Attempt",
      email: "escalate@test.local",
      accountType: "admin",
      password: "Password123!",
    });
    expect(res.status).toBe(400);
  });

  test("stripMongoOperators removes $ and dotted keys to prevent NoSQL operator injection", () => {
    const dirty = {
      email: { $ne: "" },
      "nested.key": "bad",
      safeField: "ok",
    };
    const cleaned = stripMongoOperators(dirty);
    expect(cleaned.email).toEqual({});
    expect(cleaned["nested.key"]).toBeUndefined();
    expect(cleaned.safeField).toBe("ok");
  });
});
