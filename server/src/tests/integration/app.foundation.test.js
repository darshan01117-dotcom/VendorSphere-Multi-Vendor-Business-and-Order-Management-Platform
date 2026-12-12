import express from "express";
import request from "supertest";
import app, { createApp } from "../../app.js";
import { parseEnv } from "../../config/env.js";
import { createRateLimiter } from "../../middleware/rate-limit.middleware.js";
import { errorMiddleware } from "../../middleware/error.middleware.js";
import { ApiError } from "../../utils/ApiError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

describe("Phase 4 – Express Backend Foundation", () => {
  test("env validation throws a clear error for invalid configuration", () => {
    expect(() =>
      parseEnv({
        PORT: "invalid",
        CLIENT_URL: "not-a-url",
        API_PREFIX: "missing-slash",
      })
    ).toThrow(/Invalid environment configuration/);
  });

  test("GET /api/v1/health returns 200 with standardized JSON and Helmet headers", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(res.body.data.apiPrefix).toBe("/api/v1");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["cross-origin-resource-policy"]).toBe("cross-origin");
  });

  test("Unknown endpoints return 404 with consistent error format", async () => {
    const res = await request(app).get("/api/v1/unknown-endpoint");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: "Route not found: GET /api/v1/unknown-endpoint",
      errors: [],
    });
  });

  test("Malformed JSON request body returns 400 Bad Request", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": "broken');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Invalid JSON payload/i);
  });

  test("Invalid registration data (including admin role escalation or NoSQL operator) is rejected with 400", async () => {
    const badRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "A",
        email: { $ne: "" },
        role: "admin",
        password: "123",
      });

    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);
    expect(badRes.body.message).toBe("Validation failed");
    expect(badRes.body.errors.length).toBeGreaterThan(0);
  });

  test("Protected product and cart routes reject unauthenticated callers with 401", async () => {
    const prodRes = await request(app)
      .post("/api/v1/products")
      .send({
        productName: "ProBook 14 Laptop",
        categoryId: "computers",
        description: "Lightweight aluminum developer workstation laptop.",
        pricePaise: 5000000,
        stock: 8,
      });

    expect(prodRes.status).toBe(401);
    expect(prodRes.body.success).toBe(false);

    const cartRes = await request(app)
      .post("/api/v1/cart/items")
      .send({ productId: "p-laptop-14", quantity: 2 });

    expect(cartRes.status).toBe(401);
    expect(cartRes.body.success).toBe(false);
  });

  test("CORS allows configured frontend origin and rejects unapproved origins", async () => {
    const allowedRes = await request(app)
      .get("/api/v1/health")
      .set("Origin", "http://localhost:5173");

    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(allowedRes.headers["access-control-allow-credentials"]).toBe("true");

    const blockedRes = await request(app)
      .get("/api/v1/health")
      .set("Origin", "http://evil.example");

    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.success).toBe(false);
    expect(blockedRes.headers["access-control-allow-origin"]).toBeUndefined();
  });

  test("Rate limiting returns HTTP 429 when configured threshold is exceeded", async () => {
    const limitedApp = createApp({
      rateLimiter: createRateLimiter({ max: 2, windowMs: 60000 }),
    });

    const r1 = await request(limitedApp).get("/api/v1/health");
    const r2 = await request(limitedApp).get("/api/v1/health");
    const r3 = await request(limitedApp).get("/api/v1/health");

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.body.success).toBe(false);
  });

  test("asyncHandler forwards async errors to centralized errorMiddleware", async () => {
    const testApp = express();
    testApp.get(
      "/boom",
      asyncHandler(async () => {
        throw new ApiError(422, "Simulated unprocessable payload");
      })
    );
    testApp.use(errorMiddleware);

    const res = await request(testApp).get("/boom");
    expect(res.status).toBe(422);
    expect(res.body).toEqual({
      success: false,
      message: "Simulated unprocessable payload",
      errors: [],
    });
  });

  test("Static product images remain accessible via Express /images route", async () => {
    const res = await request(app).get("/images/products/probook-14-laptop.jpg");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/image\/jpeg/);
  });
});
