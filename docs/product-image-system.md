# VendorSphere – Product Image Architecture

## 1. Hybrid Static + Uploaded Media Design
VendorSphere seamlessly supports:
1. **Seeded / Baseline Assets (`client/public/images/products/`):** `14` verified product photographs plus `product-fallback.svg`, preserved cleanly across all public, customer, vendor, and admin views.
2. **Vendor Multi-Image Uploads (`server/uploads/products/`):** Up to `5` images per product (`2 MB` per image), written only via `storageAdapter.js`.
3. **External / Cloud Adapter Compatibility:** `mediaGallery` subdocuments track `storageProvider` (`"local" | "static" | "external" | "cloud_adapter"`), `storageKey`, `mimeType`, `sizeBytes`, `isPrimary`, and `url` so cloud object storage (S3/Cloudinary/Azure Blob) can swap into `storageAdapter.js` without changing frontend components.

## 2. Security & Rendering Controls
- **Binary Magic-Byte Verification:** `detectVerifiedProductImageSignature()` verifies actual `JPEG` (`FF D8 FF`), `PNG` (`89 50 4E 47 0D 0A 1A 0A`), and `WebP` (`RIFF....WEBP`) headers rather than trusting file extensions or `Content-Type`.
- **Pre-Upload Authorization:** `POST /api/v1/products/:id/images` enforces `uploadRateLimiter`, `authenticate`, `authorizeRoles("vendor", "admin")`, approved-vendor gating, and `authorizeProductMutation` **before** `uploadProductImagesMiddleware` buffers multipart payloads.
- **Isolated Static Delivery:** Express mounts `/uploads/products` with `X-Content-Type-Options: nosniff`; private vendor documents in `server/uploads/verification/` remain completely unmounted.
- **Unified Frontend Resolution (`client/src/utils/productImages.js` + `ProductImage.jsx`):** Resolves `/uploads/...` against backend origin, `/images/...` locally, uses `object-contain` with loading shimmer, and automatically falls back to `product-fallback.svg` on broken URLs.
