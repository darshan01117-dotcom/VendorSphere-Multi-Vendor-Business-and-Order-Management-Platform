import { Router } from "express";
import * as paymentController from "../controllers/payment.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  paymentIdParamSchema,
  simulatePaymentBodySchema,
} from "../validators/payment.validator.js";

const router = Router();

router.use(authenticate);

router.post(
  "/simulate",
  authorizeRoles("customer"),
  validateRequest({ body: simulatePaymentBodySchema }),
  paymentController.simulatePayment
);

router.get(
  "/:id",
  authorizeRoles("customer", "admin"),
  validateRequest({ params: paymentIdParamSchema }),
  paymentController.getPaymentById
);

export default router;
