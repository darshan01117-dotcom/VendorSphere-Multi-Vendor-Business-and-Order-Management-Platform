# VendorSphere – Windows 11 Installation & Execution Guide

**Target Environment:** Windows 11 with Windows PowerShell  
**Active Build Stage:** Phase 7 (Admin Dashboard, Vendor 6-State Verification, Private Doc Uploads & Audit Logs)

---

## Prerequisites Observed Locally
- Node.js `v26.13.1` and npm `12.2.3`
- MongoDB Server `9.0` (Windows service `MongoDB` running on `127.0.0.1:27017` — check via `Get-Service -Name "*mongo*"`)
- Git `2.54.0`

---

## Windows 11 PowerShell Setup Commands

1. Navigate to the workspace root (quote path due to spaces and `–`):
   ```powershell
   Set-Location "C:\Users\Darshan\OneDrive\Desktop\VendorSphere – Multi-Vendor Business and Order Management Platform"
   ```

2. Install root, server, and client dependencies:
   ```powershell
   npm run install:all
   ```

3. Optional environment setup (do not commit `.env`):
   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   ```

4. Start the React + Vite frontend (`http://localhost:5173`):
   ```powershell
   npm run client
   ```
   Or from inside `client/`:
   ```powershell
   Set-Location client
   npm run dev
   ```
   - VendorSphere SPA: `http://localhost:5173/`
   - Day 4 & Day 5 React Labs: `http://localhost:5173/labs.html`
   - Phase 1 Static Foundation: `http://localhost:5173/foundations/index.html`

5. Start the Express backend (`:5000`) or run both Express and Vite (`:5173`) concurrently:
   ```powershell
   npm run server
   # OR start backend + frontend together:
   npm run dev
   ```

6. Seed repeatable sample fixtures into MongoDB and test live endpoints in PowerShell:
   ```powershell
   npm run seed
   Invoke-RestMethod -Uri "http://localhost:5000/api/v1/health"
   Invoke-RestMethod -Uri "http://localhost:5000/api/v1/products"
   ```

7. Run automated Jest + Supertest suites (`vendorsphere_test`) and the Vite production build:
   ```powershell
   npm test
   npm run build
   ```

8. Run Day 2, Day 3, Day 6, Day 7, Day 8, and Day 9 Node learning labs:
   ```powershell
   npm run lab:day2
   npm run lab:day3
   npm run lab:day6
   npm run lab:day7
   npm run lab:day8
   npm run lab:day9
   ```
