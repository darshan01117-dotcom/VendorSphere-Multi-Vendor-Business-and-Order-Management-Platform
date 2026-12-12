// Topic 43: NoSQL Injection Prevention & Protected Routes
import { createRequire } from "node:module";
import { stripMongoOperators } from "../../server/src/utils/sanitize.js";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const { z } = require("zod");

export function runNoSqlInjectionDemo() {
  console.log("\n=== Topic 43: NoSQL Injection & Protected Routes ===");

  const attackerPayload = {
    email: { $ne: "" },
    password: { $gt: "" },
    role: "admin",
  };

  const sanitized = stripMongoOperators(attackerPayload);
  console.log("Malicious payload:", JSON.stringify(attackerPayload));
  console.log("After stripMongoOperators():", JSON.stringify(sanitized));

  const loginSchema = z
    .object({
      email: z.string().email(),
      password: z.string().min(8),
    })
    .strict();

  const parsed = loginSchema.safeParse(sanitized);
  console.log("Zod strict validation passed?", parsed.success);
  if (!parsed.success) {
    console.log(
      "Blocked fields:",
      parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    );
  }
}
