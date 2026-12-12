# VendorSphere – Frontend Axios API Integration Guide (Phase 3)

**API Prefix:** `/api/v1`  
**Frontend Env Variable:** `VITE_API_URL=http://localhost:5000/api/v1` (`client/.env.example`)  
**Credential Policy:** `withCredentials: true` (HttpOnly cookies; zero tokens in `localStorage`)

---

## 1. Centralized Axios Instance (`client/src/services/api.js`)
- **`baseURL`:** Reads `import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"`.
- **Timeout:** `15000` ms.
- **Request Interceptor:** Automatically removes static `Content-Type: application/json` when sending `FormData` so the browser generates the correct multipart upload boundary.
- **Response Interceptor & `normalizeApiError`:**
  - Network/offline errors (`!error.response`) -> consistent friendly message (`status: 0`).
  - `401 Unauthorized` -> emits `vendorsphere:unauthorized` window event (throttled every `1.5s`, skipped when `skipAuthEvent: true`) so `AuthContext` clears state cleanly without redirect loops.
  - `403`, `404`, `5xx` -> extracts backend `message` / `errors[]` or maps safe status fallbacks.
  - Canceled requests (`AbortController`) -> flagged `{ isCanceled: true }` so hooks ignore obsolete cancellations safely.

---

## 2. Resource Service Modules (`client/src/services/`)
| Module | Functions | Target Endpoints (Connect in Phases 4–11) |
|---|---|---|
| `api.js` | `checkApiHealth(signal)` | `GET /health` *(live since Phase 1)* |
| `auth.service.js` | `register`, `login`, `logout`, `getCurrentUser`, `forgotPassword`, `resetPassword` | `/auth/*` *(Phase 6)* |
| `product.service.js` | `getProducts`, `getProductById`, `getMyProducts`, `createProduct`, `updateProduct`, `deleteProduct` | `/products/*` *(Phase 8)* |
| `category.service.js` | `getCategories`, `getCategoryById`, `createCategory`, `updateCategory`, `deleteCategory` | `/categories/*` *(Phase 8)* |
| `cart.service.js` | `getCart`, `addCartItem`, `updateCartItem`, `removeCartItem`, `clearCart` | `/cart/*` *(Phase 9)* |
| `order.service.js` | `createOrder`, `getMyOrders`, `getOrderById`, `cancelOrder`, `getVendorOrders`, `updateVendorOrderStatus` | `/orders/*`, `/vendor-orders/*` *(Phase 10)* |
| `vendor.service.js` | `getVendors`, `getVendorById`, `applyVendor`, `getMyVendorProfile`, `updateMyVendorProfile` | `/vendors/*` *(Phase 7)* |
| `notification.service.js` | `getNotifications`, `markAsRead`, `markAllAsRead` | `/notifications/*` *(Phase 11)* |

> **Important Note:** Before Phases 4–11 implement each Express route and MongoDB collection, only `GET /api/v1/health` is live on the backend. Frontend catalog/cart screens continue using clearly labeled in-memory preview data and never fabricate API success responses.
