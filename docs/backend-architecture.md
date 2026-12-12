# VendorSphere – Backend Architecture (Phase 4)

## 1. Architectural Pattern
VendorSphere's Node.js backend (`server/`) uses **ES Modules** (`"type": "module"`) and follows a modular **MVC + Service Layer** architecture so Phase 5 MongoDB/Mongoose persistence and Phase 6 JWT authentication drop cleanly into `services/` and `middleware/` without rewriting routes or `app.js`.

```text
server/
  scripts/
    run-tests.js                # Cross-platform Windows PowerShell ESM runner for Jest
  src/
    config/
      env.js                    # dotenv + strict Zod environment parsing (fail-fast startup)
      cors.js                   # Origin whitelist built from CLIENT_URL + credentials: true
    constants/
      httpStatus.js             # Frozen HTTP status code constants (200..501)
    controllers/
      admin.controller.js       # Thin HTTP handlers forwarding validated req data to services
      auth.controller.js
      cart.controller.js
      category.controller.js
      health.controller.js
      order.controller.js
      product.controller.js
      vendor.controller.js
    middleware/
      error.middleware.js       # Centralized JSON error formatter & production 500 masking
      not-found.middleware.js   # Converts unmatched routes into 404 ApiError
      rate-limit.middleware.js  # General /api/v1 limiter + stricter /auth limiter
      request-logger.middleware.js # morgan logging ('dev' / 'combined', no-op in test)
      request-validation.middleware.js # Operator stripping + Zod body/query/params parser
    routes/
      index.routes.js           # Mounts all versioned /api/v1 resource routers
      health.routes.js
      auth.routes.js
      product.routes.js
      category.routes.js
      vendor.routes.js
      cart.routes.js
      order.routes.js
      admin.routes.js
    services/
      admin.service.js          # Phase 4 honest 501 placeholders (Phase 5/6+ targets)
      auth.service.js
      cart.service.js
      category.service.js
      health.service.js         # Active non-DB health status payload
      order.service.js
      product.service.js
      vendor.service.js
    tests/
      integration/
        app.foundation.test.js  # Supertest + Jest integration tests
    utils/
      ApiError.js               # Operational error class carrying statusCode & errors[]
      ApiResponse.js            # Consistent { success, message, data } envelope via sendSuccess()
      asyncHandler.js           # Promise wrapper forwarding rejected async handlers to next(err)
      sanitize.js               # Recursive stripMongoOperators() removing "$" prefixes and "." keys
    validators/
      auth.validator.js         # Zod .strict() schemas for auth payloads
      cart.validator.js         # Zod .strict() schemas for cart item operations
      category.validator.js     # Zod .strict() schemas for category creation/update
      order.validator.js        # Zod .strict() schemas for checkout & cancellation
      product.validator.js      # Zod .strict() schemas for queries, creation (paise), update
      vendor.validator.js       # Zod .strict() schemas for vendor application & profile updates
    app.js                      # Pure Express app factory (createApp) + configured default export
    server.js                   # HTTP server entrypoint & unhandledRejection safety shutdown
  .env.example
  jest.config.js
  package.json
```

---

## 2. Separation of `app.js` and `server.js`
- **`server/src/app.js`** builds and exports `createApp({ rateLimiter, authLimiter })` and the default configured `app`. Because `app.js` never calls `app.listen()`, Supertest (`server/src/tests/integration/app.foundation.test.js`) can test the real HTTP pipeline cleanly without port conflicts (`EADDRINUSE`) or custom limiter injection issues.
- **`server/src/server.js`** imports the default `app` and `env`, binds the port via `app.listen(env.PORT)`, logs the active URL, and attaches a `process.on("unhandledRejection")` handler to close the server cleanly before exiting.

---

## 3. Request & Middleware Execution Flowchart (Day 6 – Topic 28)

```mermaid
flowchart TD
    Req["Incoming HTTP Request"] --> Helmet["1. helmet (crossOriginResourcePolicy: cross-origin)"]
    Helmet --> Cors["2. corsMiddleware (CLIENT_URL whitelist + credentials: true)"]
    Cors -->|"Blocked origin"| Err["Centralized errorMiddleware"]
    Cors -->|"Allowed or non-browser"| Logger["3. requestLoggerMiddleware (morgan / silent in test)"]
    Logger --> Parsers["4. express.json (100kb) + urlencoded + cookieParser"]
    Parsers -->|"Malformed JSON"| Err
    Parsers --> Static{"5. Static or root route?"}
    Static -->|"/foundations or /images or /"| StaticRes["Static HTML / Product Images / API Info (200)"]
    Static -->|"/api/v1/*"| ApiLimiter["6. apiRateLimiter (express-rate-limit)"]
    ApiLimiter -->|"Limit exceeded"| Limit429["429 Too Many Requests JSON"]
    ApiLimiter --> Router{"7. Route Match in index.routes.js"}
    Router -->|"No match"| NotFound["notFoundMiddleware -> 404 ApiError"]
    NotFound --> Err
    Router -->|"Matched route (auth adds authRateLimiter)"| Sanitize["8. stripMongoOperators (req.body/query/params)"]
    Sanitize --> Zod["9. validateRequest (Zod .strict() schemas)"]
    Zod -->|"Validation failed"| Err400["400 Validation failed + errors[]"]
    Err400 --> Err
    Zod -->|"Valid input"| Controller["10. Controller wrapped with asyncHandler()"]
    Controller --> Service["11. Service Layer (health 200 OK or Phase 4 501 Not Implemented)"]
    Service -->|"Returns data"| Success["sendSuccess -> 200 JSON"]
    Service -->|"Throws ApiError / async error"| Err
    Err --> JsonOut["Standardized JSON Error Response"]
```

---

## 4. Layer Responsibilities
1. **Routes (`server/src/routes/`)**: Define REST resource paths, attach route-specific rate limiters (`authRateLimiter` on `/api/v1/auth`) and `validateRequest(...)` middleware, and delegate to controller functions.
2. **Controllers (`server/src/controllers/`)**: Extract validated `req.body`, `req.query`, and `req.params`, wrap async execution in `asyncHandler()`, call service functions, and send formatted JSON responses via `sendSuccess()`.
3. **Services (`server/src/services/`)**: Own domain logic and database interaction. In Phase 4, `health.service.js` returns live runtime health data (`status`, `environment`, `apiPrefix`, `uptimeSeconds`, `timestamp`, `database`), while resource services (`auth`, `product`, `category`, `vendor`, `cart`, `order`, `admin`) honestly throw `501 Not Implemented` `ApiError` instances so database CRUD and JWT auth are never faked.
4. **Validators (`server/src/validators/`)**: Declare strict Zod schemas (`.strict()`) that enforce field types, string bounds, positive quantities, integer paise pricing, and unknown-field rejection (blocking `role: "admin"` or `vendorId` tampering).

---

## 5. Planned Phase Integrations
- **Phase 5 (MongoDB & Mongoose):** Add `config/db.js`, 14 Mongoose models under `src/models/`, replace `501` catalog/category/storefront stubs with persisted queries, and activate real database status in `health.service.js`.
- **Phase 6 (Authentication & RBAC):** Add `bcrypt` hashing, JWT issuance in HttpOnly cookies, `auth.middleware.js` (`authenticate`, `authorizeRoles`), and ownership checks.
- **Phases 7–12:** Connect Admin vendor verification workflow, Vendor/Product CRUD, persistent Customer Cart/Wishlist/Addresses/Reviews, transactional Multi-Vendor Checkout (`Order` + `VendorOrder` + `Payment`), Socket.IO notifications, and analytics pipelines.
