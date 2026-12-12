# VendorSphere – Application Security Architecture (Phase 6)

## 1. Password Hashing & Credential Protection (`bcrypt`)
- **Hashing (`server/src/services/auth.service.js`):** Passwords are hashed using `bcrypt` (`^6.0.0`) with configurable work factor `BCRYPT_SALT_ROUNDS` (default `10`). Plaintext passwords are never stored in MongoDB.
- **Verification:** Logins compare incoming credentials using `bcrypt.compare(password, user.passwordHash)`. Failed email or password attempts return the identical generic error (`401 Unauthorized: Invalid email or password.`) to prevent account enumeration.
- **Zero Hash Leaks (`server/src/models/User.model.js`):** `passwordHash`, `passwordResetTokenHash`, and `passwordResetExpiresAt` use `select: false` plus `toJSON` and `toObject` transforms stripping them from every serialized payload.

---

## 2. JWT & HttpOnly Cookie Authentication (`server/src/utils/jwt.js`)
- **Signing & Verification:** Tokens use `jsonwebtoken` (`^9.0.3`) with `JWT_SECRET` (required `>= 32` characters in `NODE_ENV=production` via [env.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/config/env.js)), explicit `issuer: "vendorsphere-api"`, `audience: "vendorsphere-client"`, and `expiresIn: JWT_EXPIRES_IN` (default `7d`).
- **HttpOnly Transport:** `vendorsphere_token` cookie sets:
  - `httpOnly: true` (blocked from `document.cookie` / frontend JS XSS access)
  - `secure: env.NODE_ENV === "production"` (`true` on HTTPS production)
  - `sameSite: "lax"`
  - `path: "/"`
- **No `localStorage` / `sessionStorage` Secrets:** Frontend [AuthContext.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/context/AuthContext.jsx) and [api.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/services/api.js) never read or persist JWT tokens in browser storage or Vite environment variables.
- **Logout Cookie Clearing:** `POST /api/v1/auth/logout` clears both `vendorsphere_token` and `vendorsphere_csrf`.

---

## 3. Defense-in-Depth CSRF & CORS Controls
- **Whitelisted CORS ([cors.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/config/cors.js)):** Restricts browser origins to `CLIENT_URL` (`http://localhost:5173`), sets `credentials: true`, permits `X-CSRF-Token`, never uses `*`, and rejects unapproved origins with `403 Forbidden`.
- **CSRF Middleware ([csrf.middleware.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/middleware/csrf.middleware.js)):**
  - Enforces trusted `Origin` / `Referer` allowlist on state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
  - Uses Double-Submit CSRF Token verification (`crypto.timingSafeEqual` comparing `X-CSRF-Token` header with `vendorsphere_csrf` cookie) whenever an active HttpOnly session cookie is attached.

---

## 4. Authentication, RBAC & Ownership Middleware (`server/src/middleware/auth.middleware.js`)
- **`authenticate`:** Extracts JWT solely from `req.cookies[COOKIE_NAME]`, verifies signature/expiry (`401` on invalid/expired), loads authoritative `User` from MongoDB, rejects inactive/suspended accounts or `Suspended` vendors (`403`), and attaches `req.user` + `req.vendorProfile`. Never trusts client-provided user IDs or roles.
- **`authorizeRoles(...roles)`:** Restricts routes strictly by verified role (`admin`, `vendor`, `customer`), returning `403` otherwise.
- **`requireApprovedVendor`:** Enforces the 6-state vendor verification gate (`Pending`, `Under Review`, `Correction Required`, `Approved`, `Rejected`, `Suspended`), permitting only `Approved` vendors to publish/modify products or perform vendor seller actions.
- **Privilege & Ownership Enforcement:**
  - Public `/api/v1/auth/register` strictly accepts `customer` or `vendor` only (`admin` escalation blocked by `.strict()` Zod schema). Newly registered vendors begin in `"Pending"` verification status.
  - `PUT /api/v1/auth/me` strictly rejects role or status modification fields.
  - Approved vendors can list/create/edit/delete strictly their own `Product` documents (`403 Ownership check failed` on cross-vendor access).
  - Customers can view strictly their own `Cart` and `Order` records (`403 Ownership check failed` on cross-customer order reads).

---

## 5. Single-Use Cryptographic Password Reset (`server/src/utils/passwordReset.js`)
- Generates `32`-byte cryptographically random tokens (`crypto.randomBytes(32)`).
- Saves ONLY the SHA-256 hash (`passwordResetTokenHash`, `select: false`) and expiry timestamp (`PASSWORD_RESET_EXPIRES_MINUTES`) on `User`.
- Never logs raw reset tokens and returns a generic non-enumerating response on `POST /api/v1/auth/forgot-password`.
- Clears `passwordResetTokenHash` & `passwordResetExpiresAt` immediately after `POST /api/v1/auth/reset-password` succeeds (enforcing single-use).

---

## 6. Secure File Uploads, Product Media Isolation & Audit Controls (Phases 7–8)
- **Magic-Byte Signature Inspection (`server/src/utils/storageAdapter.js` & `upload.middleware.js`):** Uses `multer.memoryStorage()` (`2 MB` max file size) and inspects binary headers (`%PDF-`, PNG, JPEG, WebP) rather than trusting client MIME headers or filenames. Rejects `.exe`, `.bat`, `.js`, `.html`, `.svg`, and `MZ`/`ELF` binaries.
- **Verification vs Product Upload Separation:** Private vendor verification docs write to unmounted `server/uploads/verification/` (streaming only via authorized vendor/admin endpoints with `Cache-Control: no-store`). Public product photos write to `server/uploads/products/` mounted with `X-Content-Type-Options: nosniff` (`express.static`) and strict pre-upload ownership + `uploadRateLimiter` (`40` reqs / window).
- **Strict Product Moderation & SKU Privacy:** Public catalog endpoints reject `Pending`, `Rejected`, `Suspended`, `Draft`, and `Archived` products as well as listings owned by unapproved vendors, and exclude internal SKU matching from public search.
- **Customer Commerce Data Integrity (Phase 9):** Cart items, wishlist entries, delivery addresses, and product reviews derive ownership strictly from `req.user._id` (never trusting client `customerId`, `pricePaise`, or `vendorId`). Duplicate wishlist and duplicate per-customer product reviews are blocked with `409 Conflict`; cross-customer address/review modifications return `403`; public product reviews strip private user emails/phones and explicitly tag `isVerifiedPurchase: false` (`Unverified Purchase`) until Phase 10 Orders connect purchase verification.
- **Admin Safeguards & Audit Trail (`server/src/services/audit.service.js`):** Administrators cannot suspend/deactivate their own session or the last active Admin. Key verification, account, category, product moderation, and inventory events append immutable records to `ActivityLog`.

---

## 7. Network & Payload Hardening
- **`helmet`:** Configured with `crossOriginResourcePolicy: { policy: "cross-origin" }`.
- **Layered Rate Limiting ([rate-limit.middleware.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/middleware/rate-limit.middleware.js)):** `apiRateLimiter` (`100` / 15m) on `/api/v1` and stricter `authRateLimiter` (`20` / 15m) on `/api/v1/auth`.
- **NoSQL Injection Prevention ([sanitize.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/utils/sanitize.js) + `request-validation.middleware.js`):** Recursively strips `$` prefixes and `.` keys prior to `.strict()` Zod parsing.
- **Safe Error Handling ([error.middleware.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/middleware/error.middleware.js)):** Translates JSON parse errors (`400`), Mongoose `ValidationError`/`CastError` (`400`), duplicate key `11000` (`409`), and masks internal `500` details in `production`.


## 6. Multi-Vendor Checkout, Order & Payment Security (Phase 10)
- **Server-Side Financial Authority (`server/src/utils/money.js`, `order.service.js`):** Unit prices, line totals, shipping fees, coupon discounts, and vendor commission/earning splits (`commissionPaise + vendorEarningsPaise === vendorSubtotalPaise`) are computed exclusively on the backend in integer paise from MongoDB product/vendor/coupon records. Client-supplied totals, vendor IDs, or commission rates are rejected/ignored.
- **Idempotency & Duplicate Checkout Prevention (`Order.model.js`, `order.service.js`):** Optional `idempotencyKey` combined with a partial unique index `{ customerId: 1, idempotencyKey: 1 }` (`partialFilterExpression: { idempotencyKey: { $type: "string" } }`) and an in-process checkout mutex ensures network retries return the existing `Order` without double-deducting inventory or creating duplicate orders.
- **Inventory & Transaction Safety:** Replica-set/sharded deployments wrap checkout inside `session.withTransaction(...)`; standalone Windows MongoDB uses conditional atomic `$inc` filters (`stock: { $gte: qty }`), compensating inventory rollbacks on failure, and delayed `Cart` clearing until all writes succeed.
- **Simulated Academic Payments (`payment.service.js`, `payment.validator.js`):** Strict `.strict()` Zod schemas explicitly reject raw card numbers, CVVs, banking passwords, and UPI PINs. All payment records carry `isSimulated: true`. Failed payments return `402` (`PAYMENT_REQUIRED`), record `Failed` state, leave stock intact, and preserve the cart for retry via `POST /api/v1/payments/simulate`.
- **Cross-Tenant Order Isolation & Immutable Audits:** Customers can read/cancel/return only their own `Order` and `Payment` records; vendors can read/transition only their own `VendorOrder` suborders (`403` on cross-vendor access); and Admin status overrides record immutable `ADMIN_ORDER_OVERRIDE` `ActivityLog` entries.
