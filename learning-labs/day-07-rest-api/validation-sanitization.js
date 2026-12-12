// Topic 32: Input Validation (Zod) and Operator Sanitization
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");
const { z } = require("zod");

function removeDollarKeys(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!k.startsWith("$") && !k.includes(".")) {
      clean[k] = typeof v === "object" ? removeDollarKeys(v) : v;
    }
  }
  return clean;
}

const enrollmentSchema = z
  .object({
    studentName: z.string().trim().min(2),
    email: z.string().trim().email(),
    credits: z.number().int().min(1).max(30),
  })
  .strict();

export function createValidationApp() {
  const app = express();
  app.use(express.json());

  app.post("/api/enroll", (req, res) => {
    const sanitized = removeDollarKeys(req.body);
    const parsed = enrollmentSchema.safeParse(sanitized);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
      });
    }
    return res.status(201).json({ success: true, data: parsed.data });
  });

  return app;
}
