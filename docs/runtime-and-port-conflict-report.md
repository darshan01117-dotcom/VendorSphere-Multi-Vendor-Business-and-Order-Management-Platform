# Runtime and Port Conflict Report

- **Frontend Configuration (`client/vite.config.js`):** Configured with `port: 5173, strictPort: true` (prevents silent fallback to random ports). Port `5173` is currently free.
- **Backend Configuration (`server/src/server.js`):** Configured for `env.PORT` (`5000`); updated with a clean `EADDRINUSE` handler and graceful MongoDB/Socket.IO cleanup (**FIXED AND VERIFIED**).
- **Detected Port `5000` Conflict (Untouched External Process):**
  - **Port:** `5000`
  - **Process ID (`PID`):** `33100`
  - **Process Name / Command Line:** `node.exe` (`node server.js`)
  - **Belongs to VendorSphere?:** **No** (VendorSphere launches `node src/server.js`; live HTTP probes to `http://localhost:5000/api/v1/health` hit `PID 33100`, which returned `{"error":"Route not found"}` instead of VendorSphere's JSON).
  - **Recommended Safe Action (PowerShell):** Inspect `PID 33100`, stop it manually if safe (`Stop-Process -Id 33100`), then start VendorSphere with `npm --prefix server run dev` and `npm --prefix client run dev`.
