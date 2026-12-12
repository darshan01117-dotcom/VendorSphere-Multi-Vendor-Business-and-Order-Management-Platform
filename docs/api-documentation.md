# VendorSphere – REST API Documentation (Phase 6)

**Base URL (Local Development):** `http://localhost:5000`  
**API Prefix:** `/api/v1`  
**Authentication Transport:** HttpOnly JWT cookie (`vendorsphere_token`) + `X-CSRF-Token` header on authenticated mutations

---

## 1. Standard JSON Contract
- **Success:** `{ "success": true, "message": "...", "data": {} }`
- **Error:** `{ "success": false, "message": "...", "errors": [] }`

---

## 2. Phase 6 Operational Status Summary

| Route Group | Active Capabilities | Access Control | Deferred Phase Features |
|---|---|---|---|
| `GET /`, `/health`, `/foundations/*`, `/images/*` | Active (`200 OK`) w/ live MongoDB state | Public | — |
| `/api/v1/auth/*` | **Active:** `csrf-token`, `register`, `login`, `logout`, `me` (GET/PUT), `forgot-password`, `reset-password` | Public (`register`, `login`, `forgot/reset`, `csrf-token`); `authenticate` on `me` | SMTP email transport placeholder |
| `/api/v1/categories/*` | **Active MongoDB CRUD** w/ referential delete check | Public `GET`; **Admin RBAC** on `POST/PUT/DELETE` | — |
| `/api/v1/products/*` | **Active MongoDB Read + Vendor Product CRUD w/ Ownership** | Public `GET` (`Approved` only); **Approved Vendor + Ownership** on `GET /my`, `POST`, `PUT`, `DELETE` | Verification image uploads UI (Phase 8) |
| `/api/v1/vendors/*` | **Active Public Storefront Read + Onboarding (`apply`), Profile (`GET/PUT /me`), Private Docs (`POST/GET /me/documents`, `/me/documents/:docId`) & Resubmission (`/me/resubmit`)** | Public `GET`; Customer/Vendor RBAC + strict ownership on `/me/*` | — |
| `/api/v1/notifications/*` | **Active Persistent Notification Endpoints** (`GET /`, `PATCH /:id/read`, `PATCH /read-all`) | `authenticate` + strict user ownership | Live Socket.IO push (Phase 11) |
| `/api/v1/cart/*` | **Active Customer Own-Cart Read (`GET /`)** | **Customer RBAC** on all routes | Item add/update/delete (`501`, Phase 9) |
| `/api/v1/orders/*` | **Active Order Read w/ Customer Ownership (`GET /`, `/my`, `/:id`)** | **Customer/Admin RBAC** (`403` cross-customer) | Multi-vendor split checkout & cancellation (`501`, Phase 10) |
| `/api/v1/admin/*` | **Active Admin Dashboard, User Management, Vendor Verification Queue, Private Document Stream & Immutable Activity Logs** | **Admin RBAC** (`authenticate` + `authorizeRoles("admin")`) | Orders (`501` Phase 10) & Analytics (`501` Phase 12) |

---

## 3. Authentication Endpoints (`/api/v1/auth`)
Protected by `authRateLimiter` (`20` req / 15 min) and Zod `.strict()` schemas:

| Method | Path | Protection | Behavior |
|---|---|---|---|
| `GET` | `/api/v1/auth/csrf-token` | Public | Issues/refreshes `vendorsphere_csrf` cookie & returns `{ csrfToken }`. |
| `POST` | `/api/v1/auth/register` | Public (`customer` \| `vendor` only) | Hashes password with `bcrypt`, enforces unique email (`409`), creates `Pending` `VendorProfile` if vendor, sets HttpOnly JWT cookie (`201`). Blocks `admin`. |
| `POST` | `/api/v1/auth/login` | Public | Verifies `bcrypt` password (`401` generic error), checks suspended status (`403`), sets HttpOnly JWT + CSRF cookies (`200`). |
| `POST` | `/api/v1/auth/logout` | Session + CSRF (when logged in) | Clears `vendorsphere_token` and `vendorsphere_csrf` cookies (`200`). |
| `GET` | `/api/v1/auth/me` | `authenticate` | Returns authenticated `{ user, vendorProfile, csrfToken }` from MongoDB (`401` unauthenticated, `403` suspended). |
| `PUT` | `/api/v1/auth/me` | `authenticate` + CSRF | Updates `name` / `phone` safely (`400` if trying to pass `role` or `accountStatus`). |
| `POST` | `/api/v1/auth/forgot-password` | Public | Stores SHA-256 token hash + expiry if active user exists; returns uniform non-enumerating `200` with placeholder delivery metadata. |
| `POST` | `/api/v1/auth/reset-password` | Public | Verifies non-expired token hash once, updates `bcrypt` password hash, clears reset token (`200`). |

---

## 4. Protected Marketplace Endpoints

### Products (`/api/v1/products`)
- `GET /`, `GET /slug/:slug`, `GET /:id` — Public MongoDB catalog (strictly filters `Approved` + `Active` products owned by `Approved` active vendors; search matches name/description/vendor name without exposing SKU; supports category, vendorId, minPrice/maxPrice, minRating, inStock, featured, sort, pagination).
- `GET /my` — `authenticate` + `authorizeRoles("vendor")` + `requireApprovedVendor`: paginated vendor-owned catalog with search (including SKU), approvalStatus, productStatus, stockState, and sort filters.
- `GET /admin/all` (and `GET /api/v1/admin/products`) — `authenticate` + `authorizeRoles("admin")`: full moderation listing + live status summary counts across all vendors.
- `POST /` — Approved Vendor creates product (strict Zod whitelist; server forces `approvalStatus: "Pending"`, `isFeatured: false`, records initial `inventoryHistory`, `ActivityLog`, and admin notification).
- `PUT /:id` — Approved Vendor updates own product (`403` cross-vendor); automatically returns `Rejected` items to `Pending` review when edited/resubmitted.
- `PATCH /:id/stock` — Approved Vendor owner or Admin updates `stock` (`>= 0`), `lowStockThreshold`, and appends `inventoryHistory[]` + `ActivityLog`.
- `PATCH /:id/status` — Admin moderates `approvalStatus` (`Approved`, `Rejected`, `Suspended`, `Pending` — reason required for `Rejected`/`Suspended`), `isFeatured`, or `productStatus`; persists vendor notifications + `ActivityLog`.
- `POST /:id/images` — `uploadRateLimiter` + ownership guard before `multer` validates `<= 5` JPEG/PNG/WebP images (`<= 2 MB` each, binary magic bytes) stored in `server/uploads/products/`.
- `PATCH /:id/images/:imageId/primary`, `DELETE /:id/images/:imageId`, `DELETE /:id` — Sets primary image or removes media subdocs + local disk files cleanly.

### Categories (`/api/v1/categories`)
- `GET /`, `GET /slug/:slug`, `GET /:id` — Public MongoDB category listing & lookup enriched with aggregated `productCount` and `approvedProductCount`.
- `POST /`, `PUT /:id`, `DELETE /:id` — `authenticate` + `authorizeRoles("admin")` + CSRF + `ActivityLog` (`409` duplicate slug/name or category still linked to products).

### Vendors (`/api/v1/vendors`)
- `GET /`, `GET /slug/:slug`, `GET /:id`, `GET /:id/products` — Public Approved vendor storefront queries and per-vendor paginated catalog filtering (omits personal `contactInfo` & verification docs).
- `POST /apply` — `authenticate` + `authorizeRoles("customer", "vendor")`: submits initial `Pending` vendor business application (upgrades customer to vendor & refreshes session cookie, persists notifications + `ActivityLog`).
- `GET /me`, `PUT /me` — `authenticate` + `authorizeRoles("vendor")`: reads/updates own business profile, contact info, and address (blocks `Suspended`).
- `POST /me/documents`, `GET /me/documents`, `GET /me/documents/:docId` — `authenticate` + `authorizeRoles("vendor")`: uploads (`.pdf`, `.png`, `.jpg` <= 2MB, magic-byte checked) & lists/streams ONLY own private documents.
- `POST /me/resubmit` — `authenticate` + `authorizeRoles("vendor")`: resubmits `Correction Required` or `Rejected` application back to `Pending`.

### Notifications (`/api/v1/notifications`)
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` — `authenticate` + strict `userId` ownership check for persistent MongoDB notifications.

### Admin Management (`/api/v1/admin`, `authenticate` + `authorizeRoles("admin")`)
- `GET /api/v1/admin/dashboard` — Live MongoDB counts, recent vendor applications & recent audit logs.
- `GET /api/v1/admin/users`, `GET /api/v1/admin/users/:id`, `PATCH /api/v1/admin/users/:id/status` — User directory, safe detail & activity lookup, activate/deactivate/suspend (blocks self/last-admin suspension).
- `GET /api/v1/admin/vendors`, `GET /api/v1/admin/vendors/:id`, `GET /api/v1/admin/vendors/:id/history`, `GET /api/v1/admin/vendors/:id/documents/:docId`, `PATCH /api/v1/admin/vendors/:id/status` — Vendor verification review, private document stream, state-machine transition validation, `ActivityLog` & vendor notification emission.
- `GET /api/v1/admin/activity-logs` — Filtered paginated immutable audit trail.
- `GET /api/v1/admin/analytics` — Admin RBAC-protected `501` placeholder reserved for Phase 12.
- `GET /api/v1/admin/orders`, `GET /api/v1/admin/orders/:id`, `PATCH /api/v1/admin/orders/:id/status` — Admin cross-vendor parent/suborder listing, detailed inspection, and audited status override (`ADMIN_ORDER_OVERRIDE` `ActivityLog` + notifications).

### Cart (`/api/v1/cart`, `authenticate`, `authorizeRoles("customer")`)
- `GET /api/v1/cart` — Hydrates authenticated customer's MongoDB cart against live `Product` & `VendorProfile` records, groups available items by vendor (`vendorGroups[]`), isolates `unavailableItems[]`, and calculates authoritative subtotals in paise.
- `POST /api/v1/cart/items` — Validates `productId` + integer `quantity`, verifies sellability and stock, rejects client prices/vendorIds, updates/adds line item cleanly.
- `PATCH /api/v1/cart/items/:id` — Updates line-item quantity (`1..stock`), enforcing customer cart ownership (`404` on foreign cart IDs).
- `DELETE /api/v1/cart/items/:id`, `DELETE /api/v1/cart` — Removes individual line item (including unavailable items) or clears cart completely.

### Wishlist (`/api/v1/wishlist`, `authenticate`, `authorizeRoles("customer")`)
- `GET /api/v1/wishlist` — Lists saved items with live `isAvailable`, `stockState`, vendor store info, and product images.
- `POST /api/v1/wishlist/items` — Saves active/approved product to wishlist; blocks duplicates with `409 Conflict`.
- `POST /api/v1/wishlist/items/:productId/move-to-cart` — Verifies stock availability, adds unit to MongoDB cart, and removes from wishlist.
- `DELETE /api/v1/wishlist/items/:productId` — Removes product from customer's wishlist.

### Addresses (`/api/v1/addresses`, `authenticate`, `authorizeRoles("customer")`)
- `GET /api/v1/addresses`, `POST /api/v1/addresses`, `PUT /api/v1/addresses/:id`, `DELETE /api/v1/addresses/:id` — Per-customer delivery address book CRUD (`label`, `addressLine` / `addressLine1`, `addressLine2`, 6-digit `postalCode`, single `isDefault` enforcement, automatic fallback promotion on delete, `403` cross-customer ownership guard).

### Reviews (`/api/v1/products/:id/reviews` & `/api/v1/reviews`)
- `GET /api/v1/products/:id/reviews` — Public paginated review feed, star rating breakdown, and stats (exposes reviewer name only).
- `GET /api/v1/reviews/me`, `POST /api/v1/reviews`, `PUT /api/v1/reviews/:id`, `DELETE /api/v1/reviews/:id` — Authenticated Customer CRUD with duplicate review prevention (`409`), `isVerifiedPurchase: false` (`Unverified Purchase` in Phase 9), ownership checks (`403`), and automatic `Product.averageRating` / `reviewCount` aggregation updates.

### Customer Orders (`authenticate`, `authorizeRoles("customer", "admin")`)
- `GET /api/v1/orders`, `GET /api/v1/orders/my`, `GET /api/v1/orders/:id` — Paginated parent order history and full detail (including child `VendorOrder` snapshots, tracking, and payment summary). Enforces `order.customerId === req.user._id` unless `admin` (`403` otherwise).
- `POST /api/v1/orders`, `POST /api/v1/orders/checkout` — Multi-vendor checkout (`customer` role): validates address ownership, verifies active/approved product & vendor eligibility, computes integer-paise line totals, shipping, coupon discount, and commissions from MongoDB, splits into 1 parent `Order` + N `VendorOrder` suborders + 1 simulated `Payment`, supports idempotency keys, and clears the cart on success. Returns `402` on simulated decline without deducting stock or clearing the cart.
- `PATCH /api/v1/orders/:id/cancel` — Cancels eligible `Pending` / `Confirmed` orders for the owning customer, restores stock, marks refundable simulated payments as `Refunded`, and persists notifications.
- `PATCH /api/v1/orders/:id/return` — Requests return on eligible `Delivered` orders for the owning customer.

### Vendor Suborders (`authenticate`, `authorizeRoles("vendor")`, Approved Vendor Ownership)
- `GET /api/v1/vendor-orders/my` — Lists paginated `VendorOrder` records belonging strictly to the authenticated vendor.
- `GET /api/v1/vendor-orders/:id` — Returns one `VendorOrder` after verifying `vendorOrder.vendorId` ownership (`403` otherwise).
- `PATCH /api/v1/vendor-orders/:id/status` — Transitions `VendorOrder` along valid forward state-machine steps (`VENDOR_ALLOWED_TRANSITIONS`), updates parent `Order` derived status, handles COD settlement when all sibling suborders are `Delivered`, restores stock on `Cancelled`, marks `Review.isVerifiedPurchase: true` on `Delivered`, and creates persistent notifications.

### Simulated Payments (`authenticate`, `authorizeRoles("customer", "admin")`)
- `POST /api/v1/payments/simulate` — Retries a `SIMULATED` payment for a customer's `Failed` or unpaid `Order`; supports simulated `success` or `failure` outcomes and deducts stock + clears cart upon success.
- `GET /api/v1/payments/:id` — Returns sanitized simulated payment metadata enforcing customer ownership (`admin` or owning customer only; `403` otherwise).
