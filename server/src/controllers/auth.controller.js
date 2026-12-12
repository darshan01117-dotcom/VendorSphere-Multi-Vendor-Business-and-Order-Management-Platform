import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as authService from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import {
  clearSessionCookies,
  generateCsrfToken,
  getCsrfCookieOptions,
  issueSessionCookies,
} from "../utils/jwt.js";
import { env } from "../config/env.js";

export const getCsrfToken = (req, res) => {
  const existing = req.cookies?.[env.CSRF_COOKIE_NAME];
  const csrfToken = existing || generateCsrfToken();

  if (!existing) {
    res.cookie(env.CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  }

  return sendSuccess(res, HTTP_STATUS.OK, "CSRF token ready", { csrfToken });
};

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  const csrfToken = issueSessionCookies(res, {
    userId: result.user._id,
    role: result.user.role,
  });

  return sendSuccess(res, HTTP_STATUS.CREATED, "Registered successfully", {
    ...result,
    csrfToken,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  const csrfToken = issueSessionCookies(res, {
    userId: result.user._id,
    role: result.user.role,
  });

  return sendSuccess(res, HTTP_STATUS.OK, "Logged in successfully", {
    ...result,
    csrfToken,
  });
});

export const logout = (req, res) => {
  clearSessionCookies(res);
  return sendSuccess(res, HTTP_STATUS.OK, "Logged out successfully", {
    loggedOut: true,
  });
};

export const getMe = asyncHandler(async (req, res) => {
  const result = await authService.getCurrentUser(req.user, req.vendorProfile);
  const existingCsrf = req.cookies?.[env.CSRF_COOKIE_NAME];
  let csrfToken = existingCsrf;
  if (!csrfToken) {
    csrfToken = generateCsrfToken();
    res.cookie(env.CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  }

  return sendSuccess(res, HTTP_STATUS.OK, "Current user fetched", {
    ...result,
    csrfToken,
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const result = await authService.updateCurrentUserProfile(req.user._id, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Profile updated successfully", result);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body);
  return sendSuccess(res, HTTP_STATUS.OK, result.message, {
    delivery: result.delivery,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    "Password has been reset successfully. You may now sign in.",
    result
  );
});
