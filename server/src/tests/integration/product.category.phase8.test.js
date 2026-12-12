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
import { PUBLIC_PRODUCT_UPLOADS_DIR } from "../../utils/storageAdapter.js";

const app = createApp({
  rateLimiter: createRateLimiter({ max: 1000 }),
  authLimiter: createRateLimiter({ max: 1000 }),
});

function createValidPngBuffer() {
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(32, 0x10),
  ]);
}

function createValidJpegBuffer() {
  return Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    Buffer.alloc(32, 0x20),
  ]);
}

function createValidWebpBuffer() {
  const header = Buffer.alloc(16, 0x00);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(28, 4);
  header.write("WEBP", 8, "ascii");
  return Buffer.concat([header, Buffer.alloc(24, 0x30)]);
}

describe("Phase 8 – Product, Category, Image Upload & Inventory Management", () => {
  const createdUploadKeys = new Set();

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
    await Promise.all(
      [...createdUploadKeys].map((key) =>
        fs.unlink(path.join(PUBLIC_PRODUCT_UPLOADS_DIR, key)).catch(() => null)
      )
    );

    if (mongoose.connection.readyState === 1 && mongoose.connection.name === "vendorsphere_test") {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  async function resetPhase8Db() {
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

  async function setupAdminAndActors() {
    await resetPhase8Db();

    await User.create({
      name: "Phase8 Admin",
      email: "admin8@test.local",
      passwordHash: await bcrypt.hash("AdminPass123", 10),
      role: "admin",
      accountStatus: "active",
      isActive: true,
    });
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent
      .post("/api/v1/auth/login")
      .send({ email: "admin8@test.local", password: "AdminPass123" });

    const customerAgent = request.agent(app);
    const custReg = await customerAgent.post("/api/v1/auth/register").send({
      name: "Phase8 Customer",
      email: "customer8@test.local",
      accountType: "customer",
      password: "Password123",
    });

    const vendAAgent = request.agent(app);
    const vendAReg = await vendAAgent.post("/api/v1/auth/register").send({
      name: "Vendor A Owner",
      email: "vendA8@test.local",
      accountType: "vendor",
      businessName: "Orion Studio Gear",
      businessCategory: "Electronics",
      password: "Password123",
    });

    const vendBAgent = request.agent(app);
    const vendBReg = await vendBAgent.post("/api/v1/auth/register").send({
      name: "Vendor B Owner",
      email: "vendB8@test.local",
      accountType: "vendor",
      businessName: "Pulse Acoustic Systems",
      businessCategory: "Audio",
      password: "Password123",
    });

    // Pending vendor C to confirm unapproved gating & admin approval rule
    const pendAgent = request.agent(app);
    const pendReg = await pendAgent.post("/api/v1/auth/register").send({
      name: "Pending Vendor C",
      email: "vendC8@test.local",
      accountType: "vendor",
      businessName: "Unverified Traders",
      businessCategory: "General",
      password: "Password123",
    });

    await VendorProfile.updateMany(
      { userId: { $in: [vendAReg.body.data.user._id, vendBReg.body.data.user._id] } },
      { $set: { approvalStatus: "Approved", isActive: true } }
    );

    return {
      adminAgent,
      adminCsrf: adminLogin.body.data.csrfToken,
      customerAgent,
      custCsrf: custReg.body.data.csrfToken,
      vendAAgent,
      vendACsrf: vendAReg.body.data.csrfToken,
      vendAUserId: vendAReg.body.data.user._id,
      vendBAgent,
      vendBCsrf: vendBReg.body.data.csrfToken,
      pendAgent,
      pendCsrf: pendReg.body.data.csrfToken,
      pendVendorId: pendReg.body.data.vendorProfile._id,
    };
  }

  test("Category CRUD, productCounts, active flags, and safe 409 deletion lock", async () => {
    const { adminAgent, adminCsrf, customerAgent, custCsrf, vendAAgent } =
      await setupAdminAndActors();

    // Non-admin rejected from category creation
    const custAttempt = await customerAgent
      .post("/api/v1/categories")
      .set("X-CSRF-Token", custCsrf)
      .send({ name: "Unauthorized Category" });
    expect(custAttempt.status).toBe(403);

    // Admin creates categories -> 201
    const catAudioRes = await adminAgent
      .post("/api/v1/categories")
      .set("X-CSRF-Token", adminCsrf)
      .send({ name: "Studio Audio", description: "Microphones and interfaces" });
    expect(catAudioRes.status).toBe(201);
    const audioCatId = catAudioRes.body.data.category._id;

    const catEmptyRes = await adminAgent
      .post("/api/v1/categories")
      .set("X-CSRF-Token", adminCsrf)
      .send({ name: "Temporary Category" });
    expect(catEmptyRes.status).toBe(201);
    const emptyCatId = catEmptyRes.body.data.category._id;

    // Duplicate category blocked 409
    const dupCat = await adminAgent
      .post("/api/v1/categories")
      .set("X-CSRF-Token", adminCsrf)
      .send({ name: "studio audio" });
    expect(dupCat.status).toBe(409);

    // Approved Vendor adds a product in Studio Audio
    const vendAProf = await VendorProfile.findOne({ businessName: "Orion Studio Gear" }).lean();
    await Product.create({
      vendorId: vendAProf._id,
      categoryId: audioCatId,
      productName: "Condenser Boom Mic",
      slug: "condenser-boom-mic",
      sku: "CAT-COUNT-01",
      description: "Professional broadcast microphone linked to Studio Audio category.",
      pricePaise: 450000,
      stock: 12,
      approvalStatus: "Approved",
      productStatus: "Active",
    });

    // Category listing returns accurate productCount & approvedProductCount
    const listRes = await vendAAgent.get("/api/v1/categories");
    expect(listRes.status).toBe(200);
    const audioListed = listRes.body.data.categories.find((c) => String(c._id) === String(audioCatId));
    expect(audioListed.productCount).toBe(1);
    expect(audioListed.approvedProductCount).toBe(1);

    // Delete linked category fails with 409 Conflict
    const delNonEmpty = await adminAgent
      .delete(`/api/v1/categories/${audioCatId}`)
      .set("X-CSRF-Token", adminCsrf);
    expect(delNonEmpty.status).toBe(409);

    // Admin updates & deactivates empty category -> 200
    const updEmpty = await adminAgent
      .put(`/api/v1/categories/${emptyCatId}`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ isActive: false, description: "Ready for archival removal" });
    expect(updEmpty.status).toBe(200);
    expect(updEmpty.body.data.category.isActive).toBe(false);

    // Delete empty category succeeds -> 200
    const delEmpty = await adminAgent
      .delete(`/api/v1/categories/${emptyCatId}`)
      .set("X-CSRF-Token", adminCsrf);
    expect(delEmpty.status).toBe(200);
  });

  test("Product creation defaults Pending, rejects invalid/duplicate SKU/tampering, and enforces ownership + moderation", async () => {
    const {
      adminAgent,
      adminCsrf,
      customerAgent,
      custCsrf,
      vendAAgent,
      vendACsrf,
      vendBAgent,
      vendBCsrf,
      pendAgent,
      pendCsrf,
    } = await setupAdminAndActors();

    const activeCat = await Category.create({
      name: "Workstations",
      slug: "workstations",
      isActive: true,
    });
    const inactiveCat = await Category.create({
      name: "Retired Category",
      slug: "retired-category",
      isActive: false,
    });

    // Pending vendor & customer blocked 403
    expect(
      (
        await pendAgent
          .post("/api/v1/products")
          .set("X-CSRF-Token", pendCsrf)
          .send({
            productName: "Illegal Pending Product",
            categoryId: String(activeCat._id),
            description: "Pending vendor cannot publish products.",
            pricePaise: 150000,
            stock: 4,
          })
      ).status
    ).toBe(403);

    expect(
      (
        await customerAgent
          .post("/api/v1/products")
          .set("X-CSRF-Token", custCsrf)
          .send({
            productName: "Customer Attempt",
            categoryId: String(activeCat._id),
            description: "Customers cannot create products.",
            pricePaise: 150000,
            stock: 4,
          })
      ).status
    ).toBe(403);

    // Strict validation: vendor cannot supply approvalStatus / vendorId / negative stock / low price
    const tamperRes = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Tamper Product",
        categoryId: String(activeCat._id),
        description: "Attempting self-approval should be rejected cleanly.",
        pricePaise: 250000,
        stock: 5,
        approvalStatus: "Approved",
      });
    expect(tamperRes.status).toBe(400);

    const invalidPayload = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Bad Price & Stock",
        categoryId: String(activeCat._id),
        description: "Too short",
        pricePaise: 50,
        stock: -3,
      });
    expect(invalidPayload.status).toBe(400);

    const badCategoryRef = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Missing Cat Ref",
        categoryId: String(new mongoose.Types.ObjectId()),
        description: "Category ID does not exist in database.",
        pricePaise: 150000,
        stock: 3,
      });
    expect(badCategoryRef.status).toBe(404);

    const inactiveCatAttempt = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Inactive Cat Item",
        categoryId: String(inactiveCat._id),
        description: "Should fail because category is deactivated.",
        pricePaise: 150000,
        stock: 3,
      });
    expect(inactiveCatAttempt.status).toBe(400);

    // Valid creation defaults to Pending approval
    const createRes = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Orion Mechanical Pro Deck",
        categoryId: String(activeCat._id),
        sku: "ORION-DECK-99",
        shortDescription: "Hot-swappable aluminum 75% keyboard",
        description: "Full CNC anodized chassis mechanical keyboard with silent tactile switches.",
        pricePaise: 899900,
        compareAtPricePaise: 1099900,
        stock: 15,
        lowStockThreshold: 4,
        specifications: [{ label: "Layout", value: "75% Compact" }],
      });
    expect(createRes.status).toBe(201);
    const productId = createRes.body.data.product._id;
    expect(createRes.body.data.product.approvalStatus).toBe("Pending");
    expect(createRes.body.data.product.isFeatured).toBe(false);

    // Duplicate SKU -> 409 Conflict
    const dupSkuRes = await vendBAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendBCsrf)
      .send({
        productName: "Pulse Clone Deck",
        categoryId: String(activeCat._id),
        sku: "orion-deck-99",
        description: "Same SKU lowercase attempt must conflict 409.",
        pricePaise: 499900,
        stock: 6,
      });
    expect(dupSkuRes.status).toBe(409);

    // Pending product MUST NOT appear publicly
    const pubListBefore = await request(app).get("/api/v1/products");
    expect(pubListBefore.status).toBe(200);
    expect(pubListBefore.body.data.products).toHaveLength(0);
    expect((await request(app).get(`/api/v1/products/${productId}`)).status).toBe(404);

    // Cross-vendor ownership checks: Vendor B blocked 403 on update, stock, delete
    expect(
      (
        await vendBAgent
          .put(`/api/v1/products/${productId}`)
          .set("X-CSRF-Token", vendBCsrf)
          .send({ productName: "Hijacked" })
      ).status
    ).toBe(403);
    expect(
      (
        await vendBAgent
          .patch(`/api/v1/products/${productId}/stock`)
          .set("X-CSRF-Token", vendBCsrf)
          .send({ stock: 2 })
      ).status
    ).toBe(403);
    expect(
      (
        await vendBAgent
          .delete(`/api/v1/products/${productId}`)
          .set("X-CSRF-Token", vendBCsrf)
      ).status
    ).toBe(403);

    // Vendor cannot approve own product via status endpoint -> 403
    expect(
      (
        await vendAAgent
          .patch(`/api/v1/products/${productId}/status`)
          .set("X-CSRF-Token", vendACsrf)
          .send({ approvalStatus: "Approved" })
      ).status
    ).toBe(403);

    // Admin rejection without reason -> 400; with reason -> 200 + Vendor notification
    expect(
      (
        await adminAgent
          .patch(`/api/v1/products/${productId}/status`)
          .set("X-CSRF-Token", adminCsrf)
          .send({ approvalStatus: "Rejected", rejectionReason: "No" })
      ).status
    ).toBe(400);

    const rejectRes = await adminAgent
      .patch(`/api/v1/products/${productId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({
        approvalStatus: "Rejected",
        rejectionReason: "Include switch actuation specs and box contents.",
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.product.approvalStatus).toBe("Rejected");

    // Vendor resubmits edited product -> returns to Pending and clears rejectionReason
    const resubmitRes = await vendAAgent
      .put(`/api/v1/products/${productId}`)
      .set("X-CSRF-Token", vendACsrf)
      .send({
        description:
          "CNC anodized aluminum 75% keyboard with 45g tactile switches, coiled cable, and spare keycaps.",
        resubmit: true,
      });
    expect(resubmitRes.status).toBe(200);
    expect(resubmitRes.body.data.product.approvalStatus).toBe("Pending");
    expect(resubmitRes.body.data.product.rejectionReason).toBeNull();

    // Admin approves & marks Featured -> 200 + appears publicly
    const approveRes = await adminAgent
      .patch(`/api/v1/products/${productId}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ approvalStatus: "Approved", isFeatured: true });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.product.approvalStatus).toBe("Approved");
    expect(approveRes.body.data.product.isFeatured).toBe(true);

    const pubDetail = await request(app).get(`/api/v1/products/${productId}`);
    expect(pubDetail.status).toBe(200);
    expect(pubDetail.body.data.product.productName).toBe("Orion Mechanical Pro Deck");

    // Negative stock blocked 400; valid stock update records inventoryHistory & stockState
    const negStock = await vendAAgent
      .patch(`/api/v1/products/${productId}/stock`)
      .set("X-CSRF-Token", vendACsrf)
      .send({ stock: -1 });
    expect(negStock.status).toBe(400);

    const lowStockRes = await vendAAgent
      .patch(`/api/v1/products/${productId}/stock`)
      .set("X-CSRF-Token", vendACsrf)
      .send({ stock: 3, lowStockThreshold: 4, reason: "Retail dispatch batch #2" });
    expect(lowStockRes.status).toBe(200);
    expect(lowStockRes.body.data.product.stockState).toBe("Low Stock");
    expect(lowStockRes.body.data.product.inventoryHistory).toHaveLength(2);

    // Admin notification + ActivityLog verification
    const vendNotifs = await vendAAgent.get("/api/v1/notifications");
    expect(vendNotifs.status).toBe(200);
    expect(vendNotifs.body.data.notifications.length).toBeGreaterThanOrEqual(2);

    const auditRes = await adminAgent.get("/api/v1/admin/activity-logs?entityType=Product");
    expect(auditRes.status).toBe(200);
    const actions = auditRes.body.data.logs.map((l) => l.action);
    expect(actions).toContain("PRODUCT_CREATED");
    expect(actions).toContain("PRODUCT_REJECTED");
    expect(actions).toContain("PRODUCT_APPROVED");
    expect(actions).toContain("PRODUCT_STOCK_UPDATED");
  });

  test("Product multi-image upload (JPEG/PNG/WebP), binary magic-byte security, oversized cap, primary toggle, delete & static serving", async () => {
    const {
      adminAgent,
      adminCsrf,
      vendAAgent,
      vendACsrf,
      vendBAgent,
      vendBCsrf,
    } = await setupAdminAndActors();

    const cat = await Category.create({ name: "Audio", slug: "audio", isActive: true });
    const prodRes = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Studio Monitor Pair",
        categoryId: String(cat._id),
        description: "Bi-amplified nearfield studio monitors with Kevlar woofers.",
        pricePaise: 1499900,
        stock: 9,
      });
    const productId = prodRes.body.data.product._id;

    // Cross-vendor upload attempt fails 403 before buffering/writing
    const wrongVendorUpload = await vendBAgent
      .post(`/api/v1/products/${productId}/images`)
      .set("X-CSRF-Token", vendBCsrf)
      .attach("images", createValidPngBuffer(), {
        filename: "spoof.png",
        contentType: "image/png",
      });
    expect(wrongVendorUpload.status).toBe(403);

    // Reject Windows PE executable disguised as .png -> 400
    const exeSpoof = Buffer.concat([Buffer.from("MZ\x90\x00"), Buffer.alloc(32, 0x00)]);
    const exeReject = await vendAAgent
      .post(`/api/v1/products/${productId}/images`)
      .set("X-CSRF-Token", vendACsrf)
      .attach("images", exeSpoof, { filename: "malware.png", contentType: "image/png" });
    expect(exeReject.status).toBe(400);

    // Reject oversized file (> 2 MB) -> 400
    const oversizedPng = Buffer.concat([
      createValidPngBuffer(),
      Buffer.alloc(2 * 1024 * 1024 + 512, 0x01),
    ]);
    const sizeReject = await vendAAgent
      .post(`/api/v1/products/${productId}/images`)
      .set("X-CSRF-Token", vendACsrf)
      .attach("images", oversizedPng, { filename: "huge.png", contentType: "image/png" });
    expect(sizeReject.status).toBe(400);

    // Upload valid PNG, JPEG, and WebP images -> 200
    const uploadRes = await vendAAgent
      .post(`/api/v1/products/${productId}/images`)
      .set("X-CSRF-Token", vendACsrf)
      .attach("images", createValidPngBuffer(), { filename: "front.png", contentType: "image/png" })
      .attach("images", createValidJpegBuffer(), { filename: "side.jpg", contentType: "image/jpeg" })
      .attach("images", createValidWebpBuffer(), { filename: "rear.webp", contentType: "image/webp" });
    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.data.uploadedCount).toBe(3);

    const gallery = uploadRes.body.data.product.mediaGallery;
    expect(gallery).toHaveLength(3);
    gallery.forEach((item) => createdUploadKeys.add(item.storageKey));

    // Verify public /uploads/products static route serves uploaded image with nosniff
    const firstStatic = await request(app).get(gallery[0].url);
    expect(firstStatic.status).toBe(200);
    expect(firstStatic.headers["x-content-type-options"]).toBe("nosniff");

    // Set 2nd image as primary
    const secondImgId = gallery[1]._id;
    const setPrimaryRes = await vendAAgent
      .patch(`/api/v1/products/${productId}/images/${secondImgId}/primary`)
      .set("X-CSRF-Token", vendACsrf);
    expect(setPrimaryRes.status).toBe(200);
    expect(setPrimaryRes.body.data.product.primaryImage).toBe(gallery[1].url);
    expect(setPrimaryRes.body.data.product.images[0]).toBe(gallery[1].url);

    // Delete 3rd image -> removes subdoc + unlinks file from disk
    const thirdImg = gallery[2];
    const delImgRes = await vendAAgent
      .delete(`/api/v1/products/${productId}/images/${thirdImg._id}`)
      .set("X-CSRF-Token", vendACsrf);
    expect(delImgRes.status).toBe(200);
    expect(delImgRes.body.data.product.mediaGallery).toHaveLength(2);
    await expect(
      fs.access(path.join(PUBLIC_PRODUCT_UPLOADS_DIR, thirdImg.storageKey))
    ).rejects.toThrow();

    // Admin can delete product -> cleans up remaining disk files
    const adminDelProd = await adminAgent
      .delete(`/api/v1/products/${productId}`)
      .set("X-CSRF-Token", adminCsrf);
    expect(adminDelProd.status).toBe(200);
    await expect(
      fs.access(path.join(PUBLIC_PRODUCT_UPLOADS_DIR, gallery[0].storageKey))
    ).rejects.toThrow();
  });

  test("Database search, category/vendor/price/rating/stock filters, sort, pagination, and SKU search RBAC", async () => {
    const { adminAgent, vendAAgent, vendAUserId } = await setupAdminAndActors();

    const vendAProfile = await VendorProfile.findOne({ userId: vendAUserId }).lean();
    const vendBProfile = await VendorProfile.findOne({
      businessName: "Pulse Acoustic Systems",
    }).lean();
    const pendProfile = await VendorProfile.findOne({
      businessName: "Unverified Traders",
    }).lean();

    const catTech = await Category.create({ name: "Displays", slug: "displays", isActive: true });
    const catAudio = await Category.create({ name: "Headsets", slug: "headsets", isActive: true });

    await Product.create([
      {
        vendorId: vendAProfile._id,
        categoryId: catTech._id,
        productName: "Alpha 4K Monitor",
        slug: "alpha-4k-monitor",
        sku: "SECRET-SKU-881",
        description: "Color-calibrated IPS monitor for creative studios.",
        pricePaise: 3200000,
        stock: 5,
        averageRating: 4.8,
        salesCount: 40,
        approvalStatus: "Approved",
        productStatus: "Active",
        isFeatured: true,
      },
      {
        vendorId: vendBProfile._id,
        categoryId: catAudio._id,
        productName: "Budget Studio Headset",
        slug: "budget-studio-headset",
        sku: "PULSE-H10",
        description: "Lightweight monitoring headphones.",
        pricePaise: 150000,
        stock: 0,
        averageRating: 3.5,
        salesCount: 90,
        approvalStatus: "Approved",
        productStatus: "Active",
      },
      {
        vendorId: vendBProfile._id,
        categoryId: catAudio._id,
        productName: "Draft Hidden Headset",
        slug: "draft-hidden-headset",
        sku: "PULSE-DRAFT",
        description: "Hidden draft should never be listed publicly.",
        pricePaise: 120000,
        stock: 10,
        approvalStatus: "Approved",
        productStatus: "Draft",
      },
      {
        vendorId: vendAProfile._id,
        categoryId: catTech._id,
        productName: "Suspended Panel",
        slug: "suspended-panel",
        sku: "SUSP-01",
        description: "Suspended item should not be visible publicly.",
        pricePaise: 990000,
        stock: 10,
        approvalStatus: "Suspended",
        productStatus: "Active",
      },
      {
        vendorId: pendProfile._id,
        categoryId: catTech._id,
        productName: "Unapproved Vendor Item",
        slug: "unapproved-vendor-item",
        sku: "UNAPP-01",
        description: "Approved product but vendor is Pending must stay hidden.",
        pricePaise: 500000,
        stock: 8,
        approvalStatus: "Approved",
        productStatus: "Active",
      },
    ]);

    // Public list: only the 2 Approved + Active + Approved-Vendor items
    const pubAll = await request(app).get("/api/v1/products?limit=12");
    expect(pubAll.status).toBe(200);
    expect(pubAll.body.data.pagination.total).toBe(2);

    // Public search DOES NOT expose internal SKU matching
    const pubSkuSearch = await request(app).get("/api/v1/products?search=SECRET-SKU-881");
    expect(pubSkuSearch.status).toBe(200);
    expect(pubSkuSearch.body.data.products).toHaveLength(0);

    // Authorized Vendor & Admin CAN search by SKU cleanly
    const vendSkuSearch = await vendAAgent.get("/api/v1/products/my?search=SECRET-SKU-881");
    expect(vendSkuSearch.status).toBe(200);
    expect(vendSkuSearch.body.data.products).toHaveLength(1);

    const adminSkuSearch = await adminAgent.get("/api/v1/admin/products?search=SECRET-SKU-881");
    expect(adminSkuSearch.status).toBe(200);
    expect(adminSkuSearch.body.data.products).toHaveLength(1);

    // Price, Stock, Category, Rating, and Sort filters on Public endpoint
    const filteredInStock = await request(app).get(
      "/api/v1/products?inStock=true&minPrice=2000000&minRating=4"
    );
    expect(filteredInStock.status).toBe(200);
    expect(filteredInStock.body.data.products).toHaveLength(1);
    expect(filteredInStock.body.data.products[0].productName).toBe("Alpha 4K Monitor");

    const catSlugRes = await request(app).get("/api/v1/products?category=headsets");
    expect(catSlugRes.status).toBe(200);
    expect(catSlugRes.body.data.products).toHaveLength(1);
    expect(catSlugRes.body.data.products[0].productName).toBe("Budget Studio Headset");

    const sortedPriceAsc = await request(app).get("/api/v1/products?sort=price_asc&page=1&limit=1");
    expect(sortedPriceAsc.status).toBe(200);
    expect(sortedPriceAsc.body.data.products[0].productName).toBe("Budget Studio Headset");
    expect(sortedPriceAsc.body.data.pagination.totalPages).toBe(2);
  });

  test("Upload endpoint enforces dedicated uploadRateLimiter (429 after quota)", async () => {
    const { vendAAgent, vendACsrf } = await setupAdminAndActors();
    const cat = await Category.create({ name: "Accessories", slug: "accessories", isActive: true });
    const prodRes = await vendAAgent
      .post("/api/v1/products")
      .set("X-CSRF-Token", vendACsrf)
      .send({
        productName: "Rate Limit Test Dock",
        categoryId: String(cat._id),
        description: "Dock for validating upload rate limits.",
        pricePaise: 299900,
        stock: 10,
      });
    const productId = prodRes.body.data.product._id;

    // Earlier upload test made 4 POST /products/:id/images calls from 127.0.0.1.
    // Loop remaining requests until uploadRateLimiter triggers HTTP 429 cleanly.
    let hit429 = false;
    for (let i = 0; i < 42; i++) {
      const res = await vendAAgent
        .post(`/api/v1/products/${productId}/images`)
        .set("X-CSRF-Token", vendACsrf);
      if (res.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);
  });
});
