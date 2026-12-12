# Day 7 Learning Lab – REST API, CORS & Security (Topics 29–32)

Run all Day 7 examples cleanly on Windows PowerShell:
```powershell
npm run lab:day7
```

---

## Topic 29: REST API – Student Management CRUD API
- **Simple English:** A REST API exposes resources (like `/api/students`) over standard HTTP verbs (`GET`, `POST`, `PUT`, `DELETE`) returning predictable JSON status codes.
- **Thanglish:** REST API na data-va read, create, update, delete (CRUD) panna HTTP URLs & JSON format use panra backend design method.
- **Why it is needed:** Separates backend data logic from React UI, enabling browsers, mobile apps, or Postman/Supertest to talk cleanly over JSON.
- **How it works:** Routes map URLs + HTTP methods to CRUD operations on an isolated array (in this lab) or MongoDB (in VendorSphere Phase 5+).
- **Real-world example:** VendorSphere's `/api/v1/products` and `/api/v1/categories` REST endpoints (`server/src/routes/`).
- **Working code:** `student-crud-server.js` (completely isolated from VendorSphere DB).
  - Key lines: `res.status(201).json(...)` for creation; `404` when `students.find(...)` returns nothing.
- **Practical Task:** Add a query filter `?department=CSE` inside `GET /api/students`.
- **Viva Q&A:** *Q: What does CRUD stand for?* **A:** Create (`POST`), Read (`GET`), Update (`PUT`/`PATCH`), Delete (`DELETE`).
- **Teach a classmate:** "REST treats everything as a noun URL (`/api/students`), and HTTP methods tell the server whether to fetch, create, edit, or delete it."

---

## Topic 30: CORS – Frontend and Backend Communication
- **Simple English:** Cross-Origin Resource Sharing (CORS) is a browser security rule that controls whether frontend code on `http://localhost:5173` may read responses from backend `http://localhost:5000`.
- **Thanglish:** CORS na browser oda security rule. Different port/domain (`5173` React -> `5000` Express) ku request poga backend explicit-ah permission (`Access-Control-Allow-Origin`) kudukanum.
- **Why it is needed:** Stops untrusted third-party websites from silently making authenticated requests (with your cookies) to your API.
- **How it works:** Backend `cors` middleware checks incoming `Origin` against an allowlist and returns `Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials: true`. Never use `*` wildcard with `credentials: true`.
- **Real-world example:** `server/src/config/cors.js` + `client/src/services/api.js` (`withCredentials: true`).
- **Working code:** `cors-demo.js`
  - Key lines: `if (!origin || origin === allowedOrigin) return callback(null, true)` allows approved frontend and blocks `http://evil.example`.
- **Practical Task:** Change `allowedOrigin` in `cors-demo.js` and test requesting with a matching vs non-matching `Origin` header.
- **Viva Q&A:** *Q: Why can't we set `origin: "*"` when `credentials: true`?* **A:** Browsers forbid wildcard origins alongside cookies/credentials because any malicious site could read authenticated user responses.
- **Teach a classmate:** "CORS is like a security guard list at the backend door — only the React frontend address (`:5173`) is allowed to read responses."

---

## Topic 31: Error Handling (`try/catch` & Centralized Middleware)
- **Simple English:** Wrapping asynchronous handlers with `try/catch` (or `asyncHandler`) ensures unexpected errors go to a single 4-argument Express error middleware instead of crashing the Node process.
- **Thanglish:** Error handling na code-la error vandha server crash aagama, `try/catch` + oru common error middleware mooliyama clean JSON error message anupuradhu.
- **Why it is needed:** Unhandled async rejections can crash servers or leak sensitive stack traces to attackers.
- **How it works:** `catch (error) { next(error); }` skips normal routes and invokes `(err, req, res, next)` which formats `{ success: false, message, errors }`.
- **Real-world example:** `server/src/utils/asyncHandler.js`, `ApiError.js`, and `server/src/middleware/error.middleware.js`.
- **Working code:** `error-handling-demo.js`
  - Key lines: 4 parameters `(err, req, res, next)` identify an Express error-handling middleware.
- **Practical Task:** Trigger `?fail=true` and verify `400` JSON returns without crashing the server.
- **Viva Q&A:** *Q: Why must Express error middleware take 4 parameters `(err, req, res, next)`?* **A:** Express inspects function parameter count (`fn.length === 4`) to distinguish error handlers from normal middleware.
- **Teach a classmate:** "Instead of crashing the whole server when one route throws an error, `asyncHandler` catches it and hands it to one central error formatter."

---

## Topic 32: Input Validation and Sanitization
- **Simple English:** Validation checks that incoming inputs match required types, formats, and bounds (e.g. Zod); sanitization removes dangerous characters or operator keys (like `$ne`, `$gt`) before business logic runs.
- **Thanglish:** Validation na user anupura data correct format-la irukka (email, number, length) nu check panradhu; sanitization na dangerous keys (`$ne`, `$gt`) ah clean panni safety guarantee panradhu.
- **Why it is needed:** Never trust client payloads — attackers can bypass React forms using curl/Postman and send negative quantities, `role: "admin"`, or MongoDB `$` operator objects.
- **How it works:** `removeDollarKeys(req.body)` strips `$` / `.` keys, then `schema.safeParse(...)` rejects invalid or unexpected fields with `400 Bad Request`.
- **Real-world example:** `server/src/middleware/request-validation.middleware.js`, `server/src/utils/sanitize.js`, and `server/src/validators/*.validator.js`.
- **Working code:** `validation-sanitization.js`
  - Key lines: `.strict()` rejects extra unexpected fields like `role: "admin"`; `removeDollarKeys` removes `$ne` objects.
- **Practical Task:** Add a `.max(100)` constraint to `studentName` in `validation-sanitization.js`.
- **Viva Q&A:** *Q: If React already validates forms with Zod, why validate again on Express?* **A:** Frontend validation improves UX, but anyone can send raw HTTP requests directly to Express bypassing the browser.
- **Teach a classmate:** "React validation is polite guidance for real users; Express Zod validation + sanitization is the real lock on the server door."
