import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import productRoutes from "./product.routes.js";
import categoryRoutes from "./category.routes.js";
import vendorRoutes from "./vendor.routes.js";
import cartRoutes from "./cart.routes.js";
import orderRoutes from "./order.routes.js";
import vendorOrderRoutes from "./vendorOrder.routes.js";
import paymentRoutes from "./payment.routes.js";
import adminRoutes from "./admin.routes.js";
import notificationRoutes from "./notification.routes.js";
import wishlistRoutes from "./wishlist.routes.js";
import addressRoutes from "./address.routes.js";
import reviewRoutes from "./review.routes.js";
import {
  createAdminAnalyticsRouter,
  createCustomerAnalyticsRouter,
  createVendorAnalyticsRouter,
} from "./analytics.routes.js";
import { authRateLimiter } from "../middleware/rate-limit.middleware.js";

export function createApiRouter({ authLimiter = authRateLimiter } = {}) {
  const router = Router();

  router.use("/health", healthRoutes);
  router.use("/auth", authLimiter, authRoutes);
  router.use("/products", productRoutes);
  router.use("/categories", categoryRoutes);
  router.use("/vendors", vendorRoutes);
  router.use("/cart", cartRoutes);
  router.use("/wishlist", wishlistRoutes);
  router.use("/addresses", addressRoutes);
  router.use("/reviews", reviewRoutes);
  router.use("/orders", orderRoutes);
  router.use("/vendor-orders", vendorOrderRoutes);
  router.use("/payments", paymentRoutes);
  router.use("/admin/analytics", createAdminAnalyticsRouter());
  router.use("/vendor/analytics", createVendorAnalyticsRouter());
  router.use("/customer/analytics", createCustomerAnalyticsRouter());
  router.use("/admin", adminRoutes);
  router.use("/notifications", notificationRoutes);

  return router;
}

export default createApiRouter();
