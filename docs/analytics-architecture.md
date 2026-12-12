# VendorSphere Analytics Architecture (Phase 12)

## 1. Server-Authoritative Aggregation Flow
1. **Authentication & RBAC:** Every analytics endpoint requires `authenticate` + `authorizeRoles(...)`.
2. **Identity Scoping:** Vendor analytics derive `vendorId` strictly from `req.vendorProfile._id`; Customer analytics derive `customerId` strictly from `req.user._id`. Clients cannot pass arbitrary user or vendor IDs.
3. **Query Validation:** `server/src/validators/analytics.validator.js` validates `preset`, `startDate`, `endDate` (`startDate <= endDate`, max 730-day custom span), `granularity`, `page`, and `limit` using Zod `.strict()`.
4. **UTC Date Boundaries:** `resolveDateRange` normalizes `today`, `7d`, `30d`, `90d`, `this_month`, `this_year`, and `custom` ranges to UTC day boundaries (`00:00:00.000Z` to `23:59:59.999Z`).
5. **Frontend Visualization:** Recharts `ResponsiveContainer` components consume backend integer-paise metrics and format currency in INR (`₹`) only for display.
