# VendorSphere – Admin Management Guide (Phase 7)

## 1. Admin Dashboard (`AdminDashboard.jsx` & `GET /api/v1/admin/dashboard`)
Displays strictly database-derived metrics queried directly via Mongoose (no fabricated numbers):
- `totalUsers`, `totalCustomers`, `totalVendors`
- `pendingVendorApplications`, `underReviewVendors`, `correctionRequiredVendors`, `verificationQueueTotal`
- `approvedVendors`, `rejectedApplications`, `suspendedVendors`
- `totalProducts`, `totalOrders`
- `recentApplications[]` (latest 5 vendor profiles with owner & document counts)
- `recentActivity[]` (latest 8 `ActivityLog` audit events)

---

## 2. Vendor Verification Queue (`AdminVendors.jsx`)
- Filter by verification status (`All`, `Pending`, `Under Review`, `Correction Required`, `Approved`, `Rejected`, `Suspended`), search by store name/category/description, sort (`newest`, `oldest`, `name_asc`), and paginate (`Pagination`).
- **Inspection Modal:** Displays business summary, contact info, address, private verification document download links (`/api/v1/admin/vendors/:id/documents/:docId`), application history timeline, mandatory remark box for negative/correction transitions, and `ConfirmationDialog` guards.

---

## 3. User Management (`AdminUsers.jsx`)
- Filter users by `role` (`customer`, `vendor`, `admin`), `accountStatus` (`active`, `pending_verification`, `suspended`), and search query.
- Inspect full safe account details (`GET /api/v1/admin/users/:id`) including creation date, linked vendor status, and recent user `ActivityLog` rows. (`passwordHash` and reset tokens are never selected or exposed.)
- Toggle Activate / Deactivate / Suspend safely via `PATCH /api/v1/admin/users/:id/status` with backend protection blocking Admin self-deactivation or suspension of the last remaining active Admin.

---

## 4. Immutable Activity Audit Logs (`AdminActivityLogs.jsx`)
- Lists paginated events via `GET /api/v1/admin/activity-logs` filterable by `entityType` (`VendorProfile`, `User`, `System`), `action`, and `userId`.
- Audit records have **no** public or admin HTTP `PUT`/`PATCH`/`DELETE` modification endpoints, maintaining append-only traceability.
