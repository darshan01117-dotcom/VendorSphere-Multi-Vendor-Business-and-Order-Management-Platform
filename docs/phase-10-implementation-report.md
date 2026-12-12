# Phase 10 Implementation Report — Multi-Vendor Checkout, Order Management & Simulated Payments

## 1. Executive Summary

Phase 10 delivers an end-to-end, database-backed **Multi-Vendor Checkout, Split Order Fulfillment, Commission Calculation, Order Lifecycle State Machine, and Simulated Payment** architecture for **VendorSphere – Multi-Vendor Business and Order Management Platform** using the existing MERN (`JavaScript ES Modules`) stack on Windows 11.

When a customer checks out a cart containing items from multiple approved vendors, the backend executes strict server-side pricing, inventory validation, shipping and coupon logic, and integer-paise commission computation, producing:

- **1 parent `Order`** (overall customer view, shipping address snapshot, totals, payment reference, derived overall status, optional `idempotencyKey`)
- **N vendor-specific `VendorOrder` suborders** (isolated per vendor with per-line snapshots, commission/earning split, shipping snapshot, tracking metadata, and per-suborder status history)
- **1 `Payment` record** (strictly labeled **`SIMULATED`** — zero real card numbers, CVVs, banking credentials, or UPI PINs processed or stored)

---

## 2. Multi-Vendor Checkout Workflow

Implemented cleanly in `server/src/services/order.service.js`:

1. **Authenticate customer** via HttpOnly JWT cookie (`authenticate`, `authorizeRoles("customer")`).
2. **Enforce Idempotency** (`idempotencyKey` optional request header/body field backed by a partial unique index `{ customerId: 1, idempotencyKey: 1 }` matching `{ idempotencyKey: { $type: "string" } }` plus an in-process concurrency guard so repeated retries return the existing `Order` without double-charging or duplicate inventory deductions).
3. **Validate Shipping Address & Cart**:
   - Reads the customer's MongoDB `Cart` and validates non-emptiness.
   - Verifies that the selected delivery `Address` exists and belongs to `req.user._id`.
4. **Re-fetch Live Products & Verify Eligibility**:
   - Fetches current `Product`, `Category`, and `VendorProfile` documents from MongoDB.
   - Rejects inactive/unapproved products (`status !== "active"` or `approvalStatus !== "approved"`), suspended/unapproved vendors (`verificationStatus !== "Approved"`), and insufficient stock.
5. **Compute Financial Figures Server-Side (Integer Paise)** via `server/src/utils/money.js`:
   - Line totals calculated purely from DB `pricePaise` (client prices, vendor IDs, commissions, and totals are never trusted).
   - Shipping fee (`calculateShippingFeePaise`): free at or above `100000` paise (₹1,000), otherwise `4900` paise (₹49).
   - Optional coupon discount (`calculateCouponDiscountPaise`).
   - Vendor commission (`calculateVendorCommissionPaise`): round-half-up arithmetic guaranteeing exact integer identity `commissionPaise + vendorEarningsPaise === vendorSubtotalPaise`.
6. **Group Items & Create Records**:
   - Groups cart items by `vendorId`.
   - Inserts one parent `Order`, N `VendorOrder` documents, and one `Payment` record (`isSimulated: true`, `SIM-...` or `COD-...` reference).
7. **Simulated Payment Handling**:
   - Supports `simulated_upi`, `simulated_card`, `cash_on_delivery`, and `simulated`.
   - Simulated decline returns HTTP `402` (`PAYMENT_REQUIRED`) with persisted `Failed` `Order` + `Payment`, **zero inventory deduction**, and an intact `Cart` so the customer can retry via `POST /api/v1/payments/simulate`.
8. **Inventory Safety, Cart Clearing & Notifications**:
   - Deducts product stock using atomic single-document conditional `$inc` checks (`stock: { $gte: qty }`).
   - Clears the customer's `Cart` **only after** order, suborder, payment, and stock updates succeed.
   - Persists `Notification` records for the customer and every affected vendor.

---

## 3. MongoDB Transaction Strategy (Windows Standalone Adaptation)

Inspected local MongoDB `127.0.0.1:27017` via `checkTransactionSupport()` prior to design:
- **Verified Environment:** Standalone Windows MongoDB (`supportsTransactions: false, mode: "standalone"`).
- **Dual-Mode Execution:**
  - When connected to a **replica set / sharded cluster**, `checkoutFromCart` runs inside `session.withTransaction(...)` for full ACID commit/rollback.
  - When connected to **standalone MongoDB**, `checkoutFromCart` uses:
    1. Conditional atomic `$inc` stock updates (`{ _id, stock: { $gte: qty } }`) preventing concurrent overselling.
    2. A compensating rollback sequence tracking already-deducted items (`stock` restoration + cleanup/failure marking) if any later item or document save fails.
    3. Delayed `Cart` clearance after all writes succeed.
    4. Partial unique idempotency index preventing duplicate checkouts.

See [MongoDB Transaction Safety](mongodb-transaction-safety.md) for deployment details and optional local Windows replica-set documentation.

---

## 4. Order Status State Machine & Verified Purchases

Implemented in `server/src/constants/orderWorkflow.js`, `server/src/services/vendorOrder.service.js`, `server/src/services/order.service.js`, `server/src/services/adminOrder.service.js`, and `server/src/services/review.service.js`:

- **Supported Statuses:** `Pending`, `Confirmed`, `Processing`, `Shipped`, `Delivered`, `Cancelled`, `Return Requested`, `Returned`.
- **Vendor Rules:** Vendors can view and transition only their own `VendorOrder` suborders along valid forward steps (`VENDOR_ALLOWED_TRANSITIONS`); failed-payment orders are blocked from fulfilment transitions; delivered orders cannot be moved backward by vendors.
- **Parent Status Aggregation (`deriveParentOrderStatus`):** Automatically computes parent `Order.orderStatus` from all child `VendorOrder` statuses (even across mixed partial deliveries/cancellations).
- **Stock Restoration & COD Settlement:** Transitioning eligible orders to `Cancelled` (via customer cancellation or vendor transition) restores product inventory; delivering all sibling COD suborders settles COD payment to `Paid`.
- **Verified-Purchase Reviews:** When a `VendorOrder` reaches `Delivered`, `Review.updateMany` marks prior eligible reviews as verified purchases, and `review.service.js` checks `VendorOrder.exists({ customerId, fulfilmentStatus: "Delivered", ... })` on new review creation.
- **Admin Audit Override:** `PATCH /api/v1/admin/orders/:id/status` validates transitions via `canAdminOverrideOrder`, logs an immutable `ADMIN_ORDER_OVERRIDE` `ActivityLog`, and persists notifications.

---

## 5. Files Created & Modified

### Backend
- **Constants & Utils:** `server/src/constants/httpStatus.js`, `server/src/constants/domain.js`, `server/src/constants/orderWorkflow.js`, `server/src/utils/ApiError.js`, `server/src/utils/money.js`, `server/src/middleware/error.middleware.js`
- **Models & Seeds:** `server/src/models/Order.model.js`, `server/src/models/VendorOrder.model.js`, `server/src/models/Payment.model.js`, `server/src/seeds/seed.js`
- **Validators:** `server/src/validators/order.validator.js`, `server/src/validators/vendorOrder.validator.js`, `server/src/validators/payment.validator.js`, `server/src/validators/admin.validator.js`
- **Services:** `server/src/services/order.service.js`, `server/src/services/vendorOrder.service.js`, `server/src/services/payment.service.js`, `server/src/services/adminOrder.service.js`, `server/src/services/admin.service.js`, `server/src/services/review.service.js`
- **Controllers & Routes:** `server/src/controllers/order.controller.js`, `server/src/controllers/vendorOrder.controller.js`, `server/src/controllers/payment.controller.js`, `server/src/controllers/admin.controller.js`, `server/src/routes/order.routes.js`, `server/src/routes/vendorOrder.routes.js`, `server/src/routes/payment.routes.js`, `server/src/routes/admin.routes.js`, `server/src/routes/index.routes.js`
- **Tests:** `server/src/tests/integration/checkout.orders.phase10.test.js`

### Frontend
- **Services:** `client/src/services/api.js`, `client/src/services/order.service.js`, `client/src/services/payment.service.js`, `client/src/services/admin.service.js`
- **Routing & Pages:** `client/src/routes/AppRoutes.jsx`, `client/src/pages/customer/CustomerCheckout.jsx`, `client/src/pages/customer/CustomerOrderConfirmation.jsx`, `client/src/pages/customer/CustomerOrders.jsx`, `client/src/pages/customer/CustomerOrderDetail.jsx`, `client/src/pages/customer/CustomerDashboard.jsx`, `client/src/pages/vendor/VendorOrders.jsx`, `client/src/pages/vendor/VendorDashboard.jsx`, `client/src/pages/admin/AdminOrders.jsx`, `client/src/pages/admin/AdminDashboard.jsx`

### Phase 10 Documentation
- [Order Workflow](order-workflow.md)
- [Simulated Payment Architecture](payment-simulation.md)
- [Commission Calculation](commission-calculation.md)
- [Order Status State Machine](order-status-state-machine.md)
- [MongoDB Transaction Safety](mongodb-transaction-safety.md)
- [Phase 10 Testing Report](phase-10-testing-report.md)

---

## 6. Known Boundaries & Phase 11 Scope

- **Persistent vs. Real-Time Notifications:** Orders, payment outcomes, cancellations, and suborder status changes persist `Notification` documents in MongoDB cleanly via `notification.service.js`; real-time Socket.IO broadcasts are deferred to **Phase 11**.
- **Analytics Endpoints:** `GET /api/v1/admin/analytics` remains a `501 Not Implemented` placeholder until **Phase 12**.
- **Academic Payments:** All checkout payment methods are strictly simulated and must never be presented as real payment processing.
