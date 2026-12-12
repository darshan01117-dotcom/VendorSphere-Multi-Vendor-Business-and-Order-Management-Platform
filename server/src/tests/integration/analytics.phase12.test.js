import bcrypt from "bcrypt";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/db.js";
import { getActiveMongoUri } from "../../config/env.js";
import { createRateLimiter } from "../../middleware/rate-limit.middleware.js";
import {
  Category,
  Order,
  Payment,
  Product,
  User,
  VendorOrder,
  VendorProfile,
} from "../../models/index.js";

const app = createApp({
  rateLimiter: createRateLimiter({ max: 2000 }),
  authLimiter: createRateLimiter({ max: 2000 }),
});

describe("Phase 12 – Analytics Dashboards, Aggregations & RBAC Isolation", () => {
  beforeAll(async () => {
    const activeUri = getActiveMongoUri();
    expect(activeUri).toContain("vendorsphere_test");
    await connectDatabase({ uri: activeUri, quiet: true });
    expect(mongoose.connection.name).toBe("vendorsphere_test");
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === "vendorsphere_test") {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  async function signInAgent(email, password) {
    const agent = request.agent(app);
    const loginRes = await agent
      .post("/api/v1/auth/login")
      .send({ email, password });
    expect(loginRes.status).toBe(200);
    return agent;
  }

  test("enforces RBAC, date validation, empty datasets, and accurate Admin/Vendor/Customer aggregations", async () => {
    const passwordHash = await bcrypt.hash("AnalyticsPass123!", 10);

    const [adminUser, vendorUserA, vendorUserB, customer1, customer2] = await User.create([
      { name: "Admin One", email: "admin12@vendorsphere.test", passwordHash, role: "admin", isActive: true, accountStatus: "active" },
      { name: "Vendor A", email: "vendora12@vendorsphere.test", passwordHash, role: "vendor", isActive: true, accountStatus: "active" },
      { name: "Vendor B", email: "vendorb12@vendorsphere.test", passwordHash, role: "vendor", isActive: true, accountStatus: "active" },
      { name: "Customer 1", email: "cust1_12@vendorsphere.test", passwordHash, role: "customer", isActive: true, accountStatus: "active" },
      { name: "Customer 2", email: "cust2_12@vendorsphere.test", passwordHash, role: "customer", isActive: true, accountStatus: "active" },
    ]);

    const [vpA, vpB] = await VendorProfile.create([
      { userId: vendorUserA._id, businessName: "Alpha Tech", description: "Approved electronics vendor.", category: "Electronics", approvalStatus: "Approved", isActive: true, commissionRate: 0.1 },
      { userId: vendorUserB._id, businessName: "Beta Gear", description: "Approved accessories vendor.", category: "Electronics", approvalStatus: "Approved", isActive: true, commissionRate: 0.05 },
    ]);

    const cat = await Category.create({ name: "Electronics", slug: "electronics-12", isActive: true });

    const [prodA, prodB] = await Product.create([
      { vendorId: vpA._id, categoryId: cat._id, productName: "Alpha Laptop", slug: "alpha-laptop-12", sku: "ALP-12", shortDescription: "Alpha laptop short", description: "Alpha laptop full description", pricePaise: 5000000, stock: 10, lowStockThreshold: 5, salesCount: 2, isActive: true, approvalStatus: "Approved", productStatus: "Active" },
      { vendorId: vpB._id, categoryId: cat._id, productName: "Beta Mouse", slug: "beta-mouse-12", sku: "BET-12", shortDescription: "Beta mouse short", description: "Beta mouse full description", pricePaise: 100000, stock: 2, lowStockThreshold: 5, salesCount: 1, isActive: true, approvalStatus: "Approved", productStatus: "Active" },
    ]);

    const adminAgent = await signInAgent("admin12@vendorsphere.test", "AnalyticsPass123!");
    const vendorAAgent = await signInAgent("vendora12@vendorsphere.test", "AnalyticsPass123!");
    const cust1Agent = await signInAgent("cust1_12@vendorsphere.test", "AnalyticsPass123!");

    // 1. Empty dataset handling & invalid date rejection
    const emptyOverview = await adminAgent.get("/api/v1/admin/analytics/overview?preset=30d");
    expect(emptyOverview.status).toBe(200);
    expect(emptyOverview.body.data.overview.totalOrders).toBe(0);
    expect(emptyOverview.body.data.overview.grossSalesPaise).toBe(0);

    const invalidDateRes = await adminAgent.get(
      "/api/v1/admin/analytics/sales?preset=custom&startDate=2026-12-10&endDate=2026-12-01"
    );
    expect(invalidDateRes.status).toBe(400);

    // 2. Unauthenticated & cross-role RBAC checks
    const unauthRes = await request(app).get("/api/v1/admin/analytics/overview");
    expect(unauthRes.status).toBe(401);
    const custAdminRes = await cust1Agent.get("/api/v1/admin/analytics/overview");
    expect(custAdminRes.status).toBe(403);
    const vendorAdminRes = await vendorAAgent.get("/api/v1/admin/analytics/revenue");
    expect(vendorAdminRes.status).toBe(403);
    const custVendorRes = await cust1Agent.get("/api/v1/vendor/analytics/overview");
    expect(custVendorRes.status).toBe(403);

    // 3. Seed realistic Orders, VendorOrders & Payments
    const order1 = await Order.create({
      customerId: customer1._id,
      orderNumber: "ORD-12-001",
      shippingAddress: { fullName: "Customer 1", phone: "9999999999", addressLine: "Street 1", city: "Chennai", state: "TN", postalCode: "600001", country: "India" },
      productSnapshots: [
        { productId: prodA._id, vendorId: vpA._id, productName: prodA.productName, quantity: 1, unitPricePaise: 5000000, lineTotalPaise: 5000000 },
        { productId: prodB._id, vendorId: vpB._id, productName: prodB.productName, quantity: 1, unitPricePaise: 100000, lineTotalPaise: 100000 },
      ],
      subtotalPaise: 5100000,
      shippingFeePaise: 0,
      discountPaise: 0,
      totalAmountPaise: 5100000,
      paymentMethod: "simulated_upi",
      paymentStatus: "Paid",
      orderStatus: "Delivered",
    });

    await VendorOrder.create([
      {
        orderId: order1._id,
        vendorId: vpA._id,
        vendorName: vpA.businessName,
        customerId: customer1._id,
        productSnapshots: [{ productId: prodA._id, vendorId: vpA._id, productName: prodA.productName, quantity: 1, unitPricePaise: 5000000, lineTotalPaise: 5000000 }],
        subtotalPaise: 5000000,
        commissionRate: 0.1,
        commissionAmountPaise: 500000,
        vendorEarningsPaise: 4500000,
        fulfilmentStatus: "Delivered",
      },
      {
        orderId: order1._id,
        vendorId: vpB._id,
        vendorName: vpB.businessName,
        customerId: customer1._id,
        productSnapshots: [{ productId: prodB._id, vendorId: vpB._id, productName: prodB.productName, quantity: 1, unitPricePaise: 100000, lineTotalPaise: 100000 }],
        subtotalPaise: 100000,
        commissionRate: 0.05,
        commissionAmountPaise: 5000,
        vendorEarningsPaise: 95000,
        fulfilmentStatus: "Delivered",
      },
    ]);

    await Payment.create({
      orderId: order1._id,
      customerId: customer1._id,
      amountPaise: 5100000,
      paymentStatus: "Paid",
      paymentMethod: "simulated_upi",
      transactionReference: "SIM-12-001",
      isSimulated: true,
    });

    const order2 = await Order.create({
      customerId: customer2._id,
      orderNumber: "ORD-12-002",
      shippingAddress: { fullName: "Customer 2", phone: "8888888888", addressLine: "Street 2", city: "Bengaluru", state: "KA", postalCode: "560001", country: "India" },
      productSnapshots: [{ productId: prodB._id, vendorId: vpB._id, productName: prodB.productName, quantity: 1, unitPricePaise: 100000, lineTotalPaise: 100000 }],
      subtotalPaise: 100000,
      shippingFeePaise: 0,
      discountPaise: 0,
      totalAmountPaise: 100000,
      paymentMethod: "cash_on_delivery",
      paymentStatus: "Pending",
      orderStatus: "Cancelled",
    });

    await VendorOrder.create({
      orderId: order2._id,
      vendorId: vpB._id,
      vendorName: vpB.businessName,
      customerId: customer2._id,
      productSnapshots: [{ productId: prodB._id, vendorId: vpB._id, productName: prodB.productName, quantity: 1, unitPricePaise: 100000, lineTotalPaise: 100000 }],
      subtotalPaise: 100000,
      commissionRate: 0.05,
      commissionAmountPaise: 5000,
      vendorEarningsPaise: 95000,
      fulfilmentStatus: "Cancelled",
    });

    // 4. Verify Admin aggregations (no double-counting, excludes Cancelled from GMV/Commission)
    const adminOv = await adminAgent.get("/api/v1/admin/analytics/overview?preset=30d");
    expect(adminOv.status).toBe(200);
    expect(adminOv.body.data.overview.totalUsers).toBe(5);
    expect(adminOv.body.data.overview.totalOrders).toBe(2);
    expect(adminOv.body.data.overview.deliveredOrders).toBe(1);
    expect(adminOv.body.data.overview.cancelledOrders).toBe(1);
    expect(adminOv.body.data.overview.grossSalesPaise).toBe(5100000);
    expect(adminOv.body.data.overview.platformCommissionPaise).toBe(505000);
    expect(adminOv.body.data.overview.vendorEarningsPaise).toBe(4595000);

    // 5. Verify Vendor A sees ONLY Vendor A's metrics
    const vendorAOv = await vendorAAgent.get("/api/v1/vendor/analytics/overview?preset=30d");
    expect(vendorAOv.status).toBe(200);
    expect(vendorAOv.body.data.overview.totalOrders).toBe(1);
    expect(vendorAOv.body.data.overview.grossSalesPaise).toBe(5000000);
    expect(vendorAOv.body.data.overview.platformCommissionPaise).toBe(500000);
    expect(vendorAOv.body.data.overview.netVendorEarningsPaise).toBe(4500000);

    // 6. Verify Customer 1 sees ONLY Customer 1's metrics
    const cust1Ov = await cust1Agent.get("/api/v1/customer/analytics/overview?preset=30d");
    expect(cust1Ov.status).toBe(200);
    expect(cust1Ov.body.data.overview.totalOrders).toBe(1);
    expect(cust1Ov.body.data.overview.deliveredOrders).toBe(1);
    expect(cust1Ov.body.data.overview.totalCompletedPurchasesPaise).toBe(5100000);
  });
});
