# Day 9 Learning Lab – Authentication & Security (Topics 38–43)

Run all Day 9 security demonstrations cleanly on Windows PowerShell:
```powershell
npm run lab:day9
```

---

## Topic 38: Authentication – User Login Process
- **Simple English:** Authentication answers *"Who are you?"* by checking user-provided credentials (email + password) against stored verified user records in the database and issuing a verified session token.
- **Thanglish:** Authentication na *"Nee yaar?"* nu verify panradhu — user kudukkura email & password database record oda match aagudha nu check panni session start panradhu.
- **Why:** Protects user accounts, carts, orders, and business profiles from anonymous strangers.
- **How:** Validate payload with Zod -> lookup user in MongoDB -> compare hashed password with `bcrypt.compare` -> reject invalid credentials cleanly (`401`) without leaking whether the email exists -> issue HttpOnly JWT cookie.
- **Real-world example:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me` in `server/src/services/auth.service.js`.
- **Working code:** `auth-flow.js` (`register` + wrong password `401` + valid login `200`).
- **Important lines:** `if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401)...` returns a generic failure message to prevent account enumeration.
- **Practical Exercise:** Add an inactive-account boolean check rejecting disabled users with `403`.
- **Viva Q&A:** *Q: Why should login errors say "Invalid email or password" instead of "Email not found"?* **A:** Specific messages reveal which emails exist in the database (account enumeration attack).

---

## Topic 39: Authorization & RBAC – Admin vs Member
- **Simple English:** Authorization answers *"What are you allowed to do?"* Role-Based Access Control (RBAC) assigns permissions to roles (`admin` vs `member`, or VendorSphere's `admin`, `vendor`, `customer`) and checks ownership before acting on data.
- **Thanglish:** Authorization / RBAC na *"Unakku indha page or API use panna permission irukka?"* nu role (`admin`, `vendor`, `customer`) vechu check panradhu.
- **Why:** Authentication alone only tells who signed in; RBAC ensures a customer or member cannot delete products, approve vendors, or read admin analytics.
- **How:** Middleware reads verified `req.user.role` attached by `authenticate`, returning `401` if unauthenticated and `403 Forbidden` if role mismatches or resource ownership fails.
- **Real-world example:** `authorizeRoles("admin")`, `requireApprovedVendor`, and ownership checks in `server/src/middleware/auth.middleware.js` + `client/src/routes/RoleBasedRoute.jsx`.
- **Working code:** `rbac-admin-member.js`.
- **Important lines:** `if (!roles.includes(req.user.role)) return res.status(403)...` returns HTTP `403 Forbidden`, distinct from `401 Unauthorized`.
- **Practical Exercise:** Add a `"moderator"` role route inside `rbac-admin-member.js` and test accessing it as `"member"`.
- **Viva Q&A:** *Q: What is the difference between HTTP `401` and `403`?* **A:** `401 Unauthorized` means missing or invalid identity (not signed in); `403 Forbidden` means the user IS known, but their role or status does not permit this action.

---

## Topic 40: `bcrypt` – Password Hashing
- **Simple English:** `bcrypt` is a slow, salted one-way cryptographic password-hashing function so leaked databases never reveal plaintext passwords.
- **Thanglish:** `bcrypt` na password-ah return decode panna mudiyadha encrypted hash-ah mathi, unique salt add panni store panra security library.
- **Why:** Fast hashes like SHA-256 can be brute-forced quickly on GPUs; `bcrypt`'s configurable cost factor (`saltRounds = 10`) slows brute-force attacks while adding random salts so identical passwords produce different hashes.
- **How:** Registration computes `await bcrypt.hash(password, 10)`; login runs `await bcrypt.compare(inputPassword, user.passwordHash)` using the salt embedded in the stored hash string.
- **Real-world example:** `server/src/services/auth.service.js` (`BCRYPT_SALT_ROUNDS`, `select: false` on `User.passwordHash`).
- **Working code:** `bcrypt-demo.js`.
- **Important lines:** `hash1 !== hash2` proves random per-hash salting defeats rainbow-table lookups.
- **Practical Exercise:** Log `Date.now()` before and after hashing with `saltRounds = 8` vs `12` to observe work-factor timing.
- **Viva Q&A:** *Q: Can a bcrypt hash be decrypted back into the original password?* **A:** No, hashing is one-way; login compares by re-hashing the candidate input with the stored salt.

---

## Topic 41: JWT – JSON Web Token
- **Simple English:** A JWT is a digitally signed compact token (`Header.Payload.Signature`) carrying verified claims like `sub` (user ID) and `role` with an expiration timestamp.
- **Thanglish:** JWT na user ID & expiry date irukura signed security token. Secret key vechu backend sign pannum, yaarachum edit panna signature fail aayidum.
- **Why:** Lets Express verify caller authenticity cryptographically on each API request using `JWT_SECRET` from server `.env`.
- **How:** `jwt.sign(payload, secret, { expiresIn })` generates the token; `jwt.verify(token, secret)` checks both cryptographic HMAC signature and expiry (`exp`).
- **Real-world example:** `server/src/utils/jwt.js` (`signAuthToken`, `verifyAuthToken`).
- **Working code:** `jwt-demo.js`.
- **Important lines:** `jwt.verify(token, "wrong_secret_key")` throws `JsonWebTokenError`, preventing forged tokens.
- **Practical Exercise:** Set `expiresIn: "1s"` and wait `1500ms` before verifying to observe `TokenExpiredError`.
- **Viva Q&A:** *Q: Are JWT payloads encrypted by default?* **A:** No — Header and Payload are Base64URL-encoded (readable), only signed against tampering. Never put secrets or passwords inside JWT claims!

---

## Topic 42: Cookies and HttpOnly Cookies
- **Simple English:** An `HttpOnly` cookie is a server-managed browser cookie blocked from JavaScript (`document.cookie`) access, protecting JWTs against XSS token theft.
- **Thanglish:** `HttpOnly` cookie na browser தானாக server ku anupura cookie, aana JavaScript (`localStorage` / `document.cookie`) mooliyama hackers steal panna mudiyadhu.
- **Why:** Tokens saved in `localStorage` can be read immediately by any injected script (XSS); HttpOnly cookies cannot be read in JS at all, and pairing them with `SameSite=Lax`, CORS allowlists, and `X-CSRF-Token` stops CSRF.
- **How:** Express sends `res.cookie(name, jwt, { httpOnly: true, sameSite: "lax", secure: isProd })`, Axios sets `withCredentials: true`, and `cookie-parser` reads `req.cookies`.
- **Real-world example:** `server/src/utils/jwt.js`, `server/src/middleware/csrf.middleware.js`, and `client/src/services/api.js`.
- **Working code:** `http-only-cookie-demo.js`.
- **Important lines:** `httpOnly: true` sets the `HttpOnly` response attribute so frontend JS cannot extract the JWT.
- **Practical Exercise:** Inspect browser DevTools Network/Application Cookies in VendorSphere and verify `vendorsphere_token` shows a check mark under `HttpOnly`.
- **Viva Q&A:** *Q: Why does VendorSphere never store JWT tokens in `localStorage`?* **A:** Any third-party script or XSS vulnerability could read `localStorage`; HttpOnly cookies keep the JWT inaccessible to JS.

---

## Topic 43: NoSQL Injection Prevention and Protected Routes
- **Simple English:** NoSQL injection happens when untrusted objects containing MongoDB operators like `{ "$ne": "" }` get passed into queries, bypassing login filters. Protected routes guard both backend APIs (`authenticate`) and React views (`ProtectedRoute`).
- **Thanglish:** Hackers email string ku badhula `{ "$ne": "" }` maari object anuppi login bypass panna try panradhu NoSQL injection. `$` keys clean panni + Zod strict check panni adha thadukrom.
- **Why:** If Express reads raw `req.body.email`, `User.findOne({ email: { $ne: "" } })` could match unintended users or leak data.
- **How:** `stripMongoOperators()` removes `$` prefixes and `.` keys, Zod `.strict()` guarantees strings only and blocks extra `role: "admin"` fields, and backend middleware verifies every protected endpoint independently of React `ProtectedRoute`.
- **Real-world example:** `server/src/utils/sanitize.js`, `server/src/middleware/request-validation.middleware.js`, `client/src/routes/ProtectedRoute.jsx`.
- **Working code:** `nosql-injection-demo.js`.
- **Important lines:** `.strict()` causes Zod to fail if unexpected fields like `role: "admin"` or operator remnants exist.
- **Practical Exercise:** Test sending `{ "email": { "$gt": "" } }` to `stripMongoOperators` and confirm an empty clean email fails Zod email validation.
- **Viva Q&A:** *Q: Does React `<ProtectedRoute>` secure my API data?* **A:** No! React routing only hides UI screens in the browser; attackers can call Express directly with PowerShell/curl, so Express `authenticate` + `authorizeRoles` must enforce every rule on the server.
