# VendorSphere – MongoDB Cart & Multi-Vendor Grouping Architecture

## 1. Schema & Persistence
Each customer has at most one persistent `Cart` document (`customerId` unique ObjectId reference to `User`). Cart line items store ONLY `{ productId, vendorId, quantity, addedAt }`—unit prices and vendor names are **never trusted or cached from the client**.

## 2. Server-Side Hydration & Multi-Vendor Grouping
Every cart read/mutation returns `buildHydratedCartResponse(customerId)` inside [cart.service.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/services/cart.service.js):
1. Loads live `Product` & `VendorProfile` documents from MongoDB.
2. Separates unavailable items (`out of stock`, `Draft/Archived`, `Pending/Rejected/Suspended`, or non-approved vendor) into `unavailableItems[]` excluded from totals while allowing deletion.
3. Validates quantities against real stock and recalculates `lineTotalPaise = product.pricePaise * effectiveQuantity`.
4. Groups available line items cleanly into `vendorGroups[]` (each with `vendorId`, `vendorName`, `items[]`, `itemCount`, `subtotalPaise`, `subtotalRupees`) and computes `summary` totals.

## 3. Frontend Synchronization
[CartContext.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/context/CartContext.jsx) loads `/api/v1/cart` automatically for authenticated customers (`persistenceMode: "mongodb"`), renders vendor groups on [CustomerCart.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/pages/customer/CustomerCart.jsx), and feeds [CustomerCheckout.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/pages/customer/CustomerCheckout.jsx) preview without creating Phase 10 Orders/VendorOrders.
