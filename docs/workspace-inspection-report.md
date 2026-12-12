# VendorSphere – Workspace Inspection & Phase 0 Planning Report

**Project:** VendorSphere – Multi-Vendor Business and Order Management Platform  
**Phase:** Phase 0 – Workspace Inspection and Planning  
**Date:** 2026-12-11  
**Target Platform:** Windows 11 (PowerShell)  
**Stack Policy:** MERN Stack using JavaScript (ES Modules) exclusively — no TypeScript, no Next.js, no SQL databases.

---

## 1. Workspace Inspection Results

A read-only inspection of the workspace and local development toolchain was completed without installing npm packages or altering application source code.

### 1.1 Workspace Directory Status
- **Workspace Path:** `C:\Users\Darshan\OneDrive\Desktop\VendorSphere – Multi-Vendor Business and Order Management Platform`
- **Initial State:** Completely empty (`0` files, `0` subdirectories, no `.git` folder, no `package.json`, no `.env` files).
- **Current Phase 0 Output:** Only the `docs/` folder containing the Phase 0 planning documents (`workspace-inspection-report.md`, `requirements.md`, `syllabus-mapping.md`, `12-day-revision-tracker.md`) exists. No application dependencies or source modules have been created yet.

### 1.2 Local Toolchain Availability (Observed)

| Tool / Runtime | Status | Observed Version / Details | Path / Notes |
|---|---|---|---|
| **Operating System** | Available | Windows 11 (`Microsoft Windows NT 10.0.26300.0`) | PowerShell `5.1.26100.9818` |
| **Node.js** | Available | `v26.13.1` | `C:\Program Files\nodejs\node.exe` |
| **npm** | Available | `12.2.3` | `C:\Program Files\nodejs\npm.ps1` |
| **Git** | Available | `git version 2.54.0.windows.1` | `C:\Program Files\Git\cmd\git.exe` (repository not yet initialized) |
| **Docker CLI & Compose** | Installed (Daemon Stopped) | Docker `29.10.1`, Compose `v5.8.1` | `C:\Users\Darshan\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe` (`dockerDesktopLinuxEngine` pipe not running yet) |
| **MongoDB Server** | Installed & Running | MongoDB Server `9.0` (Windows Service `MongoDB`: `Running`, `Automatic`) | `C:\Program Files\MongoDB\Server\9.0`, listening on `127.0.0.1:27017` |
| **MongoDB Mode** | Standalone | `#replication:` commented out in `mongod.cfg` | Local instance is standalone (not a replica set yet) |
| **`mongod` / `mongosh` on PATH** | Not on PATH | Not detected via `Get-Command` | `mongod.cfg` verified at `C:\Program Files\MongoDB\Server\9.0\bin\mongod.cfg` |

---

## 2. Complete Technical Stack

| Layer | Technology | Purpose | Restrictions & Policy |
|---|---|---|---|
| **Frontend Core** | HTML5, CSS3, JavaScript ES6+ | Semantic structure, styling, core DOM/JS logic | Strictly JavaScript (no TypeScript) |
| **Frontend UI & Build** | React.js, Vite, Tailwind CSS | Fast component-based SPA & SaaS UI (`360px`+ responsive) | React + Vite (no Next.js) |
| **Routing & State** | React Router DOM, React Hooks, Context API | Client-side SPA routing, auth/cart/socket/toast state | No Redux/Zustand |
| **Forms & Validation** | React Hook Form, Zod | Form state and schema-based validation | Beginner-readable validation schemas |
| **API & Real-Time** | Axios, Socket.IO Client | REST calls (`withCredentials: true`) & live updates | `/api/v1` base URL |
| **Charts & Icons** | Recharts, Lucide React | Role dashboard charts & crisp UI icons | Backed by real MongoDB aggregations |
| **Backend Runtime & API** | Node.js (`v26.13.1`), Express.js (ES Modules) | REST API server, middleware pipeline | Layered MVC + Service architecture |
| **Backend Realtime & Env** | Socket.IO, `dotenv` | Authenticated live notifications & config | Separate from educational chat lab |
| **Database & ODM** | MongoDB (`9.0`), Mongoose | 14 collections, refs, indexes, transactions | No SQL, no Firebase/Supabase |
| **Auth & Security** | `bcrypt`, `jsonwebtoken`, HttpOnly Cookies, `helmet`, `cors`, `express-rate-limit`, Zod, query sanitization | Salted hashing, cookie JWT, RBAC, ownership checks, NoSQL injection prevention | Never store JWT in `localStorage` |
| **Testing & Performance** | Jest, Supertest, Google Lighthouse | Unit tests, API integration tests, performance/a11y/SEO audits | Separate test database |
| **DevOps & CI** | Git, GitHub, Git Branches, Docker, Dockerfile, Docker Compose, GitHub Actions (`ci.yml`) | Version control, containerization, automated CI | Windows 11 PowerShell compatible |
| **Optional AI Assistant (Post-Core)** | Gemini REST API via Node.js backend (`GEMINI_API_KEY` env-gated) | Optional product discovery, explanations & dashboard Q&A after core stability | Strictly backend-proxied, optional, zero dependency for core workflows |

---

## 3. UI/UX Design System & Frontend Architecture (`client/`)

### 3.1 SaaS Design System & Responsiveness (`360px`+)
- **Color Palette:** Deep navy (`#0F172A` / `#1E293B`), primary blue (`#2563EB` / `#1D4ED8`), clean white/slate surfaces (`#FFFFFF` / `#F8FAFC`), and subtle green accents (`#16A34A` / `#10B981`) for positive statuses and estimated earnings.
- **Micro-Interactions & Accessibility:** Subtle CSS transitions (card hover, button hover/active, sidebar active indicator, dropdown & modal transitions, loading skeletons, timeline progress indicators) respecting `@media (prefers-reduced-motion: reduce)`. Avoid heavy animation libraries and excessive gradients.
- **Viewport Coverage:** Tested from **`360px` mobile** up to tablet, laptop, and desktop with zero horizontal page overflow, collapsible sidebar, horizontally scrollable data tables (`overflow-x-auto`), and full-width mobile forms.
- **Standard States:** Every async view provides `SkeletonLoader` / `LoadingSpinner`, `EmptyState`, `ErrorState`, `ConfirmationDialog`, and `Toast` notifications.

### 3.2 Frontend Component & Page Architecture

```mermaid
flowchart TB
    Main["main.jsx (BrowserRouter + Global Providers)"] --> App["App.jsx (AppRoutes)"]
    App --> Public["Public Pages (Home, Products [Grid/List + Multi-Filter], ProductDetails, Vendors, VendorStore, About, Contact, Login, Register, ForgotPassword)"]
    App --> Protected["ProtectedRoute + RoleBasedRoute"]
    Protected --> Cust["Customer Pages (Dashboard, Profile, Cart, Checkout, MyOrders, OrderDetails + Visual Timeline, OrderTracking, Wishlist, Reviews, Addresses, Notifications)"]
    Protected --> Vend["Vendor Pages (Dashboard + Completion Meter, BusinessProfile, VendorApplication + Document Resubmission, ProductManagement, Add/EditProduct, Inventory, VendorOrders, OrderDetails, Analytics, CommissionDetails, Earnings, Notifications, Settings)"]
    Protected --> Adm["Admin Pages (Dashboard, UserManagement, VendorApplications + Doc Viewer/Remarks, VendorManagement, CustomerManagement, ProductManagement, CategoryManagement, OrderManagement, PaymentManagement, CommissionManagement, Analytics, Reports, ActivityLogs, Settings)"]

    subgraph Shared ["Shared Frontend Layer"]
        CTX["Context API (AuthContext, CartContext, SocketContext, ToastContext)"]
        RHF["React Hook Form + Zod Schemas"]
        API["Axios Instance (withCredentials: true, /api/v1)"]
        COMP["Reusable UI Components (layout, common, products, orders, forms, charts, notifications)"]
    end

    Public --> Shared
    Cust --> Shared
    Vend --> Shared
    Adm --> Shared
```

### 3.3 Frontend Architectural Rules
- **Role-Based Route Protection:** `ProtectedRoute` verifies authenticated user state hydrated via `GET /api/v1/auth/me` (backed by the HttpOnly cookie); `RoleBasedRoute` restricts UI screens to `admin`, `vendor`, or `customer`.
- **`localStorage` Policy:** Used strictly for non-sensitive UI preferences (e.g., grid/list view toggle, recent non-sensitive search queries) and isolated Day 1–3 learning labs — never for JWT tokens or authoritative marketplace cart data.
- **Advanced Product Discovery:** All filtering (`search`, `vendorSearch`, `category`, `minPrice`, `maxPrice`, `minRating`, `inStockOnly`, `vendorId`), sorting (`price_asc`, `price_desc`, `newest`, `popularity`), pagination, grid/list switching, and clear-filter actions query real MongoDB endpoints.

---

## 4. Backend Architecture (`server/`)

The backend uses a **Layered MVC + Service Architecture** in ES Modules (`"type": "module"`), mounted under `/api/v1`.

```mermaid
flowchart LR
    Req["Incoming HTTP Request"] --> Sec["Global Security Middleware\n(Helmet, CORS, Rate Limit, Cookie Parser, JSON Parser, Query Sanitizer)"]
    Sec --> Router["Express Router (/api/v1/*)"]
    Router --> AuthMW["Auth & RBAC Middleware\n(authenticate, authorizeRoles, verifyOwnership)"]
    AuthMW --> ValMW["Zod Validation Middleware"]
    ValMW --> Ctrl["Thin Controller\n(Parses req, calls Service, sends res.status().json())"]
    Ctrl --> Svc["Service Layer\n(Multi-Vendor Checkout, Vendor Verification Workflow, Paise Commissions, Atomic Stock, Order State Machine, Analytics)"]
    Svc --> Model["Mongoose Models (14 Collections)"]
    Svc --> Socket["Authenticated Socket.IO Emitter"]
    Model --> DB[("MongoDB")]
    Ctrl -.-> ErrMW["Centralized Error Middleware"]
```

### Backend Key Design Choices
1. **Vendor Business Verification Workflow (`vendor.service.js` & `admin.service.js`):**
   - Supports **6 verification statuses**: `Pending`, `Under Review`, `Correction Required`, `Approved`, `Rejected`, `Suspended`.
   - Vendors submit business info and fictional academic verification documents (`verificationDocuments[]`), view `adminRemarks`, and resubmit documents when status is `Correction Required`.
   - Verification documents are stored under `server/uploads/verification/` and served **only via an authenticated, authorized controller** checking `req.user.role === 'admin'` or owning vendor `userId` (never exposed blindly in public static hosting).
   - Every review action (`Under Review`, `Approved`, `Rejected`, `Correction Required`, `Suspended`) persists an `ActivityLog` entry and sends a persisted + real-time notification.
   - Unapproved/non-`Approved` vendors (`Pending`, `Under Review`, `Correction Required`, `Rejected`, `Suspended`) cannot publish products or receive orders.
2. **Multi-Vendor Checkout & Splitting (`order.service.js`):**
   - Authenticates customer, reads MongoDB `Cart`, re-fetches product prices, stock, and `VendorProfile.approvalStatus === "Approved"` from DB (never trusts client prices/vendorIds).
   - Computes all amounts in **integer paise** (`1 INR = 100 paise`).
   - Groups items by `vendorId`, validates stock, atomically decrements `Product.stock` and increments `Product.salesCount`, and writes:
     - **1 Parent `Order`** (with `productSnapshots[]`, `shippingAddress` snapshot, and `idempotencyKey`).
     - **N Child `VendorOrder`s** (one per vendor, containing `subtotal`, `commissionRate`, `commissionAmount`, estimated `vendorEarnings`, and `statusHistory[]`).
     - **1 Simulated `Payment` record** (`isSimulated: true`).
   - Uses MongoDB ACID transactions where supported (replica set / Atlas / Docker), and falls back safely to atomic conditional `$inc` (`stock: { $gte: qty }`) with compensating rollback on standalone local MongoDB.
3. **Advanced Order Tracking & Status State Machine:**
   - Supported statuses: `Pending`, `Confirmed`, `Processing`, `Shipped`, `Delivered`, `Cancelled`, `Return Requested`, `Returned`.
   - Every transition appends `{ status, updatedBy, note, changedAt }` to `VendorOrder.statusHistory[]`, driving the customer's visual timeline (`Order Placed -> Confirmed -> Processing -> Shipped -> Delivered` + cancellation/return states) per vendor suborder inside the parent order.
   - Parent `Order.orderStatus` is deterministically recalculated from child `VendorOrder`s (all `Cancelled` -> `Cancelled`; all `Returned` -> `Returned`; any `Return Requested` -> `Return Requested`; all non-cancelled `Delivered` [>=1 `Delivered`] -> `Delivered`; any `Shipped`/`Delivered` -> `Shipped`; any `Processing` -> `Processing`; any `Confirmed` -> `Confirmed`; else `Pending`).
4. **Optional Post-Core Gemini AI Assistant (`ai.service.js`):**
   - Implemented strictly **after** core marketplace modules and tests stabilize.
   - Server-side only (`/api/v1/ai/assist`), reading `process.env.GEMINI_API_KEY` (never exposed to frontend). Disabled cleanly if unconfigured; zero dependency on AI for checkout, auth, or dashboards.

---

## 5. MongoDB Database Design (14 Collections)

```mermaid
erDiagram
    User ||--o| VendorProfile : "has (vendor)"
    User ||--o| Cart : "owns"
    User ||--o| Wishlist : "owns"
    User ||--o{ Address : "saves"
    User ||--o{ Order : "places"
    User ||--o{ Review : "writes"
    User ||--o{ Notification : "receives"
    User ||--o{ ActivityLog : "records"

    VendorProfile ||--o{ Product : "lists"
    VendorProfile ||--o{ VendorOrder : "receives"
    Category ||--o{ Product : "groups"

    Cart }o--o{ Product : "contains"
    Wishlist }o--o{ Product : "saves"
    Product ||--o{ Review : "has"

    Order ||--|{ VendorOrder : "splits into"
    Order ||--|| Payment : "links to"
    Order }o--o| Coupon : "uses"
    Order ||--o{ Notification : "triggers"
```

| # | Collection (`Model`) | Core Fields (incl. Refinements) | Relationships & Key Indexes | Enforcement Rules |
|---|---|---|---|---|
| 1 | `users` (`User`) | `name`, `email`, `password`, `phone`, `role` (`admin \| vendor \| customer`), `profileImage`, `isActive`, `timestamps` | Unique `email`; index `role` | `password` (`select: false`); public signup blocks `admin` |
| 2 | `vendorprofiles` (`VendorProfile`) | `userId`, `businessName`, `description`, `address`, `category`, `logo`, `verificationDocuments[{ docType, fileName, fileUrl, mimeType, uploadedAt }]`, `approvalStatus` (`Pending \| Under Review \| Correction Required \| Approved \| Rejected \| Suspended`), `adminRemarks`, `reviewedBy`, `reviewedAt`, `commissionRate` (default `5`), `timestamps` | Unique `userId` (`User`); index `approvalStatus` | Only `Approved` vendors can sell/publish; supports doc resubmission |
| 3 | `categories` (`Category`) | `name`, `slug`, `description`, `image`, `isActive`, `timestamps` | Unique `name`, `slug` | Admin-only management |
| 4 | `products` (`Product`) | `vendorId`, `categoryId`, `productName`, `slug`, `description`, `price` (paise), `stock`, `salesCount` (default `0`), `images[]`, `status`, `averageRating`, `reviewCount`, `timestamps` | Refs `VendorProfile`, `Category`; unique `slug`; text index (`productName`, `description`); `(vendorId, status)`, `(categoryId, price, averageRating)` | `price >= 100`, `stock >= 0`; `salesCount` supports real popularity sorting |
| 5 | `carts` (`Cart`) | `customerId`, `items[{ productId, vendorId, quantity }]`, `timestamps` | Unique `customerId` (`User`) | Authoritative DB cart |
| 6 | `orders` (`Order`) | `customerId`, `orderNumber`, `itemsSummary`, `productSnapshots[]`, `subtotal`, `shippingFee`, `discount`, `couponCode`, `totalAmount`, `paymentStatus`, `orderStatus`, `shippingAddress`, `idempotencyKey`, `timestamps` | Ref `User`; unique `orderNumber`; sparse unique `(customerId, idempotencyKey)` | Immutable price/address snapshots |
| 7 | `vendororders` (`VendorOrder`) | `orderId`, `vendorId`, `items[]`, `productSnapshots[]`, `subtotal`, `commissionRate`, `commissionAmount`, `vendorEarnings`, `orderStatus`, `statusHistory[{ status, updatedBy, note, changedAt }]`, `timestamps` | Refs `Order`, `VendorProfile`; index `(vendorId, orderStatus)` | Scoped to owning vendor & admin; drives visual timeline |
| 8 | `payments` (`Payment`) | `orderId`, `transactionId`, `paymentMethod`, `amount`, `paymentStatus`, `paymentReference`, `isSimulated`, `timestamps` | Unique `orderId`, `transactionId` | Clearly marked simulated payment (`isSimulated: true`) |
| 9 | `addresses` (`Address`) | `customerId`, `fullName`, `phone`, `addressLine`, `city`, `state`, `postalCode`, `country`, `isDefault`, `timestamps` | Ref `User`; index `(customerId, isDefault)` | Scoped to owning customer |
| 10 | `reviews` (`Review`) | `customerId`, `productId`, `rating`, `comment`, `timestamps` | Refs `User`, `Product`; unique `(customerId, productId)` | Verified purchaser check required |
| 11 | `wishlists` (`Wishlist`) | `customerId`, `products[]`, `timestamps` | Unique `customerId` (`User`) | Scoped to owning customer |
| 12 | `notifications` (`Notification`) | `userId`, `title`, `message`, `type`, `relatedOrderId`, `isRead`, `createdAt` | Ref `User`, optional `Order`; index `(userId, isRead, createdAt)` | Persisted prior to Socket.IO emit |
| 13 | `coupons` (`Coupon`) | `code`, `discountType`, `discountValue`, `minimumOrderAmount`, `expiryDate`, `usageLimit`, `usedCount`, `isActive`, `timestamps` | Unique uppercase `code` | Server-validated at checkout |
| 14 | `activitylogs` (`ActivityLog`) | `userId`, `action`, `entityType`, `entityId`, `description`, `createdAt` | Ref `User`; index `createdAt`, `(entityType, entityId)` | Audit trail for admin/vendor verification & order actions |

---

## 6. Target Project Folder Structure

Files and learning labs will be created incrementally when their corresponding phase begins (no empty placeholder files upfront).

```text
VendorSphere/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── products/
│   │   │   ├── orders/
│   │   │   ├── forms/
│   │   │   ├── charts/
│   │   │   └── notifications/
│   │   ├── pages/
│   │   │   ├── public/
│   │   │   ├── auth/
│   │   │   ├── admin/
│   │   │   ├── vendor/
│   │   │   └── customer/
│   │   ├── routes/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── utils/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── sockets/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── tests/
│   │   │   ├── unit/
│   │   │   └── integration/
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/
│   │   ├── products/
│   │   └── verification/
│   ├── package.json
│   └── .env.example
├── learning-labs/
│   ├── day-01-html-css-dom/
│   ├── day-02-javascript/
│   ├── day-03-advanced-javascript/
│   ├── day-04-react-fundamentals/
│   ├── day-05-react-advanced/
│   ├── day-06-node-express/
│   ├── day-07-rest-api/
│   ├── day-08-mongodb/
│   ├── day-09-authentication/
│   ├── day-10-socketio-github/
│   ├── day-11-lighthouse-jest/
│   └── day-12-supertest/
├── docs/
│   ├── workspace-inspection-report.md
│   ├── project-overview.md
│   ├── requirements.md
│   ├── architecture.md
│   ├── database-design.md
│   ├── api-documentation.md
│   ├── security.md
│   ├── testing-report.md
│   ├── installation-guide.md
│   ├── syllabus-mapping.md
│   ├── 12-day-revision-tracker.md
│   ├── viva-preparation.md
│   └── daily-practical-tasks.md
├── .github/
│   └── workflows/
│       └── ci.yml
├── Dockerfile                           # Added in Phase 14
├── docker-compose.yml                   # Added in Phase 14
├── README.md
├── .gitignore
└── package.json
```

---

## 7. 59-Topic Syllabus Integration & Learning Separation

All **59 topics** from the 12-Day Revision Plan remain mapped verbatim without skipping, combining, or renaming in:
- [docs/syllabus-mapping.md](file:///C:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/docs/syllabus-mapping.md)
- [docs/12-day-revision-tracker.md](file:///C:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/docs/12-day-revision-tracker.md)

Complete functional & design requirements are captured in:
- [docs/requirements.md](file:///C:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/docs/requirements.md)

---

## 8. 15-Phase Implementation Roadmap

| Phase | Scope | Key Outputs | Approval Gate |
|---|---|---|---|
| **Phase 0** | Workspace Inspection & Planning | Environment audit, architecture, UI/UX & verification requirements, 14-model DB design, 59-topic mapping & revision tracker | Wait for approval |
| **Phase 1** | HTML, CSS, JS & Foundation | Root `package.json`, `.gitignore`, `.env.example`s; Day 1–3 learning labs + initial VendorSphere HTML/CSS/JS foundation; minimal Express `/api/v1/health` | Wait for approval |
| **Phase 2** | React Setup & Components | Vite + React + Tailwind setup; Deep Navy/Blue/White/Green SaaS design tokens, reduced-motion CSS, `360px`+ responsive shell (`Navbar`, `Footer`, `Sidebar`, `DashboardLayout`) & reusable UI (`StatCard`, `DataTable`, `StatusBadge`, `Toast`, `Modal`, `ConfirmationDialog`, `SkeletonLoader`, `EmptyState`, `ErrorState`) + Day 4 lab | Wait for approval |
| **Phase 3** | React Hooks, Routing, Forms & Axios | `BrowserRouter`, Axios instance, `useState`/`useEffect`/`useContext`, React Hook Form + Zod, Day 5 lab | Wait for approval |
| **Phase 4** | Node.js & Express Backend | Modular routes/controllers/services/middleware, Helmet, CORS, rate limit, Zod validation, error handler, Day 6–7 labs | Wait for approval |
| **Phase 5** | MongoDB & Mongoose | `db.js` connection to MongoDB 9.0, all 14 Mongoose models (with 6-state vendor verification, `salesCount`, `statusHistory`), CRUD foundations, dev seed, Day 8 Student Mongoose lab | Wait for approval |
| **Phase 6** | Auth & Role-Based Access Control | `bcrypt`, JWT in HttpOnly cookies, `register`, `login`, `logout`, `me`, forgot/reset password, RBAC & ownership middleware, React protected routes, Day 9 lab | Wait for approval |
| **Phase 7** | Admin & Vendor Management | Vendor application with fictional verification document uploads, 6-state verification workflow (`Pending`, `Under Review`, `Correction Required`, `Approved`, `Rejected`, `Suspended`), admin remarks, document resubmission, authorized doc viewer, User/Customer management, `ActivityLog` | Wait for approval |
| **Phase 8** | Product & Category Management | Category CRUD, Product CRUD (approved vendor only), image upload validation, inventory, backend search/vendor-search/category/price/rating/stock filters/sort/pagination | Wait for approval |
| **Phase 9** | Customer Storefront, Cart & Wishlist | Public catalog (grid/list toggle, clear filters), product details, vendor store pages, MongoDB cart CRUD, wishlist, addresses, verified-purchaser reviews | Wait for approval |
| **Phase 10** | Multi-Vendor Checkout, Orders & Commission | One checkout -> 1 parent `Order` + N `VendorOrder`s + 1 simulated `Payment`, integer paise commissions, atomic stock + `salesCount`, status state machine, parent aggregation, visual order timeline + vendor suborder progress | Wait for approval |
| **Phase 11** | Socket.IO & Real-Time Notifications | Cookie-authenticated Socket.IO notifications (orders, verification status changes, low stock), DB persistence + REST APIs + `NotificationBell`, Day 10 two-user chat lab | Wait for approval |
| **Phase 12** | Analytics, Dashboards & Optional Gemini Assistant | Recharts & real DB aggregations for Admin/Vendor (profile completion %, commission/earnings)/Customer dashboards + optional backend-proxied Gemini AI assistant (post-core, env-gated) | Wait for approval |
| **Phase 13** | Jest & Supertest | Unit tests (Day 11 addition lab + VendorSphere paise/order/commission/verification logic) & Day 12 Supertest API integration suite on test DB | Wait for approval |
| **Phase 14** | GitHub, Docker & CI | Git init/branch workflow, `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml` | Wait for approval |
| **Phase 15** | Optimization, Documentation & Final Demo | Lighthouse audit & optimization (`360px`+ responsive verification), full 13-doc suite (incl. 59-topic Viva & Practical Tasks guides), complete role-by-role verification | Final sign-off |

---

## 9. Potential Technical Risks & Mitigations

| # | Technical Risk | Observed Cause / Context | Mitigation Strategy |
|---|---|---|---|
| 1 | **Standalone Local MongoDB (Transactions Unsupported)** | `C:\Program Files\MongoDB\Server\9.0\bin\mongod.cfg` has `#replication:` commented out. | Checkout uses ACID transactions on replica sets/Atlas/Docker and automatically executes atomic conditional `$inc` (`stock: { $gte: qty }`) with compensating rollback on standalone local MongoDB. |
| 2 | **Node.js `v26.13.1` Native Addons & Jest ESM** | Node 26 is very recent; native `bcrypt` prebuilts might fail without C++ build tools, and Jest requires ESM flags. | Verify `bcrypt` install in Phase 6 (asking user approval before switching to `bcryptjs` only if needed) and configure `--experimental-vm-modules` in Phase 13. |
| 3 | **OneDrive Sync Path + Spaces & En-Dash (`–`)** | Workspace lives in `OneDrive\Desktop\VendorSphere – Multi-Vendor Business and Order Management Platform`. | Quote all paths in npm scripts, PowerShell commands, and Dockerfiles; exclude `node_modules/`, `.vite/`, and `uploads/` in `.gitignore`. |
| 4 | **Docker Desktop Stopped & `mongosh` Not on PATH** | Docker pipe not running yet; `mongod`/`mongosh` not on PATH. | Use Node/Mongoose scripts for DB operations through Phase 13; prompt to launch Docker Desktop before Phase 14. |
| 5 | **Sensitive Verification Docs Exposure** | Uploaded vendor verification files must not be readable by arbitrary unauthenticated visitors. | Store verification docs separately from public product images (`uploads/verification/`) and serve strictly behind `authenticate` + admin/owner checks. |
| 6 | **HttpOnly Cookie Auth + CORS + Socket.IO + CSRF** | Cross-origin requests (`5173` <-> `5000`) with cookies require strict credential/origin alignment. | Configure identical `CLIENT_URL` + `credentials: true` on Express and Socket.IO, `SameSite=Lax`, and `Origin`/`Referer` verification on mutations. |
| 7 | **Floating-Point Drift, Concurrency & AI Key Safety** | JS floats corrupt paise sums; concurrent buyers can oversell stock; frontend API keys leak secrets. | Keep money math in integer paise; enforce atomic `stock >= qty` + `idempotencyKey`; proxy optional Gemini calls strictly through Node backend (`GEMINI_API_KEY`) with zero core dependency. |

---

## 10. Exact Next Steps (Awaiting Approval for Phase 1)

Once you approve Phase 0, **Phase 1 – HTML, CSS, JavaScript and Foundation** will implement:
1. Root `package.json`, `.gitignore`, `client/.env.example`, and `server/.env.example`.
2. Initial VendorSphere static HTML5/CSS3/ES6+ marketplace foundation + `learning-labs/day-01-html-css-dom/`, `learning-labs/day-02-javascript/`, and `learning-labs/day-03-advanced-javascript/`.
3. Minimal Express server (`server/package.json`, `server/src/config/env.js`, `server/src/app.js`, `server/src/server.js`) exposing `GET /api/v1/health`.

**Phase 0 is complete and paused here. Please confirm to proceed to Phase 1.**
