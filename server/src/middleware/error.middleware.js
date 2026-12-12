import { ZodError } from "zod";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";

export function errorMiddleware(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err?.statusCode || err?.status || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let message = err?.message || "Internal Server Error";
  let errors = Array.isArray(err?.errors) ? err.errors : [];

  // Handle malformed JSON payloads sent to express.json()
  if (err instanceof SyntaxError && statusCode === 400 && "body" in err) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = "Invalid JSON payload in request body.";
    errors = [{ field: "body", message: "Malformed JSON syntax." }];
  }

  // Handle unexpected direct ZodErrors
  if (err instanceof ZodError) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "request",
      message: issue.message,
    }));
  }

  // Handle Mongoose Schema ValidationError
  if (err?.name === "ValidationError" && err?.errors) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = "Database validation failed";
    errors = Object.values(err.errors).map((validationErr) => ({
      field: validationErr.path || "document",
      message: validationErr.message,
    }));
  }

  // Handle Mongoose invalid ObjectId / CastError
  if (err?.name === "CastError") {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = `Invalid identifier format for "${err.path || "id"}".`;
    errors = [{ field: err.path || "id", message: "Invalid ObjectId value." }];
  }

  // Handle MongoDB duplicate key constraint error (code 11000)
  if (err?.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT;
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    const primaryField = duplicateFields[0] || "record";
    message = `Duplicate value for "${primaryField}". Record already exists.`;
    errors = duplicateFields.map((field) => ({
      field,
      message: `${field} must be unique.`,
    }));
  }

  if (statusCode >= 500 && env.NODE_ENV !== "test") {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  // Mask internal 500 error details in production
  if (env.NODE_ENV === "production" && statusCode >= 500) {
    message = "Internal Server Error";
    errors = [];
  }

  const responseBody = {
    success: false,
    message,
    errors,
  };
  if (err?.data !== undefined) {
    responseBody.data = err.data;
  }

  return res.status(statusCode).json(responseBody);
}
