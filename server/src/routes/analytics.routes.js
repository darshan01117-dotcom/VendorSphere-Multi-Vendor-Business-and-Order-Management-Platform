import { Router } from "express";
import * as analyticsController from "../controllers/analytics.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import { analyticsQuerySchema } from "../validators/analytics.validator.js";

const validateQuery = validateRequest({ query: analyticsQuerySchema });

export function createAdminAnalyticsRouter() {
  const router = Router();
  router.use(authenticate, authorizeRoles("admin"), validateQuery);
  router.get("/overview", analyticsController.getAdminOverview);
  router.get("/sales", analyticsController.getAdminSales);
  router.get("/orders", analyticsController.getAdminOrders);
  router.get("/vendors", analyticsController.getAdminVendors);
  router.get("/products", analyticsController.getAdminProducts);
  router.get("/revenue", analyticsController.getAdminRevenue);
  return router;
}

export function createVendorAnalyticsRouter() {
  const router = Router();
  router.use(authenticate, authorizeRoles("vendor"), validateQuery);
  router.get("/overview", analyticsController.getVendorOverview);
  router.get("/sales", analyticsController.getVendorSales);
  router.get("/products", analyticsController.getVendorProducts);
  router.get("/orders", analyticsController.getVendorOrders);
  router.get("/earnings", analyticsController.getVendorEarnings);
  return router;
}

export function createCustomerAnalyticsRouter() {
  const router = Router();
  router.use(authenticate, authorizeRoles("customer"), validateQuery);
  router.get("/overview", analyticsController.getCustomerOverview);
  router.get("/orders", analyticsController.getCustomerOrders);
  return router;
}
