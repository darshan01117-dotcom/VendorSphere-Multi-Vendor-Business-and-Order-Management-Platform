// Topic 30: CORS – Frontend and Backend Communication
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");
const cors = require("cors");

export function createCorsDemoApp(allowedOrigin = "http://localhost:5173") {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origin === allowedOrigin) {
          return callback(null, true);
        }
        const err = new Error(`Origin ${origin} blocked by CORS`);
        err.statusCode = 403;
        return callback(err);
      },
      credentials: true,
    })
  );

  app.get("/api/ping", (req, res) => {
    res.status(200).json({ success: true, message: "CORS allowed this origin" });
  });

  app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  });

  return app;
}
