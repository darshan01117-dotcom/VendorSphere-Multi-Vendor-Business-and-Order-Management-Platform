export const USER_ROLES = Object.freeze(["admin", "vendor", "customer"]);

export const ACCOUNT_STATUSES = Object.freeze([
  "active",
  "suspended",
  "pending_verification",
]);

export const VENDOR_APPROVAL_STATUSES = Object.freeze([
  "Pending",
  "Under Review",
  "Correction Required",
  "Approved",
  "Rejected",
  "Suspended",
]);

export const PRODUCT_APPROVAL_STATUSES = Object.freeze([
  "Pending",
  "Approved",
  "Rejected",
  "Suspended",
]);

export const PRODUCT_LIFECYCLE_STATUSES = Object.freeze([
  "Draft",
  "Active",
  "Archived",
]);

export const ORDER_STATUSES = Object.freeze([
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Return Requested",
  "Returned",
]);

export const PAYMENT_STATUSES = Object.freeze([
  "Pending",
  "Paid",
  "Failed",
  "Refunded",
]);

export const PAYMENT_METHODS = Object.freeze([
  "simulated",
  "simulated_upi",
  "simulated_card",
  "cash_on_delivery",
]);

export const NOTIFICATION_TYPES = Object.freeze([
  "order",
  "vendor",
  "inventory",
  "system",
]);

export const COUPON_DISCOUNT_TYPES = Object.freeze([
  "percentage",
  "flat_paise",
]);
