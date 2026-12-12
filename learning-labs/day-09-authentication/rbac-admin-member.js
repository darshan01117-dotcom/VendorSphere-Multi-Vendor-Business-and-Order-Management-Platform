// Topic 39: Authorization & RBAC – Admin vs Member Access Control
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");

function mockAuthenticate(req, res, next) {
  const role = req.get("x-lab-role");
  if (!role) return res.status(401).json({ success: false, message: "Unauthenticated (401)" });
  req.user = { id: "u1", role };
  return next();
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden (403): "${req.user.role}" cannot access ${roles.join("/")}-only route`,
      });
    }
    return next();
  };
}

export async function runRbacDemo() {
  console.log("\n=== Topic 39: Authorization & RBAC (Admin vs Member) ===");
  const app = express();

  app.get("/lab/member-area", mockAuthenticate, authorizeRoles("member", "admin"), (req, res) => {
    res.status(200).json({ success: true, message: `Welcome ${req.user.role} to Member area` });
  });

  app.get("/lab/admin-only", mockAuthenticate, authorizeRoles("admin"), (req, res) => {
    res.status(200).json({ success: true, message: "Admin audit dashboard granted" });
  });

  await new Promise((resolve) => {
    const server = app.listen(0, async () => {
      const base = `http://127.0.0.1:${server.address().port}`;
      const unauth = await fetch(`${base}/lab/admin-only`);
      console.log("No user ->", unauth.status, await unauth.json());

      const memberBlocked = await fetch(`${base}/lab/admin-only`, {
        headers: { "x-lab-role": "member" },
      });
      console.log("Member hitting admin route ->", memberBlocked.status, await memberBlocked.json());

      const adminOk = await fetch(`${base}/lab/admin-only`, {
        headers: { "x-lab-role": "admin" },
      });
      console.log("Admin hitting admin route ->", adminOk.status, await adminOk.json());
      server.close(resolve);
    });
  });
}
