# Phase 14 Validation Report

- **Git:** Initialized on `main`; `git check-ignore -v` confirmed `.env`, `server/.env`, `client/.env`, `server/node_modules`, and `client/dist` are ignored while `server/.env.example` and `client/.env.example` remain tracked.
- **Docker Compose:** `docker compose config --quiet` exited `0` (`Docker 29.10.1`, `Docker Compose v5.8.1`).
- **Docker Daemon Limitation:** `docker info` exited `1` because Docker Desktop daemon is not currently running on this host session; `docker compose build` and `docker compose up -d` were not executed.
- **CI Workflow:** `.github/workflows/ci.yml` uses real project scripts (`npm --prefix server test`, `npm --prefix client test`, `npm --prefix client run build`).
