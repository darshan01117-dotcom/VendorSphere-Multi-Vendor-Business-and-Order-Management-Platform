# Dependency and Configuration Audit

- **Runtime Environment:** Node.js `v26.13.1`, npm `12.2.3`, Docker `29.10.1`, Docker Compose `v5.8.1`.
- **Workspace Config:** `.gitignore` ignores `.env`, `server/.env`, `client/.env`, `node_modules/`, `client/dist/`, `coverage/`, and runtime uploads while preserving `.env.example` templates.
- **`npm audit --omit=dev` Results:**
  - **Root:** `0` vulnerabilities.
  - **Server:** `1 high` (`zod <4.6.6` — fix requires breaking `zod@4.6.7`).
  - **Client:** `3` advisories (`1 moderate, 2 high` in `zod <4.6.6` and `react-router`/`react-router-dom` — fixes require breaking major upgrades to `zod@4` / `react-router-dom@7`).
