import morgan from "morgan";
import { env } from "../config/env.js";

export function createRequestLogger() {
  if (env.NODE_ENV === "test") {
    return (req, res, next) => next();
  }
  return morgan(env.NODE_ENV === "production" ? "combined" : "dev");
}

export const requestLoggerMiddleware = createRequestLogger();
