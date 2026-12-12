# Docker Architecture (VendorSphere)

- **`mongodb` (`mongo:7`):** Persists data in named volume `vendorsphere_mongo_data` on `vendorsphere_net` with a `mongosh` ping healthcheck.
- **`backend` (`server/Dockerfile`):** `node:20-alpine` non-root `node` user connecting to `mongodb://mongodb:27017/vendorsphere` (never `localhost`).
- **`frontend` (`client/Dockerfile`):** Multi-stage `node:20-alpine` Vite build served by `nginx:1.27-alpine` with SPA `try_files` routing.
- **Standalone vs Replica Set:** Compose runs standalone MongoDB by default; Phase 10 checkout automatically uses its documented compensating-rollback strategy on standalone MongoDB.
