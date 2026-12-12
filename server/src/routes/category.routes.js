import { Router } from "express";
import * as categoryController from "../controllers/category.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  categoryIdParamSchema,
  categoryQuerySchema,
  categorySlugParamSchema,
  createCategoryBodySchema,
  updateCategoryBodySchema,
} from "../validators/category.validator.js";

const router = Router();

router.get(
  "/",
  validateRequest({ query: categoryQuerySchema }),
  categoryController.getCategories
);
router.get(
  "/slug/:slug",
  validateRequest({ params: categorySlugParamSchema }),
  categoryController.getCategoryBySlug
);
router.get(
  "/:id",
  validateRequest({ params: categoryIdParamSchema }),
  categoryController.getCategoryById
);
router.post(
  "/",
  authenticate,
  authorizeRoles("admin"),
  validateRequest({ body: createCategoryBodySchema }),
  categoryController.createCategory
);
router.put(
  "/:id",
  authenticate,
  authorizeRoles("admin"),
  validateRequest({ params: categoryIdParamSchema, body: updateCategoryBodySchema }),
  categoryController.updateCategory
);
router.delete(
  "/:id",
  authenticate,
  authorizeRoles("admin"),
  validateRequest({ params: categoryIdParamSchema }),
  categoryController.deleteCategory
);

export default router;
