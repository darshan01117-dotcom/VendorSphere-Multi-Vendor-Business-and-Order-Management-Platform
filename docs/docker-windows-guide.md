# Docker Windows 11 PowerShell Guide

```powershell
docker --version
docker compose version
docker compose config
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f
docker compose down
```

> **Warning:** `docker compose down -v` removes named volumes (`vendorsphere_mongo_data`) and permanently deletes local container database data.
