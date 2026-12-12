import { Router } from "express";
import * as vendorOrderController from "../controllers/vendorOrder.controller.js";
import {
  authenticate,
  authorizeRoles,
  requireApprovedVendor,
} from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  updateVendorOrderStatusBodySchema,
  vendorOrderIdParamSchema,
  vendorOrderQuerySchema,
} from "../validators/vendorOrder.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles("vendor"), requireApprovedVendor);

router.get(
  "/my",
  validateRequest({ query: vendorOrderQuerySchema }),
  vendorOrderController.getMyVendorOrders
);
router.get(
  "/:id",
  validateRequest({ params: vendorOrderIdParamSchema }),
  vendorOrderController.getVendorOrderById
);
router.patch(
  "/:id/status",
  validateRequest({
    params: vendorOrderIdParamSchema,
    body: updateVendorOrderStatusBodySchema,
  }),
  vendorOrderController.updateVendorOrderStatus
);

export default router;
