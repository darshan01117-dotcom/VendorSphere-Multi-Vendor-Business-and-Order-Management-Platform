import { createStudentCrudApp } from "./student-crud-server.js";
import { createCorsDemoApp } from "./cors-demo.js";
import { createErrorHandlingApp } from "./error-handling-demo.js";
import { createValidationApp } from "./validation-sanitization.js";

function withServer(label, app, fn) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, "127.0.0.1", async () => {
      try {
        console.log(`\n=== ${label} ===`);
        await fn(`http://127.0.0.1:${server.address().port}`);
        server.close(resolve);
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
}

await withServer("Topic 29: Student CRUD REST API", createStudentCrudApp(), async (base) => {
  console.log("GET all:", await (await fetch(`${base}/api/students`)).json());
  const postRes = await fetch(`${base}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Meera", department: "CSE", year: 4 }),
  });
  console.log("POST:", postRes.status, await postRes.json());
  console.log(
    "PUT /3:",
    await (
      await fetch(`${base}/api/students/3`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: 4, department: "AI&DS" }),
      })
    ).json()
  );
  console.log("DELETE /3:", await (await fetch(`${base}/api/students/3`, { method: "DELETE" })).json());
});

await withServer("Topic 30: CORS Middleware", createCorsDemoApp(), async (base) => {
  const ok = await fetch(`${base}/api/ping`, {
    headers: { Origin: "http://localhost:5173" },
  });
  console.log(
    "Allowed Origin 5173:",
    ok.status,
    "ACAO=",
    ok.headers.get("access-control-allow-origin")
  );
  const bad = await fetch(`${base}/api/ping`, {
    headers: { Origin: "http://evil.example" },
  });
  console.log("Blocked Origin:", bad.status, await bad.json());
});

await withServer("Topic 31: try/catch & Centralized Error Handler", createErrorHandlingApp(), async (base) => {
  const ok = await fetch(`${base}/api/risky`);
  console.log("Valid request:", ok.status, await ok.json());
  const fail = await fetch(`${base}/api/risky?fail=true`);
  console.log("Handled error:", fail.status, await fail.json());
});

await withServer("Topic 32: Validation & Input Sanitization", createValidationApp(), async (base) => {
  const invalid = await fetch(`${base}/api/enroll`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ studentName: "A", email: { $ne: "" }, credits: 0 }),
  });
  console.log("Invalid/Injected rejected:", invalid.status, await invalid.json());
  const valid = await fetch(`${base}/api/enroll`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ studentName: "Karthik", email: "karthik@example.com", credits: 4 }),
  });
  console.log("Valid accepted:", valid.status, await valid.json());
});
