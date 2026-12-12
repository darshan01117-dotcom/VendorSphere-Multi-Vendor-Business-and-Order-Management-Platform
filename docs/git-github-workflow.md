# Git & GitHub Workflow (VendorSphere)

## 1. Branching Strategy
- `main` (stable releases), `develop` (integration), and `feature/*` branches (`feature/authentication`, `feature/products`, `feature/checkout`, `feature/notifications`, `feature/analytics`, `feature/testing`, `feature/devops`).

## 2. Connecting to GitHub (Recommended Name: `VendorSphere`)
```powershell
git remote add origin https://github.com/<your-username>/VendorSphere.git
git push -u origin main
```
*(Never include personal access tokens or passwords in remote URLs.)*
