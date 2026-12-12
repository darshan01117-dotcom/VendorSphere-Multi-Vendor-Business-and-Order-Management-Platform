import {
  canAdminOverrideOrder,
  canCustomerCancelOrder,
  canCustomerRequestReturn,
  canVendorTransitionOrder,
  deriveParentOrderStatus,
} from "../../constants/orderWorkflow.js";

describe("Unit: Order Lifecycle State Machine & Parent Status Aggregation", () => {
  test("canVendorTransitionOrder allows valid forward steps and blocks backward/invalid jumps", () => {
    expect(canVendorTransitionOrder("Pending", "Confirmed")).toBe(true);
    expect(canVendorTransitionOrder("Confirmed", "Processing")).toBe(true);
    expect(canVendorTransitionOrder("Processing", "Shipped")).toBe(true);
    expect(canVendorTransitionOrder("Shipped", "Delivered")).toBe(true);

    expect(canVendorTransitionOrder("Pending", "Delivered")).toBe(false);
    expect(canVendorTransitionOrder("Delivered", "Processing")).toBe(false);
  });

  test("canCustomerCancelOrder and canCustomerRequestReturn enforce eligibility rules", () => {
    expect(canCustomerCancelOrder([{ fulfilmentStatus: "Pending" }])).toBe(true);
    expect(canCustomerCancelOrder([{ fulfilmentStatus: "Shipped" }])).toBe(false);

    expect(canCustomerRequestReturn([{ fulfilmentStatus: "Delivered" }])).toBe(true);
    expect(canCustomerRequestReturn([{ fulfilmentStatus: "Processing" }])).toBe(false);
  });

  test("deriveParentOrderStatus aggregates mixed sub-order statuses accurately", () => {
    expect(deriveParentOrderStatus([{ fulfilmentStatus: "Delivered" }, { fulfilmentStatus: "Cancelled" }])).toBe(
      "Delivered"
    );
    expect(deriveParentOrderStatus([{ fulfilmentStatus: "Cancelled" }, { fulfilmentStatus: "Cancelled" }])).toBe(
      "Cancelled"
    );
    expect(deriveParentOrderStatus([{ fulfilmentStatus: "Processing" }, { fulfilmentStatus: "Pending" }])).toBe(
      "Processing"
    );
  });

  test("canAdminOverrideOrder validates target status", () => {
    expect(canAdminOverrideOrder("Pending", "Cancelled")).toBe(true);
    expect(canAdminOverrideOrder("Delivered", "Returned")).toBe(true);
  });
});
