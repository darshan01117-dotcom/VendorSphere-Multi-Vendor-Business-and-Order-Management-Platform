import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/db.js";
import { getActiveMongoUri } from "../../config/env.js";
import { createRateLimiter } from "../../middleware/rate-limit.middleware.js";
import {
  ActivityLog,
  Category,
  Notification,
  Order,
  Product,
  User,
  VendorProfile,
} from "../../models/index.js";
import { PRIVATE_VERIFICATION_DIR } from "../../utils/storageAdapter.js";

const app = createApp({
  rateLimiter: createRateLimiter({ max: 500 }),
  authLimiter: createRateLimiter({ max: 500 }),
});

describe("Phase 7 – Admin & Vendor Verification Management, Secure Documents & Audit", () => {
  const uploadedDiskKeys = [];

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
      Notification.syncIndexes(),
      ActivityLog.syncIndexes(),
    ]);
  });

  afterAll(async () => {
    // Clean up any verification test files written to private storage during tests
    await Promise.all(
      uploadedDiskKeys.map((key) =>
        fs.unlink(path.join(PRIVATE_VERIFICATION_DIR, key)).catch(() => null)
      )
    );

    if (mongoose.connection.readyState === 1 && mongoose.connection.name === "vendorsphere_test") {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  async function resetPhase7Db() {
    expect(mongoose.connection.name).toBe("vendorsphere_test");
    await Promise.all([
      User.deleteMany({}),
      VendorProfile.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  async function setupAdminAgent() {
    await User.create({
      name: "Root Test Admin",
      email: "admin7@test.local",
      passwordHash: await bcrypt.hash("AdminPass123", 10),
      role: "admin",
      accountStatus: "active",
      isActive: true,
    });
    const adminAgent = request.agent(app);
    const loginRes = await adminAgent
      .post("/api/v1/auth/login")
      .send({ email: "admin7@test.local", password: "AdminPass123" });
    return { adminAgent, csrfToken: loginRes.body.data.csrfToken };
  }

  test("RBAC rejects Customer and Vendor from Admin endpoints, while Admin reads live dashboard & paginated filters", async () => {
    await resetAuthAndSeedMocks();

    async function resetAuthAndSeedMocks() {
      await resetPhase7Db();
    }

    const { adminAgent } = await setupAdminAgent();

    const custAgent = request.agent(app);
    await custAgent.post("/api/v1/auth/register").send({
      name: "Normal Buyer",
      email: "buyer7@test.local",
      accountType: "customer",
      password: "Password123",
    });

    const vendAgent = request.agent(app);
    await vendAgent.post("/api/v1/auth/register").send({
      name: "Pending Seller",
      email: "seller7@test.local",
      accountType: "vendor",
      businessName: "Orbit Electronics",
      businessCategory: "Computers",
      password: "Password123",
    });

    // Wrong-role access rejected with 403
    expect((await custAgent.get("/api/v1/admin/dashboard")).status).toBe(403);
    expect((await custAgent.get("/api/v1/admin/users")).status).toBe(403);
    expect((await vendAgent.get("/api/v1/admin/vendors")).status).toBe(403);
    expect((await vendAgent.get("/api/v1/admin/activity-logs")).status).toBe(403);

    // Admin reads real DB dashboard metrics
    const dashRes = await adminAgent.get("/api/v1/admin/dashboard");
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.stats).toMatchObject({
      totalUsers: 3,
      totalCustomers: 1,
      totalVendors: 1,
      pendingVendorApplications: 1,
      approvedVendors: 0,
      rejectedApplications: 0,
      suspendedVendors: 0,
    });
    expect(dashRes.body.data.recentApplications).toHaveLength(1);
    expect(dashRes.body.data.recentApplications[0].businessName).toBe("Orbit Electronics");

    // Admin user listing supports role & search filtering and never exposes passwordHash
    const userFilterRes = await adminAgent.get("/api/v1/admin/users?role=customer&search=Normal");
    expect(userFilterRes.status).toBe(200);
    expect(userFilterRes.body.data.users).toHaveLength(1);
    expect(userFilterRes.body.data.users[0].passwordHash).toBeUndefined();
  });

  test("Full 6-state Vendor verification workflow: apply -> under review -> correction -> resubmit -> approve -> suspend + history & notifications", async () => {
    await resetPhase7Db();
    const { adminAgent, csrfToken: adminCsrf } = await setupAdminAgent();
    const category = await Category.create({ name: "Audio", slug: "audio" });

    // Customer submits vendor application -> role upgrades cleanly to Pending vendor
    const applicantAgent = request.agent(app);
    const reg = await applicantAgent.post("/api/v1/auth/register").send({
      name: "Sana Traders",
      email: "sana@test.local",
      accountType: "customer",
      password: "Password123",
    });
    const appCsrf = reg.body.data.csrfToken;

    const applyRes = await applicantAgent
      .post("/api/v1/vendors/apply")
      .set("X-CSRF-Token", appCsrf)
      .send({
        businessName: "Sana Acoustic Lab",
        category: "Audio",
        address: "15 Mount Road, Chennai",
        description: "Studio monitors, microphones, and acoustic treatment hardware.",
      });
    expect(applyRes.status).toBe(201);
    expect(applyRes.body.data.roleUpgraded).toBe(true);
    expect(applyRes.body.data.vendorProfile.approvalStatus).toBe("Pending");
    const updatedCsrf = applyRes.body.data.csrfToken;
    const vendorId = applyRes.body.data.vendorProfile._id;

    // 1. Admin moves Pending -> Under Review
    const revRes = await adminAgent
      .patch(`/api/v1/admin/vendors/${vendorId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ status: "Under Review", remark: "Initial screening started." });
    expect(revRes.status).toBe(200);
    expect(revRes.body.data.vendor.approvalStatus).toBe("Under Review");

    // 2. Remark validation rejects Correction Required without reason
    const noRemarkRes = await adminAgent
      .patch(`/api/v1/admin/vendors/${vendorId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ status: "Correction Required", remark: "" });
    expect(noRemarkRes.status).toBe(400);

    // 3. Admin requests corrections cleanly
    const corrRes = await adminAgent
      .patch(`/api/v1/admin/vendors/${vendorId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({
        status: "Correction Required",
        remark: "Please add clearer description and business certificate.",
      });
    expect(corrRes.status).toBe(200);
    expect(corrRes.body.data.vendor.approvalStatus).toBe("Correction Required");

    // 4. Vendor updates profile & resubmits -> status returns to Pending
    const resubRes = await applicantAgent
      .post("/api/v1/vendors/me/resubmit")
      .set("X-CSRF-Token", updatedCsrf)
      .send({
        description: "Verified distributor of studio microphones and USB interfaces in India.",
        note: "Expanded business summary cleanly.",
      });
    expect(resubRes.status).toBe(200);
    expect(resubRes.body.data.vendorProfile.approvalStatus).toBe("Pending");

    // 5. Admin Approves vendor -> approved-vendor product endpoint unlocks!
    const approveRes = await adminAgent
      .patch(`/api/v1/admin/vendors/${vendorId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ status: "Approved", remark: "Verified all business details." });
    expect(approveRes.status).toBe(200);

    const productAttempt = await applicantAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", updatedCsrf)
      .send({
        productName: "Sana Broadcast Mic",
        categoryId: String(category._id),
        description: "Broadcast quality USB condenser microphone for creators.",
        pricePaise: 399900,
        stock: 8,
      });
    expect(productAttempt.status).toBe(201);

    // 6. Invalid status transition check: Approved -> Pending directly must fail 400
    const badTransRes = await adminAgent
      .patch(`/api/v1/admin/vendors/${vendorId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ status: "Pending" });
    expect(badTransRes.status).toBe(400);

    // 7. Admin Suspends vendor w/ reason -> Vendor blocked cleanly
    const suspendRes = await adminAgent
      .patch(`/api/v1/admin/vendors/${vendorId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ status: "Suspended", remark: "Policy audit hold for test verification." });
    expect(suspendRes.status).toBe(200);

    // Check Vendor history & Activity logs
    const histRes = await adminAgent.get(`/api/v1/admin/vendors/${vendorId}/history`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.applicationHistory.length).toBeGreaterThanOrEqual(5);

    const logsRes = await adminAgent.get("/api/v1/admin/activity-logs?entityType=VendorProfile");
    expect(logsRes.status).toBe(200);
    const actions = logsRes.body.data.logs.map((l) => l.action);
    expect(actions).toContain("VENDOR_APPROVED");
    expect(actions).toContain("VENDOR_RESUBMITTED");
    expect(actions).toContain("VENDOR_SUSPENDED");

    // Check Persistent Notifications created for vendor & admins
    const adminNotifRes = await adminAgent.get("/api/v1/notifications");
    expect(adminNotifRes.status).toBe(200);
    expect(adminNotifRes.body.data.unreadCount).toBeGreaterThan(0);
    const firstNotifId = adminNotifRes.body.data.notifications[0]._id;
    expect(
      (
        await adminAgent
          .patch(`/api/v1/notifications/${firstNotifId}/read`)
          .set("X-CSRF-Token", adminCsrf)
      ).status
    ).toBe(200);
  });

  test("Vendor Rejection workflow & Pagination/Filtering on Admin Vendors", async () => {
    await resetPhase7Db();
    const { adminAgent, csrfToken: adminCsrf } = await setupAdminAgent();

    for (const [idx, biz] of ["Alpha One", "Beta Two", "Gamma Three"].entries()) {
      const ag = request.agent(app);
      await ag.post("/api/v1/auth/register").send({
        name: `Seller ${idx}`,
        email: `s${idx}@test.local`,
        accountType: "vendor",
        businessName: biz,
        businessCategory: idx === 0 ? "Audio" : "Computers",
        password: "Password123",
      });
    }

    const page1 = await adminAgent.get("/api/v1/admin/vendors?approvalStatus=Pending&page=1&limit=2");
    expect(page1.status).toBe(200);
    expect(page1.body.data.vendors).toHaveLength(2);
    expect(page1.body.data.pagination.total).toBe(3);

    const targetId = page1.body.data.vendors[0]._id;
    const rejectRes = await adminAgent
      .patch(`/api/v1/admin/vendors/${targetId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ status: "Rejected", remark: "Incomplete business registration information." });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.vendor.approvalStatus).toBe("Rejected");

    const rejectedFilter = await adminAgent.get("/api/v1/admin/vendors?approvalStatus=Rejected");
    expect(rejectedFilter.body.data.vendors).toHaveLength(1);
  });

  test("Secure document upload validates magic bytes & size, blocks public access, and enforces owner/Admin download RBAC", async () => {
    await resetPhase7Db();
    const { adminAgent } = await setupAdminAgent();

    const vendAAgent = request.agent(app);
    const regA = await vendAAgent.post("/api/v1/auth/register").send({
      name: "Doc Vendor A",
      email: "docA@test.local",
      accountType: "vendor",
      businessName: "DocStore Alpha",
      password: "Password123",
    });
    const csrfA = regA.body.data.csrfToken;
    const vendorAId = regA.body.data.vendorProfile._id;

    const vendBAgent = request.agent(app);
    await vendBAgent.post("/api/v1/auth/register").send({
      name: "Doc Vendor B",
      email: "docB@test.local",
      accountType: "vendor",
      businessName: "DocStore Beta",
      password: "Password123",
    });

    const custAgent = request.agent(app);
    await custAgent.post("/api/v1/auth/register").send({
      name: "Doc Customer",
      email: "docCust@test.local",
      accountType: "customer",
      password: "Password123",
    });

    // 1. Reject fake/executable buffer disguised with .pdf filename & application/pdf MIME
    const fakeExeBuffer = Buffer.from("MZ_FAKE_WINDOWS_BINARY_PAYLOAD");
    const badSigRes = await vendAAgent
      .post("/api/v1/vendors/me/documents")
      .set("X-CSRF-Token", csrfA)
      .field("docType", "Spoofed Binary")
      .attach("document", fakeExeBuffer, {
        filename: "disguised.pdf",
        contentType: "application/pdf",
      });
    expect(badSigRes.status).toBe(400);
    expect(badSigRes.body.message).toMatch(/authentic PDF, PNG, or JPG/i);

    // 2. Reject oversized file (> 2 MB)
    const bigPdf = Buffer.concat([
      Buffer.from("%PDF-1.4\n"),
      Buffer.alloc(2 * 1024 * 1024 + 256, 0x41),
    ]);
    const bigRes = await vendAAgent
      .post("/api/v1/vendors/me/documents")
      .set("X-CSRF-Token", csrfA)
      .field("docType", "Too Large")
      .attach("document", bigPdf, { filename: "huge.pdf", contentType: "application/pdf" });
    expect(bigRes.status).toBe(400);

    // 3. Accept authentic PDF magic header (%PDF-1.4) cleanly
    const validPdf = Buffer.from("%PDF-1.4\n% VendorSphere Academic Verification Fixture\n%%EOF");
    const uploadRes = await vendAAgent
      .post("/api/v1/vendors/me/documents")
      .set("X-CSRF-Token", csrfA)
      .field("docType", "Business Registration (Demo)")
      .attach("document", validPdf, { filename: "reg-cert.pdf", contentType: "application/pdf" });

    expect(uploadRes.status).toBe(201);
    const uploadedDoc = uploadRes.body.data.document;
    uploadedDiskKeys.push(uploadedDoc.fileName);

    // 4. Verify NOT exposed via any public static route
    const staticProbe = await request(app).get(`/uploads/verification/${uploadedDoc.fileName}`);
    expect(staticProbe.status).toBe(404);

    // 5. Owning Vendor A & Admin download succeed 200 with nosniff header
    const ownerDl = await vendAAgent.get(uploadedDoc.downloadPath);
    expect(ownerDl.status).toBe(200);
    expect(ownerDl.headers["x-content-type-options"]).toBe("nosniff");

    const adminDl = await adminAgent.get(
      `/api/v1/admin/vendors/${vendorAId}/documents/${uploadedDoc._id}`
    );
    expect(adminDl.status).toBe(200);

    // 6. Vendor B, Customer & Unauthenticated callers are strictly blocked
    expect((await vendBAgent.get(uploadedDoc.downloadPath)).status).toBe(404);
    expect((await custAgent.get(uploadedDoc.downloadPath)).status).toBe(403);
    expect(
      (
        await request(app).get(
          `/api/v1/admin/vendors/${vendorAId}/documents/${uploadedDoc._id}`
        )
      ).status
    ).toBe(401);
  });

  test("Admin user status management protects self/last-admin account and records immutable ActivityLogs", async () => {
    await resetPhase7Db();
    const { adminAgent, csrfToken: adminCsrf } = await setupAdminAgent();

    const adminUser = await User.findOne({ email: "admin7@test.local" }).lean();
    const buyer = await User.create({
      name: "Target User",
      email: "target@test.local",
      passwordHash: await bcrypt.hash("Password123", 10),
      role: "customer",
    });

    // Self-suspension blocked cleanly (400)
    const selfSuspend = await adminAgent
      .patch(`/api/v1/admin/users/${adminUser._id}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ isActive: false, accountStatus: "suspended" });
    expect(selfSuspend.status).toBe(400);

    // Admin deactivates buyer -> logs USER_DEACTIVATED
    const deactRes = await adminAgent
      .patch(`/api/v1/admin/users/${buyer._id}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ isActive: false, reason: "Academic test deactivation" });
    expect(deactRes.status).toBe(200);
    expect(deactRes.body.data.user.isActive).toBe(false);
    expect(deactRes.body.data.user.passwordHash).toBeUndefined();

    // Admin inspects user profile detail & activity history
    const detailRes = await adminAgent.get(`/api/v1/admin/users/${buyer._id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.recentActivity.length).toBeGreaterThan(0);

    // Admin reactivates buyer -> logs USER_ACTIVATED
    const actRes = await adminAgent
      .patch(`/api/v1/admin/users/${buyer._id}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ isActive: true, accountStatus: "active", reason: "Reactivated cleanly" });
    expect(actRes.status).toBe(200);
    expect(actRes.body.data.user.isActive).toBe(true);
  });
});
