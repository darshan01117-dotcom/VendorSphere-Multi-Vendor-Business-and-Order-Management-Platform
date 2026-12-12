// Topic 38: Authentication – Isolated Register & Login Flow (In-Memory Lab)
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

export async function runAuthFlowDemo() {
  console.log("\n=== Topic 38: Authentication Login Flow ===");
  const app = express();
  app.use(express.json());

  const users = [];
  const LAB_SECRET = "day09_lab_secret";

  app.post("/lab-auth/register", async (req, res) => {
    const { name, email, password } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    const created = { id: `u_${users.length + 1}`, name, email, passwordHash, role: "member" };
    users.push(created);
    res.status(201).json({ success: true, user: { id: created.id, email: created.email } });
  });

  app.post("/lab-auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user = users.find((u) => u.email === email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, LAB_SECRET, { expiresIn: "15m" });
    return res.status(200).json({ success: true, authenticatedUser: user.email, tokenIssued: Boolean(token) });
  });

  await new Promise((resolve) => {
    const server = app.listen(0, async () => {
      const base = `http://127.0.0.1:${server.address().port}`;
      const r1 = await fetch(`${base}/lab-auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Arjun", email: "arjun@lab.local", password: "Password123" }),
      });
      console.log("Register status:", r1.status, await r1.json());

      const rBad = await fetch(`${base}/lab-auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "arjun@lab.local", password: "WrongPassword" }),
      });
      console.log("Wrong password status:", rBad.status, await rBad.json());

      const rOk = await fetch(`${base}/lab-auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "arjun@lab.local", password: "Password123" }),
      });
      console.log("Valid login status:", rOk.status, await rOk.json());
      server.close(resolve);
    });
  });
}
