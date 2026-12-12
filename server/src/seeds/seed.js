import { pathToFileURL } from "node:url";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { env } from "../config/env.js";
import {
  ActivityLog,
  Address,
  Category,
  Coupon,
  Order,
  Product,
  User,
  VendorProfile,
  Wishlist,
} from "../models/index.js";
import { toSlug } from "../utils/slug.js";

const SEED_USERS = [
  {
    name: "Platform Admin Fixture",
    email: "admin.fixture@vendorsphere.local",
    phone: "+91 90000 00001",
    role: "admin",
    accountStatus: "active",
    isSeedFixture: true,
    passwordHash: null,
  },
  {
    name: "Vikram Menon",
    email: "apex.vendor@vendorsphere.local",
    phone: "+91 90000 00002",
    role: "vendor",
    accountStatus: "active",
    isSeedFixture: true,
    passwordHash: null,
  },
  {
    name: "Priya Nair",
    email: "sonic.vendor@vendorsphere.local",
    phone: "+91 90000 00003",
    role: "vendor",
    accountStatus: "active",
    isSeedFixture: true,
    passwordHash: null,
  },
  {
    name: "Karthik Rao",
    email: "campus.vendor@vendorsphere.local",
    phone: "+91 90000 00004",
    role: "vendor",
    accountStatus: "pending_verification",
    isSeedFixture: true,
    passwordHash: null,
  },
  {
    name: "Aarav Sharma",
    email: "aarav.customer@vendorsphere.local",
    phone: "+91 98765 10001",
    role: "customer",
    accountStatus: "active",
    isSeedFixture: true,
    passwordHash: null,
  },
  {
    name: "Diya Krishnan",
    email: "diya.customer@vendorsphere.local",
    phone: "+91 98765 10002",
    role: "customer",
    accountStatus: "active",
    isSeedFixture: true,
    passwordHash: null,
  },
];

const SEED_CATEGORIES = [
  { name: "Computers", description: "Laptops, tablets & IPS monitors", isActive: true },
  { name: "Accessories", description: "Mice, keyboards & USB-C docks", isActive: true },
  { name: "Audio", description: "Headphones, studio mics & speakers", isActive: true },
  { name: "Office Gear", description: "Desk lamps & ergonomic workspace gear", isActive: true },
  { name: "Smart Devices", description: "Smartwatches, phones & cameras", isActive: true },
];

export async function seedDatabase({
  uri = env.MONGODB_URI,
  manageConnection = true,
  quiet = false,
} = {}) {
  if (manageConnection) {
    await connectDatabase({ uri, quiet });
  }
  await Order.syncIndexes().catch(() => null);

  // 1. Upsert fictional user fixtures (no plaintext or active passwords in Phase 5)
  const usersByEmail = new Map();
  for (const userSpec of SEED_USERS) {
    const user = await User.findOneAndUpdate(
      { email: userSpec.email },
      { $set: userSpec },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    usersByEmail.set(userSpec.email, user);
  }

  const adminUser = usersByEmail.get("admin.fixture@vendorsphere.local");
  const apexUser = usersByEmail.get("apex.vendor@vendorsphere.local");
  const sonicUser = usersByEmail.get("sonic.vendor@vendorsphere.local");
  const campusUser = usersByEmail.get("campus.vendor@vendorsphere.local");
  const aaravUser = usersByEmail.get("aarav.customer@vendorsphere.local");

  // 2. Upsert categories
  const categoriesByName = new Map();
  for (const catSpec of SEED_CATEGORIES) {
    const slug = toSlug(catSpec.name);
    const category = await Category.findOneAndUpdate(
      { slug },
      { $set: { ...catSpec, slug } },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    categoriesByName.set(catSpec.name, category);
  }

  // 3. Upsert vendor profiles (Approved + Under Review demonstration vendor)
  const vendorSpecs = [
    {
      userId: apexUser._id,
      businessName: "Apex Tech Store",
      slug: "apex-tech-store",
      category: "Computers",
      approvalStatus: "Approved",
      commissionRate: 5,
      description:
        "Authorized business seller specializing in laptops, monitors, cameras, and precision accessories.",
      contactInfo: { email: "store@apextech.local", phone: "+91 80000 10001" },
      businessAddress: {
        addressLine: "42 MG Road Tech Park",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560001",
        country: "India",
      },
      verificationDocuments: [
        {
          docType: "Business Registration (Academic Demo)",
          fileName: "apex-tech-demo-gst.pdf",
          fileUrl: "/verification/demo/apex-tech-demo-gst.pdf",
          mimeType: "application/pdf",
        },
      ],
      reviewedBy: adminUser._id,
      reviewedAt: new Date("2026-01-10T09:00:00.000Z"),
      isActive: true,
    },
    {
      userId: sonicUser._id,
      businessName: "Sonic Gear Hub",
      slug: "sonic-gear-hub",
      category: "Audio",
      approvalStatus: "Approved",
      commissionRate: 5,
      description:
        "Mechanical keyboards, studio ANC headphones, microphones, speakers, and mobile tech.",
      contactInfo: { email: "hello@sonicgear.local", phone: "+91 80000 10002" },
      businessAddress: {
        addressLine: "18 Tidel Link Road",
        city: "Chennai",
        state: "Tamil Nadu",
        postalCode: "600113",
        country: "India",
      },
      verificationDocuments: [
        {
          docType: "Business Registration (Academic Demo)",
          fileName: "sonic-gear-demo-cert.pdf",
          fileUrl: "/verification/demo/sonic-gear-demo-cert.pdf",
          mimeType: "application/pdf",
        },
      ],
      reviewedBy: adminUser._id,
      reviewedAt: new Date("2026-01-12T10:30:00.000Z"),
      isActive: true,
    },
    {
      userId: campusUser._id,
      businessName: "Campus Desk Supplies",
      slug: "campus-desk-supplies",
      category: "Office Gear",
      approvalStatus: "Under Review",
      commissionRate: 5,
      description:
        "Ergonomic workspace lighting and desk essentials currently undergoing admin verification.",
      contactInfo: { email: "desk@campusgear.local", phone: "+91 80000 10003" },
      businessAddress: {
        addressLine: "71 HITEC Avenue",
        city: "Hyderabad",
        state: "Telangana",
        postalCode: "500081",
        country: "India",
      },
      verificationDocuments: [
        {
          docType: "Identity Proof (Academic Demo)",
          fileName: "campus-desk-demo-id.pdf",
          fileUrl: "/verification/demo/campus-desk-demo-id.pdf",
          mimeType: "application/pdf",
        },
      ],
      adminRemarks: "Verification submitted and queued for Phase 7 admin review.",
      isActive: true,
    },
  ];

  const vendorsBySlug = new Map();
  for (const vendorSpec of vendorSpecs) {
    const vendor = await VendorProfile.findOneAndUpdate(
      { userId: vendorSpec.userId },
      { $set: vendorSpec },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    vendorsBySlug.set(vendorSpec.slug, vendor);
  }

  const apexVendor = vendorsBySlug.get("apex-tech-store");
  const sonicVendor = vendorsBySlug.get("sonic-gear-hub");
  const campusVendor = vendorsBySlug.get("campus-desk-supplies");

  // 4. Upsert sample products matching existing client/public/images/products/ assets
  const productSpecs = [
    {
      sku: "VS-APEX-LAP14",
      productName: "ProBook 14 Developer Laptop",
      slug: "probook-14-developer-laptop",
      categoryId: categoriesByName.get("Computers")._id,
      vendorId: apexVendor._id,
      pricePaise: 5000000,
      stock: 8,
      salesCount: 42,
      averageRating: 4.8,
      reviewCount: 24,
      approvalStatus: "Approved",
      images: [
        "/images/products/probook-14-laptop.jpg",
        "/images/products/probook-14-laptop-alt.jpg",
      ],
      description:
        "Lightweight 14-inch aluminum chassis workstation designed for full-stack software development and daily productivity.",
    },
    {
      sku: "VS-APEX-MSE01",
      productName: "Precision Wireless Mouse",
      slug: "precision-wireless-mouse",
      categoryId: categoriesByName.get("Accessories")._id,
      vendorId: apexVendor._id,
      pricePaise: 100000,
      stock: 25,
      salesCount: 86,
      averageRating: 4.6,
      reviewCount: 41,
      approvalStatus: "Approved",
      images: ["/images/products/wireless-mouse.jpg"],
      description:
        "Dual-mode wireless mouse with dedicated USB nano receiver, programmable thumb controls, and rechargeable battery.",
    },
    {
      sku: "VS-SONIC-KBD01",
      productName: "Tactile Mechanical Keyboard",
      slug: "tactile-mechanical-keyboard",
      categoryId: categoriesByName.get("Accessories")._id,
      vendorId: sonicVendor._id,
      pricePaise: 200000,
      stock: 15,
      salesCount: 64,
      averageRating: 4.7,
      reviewCount: 19,
      approvalStatus: "Approved",
      images: ["/images/products/mechanical-keyboard.jpg"],
      description:
        "Compact mechanical keyboard with RGB backlighting, crisp tactile switches, and durable aluminum top plate.",
    },
    {
      sku: "VS-SONIC-ANC01",
      productName: "Studio ANC Headphones",
      slug: "studio-anc-headphones",
      categoryId: categoriesByName.get("Audio")._id,
      vendorId: sonicVendor._id,
      pricePaise: 300000,
      stock: 12,
      salesCount: 71,
      averageRating: 4.9,
      reviewCount: 33,
      approvalStatus: "Approved",
      images: ["/images/products/anc-headphones.jpg"],
      description:
        "Lightweight over-ear studio headphones engineered for focus sessions, online lectures, and crisp vocal clarity.",
    },
    {
      sku: "VS-APEX-DOCK8",
      productName: "8-in-1 USB-C Workstation Dock",
      slug: "8-in-1-usb-c-workstation-dock",
      categoryId: categoriesByName.get("Accessories")._id,
      vendorId: apexVendor._id,
      pricePaise: 249900,
      stock: 0,
      salesCount: 28,
      averageRating: 4.4,
      reviewCount: 11,
      approvalStatus: "Approved",
      images: ["/images/products/usbc-dock.jpg"],
      description:
        "Compact anodized aluminum hub featuring dual USB-C 3.2 Gen2 ports, USB-A, SD, and microSD card readers.",
    },
    {
      sku: "VS-SONIC-MIC01",
      productName: "Cardioid USB Condenser Mic",
      slug: "cardioid-usb-condenser-mic",
      categoryId: categoriesByName.get("Audio")._id,
      vendorId: sonicVendor._id,
      pricePaise: 349900,
      stock: 7,
      salesCount: 21,
      averageRating: 4.5,
      reviewCount: 14,
      approvalStatus: "Approved",
      images: ["/images/products/usb-condenser-mic.jpg"],
      description:
        "Multi-pattern USB desktop condenser microphone with onboard gain dial, desk stand, and braided cable.",
    },
    {
      sku: "VS-APEX-MON24",
      productName: "24-Inch IPS Workstation Monitor",
      slug: "24-inch-ips-workstation-monitor",
      categoryId: categoriesByName.get("Computers")._id,
      vendorId: apexVendor._id,
      pricePaise: 1450000,
      stock: 6,
      salesCount: 35,
      averageRating: 4.7,
      reviewCount: 18,
      approvalStatus: "Approved",
      images: ["/images/products/ips-monitor.png"],
      description:
        "Height-adjustable wide-viewing IPS display suited for multi-window coding, spreadsheets, and UI reviews.",
    },
    {
      sku: "VS-APEX-LAMP1",
      productName: "Cordless LED Desk Lamp",
      slug: "cordless-led-desk-lamp",
      categoryId: categoriesByName.get("Office Gear")._id,
      vendorId: apexVendor._id,
      pricePaise: 149900,
      stock: 19,
      salesCount: 17,
      averageRating: 4.5,
      reviewCount: 9,
      approvalStatus: "Approved",
      images: ["/images/products/led-desk-lamp.jpg"],
      description:
        "Minimalist rechargeable LED task lamp delivering glare-free warm illumination for study and work desks.",
    },
    {
      sku: "VS-SONIC-SPK1",
      productName: "Portable Waterproof Speaker",
      slug: "portable-waterproof-speaker",
      categoryId: categoriesByName.get("Audio")._id,
      vendorId: sonicVendor._id,
      pricePaise: 499900,
      stock: 11,
      salesCount: 52,
      averageRating: 4.8,
      reviewCount: 27,
      approvalStatus: "Approved",
      images: ["/images/products/bluetooth-speaker.jpg"],
      description:
        "Durable woven-fabric portable Bluetooth speaker with balanced stereo audio and 12-hour battery life.",
    },
    {
      sku: "VS-SONIC-WTC1",
      productName: "Classic Leather Smartwatch",
      slug: "classic-leather-smartwatch",
      categoryId: categoriesByName.get("Smart Devices")._id,
      vendorId: sonicVendor._id,
      pricePaise: 899900,
      stock: 4,
      salesCount: 24,
      averageRating: 4.4,
      reviewCount: 16,
      approvalStatus: "Approved",
      images: ["/images/products/smartwatch-pro.jpg"],
      description:
        "Stainless steel round smartwatch with stitched leather strap, notification alerts, and fitness tracking.",
    },
    {
      sku: "VS-APEX-CAM01",
      productName: "Full-Frame Mirrorless Camera",
      slug: "full-frame-mirrorless-camera",
      categoryId: categoriesByName.get("Smart Devices")._id,
      vendorId: apexVendor._id,
      pricePaise: 12499900,
      stock: 3,
      salesCount: 14,
      averageRating: 4.9,
      reviewCount: 15,
      approvalStatus: "Approved",
      images: ["/images/products/mirrorless-camera.jpg"],
      description:
        "Full-frame interchangeable-lens camera body engineered for sharp product photography and 4K video.",
    },
    {
      sku: "VS-APEX-TAB11",
      productName: "Pro Slate 11-Inch Tablet",
      slug: "pro-slate-11-inch-tablet",
      categoryId: categoriesByName.get("Computers")._id,
      vendorId: apexVendor._id,
      pricePaise: 6499900,
      stock: 5,
      salesCount: 31,
      averageRating: 4.8,
      reviewCount: 22,
      approvalStatus: "Approved",
      images: ["/images/products/tablet-pro.png"],
      description:
        "Edge-to-edge 11-inch high-refresh digital slate ideal for sketching wireframes, reading docs, and demos.",
    },
    {
      sku: "VS-SONIC-PHN5",
      productName: "Pixel Pro 5G Smartphone",
      slug: "pixel-pro-5g-smartphone",
      categoryId: categoriesByName.get("Smart Devices")._id,
      vendorId: sonicVendor._id,
      pricePaise: 4299900,
      stock: 9,
      salesCount: 47,
      averageRating: 4.7,
      reviewCount: 29,
      approvalStatus: "Approved",
      images: ["/images/products/smartphone-pro.png"],
      description:
        "Clean Android flagship smartphone with high-contrast OLED display, crisp camera pipeline, and all-day battery.",
    },
    {
      // Belongs to unapproved vendor (Campus Desk Supplies) — excluded from public storefront queries
      sku: "VS-CMP-STAND",
      productName: "Bamboo Ergonomic Laptop Stand",
      slug: "bamboo-ergonomic-laptop-stand",
      categoryId: categoriesByName.get("Office Gear")._id,
      vendorId: campusVendor._id,
      pricePaise: 189900,
      stock: 10,
      salesCount: 0,
      averageRating: 0,
      reviewCount: 0,
      approvalStatus: "Pending",
      images: ["/images/products/product-fallback.svg"],
      description:
        "Foldable bamboo desk stand held in pending review until Campus Desk Supplies completes verification.",
    },
  ];

  const seededProducts = [];
  for (const prodSpec of productSpecs) {
    const primaryImage = prodSpec.images?.[0] || null;
    const product = await Product.findOneAndUpdate(
      { sku: prodSpec.sku },
      {
        $set: {
          ...prodSpec,
          primaryImage,
          productStatus: "Active",
          lowStockThreshold: prodSpec.lowStockThreshold ?? 5,
          isFeatured: prodSpec.salesCount >= 40,
          isActive: true,
        },
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    seededProducts.push(product);
  }

  // 5. Upsert sample customer addresses (fictional academic fixtures)
  const sampleAddresses = [
    {
      customerId: aaravUser._id,
      label: "Home",
      fullName: "Aarav Sharma",
      phone: "+91 98765 10001",
      addressLine: "221B Indiranagar 100ft Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560038",
      country: "India",
      isDefault: true,
    },
    {
      customerId: aaravUser._id,
      label: "Campus Hostel",
      fullName: "Aarav Sharma",
      phone: "+91 98765 10001",
      addressLine: "Block C Anna University Hostel",
      city: "Chennai",
      state: "Tamil Nadu",
      postalCode: "600025",
      country: "India",
      isDefault: false,
    },
  ];

  for (const addrSpec of sampleAddresses) {
    await Address.findOneAndUpdate(
      { customerId: addrSpec.customerId, label: addrSpec.label },
      { $set: addrSpec },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }

  // 6. Upsert wishlist, promo coupon fixture, and initial activity log record
  await Wishlist.findOneAndUpdate(
    { customerId: aaravUser._id },
    { $set: { customerId: aaravUser._id, products: [seededProducts[0]._id, seededProducts[3]._id] } },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await Coupon.findOneAndUpdate(
    { code: "WELCOME10" },
    {
      $set: {
        code: "WELCOME10",
        description: "Academic demo coupon granting 10% off orders above ₹2,000.",
        discountType: "percentage",
        discountValue: 10,
        minimumOrderAmountPaise: 200000,
        expiryDate: new Date("2027-12-31T23:59:59.000Z"),
        usageLimit: 500,
        isActive: true,
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await ActivityLog.findOneAndUpdate(
    { action: "SEED_INITIALIZED", entityType: "System" },
    {
      $set: {
        userId: adminUser._id,
        action: "SEED_INITIALIZED",
        entityType: "System",
        description: "Idempotent Phase 5 database fixture seed completed.",
        metadata: {
          categoriesCount: SEED_CATEGORIES.length,
          vendorsCount: vendorSpecs.length,
          productsCount: productSpecs.length,
        },
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  const summary = {
    users: await User.countDocuments(),
    vendorProfiles: await VendorProfile.countDocuments(),
    categories: await Category.countDocuments(),
    products: await Product.countDocuments(),
    addresses: await Address.countDocuments(),
    wishlists: await Wishlist.countDocuments(),
    coupons: await Coupon.countDocuments(),
    activityLogs: await ActivityLog.countDocuments(),
  };

  if (!quiet) {
    console.log("[Seed] VendorSphere database fixtures seeded idempotently:", summary);
  }

  if (manageConnection) {
    await disconnectDatabase();
  }

  return summary;
}

const isDirectExecution =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectExecution) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(async (error) => {
      console.error("[Seed Error]", error.message);
      await disconnectDatabase();
      process.exit(1);
    });
}
