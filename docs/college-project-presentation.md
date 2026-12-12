# College Project Presentation — VendorSphere

1. **Title:** VendorSphere – Multi-Vendor Business and Order Management Platform
2. **Introduction:** Full-stack MERN marketplace enabling multiple independent vendors to sell products, manage inventory, and fulfil split customer orders.
3. **Problem Statement:** Single-vendor stores cannot isolate vendor inventories, commissions, or sub-order fulfilment workflows.
4. **Proposed System:** Role-based platform (`Admin`, `Vendor`, `Customer`) with 14 MongoDB collections, server-side integer-paise checkout splitting, and Recharts analytics.
5. **Technical Stack:** React 18, Vite 6, Tailwind CSS, Recharts, Axios, Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, Zod, Jest, Supertest, Vitest, Docker, GitHub Actions.
6. **Multi-Vendor Checkout:** 1 customer checkout -> `1` parent `Order` + `N` `VendorOrder` suborders + `1` `SIMULATED` `Payment`, with round-half-up commission calculation.
7. **Conclusion:** VendorSphere delivers a tested, secure, and demonstrable full-stack architecture aligned with the 12-day syllabus.
