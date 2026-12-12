// Topic 40: bcrypt – Password Hashing & Salted Verification
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const bcrypt = require("bcrypt");

export async function runBcryptDemo() {
  console.log("=== Topic 40: bcrypt Password Hashing ===");
  const plainPassword = "StudentSecure@2026";
  const saltRounds = 10;

  const hash1 = await bcrypt.hash(plainPassword, saltRounds);
  const hash2 = await bcrypt.hash(plainPassword, saltRounds);

  console.log("Plain password never saved:", plainPassword);
  console.log("Hash 1 (unique salt):", hash1);
  console.log("Hash 2 (unique salt):", hash2);
  console.log("Different hashes for same password?", hash1 !== hash2);
  console.log("Compare correct password:", await bcrypt.compare(plainPassword, hash1));
  console.log("Compare wrong password:", await bcrypt.compare("WrongPass123", hash1));
}
