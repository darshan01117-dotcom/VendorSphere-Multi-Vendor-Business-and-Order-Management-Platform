import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  cancelOrderBodySchema,
  checkoutBodySchema,
  orderIdParamSchema,
  orderQuerySchema,
  returnOrderBodySchema,
} from "../validators/order.validator.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorizeRoles("customer", "admin"),
  validateRequest({ query: orderQuerySchema }),
  orderController.getOrders
);
router.get(
  "/my",
  authorizeRoles("customer"),
  validateRequest({ query: orderQuerySchema }),
  orderController.getOrders
);
router.post(
  "/checkout",
  authorizeRoles("customer"),
  validateRequest({ body: checkoutBodySchema }),
  orderController.checkout
);
router.post(
  "/",
  authorizeRoles("customer"),
  validateRequest({ body: checkoutBodySchema }),
  orderController.createOrder
);
router.get(
  "/:id",
  authorizeRoles("customer", "admin"),
  validateRequest({ params: orderIdParamSchema }),
  orderController.getOrderById
);
router.patch(
  "/:id/cancel",
  authorizeRoles("customer"),
  validateRequest({ params: orderIdParamSchema, body: cancelOrderBodySchema }),
  orderController.cancelOrder
);
router.patch(
  "/:id/return",
  authorizeRoles("customer"),
  validateRequest({ params: orderIdParamSchema, body: returnOrderBodySchema }),
  orderController.requestOrderReturn
);

export default router;
