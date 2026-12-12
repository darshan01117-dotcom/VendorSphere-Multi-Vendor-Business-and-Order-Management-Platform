import { Router } from "express";
import * as adminController from "../controllers/admin.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  adminActivityQuerySchema,
  adminOrderIdParamSchema,
  adminOrderOverrideBodySchema,
  adminOrderQuerySchema,
  adminUpdateUserStatusSchema,
  adminUpdateVendorStatusSchema,
  adminUserIdParamSchema,
  adminUserQuerySchema,
  adminVendorDocParamSchema,
  adminVendorIdParamSchema,
  adminVendorQuerySchema,
} from "../validators/admin.validator.js";
import { adminProductQuerySchema } from "../validators/product.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles("admin"));

router.get("/dashboard", adminController.getDashboard);

router.get(
  "/users",
  validateRequest({ query: adminUserQuerySchema }),
  adminController.getUsers
);
router.get(
  "/users/:id",
  validateRequest({ params: adminUserIdParamSchema }),
  adminController.getUserById
);
router.patch(
  "/users/:id/status",
  validateRequest({ params: adminUserIdParamSchema, body: adminUpdateUserStatusSchema }),
  adminController.updateUserStatus
);

router.get(
  "/vendors",
  validateRequest({ query: adminVendorQuerySchema }),
  adminController.getVendors
);
router.get(
  "/vendors/:id",
  validateRequest({ params: adminVendorIdParamSchema }),
  adminController.getVendorById
);
router.get(
  "/vendors/:id/history",
  validateRequest({ params: adminVendorIdParamSchema }),
  adminController.getVendorHistory
);
router.get(
  "/vendors/:id/documents/:docId",
  validateRequest({ params: adminVendorDocParamSchema }),
  adminController.downloadVendorDocument
);
router.patch(
  "/vendors/:id/status",
  validateRequest({ params: adminVendorIdParamSchema, body: adminUpdateVendorStatusSchema }),
  adminController.updateVendorStatus
);

router.get(
  "/activity-logs",
  validateRequest({ query: adminActivityQuerySchema }),
  adminController.getActivityLogs
);

router.get(
  "/products",
  validateRequest({ query: adminProductQuerySchema }),
  adminController.getProducts
);

router.get(
  "/orders",
  validateRequest({ query: adminOrderQuerySchema }),
  adminController.getOrders
);
router.get(
  "/orders/:id",
  validateRequest({ params: adminOrderIdParamSchema }),
  adminController.getOrderById
);
router.patch(
  "/orders/:id/status",
  validateRequest({ params: adminOrderIdParamSchema, body: adminOrderOverrideBodySchema }),
  adminController.overrideOrderStatus
);
router.get("/analytics", adminController.getAnalytics);

export default router;
