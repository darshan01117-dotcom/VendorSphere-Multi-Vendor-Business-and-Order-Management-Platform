import { runAuthFlowDemo } from "./auth-flow.js";
import { runBcryptDemo } from "./bcrypt-demo.js";
import { runHttpOnlyCookieDemo } from "./http-only-cookie-demo.js";
import { runJwtDemo } from "./jwt-demo.js";
import { runNoSqlInjectionDemo } from "./nosql-injection-demo.js";
import { runRbacDemo } from "./rbac-admin-member.js";

async function main() {
  await runAuthFlowDemo();
  await runRbacDemo();
  await runBcryptDemo();
  runJwtDemo();
  await runHttpOnlyCookieDemo();
  runNoSqlInjectionDemo();
  console.log("\nDay 9 Authentication & Security Learning Lab completed cleanly.");
}

main().catch((err) => {
  console.error("Day 9 Lab Error:", err);
  process.exit(1);
});
