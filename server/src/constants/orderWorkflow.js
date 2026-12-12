import { ORDER_STATUSES } from "../constants/domain.js";

/**
 * Strict server-side VendorOrder transition graph:
 * Pending -> Confirmed | Cancelled
 * Confirmed -> Processing | Cancelled
 * Processing -> Shipped | Cancelled
 * Shipped -> Delivered
 * Return Requested -> Returned
 * Delivered, Cancelled, and Returned cannot arbitrarily revert backward via vendor endpoints.
 */
export const VENDOR_ALLOWED_TRANSITIONS = Object.freeze({
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
  "Return Requested": ["Returned"],
  Returned: [],
});

export const CUSTOMER_CANCELLABLE_SUBORDER_STATUSES = Object.freeze([
  "Pending",
  "Confirmed",
]);

export function canVendorTransitionOrder(fromStatus, toStatus) {
  const allowed = VENDOR_ALLOWED_TRANSITIONS[fromStatus];
  return Array.isArray(allowed) && allowed.includes(toStatus);
}

/**
 * Admin overrides allow controlled corrections while preventing invalid enum targets
 * or moving finalized Cancelled/Returned orders arbitrarily without clear workflow transitions.
 */
export const ADMIN_ALLOWED_OVERRIDE_STATUSES = ORDER_STATUSES;

export function canAdminOverrideOrder(fromStatus, toStatus) {
  if (!ORDER_STATUSES.includes(toStatus)) return false;
  if (fromStatus === toStatus) return false;
  // Disallow resurrecting already Cancelled/Returned orders after stock restoration/refund
  if (fromStatus === "Cancelled" || fromStatus === "Returned") return false;
  return true;
}

export function canCustomerCancelOrder(subOrders = []) {
  if (!Array.isArray(subOrders) || subOrders.length === 0) return false;
  return subOrders.every((sub) =>
    CUSTOMER_CANCELLABLE_SUBORDER_STATUSES.includes(sub.fulfilmentStatus)
  );
}

export function canCustomerRequestReturn(subOrders = []) {
  if (!Array.isArray(subOrders) || subOrders.length === 0) return false;
  return subOrders.some((sub) => sub.fulfilmentStatus === "Delivered");
}

/**
 * Aggregates parent Order.orderStatus strictly from child VendorOrders:
 * 1. If all VendorOrders are Cancelled -> "Cancelled"
 * 2. Ignore Cancelled suborders so an active sibling retains parent status cleanly.
 * 3. Active subset precedence:
 *    - Any active "Return Requested" -> "Return Requested"
 *    - All active "Returned" -> "Returned"
 *    - All active "Delivered" -> "Delivered"
 *    - All active at least "Shipped" ("Shipped" | "Delivered") -> "Shipped"
 *    - Any active "Processing" | "Shipped" | "Delivered" (with slower siblings) -> "Processing"
 *    - Any active "Confirmed" -> "Confirmed"
 *    - Else -> "Pending"
 */
export function deriveParentOrderStatus(subOrders = []) {
  if (!Array.isArray(subOrders) || subOrders.length === 0) {
    return "Pending";
  }

  const statuses = subOrders.map((s) => s.fulfilmentStatus);
  if (statuses.every((st) => st === "Cancelled")) {
    return "Cancelled";
  }

  const active = statuses.filter((st) => st !== "Cancelled");
  if (active.length === 0) return "Cancelled";

  if (active.includes("Return Requested")) {
    return "Return Requested";
  }
  if (active.every((st) => st === "Returned")) {
    return "Returned";
  }
  if (active.every((st) => st === "Delivered" || st === "Returned") && active.includes("Delivered")) {
    return "Delivered";
  }
  if (
    active.every((st) => st === "Shipped" || st === "Delivered" || st === "Returned") &&
    active.includes("Shipped")
  ) {
    return "Shipped";
  }
  if (
    active.some(
      (st) => st === "Processing" || st === "Shipped" || st === "Delivered"
    )
  ) {
    return "Processing";
  }
  if (active.some((st) => st === "Confirmed")) {
    return "Confirmed";
  }

  return "Pending";
}
