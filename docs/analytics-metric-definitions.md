# Analytics Metric & Commission Definitions

- **Gross Sales (GMV):** Sum of `Order.totalAmountPaise` for non-cancelled, non-failed orders (`orderStatus !== "Cancelled"` and `paymentStatus !== "Failed"`).
- **Platform Commission Revenue:** Sum of `VendorOrder.commissionAmountPaise` for non-cancelled sub-orders (`fulfilmentStatus !== "Cancelled"`).
- **Net Vendor Earnings:** Sum of `VendorOrder.vendorEarningsPaise` for non-cancelled sub-orders, preserving `commissionAmountPaise + vendorEarningsPaise === subtotalPaise` in integer paise.
- **No Double-Counting:** Order totals and AOV aggregate from parent `Order` documents; vendor-level splits and commissions aggregate from child `VendorOrder` documents.
- **Customer Total Completed Purchases:** Sum of `Order.totalAmountPaise` where `orderStatus === "Delivered"` for the authenticated customer.
