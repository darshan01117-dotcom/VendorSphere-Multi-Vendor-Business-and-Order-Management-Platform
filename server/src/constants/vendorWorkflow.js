export const VENDOR_ALLOWED_ADMIN_TRANSITIONS = Object.freeze({
  Pending: ["Under Review", "Correction Required", "Approved", "Rejected", "Suspended"],
  "Under Review": ["Correction Required", "Approved", "Rejected", "Suspended"],
  "Correction Required": ["Under Review", "Approved", "Rejected", "Suspended"],
  Approved: ["Suspended", "Correction Required"],
  Rejected: ["Under Review", "Approved"],
  Suspended: ["Approved", "Under Review", "Rejected"],
});

export const VENDOR_RESUBMITTABLE_STATUSES = Object.freeze([
  "Correction Required",
  "Rejected",
]);

export const REMARK_REQUIRED_STATUSES = Object.freeze([
  "Rejected",
  "Correction Required",
  "Suspended",
]);

export function canAdminTransitionVendor(currentStatus, targetStatus) {
  const allowed = VENDOR_ALLOWED_ADMIN_TRANSITIONS[currentStatus] || [];
  return allowed.includes(targetStatus);
}

export function canVendorResubmit(currentStatus) {
  return VENDOR_RESUBMITTABLE_STATUSES.includes(currentStatus);
}
