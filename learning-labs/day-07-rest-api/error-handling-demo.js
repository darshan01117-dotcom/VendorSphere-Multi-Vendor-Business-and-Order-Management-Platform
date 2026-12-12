// Topic 31: Error Handling – try/catch and Centralized Error Middleware
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");

export function createErrorHandlingApp() {
  const app = express();
  app.use(express.json());

  app.get("/api/risky", async (req, res, next) => {
    try {
      if (req.query.fail === "true") {
        const err = new Error("Simulated async failure caught by try/catch");
        err.statusCode = 400;
        throw err;
      }
      return res.status(200).json({ success: true, message: "Completed safely" });
    } catch (error) {
      return next(error);
    }
  });

  // Centralized 4-argument Express error handler
  app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || "Internal Server Error",
    });
  });

  return app;
}
