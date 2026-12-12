import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../../app.js";
import { createRateLimiter } from "../../middleware/rate-limit.middleware.js";
import { parseEnv } from "../../config/env.js";
import { getAuthCookieOptions } from "../../utils/jwt.js";
import { connectDatabase, disconnectDatabase } from "../../config/db.js";
import { env, getActiveMongoUri } from "../../config/env.js";
import {
  ActivityLog,
  Category,
  Order,
  Product,
  User,
  VendorProfile,
} from "../../models/index.js";
import { requestPasswordReset } from "../../services/auth.service.js";

// Isolated suite app using higher test rate-limit quota so multi-user RBAC & CSRF scenarios
// can run >20 auth calls consecutively without relaxing production default limits in app.js
const app = createApp({
  rateLimiter: createRateLimiter({ max: 500 }),
  authLimiter: createRateLimiter({ max: 500 }),
});

describe("Phase 6 – Authentication, JWT, bcrypt, Cookies, CSRF, RBAC & Ownership", () => {
  beforeAll(async () => {
    const activeUri = getActiveMongoUri();
    expect(activeUri).toContain("vendorsphere_test");

    await connectDatabase({ uri: activeUri, quiet: true });
    expect(mongoose.connection.name).toBe("vendorsphere_test");
    await Promise.all([
      User.syncIndexes(),
      VendorProfile.syncIndexes(),
      Category.syncIndexes(),
      Product.syncIndexes(),
      Order.syncIndexes(),
    ]);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === "vendorsphere_test") {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  async function resetAuthDb() {
    expect(mongoose.connection.name).toBe("vendorsphere_test");
    await Promise.all([
      User.deleteMany({}),
      VendorProfile.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  test("Valid registration, bcrypt hashing, HttpOnly cookies, no passwordHash/JWT leak, vendor Pending profile", async () => {
    await resetAuthDb();

    const custRes = await request(app).post("/api/v1/auth/register").send({
      name: "Aarav Customer",
      email: "aarav@test.local",
      accountType: "customer",
      password: "Password123",
    });

    expect(custRes.status).toBe(201);
    expect(custRes.body.data.user.role).toBe("customer");
    expect(custRes.body.data.user.passwordHash).toBeUndefined();
    expect(custRes.body.data.token).toBeUndefined();

    // Check cookie attributes: HttpOnly on JWT cookie + SameSite=Lax + Path=/
    const cookies = custRes.headers["set-cookie"] || [];
    const jwtCookie = cookies.find((c) => c.startsWith(`${env.COOKIE_NAME}=`));
    expect(jwtCookie).toBeDefined();
    expect(jwtCookie).toMatch(/HttpOnly/i);
    expect(jwtCookie).toMatch(/SameSite=Lax/i);
    expect(jwtCookie).toMatch(/Path=\//i);

    // Stored hash must not equal plaintext password
    const dbUser = await User.findOne({ email: "aarav@test.local" }).select("+passwordHash");
    expect(dbUser.passwordHash).not.toBe("Password123");
    expect(await bcrypt.compare("Password123", dbUser.passwordHash)).toBe(true);

    // Duplicate email -> 409 Conflict
    const dupRes = await request(app).post("/api/v1/auth/register").send({
      name: "Dup Customer",
      email: "aarav@test.local",
      accountType: "customer",
      password: "Password123",
    });
    expect(dupRes.status).toBe(409);

    // Vendor registration auto-creates Pending VendorProfile (not Approved)
    const vendRes = await request(app).post("/api/v1/auth/register").send({
      name: "Vikram Vendor",
      email: "vikram@test.local",
      accountType: "vendor",
      businessName: "Vikram Gear",
      businessCategory: "Audio",
      password: "Password123",
    });
    expect(vendRes.status).toBe(201);
    expect(vendRes.body.data.user.role).toBe("vendor");
    expect(vendRes.body.data.vendorProfile.approvalStatus).toBe("Pending");
  });

  test("Invalid registration, weak password, NoSQL injection, and Admin escalation attempts fail cleanly", async () => {
    await resetAuthDb();

    const adminAttempt = await request(app).post("/api/v1/auth/register").send({
      name: "Evil Admin",
      email: "eviladmin@test.local",
      accountType: "admin",
      role: "admin",
      password: "Password123",
    });
    expect(adminAttempt.status).toBe(400);

    const nosqlAttempt = await request(app).post("/api/v1/auth/register").send({
      name: "Hacker",
      email: { $ne: "" },
      password: "Password123",
    });
    expect(nosqlAttempt.status).toBe(400);

    const weakPassAttempt = await request(app).post("/api/v1/auth/register").send({
      name: "Weak Pass",
      email: "weak@test.local",
      password: "onlyletters",
    });
    expect(weakPassAttempt.status).toBe(400);
  });

  test("Valid login, invalid password generic error, /auth/me, profile self-escalation prevention & logout", async () => {
    await resetAuthDb();

    await request(app).post("/api/v1/auth/register").send({
      name: "Priya Buyer",
      email: "priya@test.local",
      accountType: "customer",
      password: "Password123",
    });

    // Wrong password & unknown email produce matching generic error (no enumeration)
    const wrongPassRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "priya@test.local", password: "WrongPassword1" });
    const unknownEmailRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "missing@test.local", password: "WrongPassword1" });

    expect(wrongPassRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);
    expect(wrongPassRes.body.message).toBe("Invalid email or password.");
    expect(unknownEmailRes.body.message).toBe("Invalid email or password.");

    // Valid login via cookie-jar agent
    const agent = request.agent(app);
    const loginRes = await agent
      .post("/api/v1/auth/login")
      .send({ email: "priya@test.local", password: "Password123" });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe("priya@test.local");
    expect(loginRes.body.data.token).toBeUndefined();
    const csrfToken = loginRes.body.data.csrfToken;

    // GET /auth/me reads active HttpOnly cookie session
    const meRes = await agent.get("/api/v1/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe("priya@test.local");
    expect(meRes.body.data.user.passwordHash).toBeUndefined();

    // Profile update cannot alter user's own role
    const escalateRes = await agent
      .put("/api/v1/auth/me")
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "Priya Updated", role: "admin" });
    expect(escalateRes.status).toBe(400);

    // Valid safe profile update succeeds
    const updateRes = await agent
      .put("/api/v1/auth/me")
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "Priya Updated" });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.user.name).toBe("Priya Updated");

    // Logout clears session cookie and revokes access to /auth/me
    const logoutRes = await agent
      .post("/api/v1/auth/logout")
      .set("X-CSRF-Token", csrfToken);
    expect(logoutRes.status).toBe(200);

    const afterLogoutMe = await agent.get("/api/v1/auth/me");
    expect(afterLogoutMe.status).toBe(401);
  });

  test("Invalid JWT, expired JWT, unauthenticated requests & production secret/cookie rules", async () => {
    await resetAuthDb();

    const user = await User.create({
      name: "JWT User",
      email: "jwt@test.local",
      passwordHash: await bcrypt.hash("Password123", 10),
      role: "customer",
    });

    // Missing cookie -> 401
    expect((await request(app).get("/api/v1/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/v1/admin/dashboard")).status).toBe(401);
    expect((await request(app).get("/api/v1/cart")).status).toBe(401);

    // Invalid JWT signature -> 401
    const badToken = jwt.sign({ sub: String(user._id), role: "customer" }, "wrong_secret_value");
    const badJwtRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", `${env.COOKIE_NAME}=${badToken}`);
    expect(badJwtRes.status).toBe(401);

    // Expired JWT -> 401
    const expiredToken = jwt.sign(
      { sub: String(user._id), role: "customer" },
      env.JWT_SECRET,
      { expiresIn: -10, issuer: "vendorsphere-api", audience: "vendorsphere-client" }
    );
    const expiredRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", `${env.COOKIE_NAME}=${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);

    // Production environment rejects missing or short JWT_SECRET & enables Secure cookies
    expect(() =>
      parseEnv({ NODE_ENV: "production", CLIENT_URL: "https://vendorsphere.app" })
    ).toThrow(/JWT_SECRET/);
    expect(getAuthCookieOptions("production")).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  });

  test("CSRF protections enforce X-CSRF-Token & Origin checks on authenticated mutations", async () => {
    await resetAuthDb();

    const agent = request.agent(app);
    const reg = await agent.post("/api/v1/auth/register").send({
      name: "CSRF Tester",
      email: "csrf@test.local",
      accountType: "customer",
      password: "Password123",
    });
    const csrfToken = reg.body.data.csrfToken;

    // Missing X-CSRF-Token while holding HttpOnly session cookie -> 403
    const missingCsrf = await agent
      .put("/api/v1/auth/me")
      .send({ name: "Should Fail" });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.message).toMatch(/CSRF/i);

    // Mismatched X-CSRF-Token -> 403
    const wrongCsrf = await agent
      .put("/api/v1/auth/me")
      .set("X-CSRF-Token", "000000000000000000000000000000000000000000000000")
      .send({ name: "Should Fail" });
    expect(wrongCsrf.status).toBe(403);

    // Spoofed external Referer -> 403
    const badReferer = await agent
      .put("/api/v1/auth/me")
      .set("Referer", "https://evil-attacker.example/csrf.html")
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "Should Fail" });
    expect(badReferer.status).toBe(403);

    // Matching CSRF cookie + header + allowed origin -> 200
    const okReq = await agent
      .put("/api/v1/auth/me")
      .set("Origin", "http://localhost:5173")
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "CSRF Verified" });
    expect(okReq.status).toBe(200);
  });

  test("RBAC wrong-role access, vendor 6-state approval gating, suspended account, and vendor/customer ownership", async () => {
    await resetAuthDb();

    const category = await Category.create({
      name: "Audio",
      slug: "audio",
      description: "Audio gear",
    });

    // 1. Setup Customer A, Customer B, Approved Vendor A, Approved Vendor B, Pending Vendor C, Suspended User D
    const custAAgent = request.agent(app);
    const custAReg = await custAAgent.post("/api/v1/auth/register").send({
      name: "Customer Alpha",
      email: "custA@test.local",
      accountType: "customer",
      password: "Password123",
    });
    const custB = await User.create({
      name: "Customer Beta",
      email: "custB@test.local",
      passwordHash: await bcrypt.hash("Password123", 10),
      role: "customer",
    });
    const custBAgent = request.agent(app);
    await custBAgent
      .post("/api/v1/auth/login")
      .send({ email: "custB@test.local", password: "Password123" });

    const vendAAgent = request.agent(app);
    const vendAReg = await vendAAgent.post("/api/v1/auth/register").send({
      name: "Vendor Alpha",
      email: "vendA@test.local",
      accountType: "vendor",
      businessName: "Alpha Store",
      password: "Password123",
    });
    const vendACsrf = vendAReg.body.data.csrfToken;

    const vendBAgent = request.agent(app);
    const vendBReg = await vendBAgent.post("/api/v1/auth/register").send({
      name: "Vendor Beta",
      email: "vendB@test.local",
      accountType: "vendor",
      businessName: "Beta Store",
      password: "Password123",
    });
    const vendBCsrf = vendBReg.body.data.csrfToken;

    // Newly registered Pending vendor can view /vendors/me, but is blocked 403 from publishing products
    expect((await vendAAgent.get("/api/v1/vendors/me")).status).toBe(200);
    const pendingBlocked = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Blocked Pending Mic",
        categoryId: String(category._id),
        description: "Should fail because vendor is still Pending approval.",
        pricePaise: 250000,
        stock: 5,
      });
    expect(pendingBlocked.status).toBe(403);
    expect(pendingBlocked.body.message).toMatch(/Pending/i);

    // Verify other non-Approved states (Under Review, Correction Required, Rejected) remain blocked
    for (const status of ["Under Review", "Correction Required", "Rejected"]) {
      await VendorProfile.updateOne(
        { userId: vendAReg.body.data.user._id },
        { $set: { approvalStatus: status } }
      );
      const stateBlock = await vendAAgent.get("/api/v1/products/my");
      expect(stateBlock.status).toBe(403);
      expect(stateBlock.body.message).toContain(status);
    }

    // Wrong-role checks: Customer hitting Admin or Vendor endpoints -> 403
    expect((await custAAgent.get("/api/v1/admin/dashboard")).status).toBe(403);
    expect(
      (
        await custAAgent
          .post("/api/v1/categories")
          .set("X-CSRF-Token", custAReg.body.data.csrfToken)
          .send({ name: "Hack Cat" })
      ).status
    ).toBe(403);
    expect((await custAAgent.get("/api/v1/vendors/me")).status).toBe(403);
    expect((await vendAAgent.get("/api/v1/cart")).status).toBe(403);

    // Approve both Vendor A and Vendor B
    await VendorProfile.updateMany({}, { $set: { approvalStatus: "Approved" } });

    // Vendor A creates a product -> 201
    const createdProd = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Alpha Studio Headphones",
        categoryId: String(category._id),
        description: "Studio reference headphones exclusively owned by Alpha Store.",
        pricePaise: 450000,
        stock: 10,
      });
    expect(createdProd.status).toBe(201);
    const productId = createdProd.body.data.product._id;

    // Vendor B tries to update/delete Vendor A's product -> 403 Ownership failure
    const vendBUpdate = await vendBAgent
      .put(`/api/v1/products/${productId}`)
      .set("X-CSRF-Token", vendBCsrf)
      .send({ stock: 99 });
    expect(vendBUpdate.status).toBe(403);
    expect(vendBUpdate.body.message).toMatch(/Ownership check failed/i);

    const vendBDelete = await vendBAgent
      .delete(`/api/v1/products/${productId}`)
      .set("X-CSRF-Token", vendBCsrf);
    expect(vendBDelete.status).toBe(403);

    // Vendor A deletes own product cleanly -> 200
    const vendADelete = await vendAAgent
      .delete(`/api/v1/products/${productId}`)
      .set("X-CSRF-Token", vendACsrf);
    expect(vendADelete.status).toBe(200);

    // Customer ownership check on Order
    const custAOrder = await Order.create({
      customerId: custAReg.body.data.user._id,
      orderNumber: "VS-OWN-1001",
      shippingAddress: {
        fullName: "Customer Alpha",
        phone: "9876543210",
        addressLine: "123 Anna Nagar",
        city: "Chennai",
        state: "Tamil Nadu",
        postalCode: "600040",
      },
      subtotalPaise: 450000,
      totalAmountPaise: 450000,
    });

    // Customer A can read own order; Customer B receives 403 Ownership error
    expect((await custAAgent.get(`/api/v1/orders/${custAOrder._id}`)).status).toBe(200);
    const crossCustomerOrder = await custBAgent.get(`/api/v1/orders/${custAOrder._id}`);
    expect(crossCustomerOrder.status).toBe(403);
    expect(crossCustomerOrder.body.message).toMatch(/Ownership check failed/i);
    expect(String(custB._id)).not.toBe(String(custAReg.body.data.user._id));

    // Suspended account check: suspending Customer A immediately blocks /auth/me AND future logins
    await User.updateOne(
      { _id: custAReg.body.data.user._id },
      { $set: { accountStatus: "suspended" } }
    );
    expect((await custAAgent.get("/api/v1/auth/me")).status).toBe(403);
    const suspendedLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "custA@test.local", password: "Password123" });
    expect(suspendedLogin.status).toBe(403);

    // Suspended vendor check: suspending Vendor B's business profile blocks login & /auth/me
    await VendorProfile.updateOne(
      { userId: vendBReg.body.data.user._id },
      { $set: { approvalStatus: "Suspended" } }
    );
    expect((await vendBAgent.get("/api/v1/auth/me")).status).toBe(403);
    const suspendedVendorLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "vendB@test.local", password: "Password123" });
    expect(suspendedVendorLogin.status).toBe(403);
  });

  test("Single-use cryptographic password reset flow blocks reuse and expired tokens", async () => {
    await resetAuthDb();

    await User.create({
      name: "Reset User",
      email: "reset@test.local",
      passwordHash: await bcrypt.hash("OldPass123", 10),
      role: "customer",
    });

    // Non-existent email returns exact same non-enumerating HTTP response as existing account
    const missingForgotRes = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email: "nobody@test.local" });
    expect(missingForgotRes.status).toBe(200);

    // Invoke service directly with test adapter capturing token without printing logs
    let capturedRawToken = null;
    const resetInit = await requestPasswordReset(
      { email: "reset@test.local" },
      {
        resetAdapter: async ({ rawToken, expiresAt }) => {
          capturedRawToken = rawToken;
          return { delivered: false, mode: "test-capture", expiresAt };
        },
      }
    );
    expect(resetInit.message).toMatch(/If an active account/i);
    expect(capturedRawToken).toBeTruthy();

    // Database stores hash ONLY, never raw token
    const storedUser = await User.findOne({ email: "reset@test.local" }).select(
      "+passwordResetTokenHash"
    );
    expect(storedUser.passwordResetTokenHash).not.toBe(capturedRawToken);

    // Valid token resets password once -> 200
    const resetRes = await request(app).post("/api/v1/auth/reset-password").send({
      token: capturedRawToken,
      password: "NewPassword123",
    });
    expect(resetRes.status).toBe(200);

    // Single-use guarantee: reusing same token fails 400
    const reuseRes = await request(app).post("/api/v1/auth/reset-password").send({
      token: capturedRawToken,
      password: "AnotherPassword123",
    });
    expect(reuseRes.status).toBe(400);

    // Expired reset token rejected cleanly with 400
    let expiredRawToken = null;
    await requestPasswordReset(
      { email: "reset@test.local" },
      {
        resetAdapter: async ({ rawToken }) => {
          expiredRawToken = rawToken;
          return { delivered: false, mode: "test-capture" };
        },
      }
    );
    await User.updateOne(
      { email: "reset@test.local" },
      { $set: { passwordResetExpiresAt: new Date(Date.now() - 60000) } }
    );
    const expiredResetRes = await request(app).post("/api/v1/auth/reset-password").send({
      token: expiredRawToken,
      password: "ExpiredAttempt123",
    });
    expect(expiredResetRes.status).toBe(400);

    // Verify new password logs in while old password fails
    expect(
      (
        await request(app)
          .post("/api/v1/auth/login")
          .send({ email: "reset@test.local", password: "OldPass123" })
      ).status
    ).toBe(401);
    expect(
      (
        await request(app)
          .post("/api/v1/auth/login")
          .send({ email: "reset@test.local", password: "NewPassword123" })
      ).status
    ).toBe(200);
  });
});
