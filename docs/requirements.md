# VendorSphere – Project & Reference Review Requirements

**Project:** VendorSphere – Multi-Vendor Business and Order Management Platform  
**Version:** Phase 0 Baseline (Integrated with Project Reference Review Requirements)

---

## 1. Core Marketplace Purpose & Role Requirements

### 1.1 Admin Role
- Authentication, Admin Dashboard (live MongoDB metrics: customers, vendors, products, orders, revenue, platform commission, pending vendor applications, order status charts, recent activity).
- User Management & Customer Management.
- **Vendor Verification & Lifecycle Management:** Review vendor applications (`Pending`, `Under Review`, `Correction Required`, `Approved`, `Rejected`, `Suspended`), view uploaded verification documents securely, record `adminRemarks`, approve, reject, request corrections, suspend vendors, and log every action in `ActivityLog`.
- Product Management, Category Management, Order Management (full parent + suborder visibility), Payment Management, Commission Management, Analytics & Reports, Activity Logs, Notifications, Settings.

### 1.2 Vendor Role
- Vendor Registration & Business Application (submit business profile + upload fictional academic verification documents, view 6-state verification status & `adminRemarks`, resubmit documents when `Correction Required`).
- Only `Approved` vendors can publish products or receive new orders.
- Vendor Dashboard: business profile completion percentage, verification status, total sales, orders, best-selling products, low-stock alerts, monthly sales, commission breakdown, and **Estimated Earnings** (clearly distinguished from real banking payouts).
- Product CRUD, Inventory management, Vendor-scoped Orders & Status updates, Notifications, Settings.

### 1.3 Customer Role
- Registration, Login, Profile Management, Address Management.
- Advanced Product Discovery, Vendor Store browsing, Product Details, Wishlist, MongoDB-backed Cart CRUD.
- Single multi-vendor Checkout with simulated payment (`isSimulated: true`).
- Order History, Visual Order Tracking timeline with vendor-specific suborder progress, Eligible Order Cancellation & Return Request, Verified-Purchaser Product Reviews, Notifications.
- Customer Dashboard: recent orders, pending deliveries, delivered orders, wishlist summary, notifications, and DB-derived recommended products.

---

## 2. Premium SaaS UI/UX Design System
- **Color Palette:** Deep navy (`#0F172A` / `#1E293B`), primary blue (`#2563EB` / `#1D4ED8`), crisp white (`#FFFFFF` / `#F8FAFC`), subtle green accents (`#16A34A` / `#10B981`).
- **Consistency & Components:** Uniform typography, spacing, reusable buttons, cards, forms, Lucide React icons, consistent status badges, scrollable SaaS data tables, toast notifications, confirmation dialogs, loading skeletons, empty states, and error states.
- **Motion Discipline:** No excessive gradients or heavy animation libraries. Subtle CSS micro-interactions (card/button hover & active states, sidebar active indicators, dropdown & modal transitions, loading skeletons, progress indicators) respecting `@media (prefers-reduced-motion: reduce)`.
- **Responsive Design (`360px`+):** Mobile (`360px`+) through tablet, laptop, and desktop; collapsible sidebar, responsive nav & dashboard cards, `overflow-x-auto` data tables, full-width mobile forms, accessible labels/buttons, zero horizontal page overflow.

---

## 3. Advanced Product Discovery (Backend-Backed)
- Product search & Vendor search.
- Filters: Category, Price range (`minPrice`, `maxPrice`), Minimum rating (`minRating`), Stock availability (`inStockOnly`), and specific Vendor (`vendorId`).
- Sorting: Price (low-to-high / high-to-low), Newest, and Popularity (based on real `salesCount` / ratings).
- View controls: Grid / List view toggle, Pagination, and Clear Filters.
- Public catalog surfaces only active products belonging to `Approved` vendors.

---

## 4. Multi-Vendor Checkout & Advanced Order Tracking
- Single checkout validates cart items, prices, stock, and vendor `Approved` status from MongoDB.
- Computes all amounts in integer paise (`1 INR = 100 paise`).
- Atomically updates product stock (+ increments `salesCount`), creates **1 Parent `Order`**, **N Child `VendorOrder`s** (with `commissionRate`, `commissionAmount`, estimated `vendorEarnings`, and `statusHistory[]`), and **1 clearly labelled simulated `Payment`**.
- **Visual Order Timeline:** `Order Placed` -> `Confirmed` -> `Processing` -> `Shipped` -> `Delivered` (plus `Cancelled`, `Return Requested`, `Returned`), displaying per-vendor suborder progress inside the customer's parent order view using real backend timestamps.

---

## 5. Optional Gemini AI Assistant (Post-Core Enhancement)
- **Dependency Policy:** Built strictly **after** core marketplace workflows are complete and verified; never required for authentication, checkout, inventory, or core dashboards.
- **Security:** Calls Gemini API strictly from the Node.js backend using `process.env.GEMINI_API_KEY`; never exposes keys in frontend code.
- **Capabilities (when enabled):** Product discovery assistance, product recommendations, shopping Q&A, product detail explanations, and vendor dashboard explanations.

---

## 6. Verification & Syllabus Preservation Rules
- All 59 topics from the 12-Day Revision Plan remain untouched and tracked in `docs/syllabus-mapping.md` and `docs/12-day-revision-tracker.md`.
- Every role, workflow, verification resubmission, multi-filter search, multi-vendor split checkout, responsive `360px`+ breakpoint, backend authorization rule, Jest/Supertest suite, and production build must be tested and observed passing before claiming completion.
