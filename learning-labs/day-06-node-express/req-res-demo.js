// Topic 27: Request and Response Objects (req and res)
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");

export function createReqResApp() {
  const app = express();
  app.use(express.json());

  app.post("/inspect/:itemId", (req, res) => {
    return res.status(200).json({
      params: req.params,
      query: req.query,
      body: req.body,
      headersContentType: req.get("content-type"),
    });
  });

  return app;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const app = createReqResApp();
  const server = app.listen(0, "127.0.0.1", async () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    const res = await fetch(`${base}/inspect/p-101?currency=INR`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: 2 }),
    });
    console.log("=== Topic 27: req and res Inspection ===");
    console.log(await res.json());
    server.close();
  });
}
