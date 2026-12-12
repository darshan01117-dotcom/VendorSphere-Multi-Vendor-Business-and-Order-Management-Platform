# VendorSphere Testing Architecture (Phase 13)

- **`server/src/tests/unit/`:** Fast, isolated unit tests (`money.unit.test.js`, `orderWorkflow.unit.test.js`, `jwt.unit.test.js`).
- **`server/src/tests/security/`:** Security & RBAC tests (`rbac.security.test.js`).
- **`server/src/tests/integration/`:** Full Express + Supertest + MongoDB integration suites (`app.foundation.test.js`, `mongodb.phase5.test.js`, `auth.security.phase6.test.js`, `admin.vendor.phase7.test.js`, `product.category.phase8.test.js`, `customer.commerce.phase9.test.js`, `checkout.orders.phase10.test.js`, `analytics.phase12.test.js`).
- **`client/src/tests/`:** Vitest + React Testing Library UI component tests (`components.test.jsx`).
