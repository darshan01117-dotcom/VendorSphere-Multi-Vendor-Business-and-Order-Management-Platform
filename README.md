# VendorSphere – Multi-Vendor Business and Order Management Platform

A full-stack MERN marketplace application (JavaScript ES Modules) being built phase-by-phase with isolated 12-Day Revision Syllabus learning labs.

## Current Build Status
- **Completed:**
  - **Phase 0:** Planning, 14-Model Database Design, 59-Topic Syllabus Mapping
  - **Phase 1:** HTML5/CSS3/ES6+ Marketplace Foundation, Day 1–3 Learning Labs, Express Health Server
  - **Phase 2:** React + Vite + Tailwind CSS Setup, Reusable UI Component Library, Public/Auth/Customer/Vendor/Admin Routes, Day 4–5 Learning Labs, Application-Wide Product Images
  - **Phase 3:** React Hooks (`useDebounce`, `useAsyncOperation`), Context API (`ToastContext`, `AuthContext`, `CartContext`), Axios Service Layer (`/api/v1`), and React Hook Form + Zod Validation
  - **Phase 4:** Modular Node.js + Express REST API Foundation (`helmet`, `cors`, `express-rate-limit`, `morgan`, Zod `.strict()` validators, centralized `ApiError`/`errorMiddleware`, `501` placeholders, Jest + Supertest integration tests, Day 6–7 Learning Labs)
  - **Phase 5:** MongoDB & Mongoose Integration (`server/src/config/db.js`, 14 Mongoose Models, Indexes & Relationships, Real Category/Product/Vendor DB Operations, Repeatable Seed Fixtures, Day 8 MongoDB Lab, Separate Test DB Integration Suite)
  - **Phase 6:** Authentication & Security (`bcrypt`, JWT, HttpOnly + SameSite Cookies, Double-Submit CSRF Middleware, 3-Role RBAC + Vendor 6-State Verification Gating, Product/Order Ownership Guards, Single-Use Password Reset, React `ProtectedRoute` / `RoleBasedRoute` & `AccessDenied`, Day 9 Auth Lab)
  - **Phase 7:** Admin & Vendor Management System (6-State Verification Workflow w/ History, Private Document Upload w/ Magic-Byte Validation & `multer`, Admin Dashboard/User/Vendor Review/Activity Logs UI & APIs, Persistent Notifications & `NotificationBell`, Vendor Profile/Docs/Resubmission Portal)
  - **Phase 8:** Complete Product, Category, Image Upload & Inventory Management System (Admin Category CRUD w/ productCount & `409` delete protection, Vendor Product CRUD & Inventory History, Multi-Image PNG/JPEG/WebP Uploads w/ Magic-Byte Verification & `uploadRateLimiter`, Admin Product Moderation Queue, Live Storefront Discovery Integration)
  - **Phase 9:** Complete Customer Storefront, Cart, Wishlist, Addresses & Reviews (MongoDB-Backed Multi-Vendor Cart w/ Server Price Recalculation & Vendor Grouping, Persistent Wishlist w/ Move-to-Cart, Delivery Address Book w/ Safe Default Switching, Product Reviews & Rating Recalculation, Related Products & Vendor Storefront Catalog Endpoint)
  - **Phase 10:** Multi-Vendor Checkout, Order Management & Simulated Payments (1 Parent `Order` + N `VendorOrder` Suborders + 1 `SIMULATED` `Payment`, Integer-Paise Commission Rounding, Idempotency Key & Concurrency Protection, Standalone Compensating / Replica-Set Dual-Mode Stock Safety, Order State Machine & Vendor Fulfilment Tracking, Customer Cancellation & Return Requests, Admin Order Overrides w/ Audit Logs, Verified-Purchase Reviews, and Persistent Notifications)
- **Next Up (Pending Approval):** Phase 11 (Socket.IO Real-Time Notifications)

## Windows 11 PowerShell Setup (Phase 10)

1. **Install dependencies (Root + Server + Client):**
   ```powershell
   npm run install:all
   ```
   Or install frontend dependencies directly inside `client`:
   ```powershell
   Set-Location client
   npm install
   npm run dev
   ```

2. **Start the React + Vite frontend (`http://localhost:5173`):**
   ```powershell
   npm run client
   ```
   - VendorSphere React App: `http://localhost:5173/`
   - Phase 1 HTML/CSS/JS Foundation: `http://localhost:5173/foundations/index.html`
   - Day 4 & Day 5 React Labs: `http://localhost:5173/labs.html`

3. **Start the Express backend (`http://localhost:5000`) or both together:**
   ```powershell
   npm run server
   npm run dev
   ```
   Verify the health endpoint and seeded categories/products in PowerShell:
   ```powershell
   Invoke-RestMethod -Uri "http://localhost:5000/api/v1/health"
   Invoke-RestMethod -Uri "http://localhost:5000/api/v1/products"
   ```

4. **Seed development database fixtures (idempotent) & run automated tests / build:**
   ```powershell
   npm run seed
   npm test
   npm run build
   ```

5. **Run Day 2, Day 3, Day 6, Day 7, Day 8, and Day 9 Node learning labs:**
   ```powershell
   npm run lab:day2
   npm run lab:day3
   npm run lab:day6
   npm run lab:day7
   npm run lab:day8
   npm run lab:day9
   ```

## Project Documentation
- [Workspace Inspection & Planning](docs/workspace-inspection-report.md)
- [Project & Reference Review Requirements](docs/requirements.md)
- [Frontend Architecture](docs/frontend-architecture.md)
- [Backend Architecture](docs/backend-architecture.md)
- [Database Design (14 Models)](docs/database-design.md)
- [Database Relationships & ER Diagram](docs/database-relationships.md)
- [Vendor Verification Workflow](docs/vendor-verification-workflow.md)
- [Admin Management Guide](docs/admin-management.md)
- [Product Management Guide](docs/product-management.md)
- [Category Management Guide](docs/category-management.md)
- [Product Image System](docs/product-image-system.md)
- [Inventory Management Specification](docs/inventory-management.md)
- [REST API Documentation](docs/api-documentation.md)
- [Backend Security Guide](docs/security.md)
- [Axios API Integration Guide](docs/api-integration.md)
- [Phase 2 Implementation Report](docs/phase-2-implementation-report.md)
- [Phase 3 Implementation Report](docs/phase-3-implementation-report.md)
- [Phase 4 Implementation Report](docs/phase-4-implementation-report.md)
- [Phase 5 Implementation Report](docs/phase-5-implementation-report.md)
- [Phase 6 Implementation Report](docs/phase-6-implementation-report.md)
- [Phase 7 Implementation Report](docs/phase-7-implementation-report.md)
- [Customer Storefront Guide](docs/customer-storefront.md)
- [Cart & Multi-Vendor Grouping](docs/cart-management.md)
- [Wishlist Management](docs/wishlist-management.md)
- [Address Book Management](docs/address-management.md)
- [Reviews & Rating Calculation](docs/reviews-management.md)
- [Phase 8 Implementation Report](docs/phase-8-implementation-report.md)
- [Phase 9 Implementation Report](docs/phase-9-implementation-report.md)
- [Phase 10 Implementation Report](docs/phase-10-implementation-report.md)
- [Phase 10 Testing Report](docs/phase-10-testing-report.md)
- [Multi-Vendor Order Workflow](docs/order-workflow.md)
- [Simulated Payment Design](docs/payment-simulation.md)
- [Commission Calculation](docs/commission-calculation.md)
- [Order Status State Machine](docs/order-status-state-machine.md)
- [MongoDB Transaction Safety](docs/mongodb-transaction-safety.md)
- [Product Image Implementation Report](docs/product-images-report.md)
- [59-Topic Syllabus Mapping](docs/syllabus-mapping.md)
- [12-Day Revision Tracker](docs/12-day-revision-tracker.md)
- [Installation Guide](docs/installation-guide.md)
