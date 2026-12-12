# VendorSphere – Complete 59-Topic Syllabus Mapping (12-Day Revision Plan)

**Project:** VendorSphere – Multi-Vendor Business and Order Management Platform  
**Status:** Initial Phase 0 Mapping (Code excerpts & line-by-line verified walkthroughs will be linked as each phase and lab is built.)

> **Policy:** All 59 topics from the 12-Day Full Stack Development Revision Syllabus are preserved verbatim without skipping, combining, or renaming. Marketplace production code (`client/` & `server/`) stays separate from classroom-exact isolated exercises (`learning-labs/`).

---

## Summary Index by Day

| Day | Theme | Topic Numbers | Target Lab Folder | Target VendorSphere Phases |
|---|---|---|---|---|
| Day 1 | HTML, CSS, DOM & Event Listeners | 1–5 | `learning-labs/day-01-html-css-dom/` | Phase 1, Phase 2 |
| Day 2 | JavaScript Fundamentals | 6–8 | `learning-labs/day-02-javascript/` | Phase 1, Phase 3, Phase 9 |
| Day 3 | Advanced JavaScript | 9–13 | `learning-labs/day-03-advanced-javascript/` | Phase 1, Phase 3, Phase 10 |
| Day 4 | React Fundamentals | 14–18 | `learning-labs/day-04-react-fundamentals/` | Phase 2, Phase 3 |
| Day 5 | React Advanced Concepts | 19–23 | `learning-labs/day-05-react-advanced/` | Phase 3, Phase 6, Phase 9 |
| Day 6 | Node.js & Express Fundamentals | 24–28 | `learning-labs/day-06-node-express/` | Phase 1, Phase 4 |
| Day 7 | REST API, CORS & Backend Security | 29–32 | `learning-labs/day-07-rest-api/` | Phase 4, Phase 8 |
| Day 8 | MongoDB & Mongoose | 33–37 | `learning-labs/day-08-mongodb/` | Phase 5 |
| Day 9 | Authentication & Security | 38–43 | `learning-labs/day-09-authentication/` | Phase 6 |
| Day 10 | WebSockets, Socket.IO & GitHub | 44–49 | `learning-labs/day-10-socketio-github/` | Phase 11, Phase 14 |
| Day 11 | Google Lighthouse & Jest Fundamentals | 50–55 | `learning-labs/day-11-lighthouse-jest/` | Phase 13, Phase 15 |
| Day 12 | Integration Testing & Supertest | 56–59 | `learning-labs/day-12-supertest/` | Phase 13 |

---

## Detailed Topic-by-Topic Mapping (Topics 1–59)

### DAY 1 – HTML, CSS, DOM & Event Listeners (Topics 1–5)
**Day 1 Deliverable:** Working webpage with HTML, CSS and JavaScript.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 1 | HTML – Structure of a webpage | `client/index.html`, semantic marketplace foundation (`header`, `nav`, `main`, `section`, `footer`) | `learning-labs/day-01-html-css-dom/index.html` | Create a basic HTML webpage + initial VendorSphere structure |
| 2 | CSS – Styling HTML elements | `client/src/index.css`, `client/src/styles/` (colors, fonts, padding, margins, Flexbox/Grid, hover) | `learning-labs/day-01-html-css-dom/styles.css` | Apply CSS styling to webpage & marketplace cards |
| 3 | Difference between HTML, CSS and JavaScript | Separation of HTML structure, CSS presentation, and JS behavior across foundation page | `learning-labs/day-01-html-css-dom/README.md` | Demonstrate structure vs styling vs interactivity cleanly |
| 4 | DOM – Accessing and modifying HTML elements | Vanilla JS marketplace foundation updating product count, cart total & headings via DOM | `learning-labs/day-01-html-css-dom/script.js` | Use JavaScript (`querySelector`, `textContent`, `innerHTML`) to change webpage content |
| 5 | Event Listeners – Button click events using JavaScript | Foundation "Add to Cart" & category filter button click listeners | `learning-labs/day-01-html-css-dom/script.js` | Create a button and implement a click event with `addEventListener` |

---

### DAY 2 – JAVASCRIPT FUNDAMENTALS (Topics 6–8)
**Day 2 Deliverable:** Student Management JavaScript program.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 6 | Variables – var, let and const | `client/src/utils/money.js`, `server/src/constants/*.js` (`const` config, `let` totals, documented `var` scope contrast) | `learning-labs/day-02-javascript/variables.js` | Create and compare variables using `var`, `let`, and `const` |
| 7 | Functions and Arrays – Store and process student names | Product/cart subtotal functions & product item arrays in foundation & `client/src/utils/` | `learning-labs/day-02-javascript/student-manager.js` | Write a function to display student details and store five student names in an array |
| 8 | Array Methods – map(), filter() and find() | Product grid rendering (`map`), category/price filtering (`filter`), cart/product lookup (`find`) | `learning-labs/day-02-javascript/array-methods.js` | Practise `map()`, `filter()`, and `find()` on both students and marketplace products |

---

### DAY 3 – ADVANCED JAVASCRIPT (Topics 9–13)
**Day 3 Deliverable:** JavaScript asynchronous programming practice.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 9 | Objects, JSON, Spread Operator and Rest Operator | Product/order objects, JSON API serialization, immutable state updates (`...prev`), helper rest params | `learning-labs/day-03-advanced-javascript/objects-json-spread-rest.js` | Create JS object, `JSON.stringify`/`JSON.parse`, practise spread & rest operators |
| 10 | Synchronous and Asynchronous JavaScript | Blocking UI math vs asynchronous `fetch`/Axios & database I/O | `learning-labs/day-03-advanced-javascript/sync-vs-async.js` | Observe synchronous execution order vs async callbacks/timers |
| 11 | Promises – Three states | Axios/Mongoose promises (`Pending`, `Fulfilled`, `Rejected`) | `learning-labs/day-03-advanced-javascript/promises.js` | Create a Promise demonstrating Pending, Fulfilled, and Rejected states |
| 12 | Async/Await | All Express service methods (`server/src/services/`) and React API calls (`client/src/services/`) | `learning-labs/day-03-advanced-javascript/async-await.js` | Use `async`/`await` cleanly for sequential and concurrent tasks |
| 13 | Try/Catch and Callback Functions | Express middleware/services `try/catch` error handling + array/event callbacks | `learning-labs/day-03-advanced-javascript/try-catch-callbacks.js` | Combine `async/await` with `try/catch` and write a callback function |

---

### DAY 4 – REACT FUNDAMENTALS (Topics 14–18)
**Day 4 Deliverable:** React Counter Application with reusable components.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 14 | React – Introduction and advantages | `client/package.json`, `client/src/main.jsx` (Virtual DOM, reusable SPA UI) | `learning-labs/day-04-react-fundamentals/BasicReactLab.jsx` | Initialize React + Vite project and explain SPA advantages |
| 15 | Components and JSX | `client/src/components/layout/Navbar.jsx`, `Footer.jsx`, `ProductCard.jsx` | `learning-labs/day-04-react-fundamentals/ReusableComponentLab.jsx` | Build reusable functional components returning JSX |
| 16 | Props – Parent-to-child communication | `ProductGrid.jsx` passing `product` props to `ProductCard.jsx` | `learning-labs/day-04-react-fundamentals/PropsDemo.jsx` | Pass product/student data cleanly from parent to child components |
| 17 | Props vs State | Read-only props (`ProductCard`) vs mutable local state (`ProductDetails.jsx` quantity) | `learning-labs/day-04-react-fundamentals/PropsVsStateDemo.jsx` | Compare immutable parent props with internal component state |
| 18 | useState – Counter application | Quantity stepper (`+` / `-`), filter toggles, controlled modal states | `learning-labs/day-04-react-fundamentals/CounterLab.jsx` | Build the isolated Counter application using `useState` |

---

### DAY 5 – REACT ADVANCED CONCEPTS (Topics 19–23)
**Day 5 Deliverable:** React Multi-Page Registration Application.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 19 | useEffect – Purpose and dependencies | `client/src/hooks/useDebounce.js`, `useAsyncOperation.js`, `AuthContext.jsx`, `ProductDetails.jsx` | `learning-labs/day-05-react-advanced/EffectLab.jsx` | Fetch API data using `useEffect` with cleanup |
| 20 | Dependency Array – Empty array vs no dependency array | Mount listeners (`[]` in `AuthContext.jsx`), reactive dependencies (`[debouncedSearch, category]` in `Products.jsx`), vs omitted array | `learning-labs/day-05-react-advanced/DependencyArrayLab.jsx` | Practise all three dependency array behaviours (`[]`, `[dep]`, omitted) |
| 21 | useContext – Context API | `client/src/context/AuthContext.jsx`, `CartContext.jsx`, `ToastContext.jsx` | `learning-labs/day-05-react-advanced/ThemeContextLab.jsx` | Build an isolated theme toggle with `useContext` + marketplace shared contexts |
| 22 | React Router – Navigation without full page reload | `client/src/App.jsx`, `client/src/routes/AppRoutes.jsx` (`BrowserRouter`, `Routes`, `Route`, `Link`) | `learning-labs/day-05-react-advanced/RouterLab.jsx` | Create Home and About navigation without full page reloads |
| 23 | Forms and Validation – React Hook Form and Zod | `client/src/pages/auth/Register.jsx`, `Login.jsx`, `vendor/VendorProducts.jsx`, `customer/CustomerProfile.jsx`, `client/src/schemas/` | `learning-labs/day-05-react-advanced/RegistrationFormLab.jsx` | Validate email & password using React Hook Form + Zod |

---

### DAY 6 – NODE.JS & EXPRESS FUNDAMENTALS (Topics 24–28)
**Day 6 Deliverable:** Basic Express Backend Server.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 24 | Node.js – JavaScript outside the browser | `server/package.json` (`"type": "module"`), `server/src/server.js`, `server/src/config/env.js` | `learning-labs/day-06-node-express/hello-node.js` | Create a Node.js ES module project and run via PowerShell (`npm run server`) |
| 25 | Express.js – Backend framework | `server/src/app.js` (`createApp`, JSON/cookie middleware, `/api/v1` router mount via `index.routes.js`) | `learning-labs/day-06-node-express/basic-server.js` | Install Express and launch a modular server application |
| 26 | HTTP Methods – GET, POST, PUT and DELETE | `server/src/routes/*.routes.js` (`health`, `auth`, `product`, `category`, `vendor`, `cart`, `order`, `vendorOrder`, `payment`, `admin`) | `learning-labs/day-06-node-express/http-methods-demo.js` | Implement REST endpoints using GET, POST, PUT, PATCH, and DELETE |
| 27 | Request and Response – req and res | `server/src/controllers/*.controller.js`, `server/src/utils/ApiResponse.js` (`sendSuccess`) | `learning-labs/day-06-node-express/req-res-demo.js` | Read `req.params`, `req.query`, `req.body` and send consistent JSON responses |
| 28 | Middleware – Working process and flowchart | `server/src/middleware/` (`request-logger`, `rate-limit`, `request-validation`, `not-found`, `error`) + `docs/backend-architecture.md` | `learning-labs/day-06-node-express/custom-middleware.js` | Create custom logger/validation/error middleware and document execution flow |

---

### DAY 7 – REST API, CORS & BACKEND SECURITY (Topics 29–32)
**Day 7 Deliverable:** Working Student Management REST API.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 29 | REST API – Student Management CRUD API | VendorSphere REST API routes (`/api/v1/health`, `/auth`, `/products`, `/categories`, `/vendors`, `/cart`, `/wishlist`, `/addresses`, `/reviews`, `/orders`, `/vendor-orders`, `/payments`, `/notifications`, `/admin/orders` live DB endpoints; `/admin/analytics` reserved `501`) | `learning-labs/day-07-rest-api/student-crud-server.js` | Build the isolated in-memory Student Management CRUD REST API |
| 30 | CORS – Frontend and backend communication | `server/src/config/cors.js`, `client/src/services/api.js` (Axios connecting `:5173` -> `:5000` with `withCredentials: true`) | `learning-labs/day-07-rest-api/cors-demo.js` | Configure CORS origin whitelist + credentials and test Axios -> Express |
| 31 | Error Handling – try/catch | `server/src/utils/asyncHandler.js`, `server/src/utils/ApiError.js`, `server/src/middleware/error.middleware.js` | `learning-labs/day-07-rest-api/error-handling-demo.js` | Catch sync/async errors cleanly via centralized Express error middleware |
| 32 | Input Validation and Sanitization | `server/src/validators/*.validator.js` (Zod `.strict()`), `server/src/middleware/request-validation.middleware.js`, `server/src/utils/sanitize.js` (`stripMongoOperators`) | `learning-labs/day-07-rest-api/validation-sanitization.js` | Validate payloads with Zod and strip `$`/dot-notation operator keys |

---

### DAY 8 – MONGODB & MONGOOSE (Topics 33–37)
**Day 8 Deliverable:** MongoDB Student Management Backend.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 33 | SQL vs NoSQL | `docs/database-design.md`, `docs/database-relationships.md`, embedded snapshots vs `ObjectId` refs across 14 models | `learning-labs/day-08-mongodb/sql-vs-nosql.md` | Document schema flexibility, snapshots, and `ObjectId` relationships |
| 34 | MongoDB – Collections and Documents | `vendorsphere` local/Atlas collections (`users`, `vendorprofiles`, `categories`, `products`, `orders`, `vendororders`, etc.) | `learning-labs/day-08-mongodb/student-mongo-lab.js` | Inspect isolated `lab_students` collection & BSON/JSON documents |
| 35 | Mongoose – Introduction and purpose | `server/src/config/db.js` (`connectDatabase`, `disconnectDatabase`, `getDatabaseStatus`, `checkTransactionSupport`) | `learning-labs/day-08-mongodb/connect-db.js` | Connect Mongoose cleanly to Windows MongoDB (`127.0.0.1:27017`) |
| 36 | Schema and Model | All 14 schemas/models in `server/src/models/*.model.js` exported via `server/src/models/index.js` | `learning-labs/day-08-mongodb/student.model.js` | Create isolated `LabStudent` schema and model (`lab_students`) |
| 37 | CRUD Operations | `server/src/services/category.service.js`, `product.service.js`, `vendor.service.js`, `cart.service.js`, `order.service.js`, `vendorOrder.service.js`, `payment.service.js`, `server/src/seeds/seed.js` | `learning-labs/day-08-mongodb/student-crud.js` | Insert, query/filter/sort, update (`returnDocument: "after"`), and delete Student records |

---

### DAY 9 – AUTHENTICATION & SECURITY (Topics 38–43)
**Day 9 Deliverable:** Secure Authentication and Authorization System.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 38 | Authentication – User login process | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `forgot-password`, `reset-password` | `learning-labs/day-09-authentication/auth-flow.js` | Build registration and login flow returning verified identity |
| 39 | Authorization and RBAC – Admin vs Member | `authorizeRoles("admin", "vendor", "customer")`, `requireApprovedVendor`, product/order ownership checks | `learning-labs/day-09-authentication/rbac-admin-member.js` | Demonstrate Admin vs Member role restriction lab + 3-role RBAC |
| 40 | bcrypt – Password hashing | `server/src/services/auth.service.js` (`bcrypt.hash` & `bcrypt.compare`, `select: false`) | `learning-labs/day-09-authentication/bcrypt-demo.js` | Hash passwords with salt rounds and verify login comparisons |
| 41 | JWT – Token generation and verification | `server/src/utils/jwt.js` (`signAuthToken`, `verifyAuthToken`) | `learning-labs/day-09-authentication/jwt-demo.js` | Sign and verify JWT payload cleanly |
| 42 | Cookies and HttpOnly Cookies | `vendorsphere_token` (`httpOnly: true`, `sameSite: "lax"`, `secure` in prod) + `csrf.middleware.js` (`X-CSRF-Token`) | `learning-labs/day-09-authentication/http-only-cookie-demo.js` | Issue HttpOnly auth cookies (never storing tokens in `localStorage`) |
| 43 | NoSQL Injection and Protected Routes | `stripMongoOperators`, `.strict()` Zod schemas, `authenticate`, React `ProtectedRoute` & `RoleBasedRoute` | `learning-labs/day-09-authentication/nosql-injection-demo.js` | Protect routes and block malicious `{ "$ne": "" }` login payloads |

---

### DAY 10 – WEBSOCKETS, SOCKET.IO & GITHUB (Topics 44–49)
**Day 10 Deliverable:** Real-time Chat Application published on GitHub.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 44 | WebSockets – HTTP vs WebSockets | Persistent bidirectional WebSocket upgrade vs request/response REST | `learning-labs/day-10-socketio-github/http-vs-ws.md` | Compare REST polling vs WebSocket push architecture |
| 45 | Socket.IO – Real-time communication | `server/src/sockets/index.js` & `client/src/context/SocketContext.jsx` | `learning-labs/day-10-socketio-github/chat-server.js` & `chat-client.html` | Connect two users via Socket.IO in isolated real-time chat lab |
| 46 | Real-time Notifications | Vendor verification, checkout, payment, and fulfilment persistent MongoDB `Notification` service (`notification.service.js`, `NotificationBell.jsx`, `/api/v1/notifications`); Socket.IO live push in Phase 11 | `learning-labs/day-10-socketio-github/notification-demo.js` | Persist notifications prior to emitting live Socket.IO events |
| 47 | Git vs GitHub | Local `.git` commit history vs remote GitHub repository collaboration | `docs/installation-guide.md` | Explain local version control vs cloud hosting |
| 48 | Git Commands – add, commit and push | Phase 14 repository workflow (`git init`, `git add`, `git commit`, `git remote add origin`, `git push`, `git pull`) | `learning-labs/day-10-socketio-github/git-cheatsheet.md` | Practise staging, committing, and pushing safely (no `.env`) |
| 49 | Git Branches – Branch management | `main`, `develop`, `feature/authentication`, `feature/order-management`, etc. (`git switch`, `git checkout`, `git merge`) | `learning-labs/day-10-socketio-github/branching-workflow.md` | Create, switch, and merge feature branches |

---

### DAY 11 – GOOGLE LIGHTHOUSE & JEST FUNDAMENTALS (Topics 50–55)
**Day 11 Deliverable:** Lighthouse Audit Report and Jest Unit Tests.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 50 | Google Lighthouse – Introduction | Phase 15 Chrome DevTools / CLI Lighthouse audit against production Vite build | `learning-labs/day-11-lighthouse-jest/lighthouse-notes.md` | Run Lighthouse audit on VendorSphere pages |
| 51 | Lighthouse Categories – Performance, Accessibility, Best Practices and SEO | Semantic landmarks, ARIA labels, contrast, meta tags, lazy loading improvements in `client/` | `learning-labs/day-11-lighthouse-jest/categories-checklist.md` | Interpret all 4 Lighthouse scores and fix issues |
| 52 | Web Performance and LCP | Image sizing, lazy loading, route code-splitting improving Largest Contentful Paint | `learning-labs/day-11-lighthouse-jest/lcp-optimization.md` | Measure and document actual LCP improvements |
| 53 | Jest – Introduction and purpose | `server/package.json` Jest test configuration (`NODE_OPTIONS=--experimental-vm-modules`) | `learning-labs/day-11-lighthouse-jest/README.md` | Install and configure Jest for ES Modules |
| 54 | Jest Functions – test(), expect() and toBe() | Unit assertions across `server/src/tests/unit/*.test.js` | `learning-labs/day-11-lighthouse-jest/math.test.js` | Write unit test assertions using `test()`, `expect()`, and `toBe()` |
| 55 | Unit Testing – Testing a JavaScript function | Testing paise commission calculation, parent status aggregation, cart totals, stock validation | `learning-labs/day-11-lighthouse-jest/add.js` & `add.test.js` | Implement staff's exact `add(a, b)` unit test + marketplace logic tests |

---

### DAY 12 – INTEGRATION TESTING & SUPERTEST (Topics 56–59)
**Day 12 Deliverable:** Complete Backend API Testing Suite.

| # | Original Topic Name | VendorSphere Implementation Location | Isolated Learning Lab Location | Practical Task Alignment |
|---|---|---|---|---|
| 56 | Integration Testing – Login API example | `server/src/tests/integration/auth.test.js` (valid/invalid login, HttpOnly cookie check against test DB) | `learning-labs/day-12-supertest/login.integration.test.js` | Test `POST /api/v1/auth/login` end-to-end |
| 57 | Supertest – Introduction and purpose | `supertest` wrapping Express `app.js` cleanly without binding live port | `learning-labs/day-12-supertest/README.md` | Import `app.js` into Supertest suite |
| 58 | API Testing – GET API using Supertest | Testing `GET /api/v1/health`, `GET /api/v1/products`, `GET /api/v1/orders/my` | `learning-labs/day-12-supertest/health.test.js` | Verify GET status codes (`200`, `401`) and JSON body |
| 59 | Jest + Supertest – Backend API testing workflow | Full integration suite (`auth`, `vendors`, `products`, `cart`, `multi-vendor-checkout`, `ownership`, `notifications`) | `learning-labs/day-12-supertest/testing-flowchart.md` | Run successful & unsuccessful test suites and document flowchart in `docs/testing-report.md` |
