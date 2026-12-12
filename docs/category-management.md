# VendorSphere – Category Management Guide

## 1. Overview
Marketplace categories organize VendorSphere products via canonical lowercase URL slugs (`toSlug`) and referential integrity links (`Product.categoryId -> Category._id`).

## 2. Features & Rules
- **Admin-Only Mutations:** `POST /api/v1/categories`, `PUT /api/v1/categories/:id`, and `DELETE /api/v1/categories/:id` require `authenticate`, `authorizeRoles("admin")`, and Double-Submit CSRF protection (`X-CSRF-Token`).
- **Live Product Aggregation:** `GET /api/v1/categories` aggregates `productCount` (total products) and `approvedProductCount` (publicly live products) directly from MongoDB using `Product.aggregate(...)`.
- **Conflict Safeguards:**
  - Duplicate category names/slugs return `409 Conflict`.
  - Deleting a category with `linkedProductsCount > 0` returns `409 Conflict` so product references are never orphaned.
  - Deactivating a category (`isActive: false`) prevents vendors from creating new listings under it without breaking existing historical items.
- **Audit Trail:** Admin category creations, edits, toggles, and deletions log immutable entries in `ActivityLog` (`CATEGORY_CREATED`, `CATEGORY_UPDATED`, `CATEGORY_DELETED`).
