# VendorSphere Practical Demonstration Script

1. **Start Services (Windows PowerShell):**
   - Backend: `npm --prefix server run dev` (`http://localhost:5000/api/v1/health`)
   - Frontend: `npm --prefix client run dev` (`http://localhost:5173`)
2. **Customer Flow:** Sign in -> browse `/products` -> add products from 2 vendors to Cart -> proceed to `/customer/checkout` -> complete simulated payment -> view parent `Order` and 2 `VendorOrder`s.
3. **Vendor Flow:** Sign in as Vendor -> open `/vendor/orders` -> transition sub-order (`Pending -> Confirmed -> Processing -> Shipped -> Delivered`) -> view `/vendor/analytics`.
4. **Admin Flow:** Sign in as Admin -> review `/admin/vendors`, `/admin/products`, `/admin/orders`, and `/admin/analytics` Recharts dashboards.
5. **Testing Proof:** Run `npm --prefix server test` and `npm --prefix client test`.
