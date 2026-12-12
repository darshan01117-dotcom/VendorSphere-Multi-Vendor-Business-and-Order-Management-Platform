// Topic 25: Basic Express.js Server
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");

export function createBasicExpressApp() {
  const app = express();
  app.use(express.json());

  app.get("/hello", (req, res) => {
    res.status(200).json({ success: true, message: "Hello from Express.js!" });
  });

  return app;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const app = createBasicExpressApp();
  const server = app.listen(0, "127.0.0.1", async () => {
    const port = server.address().port;
    const response = await fetch(`http://127.0.0.1:${port}/hello`);
    const body = await response.json();
    console.log("=== Topic 25: Express.js Basic Server ===");
    console.log("GET /hello ->", response.status, body);
    server.close();
  });
}
