import {
  calculateCouponDiscountPaise,
  calculateShippingFeePaise,
  calculateVendorCommissionPaise,
} from "../../utils/money.js";

describe("Unit: Integer Paise Money, Shipping, Commission & Coupon Calculations", () => {
  test("calculateVendorCommissionPaise rounds half-up and preserves exact integer identity", () => {
    const res = calculateVendorCommissionPaise(4001005, 7);
    expect(res.commissionAmountPaise).toBe(280070);
    expect(res.vendorEarningsPaise).toBe(3720935);
    expect(res.commissionAmountPaise + res.vendorEarningsPaise).toBe(4001005);
  });

  test("calculateShippingFeePaise charges 4900 paise below 100000 paise and 0 at/above 100000 paise", () => {
    expect(calculateShippingFeePaise(99999)).toBe(4900);
    expect(calculateShippingFeePaise(100000)).toBe(0);
    expect(calculateShippingFeePaise(250000)).toBe(0);
  });

  test("calculateCouponDiscountPaise handles percentage and flat_paise caps safely", () => {
    const pctDiscount = calculateCouponDiscountPaise(
      {
        discountType: "percentage",
        discountValue: 10,
      },
      4301005
    );
    expect(pctDiscount).toBe(430101);

    const flatDiscount = calculateCouponDiscountPaise(
      {
        discountType: "flat_paise",
        discountValue: 25000,
      },
      10000
    );
    expect(flatDiscount).toBe(10000);
  });
});
