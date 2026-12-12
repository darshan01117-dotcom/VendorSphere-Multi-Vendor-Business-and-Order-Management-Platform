# VendorSphere – Order Status State Machine & Parent Aggregation

## 1. Vendor Sub-Order Transitions ([orderWorkflow.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/constants/orderWorkflow.js))
```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Confirmed: Vendor Confirms
    Pending --> Cancelled: Vendor or Customer Cancels
    Confirmed --> Processing: Vendor Processes
    Confirmed --> Cancelled: Vendor or Customer Cancels
    Processing --> Shipped: Vendor Dispatches
    Processing --> Cancelled: Vendor Cancels
    Shipped --> Delivered: Vendor Marks Delivered
    Delivered --> ReturnRequested: Customer Requests Return
    ReturnRequested --> Returned: Vendor / Admin Completes Return
```

- Vendors may never move `Delivered`, `Cancelled`, or `Returned` orders backward (`400 Invalid status transition`), nor mutate another vendor's sub-orders (`403 Forbidden`).
- Customers may cancel ONLY when all child sub-orders are `Pending` or `Confirmed`; once `Processing`/`Shipped`/`Delivered`, cancellation rejects with `400`.
- Authorized Admins can apply documented status overrides (`PATCH /api/v1/admin/orders/:id/status`) requiring `reason >= 5 chars`, permanently logged as `ADMIN_ORDER_OVERRIDE` in `ActivityLog`.

## 2. Parent Order Aggregation Rules (`deriveParentOrderStatus`)
1. If **all** `VendorOrder`s are `Cancelled` -> Parent becomes `Cancelled`.
2. Filter out any `Cancelled` sibling sub-orders (`active`) so remaining active vendor progress is preserved accurately.
3. Evaluate remaining `active` sub-orders:
   - Any active `Return Requested` -> `Return Requested`
   - All active `Returned` -> `Returned`
   - All active `Delivered` -> `Delivered`
   - All active `Shipped` or `Delivered` (with `Shipped` present) -> `Shipped`
   - Mix of `Processing` / `Shipped` / `Delivered` alongside slower active sub-orders -> `Processing`
   - Any active `Confirmed` -> `Confirmed`
   - Otherwise -> `Pending`
