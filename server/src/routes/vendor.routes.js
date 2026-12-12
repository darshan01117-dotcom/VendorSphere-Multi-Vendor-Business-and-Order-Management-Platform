import { Router } from "express";
import * as vendorController from "../controllers/vendor.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import { uploadVerificationDocMiddleware } from "../middleware/upload.middleware.js";
import {
  vendorApplicationBodySchema,
  vendorDocIdParamSchema,
  vendorDocUploadBodySchema,
  vendorIdParamSchema,
  vendorProfileUpdateBodySchema,
  vendorQuerySchema,
  vendorResubmitBodySchema,
  vendorSlugParamSchema,
} from "../validators/vendor.validator.js";
import { productQuerySchema } from "../validators/product.validator.js";

const router = Router();

router.get(
  "/",
  validateRequest({ query: vendorQuerySchema }),
  vendorController.getVendors
);
router.post(
  "/apply",
  authenticate,
  authorizeRoles("customer", "vendor"),
  validateRequest({ body: vendorApplicationBodySchema }),
  vendorController.applyVendor
);
router.get(
  "/me",
  authenticate,
  authorizeRoles("vendor"),
  vendorController.getMyVendorProfile
);
router.put(
  "/me",
  authenticate,
  authorizeRoles("vendor"),
  validateRequest({ body: vendorProfileUpdateBodySchema }),
  vendorController.updateMyVendorProfile
);
router.post(
  "/me/documents",
  authenticate,
  authorizeRoles("vendor"),
  uploadVerificationDocMiddleware,
  validateRequest({ body: vendorDocUploadBodySchema }),
  vendorController.uploadMyDocument
);
router.get(
  "/me/documents",
  authenticate,
  authorizeRoles("vendor"),
  vendorController.listMyDocuments
);
router.get(
  "/me/documents/:docId",
  authenticate,
  authorizeRoles("vendor"),
  validateRequest({ params: vendorDocIdParamSchema }),
  vendorController.downloadMyDocument
);
router.post(
  "/me/resubmit",
  authenticate,
  authorizeRoles("vendor"),
  validateRequest({ body: vendorResubmitBodySchema }),
  vendorController.resubmitVendorApplication
);
router.get(
  "/slug/:slug",
  validateRequest({ params: vendorSlugParamSchema }),
  vendorController.getVendorBySlug
);
router.get(
  "/:id/products",
  validateRequest({ params: vendorIdParamSchema, query: productQuerySchema }),
  vendorController.getVendorProducts
);
router.get(
  "/:id",
  validateRequest({ params: vendorIdParamSchema }),
  vendorController.getVendorById
);

export default router;
