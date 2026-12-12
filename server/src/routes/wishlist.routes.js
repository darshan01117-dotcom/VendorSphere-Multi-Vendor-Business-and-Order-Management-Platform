import { Router } from "express";
import * as wishlistController from "../controllers/wishlist.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  addWishlistItemBodySchema,
  wishlistProductParamSchema,
} from "../validators/wishlist.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles("customer"));

router.get("/", wishlistController.getWishlist);
router.post(
  "/items",
  validateRequest({ body: addWishlistItemBodySchema }),
  wishlistController.addWishlistItem
);
router.post(
  "/items/:productId/move-to-cart",
  validateRequest({ params: wishlistProductParamSchema }),
  wishlistController.moveToCart
);
router.delete(
  "/items/:productId",
  validateRequest({ params: wishlistProductParamSchema }),
  wishlistController.removeWishlistItem
);

export default router;
