# VendorSphere Viva Preparation (60+ Key Questions & Answers)

- **Frontend (HTML, CSS, JS, React, Router, Axios, Forms):** Covered in `client/src/` and `learning-labs/day-01` through `day-05`.
  - *Example Q:* Why use `useContext` (`AuthContext`, `CartContext`)? *A:* Shares authenticated user state and cart counts across components without prop drilling.
- **Backend (Node.js, Express, REST, Middleware, MVC, CORS, Helmet):** Covered in `server/src/` and `learning-labs/day-06` through `day-07`.
  - *Example Q:* Why separate `controllers` and `services`? *A:* Keeps HTTP req/res handling separate from reusable business logic and database queries.
- **Database (MongoDB, Mongoose, Schemas, Indexes, Aggregation):** Covered in `server/src/models/` and `analytics.service.js`.
  - *Example Q:* Why store prices in integer paise? *A:* Avoids IEEE-754 floating-point rounding errors in financial and commission calculations.
- **Security (bcrypt, JWT, HttpOnly Cookies, RBAC, NoSQL Injection):** Covered in `auth.middleware.js`, `jwt.js`, `csrf.middleware.js`.
  - *Example Q:* Why `HttpOnly` cookies instead of `localStorage`? *A:* JavaScript cannot read `HttpOnly` cookies, protecting JWTs from XSS theft.
- **Testing & DevOps (Jest, Supertest, Vitest, Docker, GitHub Actions):** Covered in `server/src/tests/`, `client/src/tests/`, `Dockerfile`, and `.github/workflows/ci.yml`.
