# Final Known Issues & Limitations (Phase 16)

1. **Docker Desktop Daemon:** Stopped on this host (`DOCKER_INFO_EXIT=1`), so container builds/startup are **BLOCKED** until Docker Desktop is started.
2. **Lighthouse & Live Browser Audits:** **NOT VERIFIED** in this terminal-only session.
3. **Standalone MongoDB:** Local `127.0.0.1:27017` runs as standalone; multi-vendor checkout uses the documented compensating-rollback strategy.
