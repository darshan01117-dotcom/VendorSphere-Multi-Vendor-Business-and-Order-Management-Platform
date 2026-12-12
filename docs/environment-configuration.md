# Environment Configuration (Phase 14)

- **`server/.env.example`:** `PORT`, `NODE_ENV`, `CLIENT_URL`, `API_PREFIX`, `MONGODB_URI`, `MONGODB_TEST_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, `COOKIE_NAME`, `CSRF_COOKIE_NAME`.
- **`client/.env.example`:** `VITE_API_URL=http://localhost:5000/api/v1` (no secrets).
- Inside Docker Compose, `backend` uses `MONGODB_URI=mongodb://mongodb:27017/vendorsphere`.
