# VendorSphere – Commission & Integer Paise Money Calculations

## 1. Integer Paise Representation
All monetary values across `Product`, `Order`, `VendorOrder`, `Coupon`, and `Payment` are stored and processed strictly as whole integers in **paise** (`1 INR = 100 paise`) inside [money.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/utils/money.js), eliminating IEEE-754 floating-point rounding drift.

## 2. Formulas & Rounding Strategy
1. **Vendor Sub-Order Subtotal:**
   - `vendorSubtotalPaise = Σ(unitPricePaise * quantity)` (using authoritative DB `Product.pricePaise`)
2. **Platform Commission (Round Half Up):**
   - `commissionAmountPaise = Math.round((vendorSubtotalPaise * vendor.commissionRate) / 100)`
   - Example: `1005 paise` at `7%` = `70.35` -> `70 paise` commission.
3. **Estimated Vendor Earnings:**
   - `vendorEarningsPaise = vendorSubtotalPaise - commissionAmountPaise`
   - Guarantees `commissionAmountPaise + vendorEarningsPaise === vendorSubtotalPaise` (zero lost paise).
4. **Shipping Charges:**
   - `₹0` (`0 paise`) when grand subtotal `>= ₹1,000` (`100000 paise`); otherwise flat `₹49` (`4900 paise`).
5. **Coupon Discount & Parent Total:**
   - `percentage`: `Math.round((subtotalPaise * discountValue) / 100)` capped at `subtotalPaise`.
   - `flat_paise`: `Math.min(discountValue, subtotalPaise)`.
   - `totalAmountPaise = subtotalPaise + shippingFeePaise - discountPaise`.
