// Topic 41: JWT – JSON Web Token Generation & Verification
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const jwt = require("jsonwebtoken");

export function runJwtDemo() {
  console.log("\n=== Topic 41: JWT Generation & Verification ===");
  const secret = "lab_demo_jwt_secret_key_not_for_production";

  const token = jwt.sign({ sub: "user_101", role: "member" }, secret, {
    expiresIn: "1h",
  });
  console.log("Signed JWT (Header.Payload.Signature):", token.slice(0, 42) + "...");

  const decoded = jwt.verify(token, secret);
  console.log("Verified payload:", { sub: decoded.sub, role: decoded.role });

  try {
    jwt.verify(token, "wrong_secret_key");
  } catch (err) {
    console.log("Tampered / wrong secret rejected:", err.name);
  }
}
