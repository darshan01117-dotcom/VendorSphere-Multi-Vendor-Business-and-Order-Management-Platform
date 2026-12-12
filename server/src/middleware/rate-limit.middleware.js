import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";

export function createRateLimiter({
  windowMs = env.RATE_LIMIT_WINDOW_MS,
  max = env.RATE_LIMIT_MAX,
  message = "Too many requests from this IP. Please try again later.",
} = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(req, res) {
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        message,
        errors: [],
      });
    },
  });
}

export const apiRateLimiter = createRateLimiter();

export const authRateLimiter = createRateLimiter({
  max: env.AUTH_RATE_LIMIT_MAX,
  message: "Too many authentication attempts. Please wait and try again.",
});

export const uploadRateLimiter = createRateLimiter({
  max: 40,
  message: "Too many file upload requests. Please slow down and try again shortly.",
});
