# VendorSphere – Inventory Management Specification

## 1. Stock State & Thresholds
Every product maintains whole-integer `stock >= 0` and configurable `lowStockThreshold` (default `5`):
- **Out of Stock:** `stock === 0`
- **Low Stock:** `stock > 0 && stock <= lowStockThreshold`
- **In Stock:** `stock > lowStockThreshold`

Both Mongoose virtual `Product.stockState` and lean query mapper `attachComputedProductFields()` compute this state uniformly across public storefront cards, vendor inventory tables, and admin moderation dashboards.

## 2. Atomic Adjustments & Audit Trail
- `PATCH /api/v1/products/:id/stock` (Approved Vendor owner or Admin) validates `stock` as a non-negative integer (`min: 0`), preventing negative inventory.
- Every stock adjustment pushes an entry onto `product.inventoryHistory[]` (`previousStock`, `newStock`, `delta`, `reason`, `updatedBy`, `changedAt`) and writes a `PRODUCT_STOCK_UPDATED` record in `ActivityLog`.
- Transactional cart stock reservation and atomic multi-vendor checkout deductions remain cleanly separated into Phase 10.
