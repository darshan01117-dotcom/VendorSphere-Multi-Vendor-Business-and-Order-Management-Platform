# Day 6 Learning Lab – Node.js & Express.js (Topics 24–28)

Run all Day 6 examples cleanly on Windows PowerShell:
```powershell
npm run lab:day6
```

---

## Topic 24: What is Node.js?
- **Simple English:** Node.js is an open-source runtime built on Chrome's V8 JavaScript engine that lets JavaScript run outside the browser on a computer or server.
- **Thanglish:** Node.js na browser ku veliye (server/computer-la) JavaScript ah run panna udhavura runtime environment.
- **Why it is needed:** Enables building backend APIs, reading files, and connecting to databases using the same JavaScript language used in React.
- **How it works:** V8 compiles JS into machine code while `libuv` handles non-blocking I/O operations asynchronously.
- **Real-world example:** VendorSphere's backend runs on Node.js (`server/src/server.js`) listening on port `5000`.
- **Working code:** `hello-node.js`
  - Key lines: `import os from "node:os"` accesses OS metadata unavailable in browser JS; `process.version` prints the Node version.
- **Practical Task:** Modify `hello-node.js` to also print `os.cpus().length`.
- **Viva Q&A:** *Q: Can Node.js access `window` or `document`?* **A:** No, those are browser DOM APIs; Node provides `process`, `fs`, `http`, and `os`.
- **Teach a classmate:** "Before Node.js, JS only lived inside browser tabs. Node.js took Chrome's V8 engine and put it on the server so JS can handle HTTP APIs and databases."

---

## Topic 25: What is Express.js?
- **Simple English:** Express.js is a lightweight, unopinionated web framework for Node.js that simplifies building HTTP servers, routing, and middleware pipelines.
- **Thanglish:** Express.js na Node.js mela web server & REST APIs easy-ah build panna use panra minimal framework.
- **Why it is needed:** Node's raw `http.createServer` requires manual URL parsing, body streaming, and header handling; Express provides clean routing and middleware out of the box.
- **How it works:** `const app = express()` creates a request pipeline; `app.get("/path", handler)` matches incoming URLs and executes controller functions.
- **Real-world example:** `server/src/app.js` configures security headers, JSON parsing, `/api/v1/*` routes, and error handlers.
- **Working code:** `basic-server.js`
  - Key lines: `app.use(express.json())` parses JSON bodies; `res.status(200).json(...)` sends structured JSON responses.
- **Practical Task:** Add a `/status` GET endpoint in `basic-server.js` returning `{ ok: true }`.
- **Viva Q&A:** *Q: Why separate `app.js` and `server.js`?* **A:** Keeping `app.js` free of `.listen()` allows Supertest to test routes directly without opening live network ports.
- **Teach a classmate:** "Node.js gives us the engine, and Express gives us clean steering and routing for URLs, middleware, and JSON APIs."

---

## Topic 26: HTTP Methods – GET, POST, PUT, PATCH and DELETE
- **Simple English:** HTTP methods describe the action a client wants on a server resource: `GET` reads, `POST` creates, `PUT` replaces, `PATCH` partially updates, and `DELETE` removes.
- **Thanglish:** HTTP methods na server kitta enna action pannanum nu sollura verbs — `GET` data eduka, `POST` pudhusa create panna, `PUT`/`PATCH` update panna, `DELETE` remove panna.
- **Why it is needed:** Keeps REST endpoints predictable and self-explanatory across frontend Axios calls and backend routers.
- **How it works:** Express matches both HTTP verb and URL path (`router.get("/:id", ...)`, `router.post("/", ...)`).
- **Real-world example:** In VendorSphere, `GET /api/v1/products`, `POST /api/v1/products`, `PUT /api/v1/products/:id`, `PATCH /api/v1/cart/items/:id`, `DELETE /api/v1/cart/items/:id`.
- **Working code:** `http-methods-demo.js`
  - Key lines: `res.status(201).json(...)` for `POST` creation; `req.params.id` identifies which note to update/delete.
- **Practical Task:** Add a second note via `POST` and inspect the updated array via `GET`.
- **Viva Q&A:** *Q: Difference between `PUT` and `PATCH`?* **A:** `PUT` replaces the full resource representation, whereas `PATCH` applies a partial update (like cart quantity or order status).
- **Teach a classmate:** "The URL names the noun (`/products`), and the HTTP method names the verb (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`)."

---

## Topic 27: Request and Response Objects (`req` and `res`)
- **Simple English:** Every Express route handler receives `req` (data coming from the client: URL params, query strings, headers, JSON body) and `res` (tools to send status codes, cookies, and JSON back).
- **Thanglish:** `req` na client anupura ella details (`params`, `query`, `body`, `headers`); `res` na server thirumba anupura reply (`res.status()`, `res.json()`).
- **Why it is needed:** Controllers need a structured way to read user inputs and send consistent API status codes and JSON payloads.
- **How it works:** Express wraps Node's raw HTTP streams, attaching `req.params` (route segments like `:itemId`), `req.query` (`?currency=INR`), and `req.body` (parsed by `express.json()`).
- **Real-world example:** `server/src/controllers/product.controller.js` reads `req.query` for search/filters, `req.params.id` for product ID, and `req.body` for product creation.
- **Working code:** `req-res-demo.js`
  - Key lines: `req.params`, `req.query`, `req.body`, and `req.get("content-type")`.
- **Practical Task:** Send an extra query parameter `&sort=price` in `req-res-demo.js` and verify it appears in `req.query`.
- **Viva Q&A:** *Q: What happens if you forget `app.use(express.json())`?* **A:** `req.body` will be `undefined` for incoming JSON payloads.
- **Teach a classmate:** "`req` is the incoming envelope from the frontend; `res` is the return envelope you stamp with a status code and JSON."

---

## Topic 28: Middleware (Working Process & Flowchart)
- **Simple English:** Middleware functions run in sequence between receiving a request and sending a response, able to inspect/modify `req`/`res`, block unauthorized requests, or call `next()`.
- **Thanglish:** Middleware na request controller-ku poguradhuku munnadi nadula check panra function. Log pannalaam, validate pannalaam, thappu irundha stop pannalaam, illana `next()` call panni adutha step ku anuppalaam.
- **Why it is needed:** Separates cross-cutting concerns (CORS, Helmet, rate limiting, Zod validation, logging, error handling) from business logic.
- **Middleware Flowchart:**
  ```text
  HTTP Request -> [Helmet] -> [CORS] -> [Morgan Logger] -> [JSON Parser] -> [Rate Limiter] -> [Zod Validator]
                                                                                                   |
             +--- Error / Invalid? ---> next(ApiError) ---> [Error Middleware] ---> Error JSON <--+
             |
             +--- Valid? -------------> [Controller] -----> [Service] ----------> Success JSON
  ```
- **Real-world example:** `server/src/app.js` chains `helmet`, `corsMiddleware`, `requestLoggerMiddleware`, `apiRateLimiter`, `validateRequest`, `notFoundMiddleware`, and `errorMiddleware`.
- **Working code:** `custom-middleware.js`
  - Key lines: Calling `next()` passes control forward; returning `res.status(403).json(...)` ends the cycle early if the header check fails.
- **Practical Task:** Add a timing middleware in `custom-middleware.js` measuring request duration.
- **Viva Q&A:** *Q: What happens if a middleware neither sends a response nor calls `next()`?* **A:** The HTTP request hangs indefinitely until the client times out.
- **Teach a classmate:** "Middleware is like airport security checkpoints: every passenger passes through scanner, ID check, and boarding gate before reaching their seat (the controller)."
