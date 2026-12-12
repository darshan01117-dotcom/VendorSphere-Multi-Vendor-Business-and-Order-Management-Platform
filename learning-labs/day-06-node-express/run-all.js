import { runHelloNodeDemo } from "./hello-node.js";
import { createBasicExpressApp } from "./basic-server.js";
import { createHttpMethodsApp } from "./http-methods-demo.js";
import { createReqResApp } from "./req-res-demo.js";
import { createMiddlewareApp } from "./custom-middleware.js";

function runExpressDemo(label, appFactory, runner) {
  return new Promise((resolve, reject) => {
    const app = appFactory();
    const server = app.listen(0, "127.0.0.1", async () => {
      try {
        console.log(`\n=== ${label} ===`);
        await runner(`http://127.0.0.1:${server.address().port}`);
        server.close(resolve);
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
}

runHelloNodeDemo();

await runExpressDemo("Topic 25: Basic Express Server", createBasicExpressApp, async (base) => {
  const r = await fetch(`${base}/hello`);
  console.log("GET /hello ->", r.status, await r.json());
});

await runExpressDemo("Topic 26: HTTP Methods", createHttpMethodsApp, async (base) => {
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
    "PATCH:",
    await (
      await fetch(`${base}/notes/2`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Updated Note" }),
      })
    ).json()
  );
  console.log("DELETE:", await (await fetch(`${base}/notes/2`, { method: "DELETE" })).json());
});

await runExpressDemo("Topic 27: req & res", createReqResApp, async (base) => {
  const r = await fetch(`${base}/inspect/p-101?currency=INR`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity: 2 }),
  });
  console.log("POST /inspect/p-101 ->", r.status, await r.json());
});

await runExpressDemo("Topic 28: Custom Middleware", createMiddlewareApp, async (base) => {
  const r1 = await fetch(`${base}/protected`);
  console.log("Blocked:", r1.status, await r1.json());
  const r2 = await fetch(`${base}/protected`, { headers: { "x-lab-key": "valid-demo" } });
  console.log("Allowed:", r2.status, await r2.json());
});
