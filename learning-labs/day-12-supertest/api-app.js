import express from "../../server/node_modules/express/index.js";

/**
 * Day 12 Learning Lab – Isolated Express API for Jest + Supertest
 */
export function createLabApp() {
  const app = express();
  app.use(express.json());

  const students = [];

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ ok: true, service: "day-12-lab" });
  });

  app.post("/api/students", (req, res) => {
    const { name, email } = req.body || {};
    if (!name || !email) {
      return res.status(400).json({ ok: false, message: "Name and email are required." });
    }
    const student = { id: students.length + 1, name, email };
    students.push(student);
    return res.status(201).json({ ok: true, student });
  });

  return app;
}
