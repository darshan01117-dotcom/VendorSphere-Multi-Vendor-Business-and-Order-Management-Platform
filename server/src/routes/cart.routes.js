import { Router } from "express";
import * as cartController from "../controllers/cart.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  addCartItemBodySchema,
  cartItemIdParamSchema,
  updateCartItemBodySchema,
} from "../validators/cart.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles("customer"));

router.get("/", cartController.getCart);
router.post(
  "/items",
  validateRequest({ body: addCartItemBodySchema }),
  cartController.addCartItem
);
router.patch(
  "/items/:id",
  validateRequest({ params: cartItemIdParamSchema, body: updateCartItemBodySchema }),
  cartController.updateCartItem
);
router.delete(
  "/items/:id",
  validateRequest({ params: cartItemIdParamSchema }),
  cartController.removeCartItem
);
router.delete("/", cartController.clearCart);

export default router;
