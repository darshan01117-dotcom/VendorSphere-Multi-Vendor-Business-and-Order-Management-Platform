// Topic 28: Custom Middleware & Execution Flow
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");

export function createMiddlewareApp() {
  const app = express();

  // Middleware 1: Attach request timestamp and log method + URL
  app.use((req, res, next) => {
    req.requestedAt = new Date().toISOString();
    console.log(`[Middleware 1] ${req.method} ${req.url} @ ${req.requestedAt}`);
    next(); // Pass control to the next middleware/handler
  });

  // Middleware 2: Route-level header guard example
  function requireDemoHeader(req, res, next) {
    if (req.get("x-lab-key") !== "valid-demo") {
      return res.status(403).json({ success: false, message: "Missing x-lab-key header" });
    }
    return next();
  }

  app.get("/protected", requireDemoHeader, (req, res) => {
    res.status(200).json({ success: true, requestedAt: req.requestedAt });
  });

  return app;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const app = createMiddlewareApp();
  const server = app.listen(0, "127.0.0.1", async () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    console.log("=== Topic 28: Middleware ===");
    const blocked = await fetch(`${base}/protected`);
    console.log("Without header:", blocked.status, await blocked.json());
    const allowed = await fetch(`${base}/protected`, {
      headers: { "x-lab-key": "valid-demo" },
    });
    console.log("With header:", allowed.status, await allowed.json());
    server.close();
  });
}
