import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "../utils/ApiError.js";
import { stripMongoOperators } from "../utils/sanitize.js";

function formatZodIssues(issues, location) {
  return issues.map((issue) => ({
    location,
    field: issue.path.length > 0 ? issue.path.join(".") : location,
    message: issue.message,
  }));
}

/**
 * Validates and sanitizes req.body, req.query, and req.params using Zod schemas.
 */
export function validateRequest({ body = null, query = null, params = null } = {}) {
  return (req, res, next) => {
    const collectedErrors = [];
    req.validated = req.validated || {};

    const targets = [
      { key: "body", schema: body },
      { key: "query", schema: query },
      { key: "params", schema: params },
    ];

    for (const { key, schema } of targets) {
      if (!schema) continue;
      const sanitizedInput = stripMongoOperators(req[key] ?? {});
      const parsed = schema.safeParse(sanitizedInput);
      if (!parsed.success) {
        collectedErrors.push(...formatZodIssues(parsed.error.issues, key));
      } else {
        req[key] = parsed.data;
        req.validated[key] = parsed.data;
      }
    }

    if (collectedErrors.length > 0) {
      return next(
        new ApiError(HTTP_STATUS.BAD_REQUEST, "Validation failed", collectedErrors)
      );
    }

    return next();
  };
}
