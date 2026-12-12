/**
 * Integer-paise monetary calculation helpers (1 INR = 100 paise).
 * All financial values stay in whole integer paise to eliminate IEEE-754 floating-point drift.
 */

export const FREE_SHIPPING_THRESHOLD_PAISE = 100000; // ₹1,000
export const STANDARD_SHIPPING_FEE_PAISE = 4900; // ₹49

/**
 * Computes platform commission and guaranteed-exact vendor earnings using round-half-up to integer paise.
 * Invariant: commissionAmountPaise + vendorEarningsPaise === vendorSubtotalPaise.
 */
export function calculateVendorCommissionPaise(vendorSubtotalPaise, commissionRatePercent = 5) {
  const safeSubtotal = Math.max(0, Math.trunc(Number(vendorSubtotalPaise) || 0));
  const safeRate = Math.min(100, Math.max(0, Number(commissionRatePercent) || 0));
  const commissionAmountPaise = Math.round((safeSubtotal * safeRate) / 100);
  const vendorEarningsPaise = safeSubtotal - commissionAmountPaise;
  return {
    commissionRate: safeRate,
    commissionAmountPaise,
    vendorEarningsPaise,
  };
}

/**
 * Shipping charges rule: free shipping at or above ₹1,000 subtotal; ₹49 below threshold.
 */
export function calculateShippingFeePaise(subtotalPaise) {
  const safeSubtotal = Math.max(0, Math.trunc(Number(subtotalPaise) || 0));
  if (safeSubtotal === 0) return 0;
  return safeSubtotal >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : STANDARD_SHIPPING_FEE_PAISE;
}

/**
 * Evaluates a coupon rule safely in integer paise (capped cleanly at subtotalPaise).
 */
export function calculateCouponDiscountPaise(coupon, subtotalPaise) {
  if (!coupon) return 0;
  const safeSubtotal = Math.max(0, Math.trunc(Number(subtotalPaise) || 0));
  let rawDiscount = 0;

  if (coupon.discountType === "percentage") {
    rawDiscount = Math.round((safeSubtotal * Number(coupon.discountValue || 0)) / 100);
  } else if (coupon.discountType === "flat_paise") {
    rawDiscount = Math.trunc(Number(coupon.discountValue || 0));
  }

  return Math.max(0, Math.min(rawDiscount, safeSubtotal));
}
