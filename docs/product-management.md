# VendorSphere – Product Management System Guide

## 1. Overview
VendorSphere enforces a strictly moderated, role-isolated product lifecycle across Vendors, Administrators, and Customers.

## 2. Moderation & Lifecycle Workflow
```mermaid
stateDiagram-v2
    [*] --> Pending: Approved Vendor creates product
    Pending --> Approved: Admin approves (Approved vendor required)
    Pending --> Rejected: Admin rejects (rejectionReason >= 5 chars)
    Rejected --> Pending: Owning Vendor edits & resubmits
    Approved --> Suspended: Admin suspends (reason >= 5 chars)
    Suspended --> Approved: Admin reinstates
```

- **Public Storefront Visibility Rule:** `GET /api/v1/products`, `/products/slug/:slug`, and `/products/:id` strictly require:
  1. `Product.approvalStatus === "Approved"`
  2. `Product.isActive === true` and `productStatus` not in `["Draft", "Archived"]`
  3. `VendorProfile.approvalStatus === "Approved"` and `VendorProfile.isActive === true`

## 3. Ownership & Tamper Protection
- `POST /api/v1/products` uses strict Zod schemas (`createProductBodySchema`) blocking any client attempt to submit `vendorId`, `approvalStatus`, `isFeatured`, or `salesCount`.
- Cross-vendor mutations (`PUT`, `PATCH /stock`, `DELETE`, image routes) call `verifyProductOwnershipOrAdmin()` returning `403` when a vendor attempts to touch another storefront's item.
- `compareAtPricePaise`, if present, is validated both client-side and server-side to be `>= pricePaise`.
