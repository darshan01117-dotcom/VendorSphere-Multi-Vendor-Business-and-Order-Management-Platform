// Topic 26: HTTP Methods – GET, POST, PUT, PATCH and DELETE
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");

export function createHttpMethodsApp() {
  const app = express();
  app.use(express.json());

  let notes = [{ id: 1, title: "Express Routing" }];

  app.get("/notes", (req, res) => res.status(200).json({ method: "GET", data: notes }));

  app.post("/notes", (req, res) => {
    const created = { id: notes.length + 1, title: req.body.title || "Untitled" };
    notes.push(created);
    return res.status(201).json({ method: "POST", data: created });
  });

  app.put("/notes/:id", (req, res) => {
    const id = Number(req.params.id);
    notes = notes.map((n) => (n.id === id ? { id, title: req.body.title } : n));
    return res.status(200).json({ method: "PUT", id, title: req.body.title });
  });

  app.patch("/notes/:id", (req, res) => {
    const id = Number(req.params.id);
    notes = notes.map((n) => (n.id === id ? { ...n, ...req.body } : n));
    return res.status(200).json({ method: "PATCH", id, updated: req.body });
  });

  app.delete("/notes/:id", (req, res) => {
    const id = Number(req.params.id);
    notes = notes.filter((n) => n.id !== id);
    return res.status(200).json({ method: "DELETE", deletedId: id });
  });

  return app;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const app = createHttpMethodsApp();
  const server = app.listen(0, "127.0.0.1", async () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    console.log("=== Topic 26: HTTP Methods ===");
    console.log("GET:", await (await fetch(`${base}/notes`)).json());
    console.log(
      "POST:",
      await (
        await fetch(`${base}/notes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "Middleware" }),
        })
      ).json()
    );
    console.log(
      "PUT:",
      await (
        await fetch(`${base}/notes/2`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "Updated Middleware" }),
        })
      ).json()
    );
    console.log(
      "PATCH:",
      await (
        await fetch(`${base}/notes/2`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "Patched Title" }),
        })
      ).json()
    );
    console.log(
      "DELETE:",
      await (await fetch(`${base}/notes/2`, { method: "DELETE" })).json()
    );
    server.close();
  });
}
