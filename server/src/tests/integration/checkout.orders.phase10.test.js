import bcrypt from "bcrypt";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/db.js";
import { getActiveMongoUri } from "../../config/env.js";
import { createRateLimiter } from "../../middleware/rate-limit.middleware.js";
import {
  ActivityLog,
  Address,
  Cart,
  Category,
  Coupon,
  Notification,
  Order,
  Payment,
  Product,
  Review,
  User,
  VendorOrder,
  VendorProfile,
} from "../../models/index.js";

const app = createApp({
  rateLimiter: createRateLimiter({ max: 2000 }),
  authLimiter: createRateLimiter({ max: 2000 }),
});

describe("Phase 10 – Multi-Vendor Checkout, Sub-Orders, State Machine & Simulated Payments", () => {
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
      Cart.syncIndexes(),
      Address.syncIndexes(),
      Coupon.syncIndexes(),
      Order.syncIndexes(),
      VendorOrder.syncIndexes(),
      Payment.syncIndexes(),
      Notification.syncIndexes(),
      ActivityLog.syncIndexes(),
      Review.syncIndexes(),
    ]);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === "vendorsphere_test") {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  async function resetPhase10Db() {
    expect(mongoose.connection.name).toBe("vendorsphere_test");
    await Promise.all([
      User.deleteMany({}),
      VendorProfile.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Address.deleteMany({}),
      Coupon.deleteMany({}),
      Order.deleteMany({}),
      VendorOrder.deleteMany({}),
      Payment.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
      Review.deleteMany({}),
    ]);
  }

  async function setupPhase10Fixtures() {
    await resetPhase10Db();

    await User.create({
      name: "Admin Ten",
      email: "admin10@test.local",
      passwordHash: await bcrypt.hash("AdminPass123", 10),
      role: "admin",
      accountStatus: "active",
      isActive: true,
    });
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent
      .post("/api/v1/auth/login")
      .send({ email: "admin10@test.local", password: "AdminPass123" });

    const custAAgent = request.agent(app);
    const custAReg = await custAAgent.post("/api/v1/auth/register").send({
      name: "Aarav Ten",
      email: "aarav10@test.local",
      accountType: "customer",
      password: "Password123",
    });

    const custBAgent = request.agent(app);
    const custBReg = await custBAgent.post("/api/v1/auth/register").send({
      name: "Diya Ten",
      email: "diya10@test.local",
      accountType: "customer",
      password: "Password123",
    });

    const vendAAgent = request.agent(app);
    const vendAReg = await vendAAgent.post("/api/v1/auth/register").send({
      name: "Vendor Alpha Ten",
      email: "venda10@test.local",
      accountType: "vendor",
      businessName: "Vendor Alpha Tech",
      businessCategory: "Computers",
      password: "Password123",
    });

    const vendBAgent = request.agent(app);
    const vendBReg = await vendBAgent.post("/api/v1/auth/register").send({
      name: "Vendor Beta Ten",
      email: "vendb10@test.local",
      accountType: "vendor",
      businessName: "Vendor Beta Gear",
      businessCategory: "Accessories",
      password: "Password123",
    });

    const unappVendorAgent = request.agent(app);
    const unappReg = await unappVendorAgent.post("/api/v1/auth/register").send({
      name: "Pending Vendor Ten",
      email: "vendc10@test.local",
      accountType: "vendor",
      businessName: "Unapproved Beta",
      businessCategory: "Audio",
      password: "Password123",
    });

    await VendorProfile.updateOne(
      { userId: vendAReg.body.data.user._id },
      { $set: { approvalStatus: "Approved", isActive: true, commissionRate: 7 } }
    );
    await VendorProfile.updateOne(
      { userId: vendBReg.body.data.user._id },
      { $set: { approvalStatus: "Approved", isActive: true, commissionRate: 5 } }
    );

    const vendAProfile = await VendorProfile.findOne({ userId: vendAReg.body.data.user._id }).lean();
    const vendBProfile = await VendorProfile.findOne({ userId: vendBReg.body.data.user._id }).lean();
    const unappProfile = await VendorProfile.findOne({ userId: unappReg.body.data.user._id }).lean();

    const cat = await Category.create({ name: "Tech Hardware", slug: "tech-hardware", isActive: true });

    const [laptop, keyboard, mouse, limitedItem, unapprovedProd] = await Product.create([
      {
        vendorId: vendAProfile._id,
        categoryId: cat._id,
        productName: "ProBook Laptop",
        slug: "probook-laptop-10",
        sku: "P10-LAP-1",
        description: "Multi-vendor checkout laptop item.",
        pricePaise: 4000000, // ₹40,000
        stock: 5,
        approvalStatus: "Approved",
        productStatus: "Active",
        images: ["/images/products/probook-14-laptop.jpg"],
      },
      {
        vendorId: vendAProfile._id,
        categoryId: cat._id,
        productName: "Odd-Paise Mechanical Keyboard",
        slug: "mech-keyboard-10",
        sku: "P10-KBD-2",
        description: "Keyboard priced cleanly for paise rounding test.",
        pricePaise: 1005, // ₹10.05 (with 7% commission -> round(70.35) = 70 paise)
        stock: 10,
        approvalStatus: "Approved",
        productStatus: "Active",
        images: ["/images/products/mechanical-keyboard.jpg"],
      },
      {
        vendorId: vendBProfile._id,
        categoryId: cat._id,
        productName: "Wireless Mouse",
        slug: "wireless-mouse-10",
        sku: "P10-MSE-3",
        description: "Mouse sold by Vendor B.",
        pricePaise: 100000, // ₹1,000
        stock: 8,
        approvalStatus: "Approved",
        productStatus: "Active",
        images: ["/images/products/wireless-mouse.jpg"],
      },
      {
        vendorId: vendBProfile._id,
        categoryId: cat._id,
        productName: "Single-Unit Limited DAC",
        slug: "limited-dac-10",
        sku: "P10-LIM-4",
        description: "Used for concurrent purchase stock protection test.",
        pricePaise: 50000, // ₹500
        stock: 1,
        approvalStatus: "Approved",
        productStatus: "Active",
        images: ["/images/products/usbc-dock.jpg"],
      },
      {
        vendorId: unappProfile._id,
        categoryId: cat._id,
        productName: "Blocked Unapproved Product",
        slug: "blocked-unapproved-10",
        sku: "P10-BLK-5",
        description: "Owned by Pending vendor.",
        pricePaise: 30000,
        stock: 10,
        approvalStatus: "Approved",
        productStatus: "Active",
      },
    ]);

    const addrRes = await custAAgent
      .post("/api/v1/addresses")
      .set("X-CSRF-Token", custAReg.body.data.csrfToken)
      .send({
        label: "Home",
        fullName: "Aarav Ten",
        phone: "9876543210",
        addressLine: "123 Anna Salai",
        city: "Chennai",
        state: "Tamil Nadu",
        postalCode: "600002",
        country: "India",
      });

    const addrBRes = await custBAgent
      .post("/api/v1/addresses")
      .set("X-CSRF-Token", custBReg.body.data.csrfToken)
      .send({
        label: "Hostel",
        fullName: "Diya Ten",
        phone: "9876543211",
        addressLine: "45 Adyar Main Rd",
        city: "Chennai",
        state: "Tamil Nadu",
        postalCode: "600020",
        country: "India",
      });

    await Coupon.create({
      code: "TENOFF",
      discountType: "percentage",
      discountValue: 10,
      minimumOrderAmountPaise: 10000,
      expiryDate: new Date("2028-01-01T00:00:00.000Z"),
      usageLimit: 50,
      isActive: true,
    });

    return {
      adminAgent,
      adminCsrf: adminLogin.body.data.csrfToken,
      custAAgent,
      custACsrf: custAReg.body.data.csrfToken,
      custAId: custAReg.body.data.user._id,
      custAAddressId: addrRes.body.data.address._id,
      custBAgent,
      custBCsrf: custBReg.body.data.csrfToken,
      custBId: custBReg.body.data.user._id,
      custBAddressId: addrBRes.body.data.address._id,
      vendAAgent,
      vendACsrf: vendAReg.body.data.csrfToken,
      vendAProfile,
      vendBAgent,
      vendBCsrf: vendBReg.body.data.csrfToken,
      vendBProfile,
      laptop,
      keyboard,
      mouse,
      limitedItem,
      unapprovedProd,
    };
  }

  test("Multi-vendor checkout splits 1 parent Order + 2 VendorOrders, calculates exact paise commission & coupon, deducts stock, clears cart & replays idempotency", async () => {
    const {
      custAAgent,
      custACsrf,
      custAAddressId,
      vendAAgent,
      vendBAgent,
      vendAProfile,
      vendBProfile,
      laptop,
      keyboard,
      mouse,
    } = await setupPhase10Fixtures();

    // Empty cart checkout must reject cleanly 400
    expect(
      (
        await custAAgent
          .post("/api/v1/orders/checkout")
          .set("X-CSRF-Token", custACsrf)
          .send({ addressId: custAAddressId, paymentMethod: "simulated_upi" })
      ).status
    ).toBe(400);

    // Add Vendor A items (Keyboard odd paise 1005 + Mouse Vendor B + Laptop later)
    await custAAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custACsrf)
      .send({ productId: String(laptop._id), quantity: 1 });
    await custAAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custACsrf)
      .send({ productId: String(keyboard._id), quantity: 1 });
    await custAAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custACsrf)
      .send({ productId: String(mouse._id), quantity: 2 });

    // Mutate Mouse DB price AFTER cart add -> server must recalculate using latest MongoDB price!
    await Product.updateOne({ _id: mouse._id }, { $set: { pricePaise: 150000 } });

    const idemKey = "idem-multi-vendor-test-001";
    const checkoutRes = await custAAgent
      .post("/api/v1/orders/checkout")
      .set("X-CSRF-Token", custACsrf)
      .send({
        addressId: custAAddressId,
        couponCode: "TENOFF",
        paymentMethod: "simulated_upi",
        paymentOutcome: "success",
        idempotencyKey: idemKey,
      });

    expect(checkoutRes.status).toBe(201);
    const { order, vendorOrders, payment } = checkoutRes.body.data;

    // 1 Parent Order + 2 VendorOrders + 1 Simulated Payment
    expect(vendorOrders).toHaveLength(2);
    expect(order.subOrders).toHaveLength(2);
    expect(payment.isSimulated).toBe(true);
    expect(payment.paymentStatus).toBe("Paid");
    expect(String(payment.orderId)).toBe(String(order._id));

    // Vendor A Subtotal = 4000000 + 1005 = 4001005 paise; 7% commission = Math.round(4001005 * 7 / 100) = 280070
    const subA = vendorOrders.find((vo) => String(vo.vendorId._id || vo.vendorId) === String(vendAProfile._id));
    expect(subA.productSnapshots).toHaveLength(2);
    expect(subA.subtotalPaise).toBe(4001005);
    expect(subA.commissionAmountPaise).toBe(280070);
    expect(subA.vendorEarningsPaise).toBe(4001005 - 280070);

    // Vendor B Subtotal = 2 * 150000 (updated price!) = 300000 paise; 5% commission = 15000
    const subB = vendorOrders.find((vo) => String(vo.vendorId._id || vo.vendorId) === String(vendBProfile._id));
    expect(subB.productSnapshots).toHaveLength(1);
    expect(subB.subtotalPaise).toBe(300000);
    expect(subB.commissionAmountPaise).toBe(15000);
    expect(subB.vendorEarningsPaise).toBe(285000);

    // Parent subtotal = 4301005; free shipping (>= 100000); 10% coupon = Math.round(430100.5) = 430101
    expect(order.subtotalPaise).toBe(4301005);
    expect(order.shippingFeePaise).toBe(0);
    expect(order.discountPaise).toBe(430101);
    expect(order.totalAmountPaise).toBe(4301005 - 430101);

    // Stock reduced accurately & cart cleared cleanly
    expect((await Product.findById(laptop._id).lean()).stock).toBe(4);
    expect((await Product.findById(keyboard._id).lean()).stock).toBe(9);
    expect((await Product.findById(mouse._id).lean()).stock).toBe(6);
    expect((await custAAgent.get("/api/v1/cart")).body.data.cart.items).toHaveLength(0);

    // Each vendor only sees their own sub-order
    const vendAList = await vendAAgent.get("/api/v1/vendor-orders/my");
    expect(vendAList.body.data.vendorOrders).toHaveLength(1);
    expect(vendAList.body.data.vendorOrders[0].productSnapshots).toHaveLength(2);

    const vendBList = await vendBAgent.get("/api/v1/vendor-orders/my");
    expect(vendBList.body.data.vendorOrders).toHaveLength(1);
    expect(vendBList.body.data.vendorOrders[0].productSnapshots).toHaveLength(1);

    // Idempotency replay: even after cart is now empty, repeating same idempotencyKey returns existing order cleanly (200) without re-deducting stock!
    const replayRes = await custAAgent
      .post("/api/v1/orders/checkout")
      .set("X-CSRF-Token", custACsrf)
      .send({
        addressId: custAAddressId,
        couponCode: "TENOFF",
        paymentMethod: "simulated_upi",
        idempotencyKey: idemKey,
      });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.data.idempotentReplay).toBe(true);
    expect(String(replayRes.body.data.order._id)).toBe(String(order._id));
    expect((await Product.findById(laptop._id).lean()).stock).toBe(4);
  });

  test("Checkout edge validation, concurrent stock oversell prevention, and failed payment + retry recovery", async () => {
    const {
      custAAgent,
      custACsrf,
      custAAddressId,
      custBAgent,
      custBCsrf,
      custBId,
      custBAddressId,
      limitedItem,
      mouse,
      unapprovedProd,
    } = await setupPhase10Fixtures();

    // 1. Concurrent purchase test: 2 customers buy the last 1 unit simultaneously -> only 1 succeeds, stock stays 0 (never -1!)
    await custAAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custACsrf)
      .send({ productId: String(limitedItem._id), quantity: 1 });
    await custBAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custBCsrf)
      .send({ productId: String(limitedItem._id), quantity: 1 });

    const [resA, resB] = await Promise.all([
      custAAgent
        .post("/api/v1/orders/checkout")
        .set("X-CSRF-Token", custACsrf)
        .send({ addressId: custAAddressId, paymentMethod: "simulated" }),
      custBAgent
        .post("/api/v1/orders/checkout")
        .set("X-CSRF-Token", custBCsrf)
        .send({ addressId: custBAddressId, paymentMethod: "simulated" }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);
    expect((await Product.findById(limitedItem._id).lean()).stock).toBe(0);

    // 2. Inactive/Unapproved vendor validation during checkout (add then deactivate/unapprove item)
    await custBAgent.delete("/api/v1/cart").set("X-CSRF-Token", custBCsrf);
    // Attempt checkout with foreign Customer A's addressId -> 404
    await custBAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custBCsrf)
      .send({ productId: String(mouse._id), quantity: 1 });
    const foreignAddrCheckout = await custBAgent
      .post("/api/v1/orders/checkout")
      .set("X-CSRF-Token", custBCsrf)
      .send({ addressId: custAAddressId, paymentMethod: "simulated" });
    expect(foreignAddrCheckout.status).toBe(404);

    // Put unapproved product manually into Customer B's cart (simulating vendor suspended after cart add) -> blocked 400
    await Cart.updateOne(
      { customerId: custBId },
      { $push: { items: { productId: unapprovedProd._id, vendorId: unapprovedProd.vendorId, quantity: 1 } } }
    );
    const unappCheckout = await custBAgent
      .post("/api/v1/orders/checkout")
      .set("X-CSRF-Token", custBCsrf)
      .send({ addressId: custBAddressId, paymentMethod: "simulated" });
    expect(unappCheckout.status).toBe(400);
    expect((await Product.findById(mouse._id).lean()).stock).toBe(8);

    // 3. Simulated Failed Payment Checkout -> 402, saves Failed Order + Failed Payment, ZERO stock deducted, Cart intact!
    await custBAgent.delete("/api/v1/cart").set("X-CSRF-Token", custBCsrf);
    await custBAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custBCsrf)
      .send({ productId: String(mouse._id), quantity: 2 });

    const failCheckout = await custBAgent
      .post("/api/v1/orders/checkout")
      .set("X-CSRF-Token", custBCsrf)
      .send({
        addressId: custBAddressId,
        paymentMethod: "simulated_card",
        paymentOutcome: "failure",
      });
    expect(failCheckout.status).toBe(402);
    const failedOrder = failCheckout.body.data.order;
    const failedPay = failCheckout.body.data.payment;
    expect(failedOrder.paymentStatus).toBe("Failed");
    expect(failedPay.paymentStatus).toBe("Failed");
    expect(failedPay.failureReason).toBeTruthy();
    // Stock untouched + shipping added (< ₹1,000 -> wait 2 * 100000 = 200000 >= 100000 free shipping)
    expect((await Product.findById(mouse._id).lean()).stock).toBe(8);
    expect((await custBAgent.get("/api/v1/cart")).body.data.cart.items).toHaveLength(1);

    // 4. Retry Simulated Payment succeeds -> 200, deducts stock, clears cart, links Paid payment!
    const retryRes = await custBAgent
      .post("/api/v1/payments/simulate")
      .set("X-CSRF-Token", custBCsrf)
      .send({
        orderId: String(failedOrder._id),
        paymentMethod: "simulated_upi",
        paymentOutcome: "success",
      });
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.order.paymentStatus).toBe("Paid");
    expect(retryRes.body.data.payment.paymentStatus).toBe("Paid");
    expect((await Product.findById(mouse._id).lean()).stock).toBe(6);
    expect((await custBAgent.get("/api/v1/cart")).body.data.cart.items).toHaveLength(0);

    // Cross-customer Payment ownership check -> Customer A blocked 403
    expect((await custAAgent.get(`/api/v1/payments/${failedPay._id}`)).status).toBe(403);
  });

  test("Order State Machine, Vendor isolation, Parent aggregation, Customer cancellation, Returns & Admin Audit overrides", async () => {
    const {
      adminAgent,
      adminCsrf,
      custAAgent,
      custACsrf,
      custAId,
      custAAddressId,
      custBAgent,
      custBCsrf,
      vendAAgent,
      vendACsrf,
      vendBAgent,
      vendBCsrf,
      vendAProfile,
      vendBProfile,
      laptop,
      mouse,
    } = await setupPhase10Fixtures();

    // Place 2-vendor order (Vendor A laptop + Vendor B mouse) using Cash on Delivery
    await custAAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custACsrf)
      .send({ productId: String(laptop._id), quantity: 1 });
    await custAAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custACsrf)
      .send({ productId: String(mouse._id), quantity: 1 });

    const codCheckout = await custAAgent
      .post("/api/v1/orders/checkout")
      .set("X-CSRF-Token", custACsrf)
      .send({
        addressId: custAAddressId,
        paymentMethod: "cash_on_delivery",
      });
    expect(codCheckout.status).toBe(201);
    const { order, vendorOrders } = codCheckout.body.data;
    expect(order.paymentStatus).toBe("Pending");

    const subA = vendorOrders.find((v) => String(v.vendorId._id || v.vendorId) === String(vendAProfile._id));
    const subB = vendorOrders.find((v) => String(v.vendorId._id || v.vendorId) === String(vendBProfile._id));

    // Ownership checks across Customer, Vendor, Admin
    expect((await custBAgent.get(`/api/v1/orders/${order._id}`)).status).toBe(403);
    expect(
      (
        await custBAgent
          .patch(`/api/v1/orders/${order._id}/cancel`)
          .set("X-CSRF-Token", custBCsrf)
          .send({})
      ).status
    ).toBe(403);
    expect((await vendBAgent.get(`/api/v1/vendor-orders/${subA._id}`)).status).toBe(403);
    expect(
      (
        await vendBAgent
          .patch(`/api/v1/vendor-orders/${subA._id}/status`)
          .set("X-CSRF-Token", vendBCsrf)
          .send({ status: "Confirmed" })
      ).status
    ).toBe(403);
    expect((await custAAgent.get("/api/v1/vendor-orders/my")).status).toBe(403);
    expect((await vendAAgent.get("/api/v1/admin/orders")).status).toBe(403);

    // Invalid jump Pending -> Delivered blocked 400
    expect(
      (
        await vendAAgent
          .patch(`/api/v1/vendor-orders/${subA._id}/status`)
          .set("X-CSRF-Token", vendACsrf)
          .send({ status: "Delivered" })
      ).status
    ).toBe(400);

    // Vendor A moves Confirmed -> Processing -> Shipped; Vendor B moves Confirmed -> Processing
    // Verifies Parent aggregate status updates dynamically!
    await vendAAgent
      .patch(`/api/v1/vendor-orders/${subA._id}/status`)
      .set("X-CSRF-Token", vendACsrf)
      .send({ status: "Confirmed" });
    await vendBAgent
      .patch(`/api/v1/vendor-orders/${subB._id}/status`)
      .set("X-CSRF-Token", vendBCsrf)
      .send({ status: "Confirmed" });

    await vendAAgent
      .patch(`/api/v1/vendor-orders/${subA._id}/status`)
      .set("X-CSRF-Token", vendACsrf)
      .send({ status: "Processing" });
    await vendAAgent
      .patch(`/api/v1/vendor-orders/${subA._id}/status`)
      .set("X-CSRF-Token", vendACsrf)
      .send({
        status: "Shipped",
        trackingInfo: { carrier: "BlueDart", trackingNumber: "BD-10101" },
      });

    // Customer cannot cancel once Vendor A already Shipped!
    expect(
      (
        await custAAgent
          .patch(`/api/v1/orders/${order._id}/cancel`)
          .set("X-CSRF-Token", custACsrf)
          .send({})
      ).status
    ).toBe(400);

    // Vendor A Delivered while Vendor B Confirmed -> Parent Order shows Processing (active non-shipped sibling)
    const delivARes = await vendAAgent
      .patch(`/api/v1/vendor-orders/${subA._id}/status`)
      .set("X-CSRF-Token", vendACsrf)
      .send({ status: "Delivered" });
    expect(delivARes.status).toBe(200);
    expect(delivARes.body.data.parentOrderStatus).toBe("Processing");

    // Delivered cannot move backwards to Processing via vendor endpoint -> 400
    expect(
      (
        await vendAAgent
          .patch(`/api/v1/vendor-orders/${subA._id}/status`)
          .set("X-CSRF-Token", vendACsrf)
          .send({ status: "Processing" })
      ).status
    ).toBe(400);

    // Vendor B Cancels subB -> restores Mouse stock (8) AND Parent Order adopts remaining active Vendor A's status ("Delivered") + settles COD Paid!
    const cancelBRes = await vendBAgent
      .patch(`/api/v1/vendor-orders/${subB._id}/status`)
      .set("X-CSRF-Token", vendBCsrf)
      .send({ status: "Cancelled", note: "Out of local hub stock" });
    expect(cancelBRes.status).toBe(200);
    expect(cancelBRes.body.data.parentOrderStatus).toBe("Delivered");
    expect((await Product.findById(mouse._id).lean()).stock).toBe(8);
    expect((await Order.findById(order._id).lean()).paymentStatus).toBe("Paid");

    // Review on delivered Laptop automatically receives isVerifiedPurchase: true!
    const reviewRes = await custAAgent
      .post("/api/v1/reviews")
      .set("X-CSRF-Token", custACsrf)
      .send({
        productId: String(laptop._id),
        rating: 5,
        comment: "Delivered quickly and verified purchase badge applied automatically.",
      });
    expect(reviewRes.status).toBe(201);
    expect(reviewRes.body.data.review.isVerifiedPurchase).toBe(true);

    // Customer requests Return on Delivered order -> moves Delivered -> Return Requested -> Vendor approves Returned
    const retReq = await custAAgent
      .patch(`/api/v1/orders/${order._id}/return`)
      .set("X-CSRF-Token", custACsrf)
      .send({ reason: "Screen bezel scratch noticed on unboxing." });
    expect(retReq.status).toBe(200);
    expect(retReq.body.data.order.orderStatus).toBe("Return Requested");

    const retDone = await vendAAgent
      .patch(`/api/v1/vendor-orders/${subA._id}/status`)
      .set("X-CSRF-Token", vendACsrf)
      .send({ status: "Returned", note: "Pickup completed" });
    expect(retDone.status).toBe(200);
    expect(retDone.body.data.parentOrderStatus).toBe("Returned");

    // Test Customer Eligible Cancel + Admin Override + ActivityLog on a fresh single-vendor Pending order
    await custAAgent
      .post("/api/v1/cart/items")
      .set("X-CSRF-Token", custACsrf)
      .send({ productId: String(mouse._id), quantity: 2 });
    const freshOrderRes = await custAAgent
      .post("/api/v1/orders/checkout")
      .set("X-CSRF-Token", custACsrf)
      .send({ addressId: custAAddressId, paymentMethod: "simulated_upi" });
    const freshOrder = freshOrderRes.body.data.order;
    expect((await Product.findById(mouse._id).lean()).stock).toBe(6);

    // Admin inspects all orders and performs an audited override
    const adminList = await adminAgent.get("/api/v1/admin/orders");
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.orders.length).toBeGreaterThanOrEqual(2);

    const adminOverride = await adminAgent
      .patch(`/api/v1/admin/orders/${freshOrder._id}/status`)
      .set("X-CSRF-Token", adminCsrf)
      .send({ orderStatus: "Confirmed", reason: "Verified high-priority order via support call." });
    expect(adminOverride.status).toBe(200);
    expect(adminOverride.body.data.order.orderStatus).toBe("Confirmed");
    expect(adminOverride.body.data.auditLogs[0].action).toBe("ADMIN_ORDER_OVERRIDE");

    // Customer still cancels eligible Confirmed order cleanly -> restores stock & sets Refunded!
    const custCancelRes = await custAAgent
      .patch(`/api/v1/orders/${freshOrder._id}/cancel`)
      .set("X-CSRF-Token", custACsrf)
      .send({ reason: "Changed delivery timing requirement." });
    expect(custCancelRes.status).toBe(200);
    expect(custCancelRes.body.data.order.orderStatus).toBe("Cancelled");
    expect(custCancelRes.body.data.order.paymentStatus).toBe("Refunded");
    expect((await Product.findById(mouse._id).lean()).stock).toBe(8);

    // Check Customer notifications persisted
    const custNotifs = await Notification.find({ userId: custAId }).lean();
    expect(custNotifs.length).toBeGreaterThanOrEqual(4);
  });
});
