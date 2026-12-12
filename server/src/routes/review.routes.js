import { Router } from "express";
import * as reviewController from "../controllers/review.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  createReviewBodySchema,
  reviewIdParamSchema,
  reviewQuerySchema,
  updateReviewBodySchema,
} from "../validators/review.validator.js";

const router = Router();

router.get(
  "/me",
  authenticate,
  authorizeRoles("customer"),
  validateRequest({ query: reviewQuerySchema }),
  reviewController.getMyReviews
);

router.post(
  "/",
  authenticate,
  authorizeRoles("customer"),
  validateRequest({ body: createReviewBodySchema }),
  reviewController.createReview
);

router.put(
  "/:id",
  authenticate,
  authorizeRoles("customer"),
  validateRequest({ params: reviewIdParamSchema, body: updateReviewBodySchema }),
  reviewController.updateReview
);

router.delete(
  "/:id",
  authenticate,
  authorizeRoles("customer", "admin"),
  validateRequest({ params: reviewIdParamSchema }),
  reviewController.deleteReview
);

export default router;
