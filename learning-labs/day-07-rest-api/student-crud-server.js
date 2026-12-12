// Topic 29: REST API – Isolated Student Management CRUD API (In-Memory Lab)
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");

export function createStudentCrudApp() {
  const app = express();
  app.use(express.json());

  let nextId = 3;
  const students = [
    { id: 1, name: "Arjun", department: "CSE", year: 3 },
    { id: 2, name: "Divya", department: "IT", year: 2 },
  ];

  // READ ALL
  app.get("/api/students", (req, res) => {
    res.status(200).json({ success: true, data: students });
  });

  // READ ONE
  app.get("/api/students/:id", (req, res) => {
    const student = students.find((s) => s.id === Number(req.params.id));
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    return res.status(200).json({ success: true, data: student });
  });

  // CREATE
  app.post("/api/students", (req, res) => {
    const { name, department, year } = req.body;
    if (!name || !department) {
      return res.status(400).json({ success: false, message: "name and department are required" });
    }
    const created = { id: nextId++, name, department, year: Number(year) || 1 };
    students.push(created);
    return res.status(201).json({ success: true, data: created });
  });

  // UPDATE
  app.put("/api/students/:id", (req, res) => {
    const idx = students.findIndex((s) => s.id === Number(req.params.id));
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    students[idx] = { ...students[idx], ...req.body, id: students[idx].id };
    return res.status(200).json({ success: true, data: students[idx] });
  });

  // DELETE
  app.delete("/api/students/:id", (req, res) => {
    const idx = students.findIndex((s) => s.id === Number(req.params.id));
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    const [removed] = students.splice(idx, 1);
    return res.status(200).json({ success: true, data: removed });
  });

  return app;
}
