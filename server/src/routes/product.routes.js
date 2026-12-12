import { Router } from "express";
import * as productController from "../controllers/product.controller.js";
import * as reviewController from "../controllers/review.controller.js";
import {
  authenticate,
  authorizeRoles,
  requireApprovedVendor,
} from "../middleware/auth.middleware.js";
import { uploadRateLimiter } from "../middleware/rate-limit.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import { uploadProductImagesMiddleware } from "../middleware/upload.middleware.js";
import { verifyProductOwnershipOrAdmin } from "../services/product.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  adminProductModerationBodySchema,
  adminProductQuerySchema,
  createProductBodySchema,
  productIdParamSchema,
  productImageParamSchema,
  productQuerySchema,
  productSlugParamSchema,
  updateProductBodySchema,
  updateProductStockBodySchema,
  vendorProductQuerySchema,
} from "../validators/product.validator.js";
import { reviewQuerySchema } from "../validators/review.validator.js";

const router = Router();

/**
 * Ensures vendor-role callers are Approved AND verifies product ownership (or admin role)
 * BEFORE multipart upload buffering runs.
 */
const authorizeProductMutation = asyncHandler(async (req, res, next) => {
  await verifyProductOwnershipOrAdmin(req.params.id, req.user, req.vendorProfile);
  next();
});

router.get(
  "/",
  validateRequest({ query: productQuerySchema }),
  productController.getProducts
);
router.get(
  "/my",
  authenticate,
  authorizeRoles("vendor"),
  requireApprovedVendor,
  validateRequest({ query: vendorProductQuerySchema }),
  productController.getMyProducts
);
router.get(
  "/admin/all",
  authenticate,
  authorizeRoles("admin"),
  validateRequest({ query: adminProductQuerySchema }),
  productController.getAdminProducts
);
router.get(
  "/slug/:slug",
  validateRequest({ params: productSlugParamSchema }),
  productController.getProductBySlug
);
router.get(
  "/:id/reviews",
  validateRequest({ params: productIdParamSchema, query: reviewQuerySchema }),
  reviewController.getProductReviews
);
router.get(
  "/:id",
  validateRequest({ params: productIdParamSchema }),
  productController.getProductById
);

router.post(
  "/",
  authenticate,
  authorizeRoles("vendor"),
  requireApprovedVendor,
  validateRequest({ body: createProductBodySchema }),
  productController.createProduct
);
router.put(
  "/:id",
  authenticate,
  authorizeRoles("vendor"),
  requireApprovedVendor,
  validateRequest({ params: productIdParamSchema, body: updateProductBodySchema }),
  productController.updateProduct
);
router.delete(
  "/:id",
  authenticate,
  authorizeRoles("vendor", "admin"),
  validateRequest({ params: productIdParamSchema }),
  productController.deleteProduct
);

router.patch(
  "/:id/stock",
  authenticate,
  authorizeRoles("vendor", "admin"),
  validateRequest({ params: productIdParamSchema, body: updateProductStockBodySchema }),
  productController.updateProductStock
);
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("admin"),
  validateRequest({ params: productIdParamSchema, body: adminProductModerationBodySchema }),
  productController.updateProductModerationStatus
);

router.post(
  "/:id/images",
  uploadRateLimiter,
  authenticate,
  authorizeRoles("vendor", "admin"),
  validateRequest({ params: productIdParamSchema }),
  authorizeProductMutation,
  uploadProductImagesMiddleware,
  productController.uploadProductImages
);
router.patch(
  "/:id/images/:imageId/primary",
  authenticate,
  authorizeRoles("vendor", "admin"),
  validateRequest({ params: productImageParamSchema }),
  productController.setPrimaryProductImage
);
router.delete(
  "/:id/images/:imageId",
  authenticate,
  authorizeRoles("vendor", "admin"),
  validateRequest({ params: productImageParamSchema }),
  productController.deleteProductImage
);

export default router;
