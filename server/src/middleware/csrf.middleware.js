import crypto from "node:crypto";
import { buildAllowedOrigins } from "../config/cors.js";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "../utils/ApiError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function extractOrigin(urlValue) {
  try {
    return new URL(urlValue).origin;
  } catch {
    return null;
  }
}

function timingSafeMatch(a = "", b = "") {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Defense-in-depth CSRF protection for HttpOnly cookie authentication:
 * 1. Verifies Origin/Referer on browser state-changing requests matches allowed origins.
 * 2. When an authenticated session cookie is present on a mutating request, requires
 *    matching double-submit X-CSRF-Token header === CSRF cookie.
 */
export function csrfProtectionMiddleware(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const allowedOrigins = buildAllowedOrigins(env.CLIENT_URL);
  const requestOrigin = req.get("origin");
  const requestReferer = req.get("referer");

  if (requestOrigin && !allowedOrigins.has(requestOrigin)) {
    return next(
      new ApiError(HTTP_STATUS.FORBIDDEN, "CSRF protection blocked untrusted request origin.")
    );
  }

  if (!requestOrigin && requestReferer) {
    const refererOrigin = extractOrigin(requestReferer);
    if (!refererOrigin || !allowedOrigins.has(refererOrigin)) {
      return next(
        new ApiError(HTTP_STATUS.FORBIDDEN, "CSRF protection blocked untrusted referer.")
      );
    }
  }

  const hasSessionCookie = Boolean(req.cookies?.[env.COOKIE_NAME]);
  if (!hasSessionCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[env.CSRF_COOKIE_NAME];
  const headerToken = req.get("x-csrf-token");

  if (!cookieToken || !headerToken || !timingSafeMatch(cookieToken, headerToken)) {
    return next(
      new ApiError(HTTP_STATUS.FORBIDDEN, "CSRF token missing or invalid.")
    );
  }

  return next();
}
