# VendorSphere – Database Design Architecture (Phase 5)

**Database Engine:** MongoDB Server (`9.0` Local Windows Service on `127.0.0.1:27017` or MongoDB Atlas `mongodb+srv://`)  
**ODM:** Mongoose (`^9.13.4` with ES Modules)

---

## 1. Connection & Environment Configuration
- **`server/src/config/env.js`:** Validates `MONGODB_URI` (`mongodb://127.0.0.1:27017/vendorsphere`) and `MONGODB_TEST_URI` (`mongodb://127.0.0.1:27017/vendorsphere_test`) using Zod. `getActiveMongoUri()` routes `NODE_ENV=test` traffic strictly to `vendorsphere_test` so integration tests never overwrite development data.
- **`server/src/config/db.js`:**
  - Calls `mongoose.set("strictQuery", true)` and `mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })`.
  - Redacts credentials via `redactMongoUri()` before throwing startup errors.
  - Binds `connected`, `error`, and `disconnected` connection lifecycle events.
  - Exposes `getDatabaseStatus()` for `GET /api/v1/health` and `checkTransactionSupport()` to inspect whether the MongoDB node runs standalone or as a replica set.
- **`server/src/server.js`:** Connects MongoDB before binding HTTP `PORT`, and closes both HTTP server and Mongoose connection gracefully on `SIGINT`, `SIGTERM`, and `unhandledRejection`.

---

## 2. Monetary & Data Integrity Principles
- **Integer Paise Precision:** Every currency column (`pricePaise`, `subtotalPaise`, `shippingFeePaise`, `discountPaise`, `totalAmountPaise`, `commissionAmountPaise`, `vendorEarningsPaise`, `amountPaise`, `minimumOrderAmountPaise`) stores whole integers validated with `Number.isInteger` (`1 INR = 100 paise`).
- **Point-in-Time Snapshots:** `Order` and `VendorOrder` store immutable `productSnapshots[]` and `shippingAddress` snapshots so historical receipts stay accurate when sellers later update product prices or names.
- **Secret Protection:** `User.passwordHash` uses `select: false` plus `toJSON` and `toObject` transforms stripping `passwordHash` and `__v` from all serialized payloads.
- **Standalone Local MongoDB Transaction Plan:** Local Windows MongoDB (`mongod.cfg` with `#replication:` commented out) runs in `standalone` mode and does not support multi-document ACID sessions. Accordingly, Phase 10 multi-vendor checkout is designed to detect `checkTransactionSupport()`: use ACID sessions where replica set / Atlas is active, and fall back to atomic conditional `$inc` (`stock: { $gte: qty }`) with compensating rollback on standalone instances.

---

## 3. All 14 Collections, Schemas & Indexes (`server/src/models/`)

| # | Model (`File`) | Key Fields & Domain Constraints | Key Indexes |
|---|---|---|---|
| 1 | `User` (`User.model.js`) | `name` (2–80), `email`, `passwordHash` (`select: false`, `default: null`), `phone`, `role` (`admin \| vendor \| customer`), `accountStatus` (`active \| suspended \| pending_verification`), `profileImage`, `isActive`, `isSeedFixture` | Unique `email`; compound `{ role: 1, accountStatus: 1, createdAt: -1 }` |
| 2 | `VendorProfile` (`VendorProfile.model.js`) | `userId` (ref `User`), `businessName`, `slug`, `description`, `category`, `contactInfo`, `businessAddress`, `logo`, `approvalStatus` (`Pending \| Under Review \| Correction Required \| Approved \| Rejected \| Suspended`), `verificationDocuments[]`, `adminRemarks`, `reviewedBy`, `reviewedAt`, `commissionRate` (`0..100`, default `5`), `isActive` | Unique `userId`, `businessName`, `slug`; `{ approvalStatus: 1, isActive: 1, createdAt: -1 }`; text index (`businessName`, `description`, `category`) |
| 3 | `Category` (`Category.model.js`) | `name` (2–60), `slug`, `description`, `image`, `isActive` | Unique `name`, `slug`; `{ isActive: 1, name: 1 }` |
| 4 | `Product` (`Product.model.js`) | `vendorId` (ref `VendorProfile`), `categoryId` (ref `Category`), `productName`, `slug`, `sku`, `description`, `pricePaise` (int >= 100), `stock` (int >= 0), `salesCount`, `images[]` (max 5), `approvalStatus` (`Pending \| Approved \| Rejected`), `isActive`, `averageRating`, `reviewCount` | Unique `slug`, `sku`; `{ vendorId: 1, isActive: 1, approvalStatus: 1 }`; `{ categoryId: 1, pricePaise: 1, averageRating: -1 }`; `{ salesCount: -1, createdAt: -1 }`; text (`productName`, `description`, `sku`) |
| 5 | `Cart` (`Cart.model.js`) | `customerId` (ref `User`), `items[{ productId, vendorId, quantity (1..100), addedAt }]` | Unique `customerId` |
| 6 | `Order` (`Order.model.js`) | `customerId` (ref `User`), `orderNumber`, `subOrders[]` (ref `VendorOrder`), `paymentId` (ref `Payment`), `shippingAddress`, `productSnapshots[]`, `subtotalPaise`, `shippingFeePaise`, `discountPaise`, `couponCode`, `totalAmountPaise`, `paymentStatus`, `orderStatus`, `idempotencyKey` | Unique `orderNumber`; `{ customerId: 1, createdAt: -1 }`; `{ orderStatus: 1, createdAt: -1 }`; sparse unique `{ customerId: 1, idempotencyKey: 1 }` |
| 7 | `VendorOrder` (`VendorOrder.model.js`) | `orderId` (ref `Order`), `vendorId` (ref `VendorProfile`), `customerId` (ref `User`), `productSnapshots[]`, `subtotalPaise`, `commissionRate`, `commissionAmountPaise`, `vendorEarningsPaise`, `fulfilmentStatus`, `statusHistory[]` | Unique `{ orderId: 1, vendorId: 1 }`; `{ vendorId: 1, fulfilmentStatus: 1, createdAt: -1 }` |
| 8 | `Payment` (`Payment.model.js`) | `orderId` (ref `Order`), `customerId` (ref `User`), `amountPaise`, `paymentStatus`, `paymentMethod` (`simulated`), `transactionReference`, `isSimulated` (`true`, immutable) | Unique `orderId`, `transactionReference`; `{ customerId: 1, createdAt: -1 }` |
| 9 | `Address` (`Address.model.js`) | `customerId` (ref `User`), `label`, `fullName`, `phone`, `addressLine`, `city`, `state`, `postalCode` (`^[0-9]{6}$`), `country`, `isDefault` | `{ customerId: 1, isDefault: -1, createdAt: -1 }` |
| 10 | `Review` (`Review.model.js`) | `customerId` (ref `User`), `productId` (ref `Product`), `rating` (int `1..5`), `title`, `comment`, `isVerifiedPurchase` | Unique `{ customerId: 1, productId: 1 }`; `{ productId: 1, createdAt: -1 }` |
| 11 | `Wishlist` (`Wishlist.model.js`) | `customerId` (ref `User`), `products[]` (ref `Product`) | Unique `customerId` |
| 12 | `Notification` (`Notification.model.js`) | `userId` (ref `User`), `title`, `message`, `type` (`order \| vendor \| inventory \| system`), `relatedOrderId` (ref `Order`), `isRead` | `{ userId: 1, isRead: 1, createdAt: -1 }` |
| 13 | `Coupon` (`Coupon.model.js`) | `code`, `description`, `discountType` (`percentage \| flat_paise`), `discountValue`, `minimumOrderAmountPaise`, `expiryDate`, `usageLimit`, `usedCount`, `isActive` | Unique uppercase `code`; `{ isActive: 1, expiryDate: 1 }` |
| 14 | `ActivityLog` (`ActivityLog.model.js`) | `userId` (ref `User`), `action`, `entityType`, `entityId`, `description`, `metadata` | `{ createdAt: -1 }`; `{ entityType: 1, entityId: 1 }`; `{ userId: 1, createdAt: -1 }` |
