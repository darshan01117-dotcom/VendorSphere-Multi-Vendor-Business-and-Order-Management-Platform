import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { corsMiddleware } from "./config/cors.js";
import { csrfProtectionMiddleware } from "./middleware/csrf.middleware.js";
import { requestLoggerMiddleware } from "./middleware/request-logger.middleware.js";
import { apiRateLimiter, authRateLimiter } from "./middleware/rate-limit.middleware.js";
import { notFoundMiddleware } from "./middleware/not-found.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { createApiRouter } from "./routes/index.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const foundationsDir = path.resolve(__dirname, "../..", "client", "public", "foundations");
const publicImagesDir = path.resolve(__dirname, "../..", "client", "public", "images");

export function createApp({
  rateLimiter = apiRateLimiter,
  authLimiter = authRateLimiter,
} = {}) {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(corsMiddleware);
  app.use(requestLoggerMiddleware);
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));
  app.use(cookieParser());
  app.use(csrfProtectionMiddleware);

  app.use("/foundations", express.static(foundationsDir));
  app.use("/images", express.static(publicImagesDir));

  // Public product media uploads only; verification documents stay unmounted under /uploads/verification
  const productUploadsDir = decodeURIComponent(
    new URL("../uploads/products", import.meta.url).pathname
  ).replace(/^\/([A-Za-z]:)/, "$1");
  app.use(
    "/uploads/products",
    express.static(productUploadsDir, {
      setHeaders(res) {
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    })
  );

  app.get("/", (req, res) => {
    res.status(200).json({
      success: true,
      message: "VendorSphere API Server",
      data: {
        apiPrefix: env.API_PREFIX,
        healthEndpoint: `${env.API_PREFIX}/health`,
        foundationsPreview: "/foundations/index.html",
      },
    });
  });

  app.use(env.API_PREFIX, rateLimiter, createApiRouter({ authLimiter }));

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}

const app = createApp();
export default app;
