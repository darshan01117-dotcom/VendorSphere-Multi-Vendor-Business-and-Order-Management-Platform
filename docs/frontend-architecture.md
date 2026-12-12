# VendorSphere – Frontend Architecture (Phase 3)

**Framework:** React `^18.3.1` + Vite `^6.0.7` (JavaScript ES Modules, strictly no TypeScript)  
**Styling:** Tailwind CSS `^3.4.17` + CSS Design Tokens (`client/src/styles/design-tokens.css`)  
**Routing & HTTP:** React Router DOM `^6.30.0`, Axios  
**Forms & Icons:** React Hook Form + Zod (`@hookform/resolvers`), Lucide React

---

## 1. Design System & Media Standards
- **Palette:** Deep navy (`#0f172a`, `#1e293b`), primary blue (`#2563eb`), clean surfaces (`#f8fafc`, `#ffffff`), emerald green (`#16a34a`), amber, and red status accents.
- **Accessibility & Motion:** `aria-invalid`, `role="alert"`, `role="status"` live regions, keyboard focus outlines, `360px`+ responsive breakpoints, zero horizontal overflow, `@media (prefers-reduced-motion: reduce)`.
- **Centralized Product Images:** `client/public/images/products/` (`14` real photos + `product-fallback.svg`), `client/src/utils/productImages.js`, `ProductImage.jsx` (`object-contain`), and `ProductImageUploader.jsx`.

---

## 2. Context API & Custom Hooks (`client/src/context/`, `client/src/hooks/`)
Providers registered in `client/src/App.jsx` in strict dependency order:
1. `BrowserRouter`
2. `ToastProvider` (`useToast`) — Accessible bottom-right notification stack with deduplication and cleanup timers.
3. `AuthProvider` (`useAuth`) — HttpOnly cookie session preparation (`user`, `isAuthenticated`, `isAuthLoading`, `checkAuthStatus`, placeholder handlers; zero tokens in `localStorage`/`sessionStorage`).
4. `CartProvider` (`useCart`) — In-memory reactive multi-vendor cart (`items`, `itemCount`, `subtotalPaise`, `vendorCount`, stock-validated `addItem`/`updateQuantity`/`removeItem`/`clearCart`), explicitly flagged `isMongoPersisted: false` until Phase 9.

Custom Hooks:
- `useDebounce(value, delayMs)` — Timer cleanup on change/unmount.
- `useAsyncOperation(asyncFn)` — `AbortController` cancellation + request-ID stale-response prevention + unmount safety.

---

## 3. Folder Structure (`client/`)
- `client/src/services/` — `api.js` (central Axios instance) + `auth`, `product`, `category`, `cart`, `order`, `vendor`, `notification` service modules.
- `client/src/schemas/` — Zod validation schemas (`auth.schema.js`, `contact.schema.js`, `vendor.schema.js`, `product.schema.js`, `address.schema.js`).
- `client/src/context/` — `ToastContext.jsx`, `AuthContext.jsx`, `CartContext.jsx`.
- `client/src/hooks/` — `useDebounce.js`, `useAsyncOperation.js`.
- `client/src/components/` — `common/` (`forwardRef` `Input` & `Select`, `ProductImage`, `Modal`, `ConfirmationDialog`, `DataTable`, etc.), `forms/` (`ProductFilterForm`, `ProductImageUploader`), `products/`, `layout/`.
- `client/src/pages/` — `public/`, `auth/`, `customer/` (including `CustomerCheckout.jsx`), `vendor/`, `admin/`.
- `client/labs.html` & `client/src/labsEntry.jsx` — Separate Day 4 & Day 5 React labs harness.

---

## 4. Configured Routes
- **Public (`PublicLayout`):** `/`, `/products`, `/products/:id`, `/vendors`, `/vendors/:id`, `/about`, `/contact`, `*`
- **Auth (`AuthLayout`):** `/login`, `/register`, `/forgot-password`
- **Customer (`DashboardLayout`):** `/customer/dashboard`, `/customer/profile`, `/customer/cart`, `/customer/checkout`, `/customer/orders`, `/customer/wishlist`
- **Vendor (`DashboardLayout`):** `/vendor/dashboard`, `/vendor/profile`, `/vendor/products`, `/vendor/orders`, `/vendor/analytics`
- **Admin (`DashboardLayout`):** `/admin/dashboard`, `/admin/users`, `/admin/vendors`, `/admin/products`, `/admin/orders`, `/admin/analytics`
