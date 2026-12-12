import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  forgotPasswordBodySchema,
  loginBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
  updateProfileBodySchema,
} from "../validators/auth.validator.js";

const router = Router();

router.get("/csrf-token", authController.getCsrfToken);
router.post(
  "/register",
  validateRequest({ body: registerBodySchema }),
  authController.register
);
router.post(
  "/login",
  validateRequest({ body: loginBodySchema }),
  authController.login
);
router.post("/logout", authController.logout);
router.get("/me", authenticate, authController.getMe);
router.put(
  "/me",
  authenticate,
  validateRequest({ body: updateProfileBodySchema }),
  authController.updateMe
);
router.post(
  "/forgot-password",
  validateRequest({ body: forgotPasswordBodySchema }),
  authController.forgotPassword
);
router.post(
  "/reset-password",
  validateRequest({ body: resetPasswordBodySchema }),
  authController.resetPassword
);

export default router;
