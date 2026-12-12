# VendorSphere – Multi-Vendor Checkout & Order Workflow

## 1. Parent Order vs VendorOrder Relationship
```mermaid
flowchart TD
    Cart["Customer Cart (Items from N Vendors)"] --> Checkout["POST /api/v1/orders/checkout"]
    Checkout --> Parent["1 Parent Order (Order.model.js)"]
    Parent --> SubA["VendorOrder #1 (Vendor A items + commission + earnings)"]
    Parent --> SubB["VendorOrder #2 (Vendor B items + commission + earnings)"]
    Parent --> Pay["1 Simulated Payment (Payment.model.js)"]
```

## 2. Step-by-Step Backend Checkout Flow (`server/src/services/order.service.js`)
1. Authenticate Customer (`req.user._id`) and check idempotency replay (`{ customerId, idempotencyKey }`).
2. Resolve customer-owned `Address` snapshot or validate inline `shippingAddress`.
3. Fetch `Cart` for `customerId` (`400` if empty).
4. Load fresh `Product` & `VendorProfile` documents from MongoDB—verify all products are `Approved + Active` and all vendors are `Approved + isActive`.
5. Validate integer quantities against live stock (`product.stock >= qty`).
6. Group items cleanly by `vendorId`, build immutable `productSnapshots`, and compute authoritative subtotal, shipping, optional coupon discount, grand total, and vendor commissions in whole paise.
7. Execute simulated payment (`Paid`, COD `Pending`, or simulated `Failed` -> HTTP `402` with zero stock deduction and preserved cart).
8. Atomically deduct product stock (via ACID transaction if replica set, or conditional single-document `$inc` + compensating rollback ledger on standalone MongoDB).
9. Persist `Order`, `VendorOrder[]`, `Payment`, increment coupon `usedCount`, and clear `Cart` **last** only after all writes succeed.
10. Persist Customer and Vendor notifications via `notification.service.js`.
