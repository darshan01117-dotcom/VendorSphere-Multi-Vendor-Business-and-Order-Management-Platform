// Phase 2 Frontend Sample Preview Data ONLY.
// Kept strictly isolated from production API logic and replaced by real MongoDB data in Phases 5–10.
// All product photographs below are stored locally under client/public/images/products/
// with verified Wikimedia Commons open licenses.

export const PREVIEW_CATEGORIES = [
  { id: "computers", name: "Computers", description: "Laptops, tablets & IPS monitors" },
  { id: "accessories", name: "Accessories", description: "Mice, keyboards & USB-C docks" },
  { id: "audio", name: "Audio", description: "Headphones, studio mics & speakers" },
  { id: "office", name: "Office Gear", description: "Desk lamps & ergonomic workspace gear" },
  { id: "smart-devices", name: "Smart Devices", description: "Smartwatches, phones & cameras" },
];

export const PREVIEW_VENDORS = [
  {
    id: "vendor-a",
    businessName: "Apex Tech Store",
    category: "Computers",
    approvalStatus: "Approved",
    commissionRate: 5,
    description:
      "Authorized business seller specializing in laptops, monitors, cameras, and precision accessories.",
    location: "Bengaluru, KA",
    productCountLabel: "Approved Vendor",
  },
  {
    id: "vendor-b",
    businessName: "Sonic Gear Hub",
    category: "Audio",
    approvalStatus: "Approved",
    commissionRate: 5,
    description:
      "Mechanical keyboards, studio ANC headphones, microphones, speakers, and mobile tech.",
    location: "Chennai, TN",
    productCountLabel: "Approved Vendor",
  },
  {
    id: "vendor-c",
    businessName: "Campus Desk Supplies",
    category: "Office Gear",
    approvalStatus: "Under Review",
    commissionRate: 5,
    description:
      "Ergonomic workspace lighting and desk essentials currently undergoing admin verification.",
    location: "Hyderabad, TS",
    productCountLabel: "Verification Preview",
  },
];

export const PREVIEW_PRODUCTS = [
  {
    id: "p-laptop-14",
    productName: "ProBook 14 Developer Laptop",
    category: "Computers",
    vendorId: "vendor-a",
    vendorName: "Apex Tech Store",
    pricePaise: 5000000,
    stock: 8,
    rating: 4.8,
    reviewCount: 24,
    image: "/images/products/probook-14-laptop.jpg",
    images: [
      "/images/products/probook-14-laptop.jpg",
      "/images/products/probook-14-laptop-alt.jpg",
    ],
    description:
      "Lightweight 14-inch aluminum chassis workstation designed for full-stack software development and daily productivity.",
  },
  {
    id: "p-mouse-pro",
    productName: "Precision Wireless Mouse",
    category: "Accessories",
    vendorId: "vendor-a",
    vendorName: "Apex Tech Store",
    pricePaise: 100000,
    stock: 25,
    rating: 4.6,
    reviewCount: 41,
    image: "/images/products/wireless-mouse.jpg",
    images: ["/images/products/wireless-mouse.jpg"],
    description:
      "Dual-mode wireless mouse with dedicated USB nano receiver, programmable thumb controls, and rechargeable battery.",
  },
  {
    id: "p-keyboard-mech",
    productName: "Tactile Mechanical Keyboard",
    category: "Accessories",
    vendorId: "vendor-b",
    vendorName: "Sonic Gear Hub",
    pricePaise: 200000,
    stock: 15,
    rating: 4.7,
    reviewCount: 19,
    image: "/images/products/mechanical-keyboard.jpg",
    images: ["/images/products/mechanical-keyboard.jpg"],
    description:
      "Compact mechanical keyboard with RGB backlighting, crisp tactile switches, and durable aluminum top plate.",
  },
  {
    id: "p-headphones-anc",
    productName: "Studio ANC Headphones",
    category: "Audio",
    vendorId: "vendor-b",
    vendorName: "Sonic Gear Hub",
    pricePaise: 300000,
    stock: 12,
    rating: 4.9,
    reviewCount: 33,
    image: "/images/products/anc-headphones.jpg",
    images: ["/images/products/anc-headphones.jpg"],
    description:
      "Lightweight over-ear studio headphones engineered for focus sessions, online lectures, and crisp vocal clarity.",
  },
  {
    id: "p-usb-dock",
    productName: "8-in-1 USB-C Workstation Dock",
    category: "Accessories",
    vendorId: "vendor-a",
    vendorName: "Apex Tech Store",
    pricePaise: 249900,
    stock: 0,
    rating: 4.4,
    reviewCount: 11,
    image: "/images/products/usbc-dock.jpg",
    images: ["/images/products/usbc-dock.jpg"],
    description:
      "Compact anodized aluminum hub featuring dual USB-C 3.2 Gen2 ports, USB-A, SD, and microSD card readers.",
  },
  {
    id: "p-mic-studio",
    productName: "Cardioid USB Condenser Mic",
    category: "Audio",
    vendorId: "vendor-b",
    vendorName: "Sonic Gear Hub",
    pricePaise: 349900,
    stock: 7,
    rating: 4.5,
    reviewCount: 14,
    image: "/images/products/usb-condenser-mic.jpg",
    images: ["/images/products/usb-condenser-mic.jpg"],
    description:
      "Multi-pattern USB desktop condenser microphone with onboard gain dial, desk stand, and braided cable.",
  },
  {
    id: "p-ips-monitor",
    productName: "24-Inch IPS Workstation Monitor",
    category: "Computers",
    vendorId: "vendor-a",
    vendorName: "Apex Tech Store",
    pricePaise: 1450000,
    stock: 6,
    rating: 4.7,
    reviewCount: 18,
    image: "/images/products/ips-monitor.png",
    images: ["/images/products/ips-monitor.png"],
    description:
      "Height-adjustable wide-viewing IPS display suited for multi-window coding, spreadsheets, and UI reviews.",
  },
  {
    id: "p-desk-lamp",
    productName: "Cordless LED Desk Lamp",
    category: "Office Gear",
    vendorId: "vendor-a",
    vendorName: "Apex Tech Store",
    pricePaise: 149900,
    stock: 19,
    rating: 4.5,
    reviewCount: 9,
    image: "/images/products/led-desk-lamp.jpg",
    images: ["/images/products/led-desk-lamp.jpg"],
    description:
      "Minimalist rechargeable LED task lamp delivering glare-free warm illumination for study and work desks.",
  },
  {
    id: "p-bt-speaker",
    productName: "Portable Waterproof Speaker",
    category: "Audio",
    vendorId: "vendor-b",
    vendorName: "Sonic Gear Hub",
    pricePaise: 499900,
    stock: 11,
    rating: 4.8,
    reviewCount: 27,
    image: "/images/products/bluetooth-speaker.jpg",
    images: ["/images/products/bluetooth-speaker.jpg"],
    description:
      "Durable woven-fabric portable Bluetooth speaker with balanced stereo audio and 12-hour battery life.",
  },
  {
    id: "p-smartwatch-pro",
    productName: "Classic Leather Smartwatch",
    category: "Smart Devices",
    vendorId: "vendor-b",
    vendorName: "Sonic Gear Hub",
    pricePaise: 899900,
    stock: 4,
    rating: 4.4,
    reviewCount: 16,
    image: "/images/products/smartwatch-pro.jpg",
    images: ["/images/products/smartwatch-pro.jpg"],
    description:
      "Stainless steel round smartwatch with stitched leather strap, notification alerts, and fitness tracking.",
  },
  {
    id: "p-mirrorless-cam",
    productName: "Full-Frame Mirrorless Camera",
    category: "Smart Devices",
    vendorId: "vendor-a",
    vendorName: "Apex Tech Store",
    pricePaise: 12499900,
    stock: 3,
    rating: 4.9,
    reviewCount: 15,
    image: "/images/products/mirrorless-camera.jpg",
    images: ["/images/products/mirrorless-camera.jpg"],
    description:
      "Full-frame interchangeable-lens camera body engineered for sharp product photography and 4K video.",
  },
  {
    id: "p-tablet-pro",
    productName: "Pro Slate 11-Inch Tablet",
    category: "Computers",
    vendorId: "vendor-a",
    vendorName: "Apex Tech Store",
    pricePaise: 6499900,
    stock: 5,
    rating: 4.8,
    reviewCount: 22,
    image: "/images/products/tablet-pro.png",
    images: ["/images/products/tablet-pro.png"],
    description:
      "Edge-to-edge 11-inch high-refresh digital slate ideal for sketching wireframes, reading docs, and demos.",
  },
  {
    id: "p-smartphone-pro",
    productName: "Pixel Pro 5G Smartphone",
    category: "Smart Devices",
    vendorId: "vendor-b",
    vendorName: "Sonic Gear Hub",
    pricePaise: 4299900,
    stock: 9,
    rating: 4.7,
    reviewCount: 29,
    image: "/images/products/smartphone-pro.png",
    images: ["/images/products/smartphone-pro.png"],
    description:
      "Clean Android flagship smartphone with high-contrast OLED display, crisp camera pipeline, and all-day battery.",
  },
];

// Preview rows demonstrating consistent product images across Cart, Wishlist, and Order views
export const PREVIEW_CART_ITEMS = [
  { productId: "p-laptop-14", quantity: 1 },
  { productId: "p-mouse-pro", quantity: 1 },
  { productId: "p-keyboard-mech", quantity: 1 },
  { productId: "p-headphones-anc", quantity: 1 },
];

export const PREVIEW_WISHLIST_IDS = [
  "p-ips-monitor",
  "p-mirrorless-cam",
  "p-bt-speaker",
];

export const PREVIEW_ORDERS = [
  {
    id: "ord-preview-1001",
    orderNumber: "VS-2026-1001",
    placedAt: "Sample Preview Order",
    orderStatus: "Processing",
    paymentStatus: "Paid (Simulated)",
    vendorOrders: [
      {
        id: "vord-a-1001",
        vendorName: "Apex Tech Store",
        orderStatus: "Shipped",
        items: [
          { productId: "p-laptop-14", quantity: 1 },
          { productId: "p-mouse-pro", quantity: 1 },
        ],
      },
      {
        id: "vord-b-1001",
        vendorName: "Sonic Gear Hub",
        orderStatus: "Processing",
        items: [
          { productId: "p-keyboard-mech", quantity: 1 },
          { productId: "p-headphones-anc", quantity: 1 },
        ],
      },
    ],
  },
];
