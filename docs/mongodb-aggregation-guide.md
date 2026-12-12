# MongoDB Aggregation Guide (Phase 12)

- **`$match`:** Filters by UTC `createdAt` date range and authorized `vendorId` or `customerId` first to leverage indexes.
- **`$group` & `$dateToString`:** Groups orders by `%Y-%m-%d` (daily), `%Y-W%V` (weekly), `%Y-%m` (monthly), or `%Y` (yearly) in `"UTC"`.
- **`$cond`:** Computes conditional counts (`deliveredOrders`, `cancelledOrders`) and conditional financial sums in a single collection pass.
- **`$lookup` & `$unwind`:** Joins `categories` onto `products` for category distribution charts.
- **`$avg` & `$sum`:** Computes Average Order Value (AOV) and integer-paise totals directly in MongoDB without loading all documents into Node.js memory.
