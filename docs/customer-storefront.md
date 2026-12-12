# VendorSphere – Customer Storefront Guide

## 1. Public Catalog & Discovery
The customer storefront surfaces exclusively `Approved` and `Active` products owned by `Approved` and active vendors via:
- `GET /api/v1/products` — Search (`productName`, `shortDescription`, `description`, `vendorSearch`), Category (`id` or `slug`), Vendor filter, Min/Max Price (stored in paise), Minimum Rating, Stock availability (`inStock`), Featured flag, Sorting (`newest`, `price_asc`, `price_desc`, `popularity`, `rating_desc`), and Pagination.
- `GET /api/v1/products/:id` — Detailed product view including specifications, live stock status, dynamic `averageRating` / `reviewCount`, and up to `4` same-category **Related Products** (`relatedProducts`).
- `GET /api/v1/vendors/:id/products` — Dedicated verified vendor storefront catalog endpoint with search, sorting, and pagination (`VendorStore.jsx`).

## 2. Storefront Pages Integrated
- [Home.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/pages/public/Home.jsx) — Active category counts & featured approved products.
- [Products.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/pages/public/Products.jsx) — Full discovery filters, grid/list layout toggle, and pagination.
- [ProductDetails.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/pages/public/ProductDetails.jsx) — Multi-image gallery (`ProductImage`), stock stepper, Add to Cart, Wishlist toggle, Reviews feed/form, and Related Products.
- [Vendors.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/pages/public/Vendors.jsx) & [VendorStore.jsx](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/client/src/pages/public/VendorStore.jsx) — Independent verified merchant directory and dedicated store catalogs.
