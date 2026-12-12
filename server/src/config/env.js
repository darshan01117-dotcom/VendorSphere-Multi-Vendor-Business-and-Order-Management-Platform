import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRootDir = path.resolve(__dirname, "../..");

// Load server/.env if present without overwriting existing process.env values
dotenv.config({ path: path.join(serverRootDir, ".env") });

const mongoUriSchema = z
  .string()
  .trim()
  .refine(
    (val) => /^mongodb(\+srv)?:\/\/.+/.test(val),
    "MongoDB URI must start with 'mongodb://' or 'mongodb+srv://'"
  );

const envSchema = z
  .object({
    PORT: z.coerce
      .number({ invalid_type_error: "PORT must be a valid port number" })
      .int()
      .min(1, "PORT must be >= 1")
      .max(65535, "PORT must be <= 65535")
      .default(5000),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    CLIENT_URL: z
      .string()
      .trim()
      .min(1, "CLIENT_URL is required")
      .refine(
        (val) =>
          val
            .split(",")
            .every((origin) => /^https?:\/\/[^/\s]+$/.test(origin.trim())),
        "CLIENT_URL must contain valid http(s) origin(s) without trailing slashes"
      )
      .default("http://localhost:5173"),
    API_PREFIX: z
      .string()
      .trim()
      .startsWith("/", "API_PREFIX must start with '/'")
      .default("/api/v1"),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(15 * 60 * 1000),
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(100),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(20),
    MONGODB_URI: mongoUriSchema.default("mongodb://127.0.0.1:27017/vendorsphere"),
    MONGODB_TEST_URI: mongoUriSchema.default("mongodb://127.0.0.1:27017/vendorsphere_test"),
    JWT_SECRET: z
      .string()
      .trim()
      .min(16, "JWT_SECRET must be at least 16 characters.")
      .optional(),
    JWT_EXPIRES_IN: z.string().trim().min(2).default("7d"),
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
    PASSWORD_RESET_EXPIRES_MINUTES: z.coerce.number().int().min(5).max(120).default(15),
    COOKIE_NAME: z.string().trim().min(1).default("vendorsphere_token"),
    CSRF_COOKIE_NAME: z.string().trim().min(1).default("vendorsphere_csrf"),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
      if (!data.JWT_SECRET || data.JWT_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_SECRET"],
          message: "JWT_SECRET is required and must be >= 32 characters in production.",
        });
      }
    }
  });

export function parseEnv(rawEnv = process.env) {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => ` - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  const resolved = { ...result.data };
  if (!resolved.JWT_SECRET) {
    // Non-production fallback allows local tests/env bootstrapping; production fails above without JWT_SECRET
    resolved.JWT_SECRET =
      resolved.NODE_ENV === "test"
        ? "vendorsphere_isolated_test_jwt_secret_2026"
        : "vendorsphere_local_dev_jwt_secret_2026";
  }
  return resolved;
}

export const env = parseEnv(process.env);

export function getActiveMongoUri(config = env) {
  return config.NODE_ENV === "test" ? config.MONGODB_TEST_URI : config.MONGODB_URI;
}
