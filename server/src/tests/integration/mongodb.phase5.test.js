import bcrypt from "bcrypt";
import mongoose from "mongoose";
import request from "supertest";
import app from "../../app.js";
import {
  checkTransactionSupport,
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
} from "../../config/db.js";
import { env, getActiveMongoUri } from "../../config/env.js";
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
  Wishlist,
} from "../../models/index.js";
import { seedDatabase } from "../../seeds/seed.js";
import {
  createProductRecord,
  deleteProductRecord,
  updateProductRecord,
} from "../../services/product.service.js";

const ALL_MODELS = [
  User,
  VendorProfile,
  Category,
  Product,
  Cart,
  Order,
  VendorOrder,
  Payment,
  Address,
  Review,
  Wishlist,
  Notification,
  Coupon,
  ActivityLog,
];

describe("Phase 5 – MongoDB & Mongoose Integration (Separate Test Database)", () => {
  beforeAll(async () => {
    const activeUri = getActiveMongoUri();
    expect(activeUri).toContain("vendorsphere_test");

    await connectDatabase({ uri: activeUri, quiet: true });
    expect(mongoose.connection.name).toBe("vendorsphere_test");

    // Ensure indexes exist cleanly before duplicate-key & text tests
    await Promise.all(ALL_MODELS.map((Model) => Model.syncIndexes()));
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === "vendorsphere_test") {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  async function resetTestCollections() {
    expect(mongoose.connection.name).toBe("vendorsphere_test");
    await Promise.all(ALL_MODELS.map((Model) => Model.deleteMany({})));
  }

  test("Database connection status reports connected to vendorsphere_test and detects topology", async () => {
    const status = getDatabaseStatus();
    expect(status.state).toBe("connected");
    expect(status.readyState).toBe(1);
    expect(status.databaseName).toBe("vendorsphere_test");

    const txSupport = await checkTransactionSupport();
    expect(typeof txSupport.supportsTransactions).toBe("boolean");

    const healthRes = await request(app).get("/api/v1/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.database).toBe("connected");
    expect(healthRes.body.data.databaseName).toBe("vendorsphere_test");
  });

  test("Failed MongoDB connection throws clear diagnostic error with redacted URI", async () => {
    await expect(
      connectDatabase({ uri: "mongodb://user:secretpass@127.0.0.1:27099/bad_db", quiet: true })
    ).resolves.toBeDefined();
    // Note: above resolved only because readyState was already 1; test actual failure after disconnect:
    await disconnectDatabase();
    await expect(
      connectDatabase({ uri: "mongodb://user:secretpass@127.0.0.1:27099/bad_db", quiet: true })
    ).rejects.toThrow(/\*\*\*:\*\*\*/);

    // Reconnect cleanly to vendorsphere_test
    await connectDatabase({ uri: env.MONGODB_TEST_URI, quiet: true });
    expect(getDatabaseStatus().databaseName).toBe("vendorsphere_test");
  }, 15000);

  test("All 14 Mongoose models create, validate required/enum fields, enforce unique constraints & never expose passwordHash", async () => {
    await resetTestCollections();

    // Required + enum validation failure on User
    await expect(
      User.create({ name: "X", email: "bad-email", role: "superadmin" })
    ).rejects.toThrow();

    const customer = await User.create({
      name: "Test Buyer",
      email: "buyer.test@vendorsphere.local",
      passwordHash: "future_phase6_hash_value",
      role: "customer",
    });

    const sellerUser = await User.create({
      name: "Test Seller",
      email: "seller.test@vendorsphere.local",
      passwordHash: "future_phase6_hash_value",
      role: "vendor",
    });

    // Duplicate email triggers unique error (11000)
    await expect(
      User.create({
        name: "Dup Buyer",
        email: "buyer.test@vendorsphere.local",
        role: "customer",
      })
    ).rejects.toMatchObject({ code: 11000 });

    // Non-exposure check: passwordHash omitted by query and JSON transform
    const fetchedCustomer = await User.findById(customer._id);
    expect(fetchedCustomer.passwordHash).toBeUndefined();
    expect(JSON.parse(JSON.stringify(fetchedCustomer)).passwordHash).toBeUndefined();

    // VendorProfile + Category + Product creation & enum validation
    await expect(
      VendorProfile.create({
        userId: sellerUser._id,
        businessName: "Invalid Status Co",
        description: "Short test description here",
        category: "Computers",
        approvalStatus: "NotAValidStatus",
      })
    ).rejects.toThrow();

    const vendor = await VendorProfile.create({
      userId: sellerUser._id,
      businessName: "Test Tech Sellers",
      description: "Reliable test vendor business for automated verification.",
      category: "Computers",
      approvalStatus: "Approved",
      commissionRate: 5,
    });

    const category = await Category.create({
      name: "Test Hardware",
      slug: "test-hardware",
      description: "Hardware category for automated testing",
    });

    const product = await Product.create({
      vendorId: vendor._id,
      categoryId: category._id,
      productName: "Automated Test Mechanical Keyboard",
      slug: "automated-test-mechanical-keyboard",
      sku: "TEST-KB-001",
      description: "High-precision keyboard stored with paise price validation.",
      pricePaise: 250000,
      stock: 10,
      approvalStatus: "Approved",
      images: ["/images/products/mechanical-keyboard.jpg"],
    });

    // Non-integer paise check fails validation
    await expect(
      Product.create({
        vendorId: vendor._id,
        categoryId: category._id,
        productName: "Bad Float Price Item",
        slug: "bad-float-price",
        sku: "TEST-FLOAT-1",
        description: "Float price should be rejected by integer paise validator.",
        pricePaise: 199.5,
        stock: 5,
      })
    ).rejects.toThrow();

    // Remaining relational models
    const address = await Address.create({
      customerId: customer._id,
      fullName: "Test Buyer",
      phone: "9876543210",
      addressLine: "100 Anna Salai",
      city: "Chennai",
      state: "Tamil Nadu",
      postalCode: "600002",
      isDefault: true,
    });

    const cart = await Cart.create({
      customerId: customer._id,
      items: [{ productId: product._id, vendorId: vendor._id, quantity: 2 }],
    });
    expect(cart.getTotalUnits()).toBe(2);

    const wishlist = await Wishlist.create({
      customerId: customer._id,
      products: [product._id],
    });

    const coupon = await Coupon.create({
      code: "TEST10",
      discountType: "percentage",
      discountValue: 10,
      expiryDate: new Date("2027-01-01T00:00:00.000Z"),
    });

    const order = await Order.create({
      customerId: customer._id,
      orderNumber: "VS-TEST-9001",
      shippingAddress: {
        fullName: address.fullName,
        phone: address.phone,
        addressLine: address.addressLine,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
      },
      productSnapshots: [
        {
          productId: product._id,
          vendorId: vendor._id,
          productName: product.productName,
          sku: product.sku,
          unitPricePaise: product.pricePaise,
          quantity: 2,
          lineTotalPaise: 500000,
          image: product.images[0],
        },
      ],
      subtotalPaise: 500000,
      totalAmountPaise: 500000,
    });

    const vendorOrder = await VendorOrder.create({
      orderId: order._id,
      vendorId: vendor._id,
      customerId: customer._id,
      productSnapshots: [
        {
          productId: product._id,
          productName: product.productName,
          sku: product.sku,
          unitPricePaise: product.pricePaise,
          quantity: 2,
          lineTotalPaise: 500000,
        },
      ],
      subtotalPaise: 500000,
      commissionRate: 5,
      commissionAmountPaise: 25000,
      vendorEarningsPaise: 475000,
      statusHistory: [{ status: "Pending", updatedBy: customer._id, note: "Placed" }],
    });

    const payment = await Payment.create({
      orderId: order._id,
      customerId: customer._id,
      amountPaise: 500000,
      paymentStatus: "Paid",
      transactionReference: "SIM-TXN-9001",
    });

    order.subOrders.push(vendorOrder._id);
    order.paymentId = payment._id;
    await order.save();

    const review = await Review.create({
      customerId: customer._id,
      productId: product._id,
      rating: 5,
      comment: "Solid tactile keys and sturdy frame.",
      isVerifiedPurchase: true,
    });

    const notification = await Notification.create({
      userId: sellerUser._id,
      title: "New Suborder",
      message: "Suborder received for Automated Test Mechanical Keyboard.",
      type: "order",
      relatedOrderId: order._id,
    });

    const logEntry = await ActivityLog.create({
      userId: sellerUser._id,
      action: "ORDER_TEST_CREATED",
      entityType: "Order",
      entityId: order._id,
      description: "Created test order across relational models.",
    });

    const populatedOrder = await Order.findById(order._id)
      .populate("subOrders")
      .populate("paymentId")
      .populate("customerId")
      .lean();

    expect(populatedOrder.subOrders).toHaveLength(1);
    expect(populatedOrder.paymentId.transactionReference).toBe("SIM-TXN-9001");
    expect(populatedOrder.customerId.passwordHash).toBeUndefined();
    expect(wishlist.products).toHaveLength(1);
    expect(coupon.code).toBe("TEST10");
    expect(review.rating).toBe(5);
    expect(notification.isRead).toBe(false);
    expect(logEntry.action).toBe("ORDER_TEST_CREATED");
  });

  test("Category HTTP CRUD, duplicate-key 409, invalid ObjectId 400, missing 404 & referential integrity", async () => {
    await resetTestCollections();

    const adminHash = await bcrypt.hash("AdminSecret123", 10);
    await User.create({
      name: "Admin Tester",
      email: "admin.cat@vendorsphere.local",
      passwordHash: adminHash,
      role: "admin",
      accountStatus: "active",
    });

    const adminAgent = request.agent(app);
    const loginRes = await adminAgent
      .post("/api/v1/auth/login")
      .send({ email: "admin.cat@vendorsphere.local", password: "AdminSecret123" });
    expect(loginRes.status).toBe(200);
    const csrfToken = loginRes.body.data.csrfToken;

    // CREATE (Admin + CSRF)
    const createRes = await adminAgent
      .post("/api/v1/categories")
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "Networking", description: "Routers, switches & cables" });
    expect(createRes.status).toBe(201);
    const catId = createRes.body.data.category._id;
    expect(createRes.body.data.category.slug).toBe("networking");

    // DUPLICATE KEY -> 409 Conflict
    const dupRes = await adminAgent
      .post("/api/v1/categories")
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "Networking", description: "Duplicate check" });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);

    // READ & PAGINATE
    const listRes = await request(app).get("/api/v1/categories?search=Net&page=1&limit=5");
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.categories).toHaveLength(1);
    expect(listRes.body.data.pagination.total).toBe(1);

    // INVALID OBJECTID -> 400
    const badIdRes = await request(app).get("/api/v1/categories/not-an-object-id");
    expect(badIdRes.status).toBe(400);

    // MISSING RECORD -> 404
    const unusedId = new mongoose.Types.ObjectId().toString();
    const missingRes = await request(app).get(`/api/v1/categories/${unusedId}`);
    expect(missingRes.status).toBe(404);

    // UPDATE -> 200
    const updateRes = await adminAgent
      .put(`/api/v1/categories/${catId}`)
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "Enterprise Networking" });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.category.slug).toBe("enterprise-networking");

    // Referential integrity check: create product referencing category, confirm DELETE blocks 409
    const seller = await User.create({
      name: "Net Seller",
      email: "net@vendorsphere.local",
      role: "vendor",
    });
    const vendor = await VendorProfile.create({
      userId: seller._id,
      businessName: "NetCo Systems",
      description: "Networking gear seller profile description",
      category: "Enterprise Networking",
      approvalStatus: "Approved",
    });

    const prodRes = await createProductRecord(vendor._id.toString(), {
      productName: "Gigabit Switch 8-Port",
      categoryId: catId,
      description: "Managed 8-port desktop gigabit switch with metal chassis.",
      pricePaise: 320000,
      stock: 5,
      images: ["/images/products/usbc-dock.jpg"],
    });
    expect(prodRes.product.sku).toBeDefined();

    const blockedDelete = await adminAgent
      .delete(`/api/v1/categories/${catId}`)
      .set("X-CSRF-Token", csrfToken);
    expect(blockedDelete.status).toBe(409);

    // Clean product via service CRUD, then DELETE succeeds
    await updateProductRecord(prodRes.product._id.toString(), vendor._id.toString(), { stock: 9 });
    await deleteProductRecord(prodRes.product._id.toString(), vendor._id.toString());

    const deleteRes = await adminAgent
      .delete(`/api/v1/categories/${catId}`)
      .set("X-CSRF-Token", csrfToken);
    expect(deleteRes.status).toBe(200);
  });

  test("Seed script is idempotent, filters unapproved vendors publicly, and supports search/filter/sort/pagination", async () => {
    await resetTestCollections();

    const firstSeed = await seedDatabase({
      uri: env.MONGODB_TEST_URI,
      manageConnection: false,
      quiet: true,
    });
    const secondSeed = await seedDatabase({
      uri: env.MONGODB_TEST_URI,
      manageConnection: false,
      quiet: true,
    });

    // Repeatability check: exact same document counts after running twice
    expect(secondSeed).toEqual(firstSeed);
    expect(secondSeed.categories).toBe(5);
    expect(secondSeed.vendorProfiles).toBe(3);
    expect(secondSeed.products).toBe(14);

    // Public vendor endpoint returns only the 2 Approved vendors (excludes Under Review Campus Desk Supplies)
    const vendorsRes = await request(app).get("/api/v1/vendors");
    expect(vendorsRes.status).toBe(200);
    expect(vendorsRes.body.data.vendors).toHaveLength(2);
    expect(vendorsRes.body.data.vendors[0].contactInfo).toBeUndefined();

    // Public products endpoint excludes unapproved vendor product (13 Approved vs 14 in DB)
    const allPublicRes = await request(app).get("/api/v1/products?limit=20");
    expect(allPublicRes.status).toBe(200);
    expect(allPublicRes.body.data.pagination.total).toBe(13);

    // Filter + search + price bounds + sorting + pagination
    const audioRes = await request(app).get(
      "/api/v1/products?category=audio&minPrice=250000&maxPrice=600000&inStock=true&sort=price_asc&page=1&limit=2"
    );
    expect(audioRes.status).toBe(200);
    expect(audioRes.body.data.pagination.total).toBe(3);
    expect(audioRes.body.data.products).toHaveLength(2);
    expect(audioRes.body.data.products[0].pricePaise).toBeLessThanOrEqual(
      audioRes.body.data.products[1].pricePaise
    );

    // Search matching vendor name
    const searchRes = await request(app).get("/api/v1/products?search=ProBook");
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.products[0].productName).toMatch(/ProBook/i);

    // Invalid product ObjectId -> 400 & Missing product ObjectId -> 404
    const badProdRes = await request(app).get("/api/v1/products/bad!id");
    expect(badProdRes.status).toBe(400);
    const missingProdRes = await request(app).get(
      `/api/v1/products/${new mongoose.Types.ObjectId().toString()}`
    );
    expect(missingProdRes.status).toBe(404);
  });
});
