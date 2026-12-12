# VendorSphere – Database Relationships & ER Diagram (Phase 5)

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| VendorProfile : "owns business profile (userId)"
    User ||--o| Cart : "owns shopping cart (customerId)"
    User ||--o| Wishlist : "saves products (customerId)"
    User ||--o{ Address : "manages delivery addresses (customerId)"
    User ||--o{ Order : "places parent orders (customerId)"
    User ||--o{ VendorOrder : "orders for vendor split (customerId)"
    User ||--o{ Review : "writes reviews (customerId)"
    User ||--o{ Notification : "receives alerts (userId)"
    User ||--o{ ActivityLog : "records audit events (userId)"

    VendorProfile ||--o{ Product : "lists products (vendorId)"
    VendorProfile ||--o{ VendorOrder : "fulfils suborders (vendorId)"
    Category ||--o{ Product : "categorizes products (categoryId)"

    Product ||--o{ Review : "receives ratings (productId)"
    Cart }o--o{ Product : "references items"
    Wishlist }o--o{ Product : "references saved items"

    Order ||--|{ VendorOrder : "splits into subOrders"
    Order ||--|| Payment : "links simulated payment"
    Notification }o--o| Order : "links optional order (relatedOrderId)"
```

---

## 2. Required Relationship Summary & Ownership Boundaries

| # | Relationship | Cardinality | Foreign Key Field | Future Phase Ownership / Guard Rule |
|---|---|---|---|---|
| 1 | `User` → `VendorProfile` | `1 : 0..1` | `VendorProfile.userId` (unique) | Virtual `User.vendorProfile` links account; vendor edits require `vendor.userId === req.user._id`. |
| 2 | `VendorProfile` → `Products` | `1 : N` | `Product.vendorId` | Only `Approved` vendors may own published products; Phase 6 checks `product.vendorId`. |
| 3 | `Category` → `Products` | `1 : N` | `Product.categoryId` | Referential integrity prevents deleting a category while products link to it (`409 Conflict`). |
| 4 | `User` → `Cart` | `1 : 0..1` | `Cart.customerId` (unique) | Scoped exclusively to owning customer (`req.user._id`). |
| 5 | `User` → `Orders` | `1 : N` | `Order.customerId` | Customers view only their own parent orders; Admin sees all. |
| 6 | `Order` → `VendorOrders` | `1 : N` | `VendorOrder.orderId` & `Order.subOrders[]` | Unique `(orderId, vendorId)` prevents duplicate vendor suborders on one parent order. |
| 7 | `VendorOrder` → `VendorProfile` | `N : 1` | `VendorOrder.vendorId` | Vendor accesses/updates fulfilment strictly for suborders matching their `VendorProfile._id`. |
| 8 | `Order` → `Payment` | `1 : 1` | `Payment.orderId` (unique) & `Order.paymentId` | Academic simulated payment (`isSimulated: true`) linked one-to-one per checkout. |
| 9 | `User` → `Addresses` | `1 : N` | `Address.customerId` | Customer manages only their own delivery addresses. |
| 10 | `User` → `Reviews` | `1 : N` | `Review.customerId` | Compound unique `(customerId, productId)` enforces max 1 review per customer per product. |
| 11 | `Product` → `Reviews` | `1 : N` | `Review.productId` | Verified-purchase enforcement connects in Phase 9. |
| 12 | `User` → `Wishlist` | `1 : 0..1` | `Wishlist.customerId` (unique) | Scoped to owning customer. |
| 13 | `User` → `Notifications` | `1 : N` | `Notification.userId` | Persisted to MongoDB before real-time Socket.IO delivery in Phase 11. |
| 14 | `User` → `ActivityLogs` | `1 : N` | `ActivityLog.userId` | Immutable audit trail for admin verification and system events. |
