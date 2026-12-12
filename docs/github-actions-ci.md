# GitHub Actions CI Pipeline (`.github/workflows/ci.yml`)

- **Triggers:** `push` (`main`, `develop`, `feature/**`) and `pull_request` (`main`, `develop`).
- **Permissions:** Least-privilege `contents: read`.
- **Stages:** Checkout -> Node 20 setup + npm cache -> `npm --prefix server ci` -> `npm --prefix client ci` -> `npm --prefix server test` (with `mongo:7` service) -> `npm --prefix client test` -> `npm --prefix client run build`.
