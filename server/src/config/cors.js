import cors from "cors";
import { env } from "./env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "../utils/ApiError.js";

export function buildAllowedOrigins(clientUrl = env.CLIENT_URL) {
  return new Set(
    String(clientUrl)
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  );
}

export function createCorsMiddleware(clientUrl = env.CLIENT_URL) {
  const allowedOrigins = buildAllowedOrigins(clientUrl);

  return cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(
        new ApiError(HTTP_STATUS.FORBIDDEN, `CORS policy blocked origin: ${origin}`)
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "X-CSRF-Token"],
  });
}

export const corsMiddleware = createCorsMiddleware();
