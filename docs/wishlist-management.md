# VendorSphere – Wishlist Management Architecture

## 1. MongoDB Wishlist Model
`Wishlist` stores one document per customer (`customerId` unique index) containing an array of referenced `Product` ObjectIds (`products[]`).

## 2. Business Rules & Security
- **Ownership & RBAC:** All `/api/v1/wishlist` endpoints enforce `authenticate`, `authorizeRoles("customer")`, CSRF validation, and strict scoping to `req.user._id`.
- **Availability Verification:** Adding an item (`POST /api/v1/wishlist/items`) confirms the product exists, is `Approved + Active`, and belongs to an `Approved + active` vendor.
- **Duplicate Prevention:** Re-adding a product already in `wishlist.products` rejects cleanly with `409 Conflict` (`"Product is already saved in your wishlist."`).
- **Hydrated UI State & Move to Cart:** `GET /api/v1/wishlist` evaluates live `isAvailable` and `stockState` (`In Stock`, `Low Stock`, `Out of Stock`, or `Unavailable`). Clicking **Move to Cart** (`POST /api/v1/wishlist/items/:productId/move-to-cart`) adds quantity `1` to the MongoDB cart first (blocking out-of-stock moves with `400`) and removes the product from `Wishlist` upon success.
