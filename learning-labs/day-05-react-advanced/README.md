# Day 5 Learning Lab – React Advanced Concepts (Topics 19–23)

Interactive components run live at `http://localhost:5173/labs.html` (`npm run client`), and each pattern is integrated into VendorSphere (`client/src/`).

---

## Topic 19: `useEffect` – Purpose and Dependencies
- **Simple English:** `useEffect` lets a component perform side effects after rendering — such as fetching API data, setting timers, or listening to browser events — and clean them up when unmounting.
- **Thanglish:** `useEffect` na component render aanadhuku apram run aagura hook. API call panradhu, timer podradhu, event listener add panradhu ellam idhula pannuvom.
- **Why it is used:** Rendering should stay pure. Side effects inside `useEffect` avoid slowing down or looping JSX calculation.
- **How it works:** React renders JSX -> paints the screen -> runs your `useEffect` callback -> runs the returned cleanup function before the next effect or unmount.
- **Small working code:** `learning-labs/day-05-react-advanced/EffectLab.jsx`
  - Key lines: `useEffect(() => { ... return () => { active = false; }; }, [reloadTick])` prevents setting state after unmount.
- **VendorSphere example:** `client/src/hooks/useDebounce.js`, `client/src/context/AuthContext.jsx` (attaching and removing `vendorsphere:unauthorized`), `client/src/hooks/useAsyncOperation.js` (aborting stale requests on unmount).
- **Viva Q&A:**
  - *Q: Why return a cleanup function from `useEffect`?* **A:** To clear timers, remove event listeners, or abort pending API requests so stale effects don't leak memory.
- **Practical Exercise:** Click **Re-run useEffect Fetch** in `EffectLab.jsx` (`http://localhost:5173/labs.html`) and observe the loading state transition.

---

## Topic 20: Dependency Array – Empty Array (`[]`) vs No Dependency Array vs `[dep]`
- **Simple English:** The second argument to `useEffect` controls when the effect runs: `[]` runs once on mount, `[x]` runs on mount and whenever `x` changes, and omitting it runs after every render.
- **Thanglish:** `useEffect` oda 2nd argument dhaan effect eppo run aaganum nu sollum. Empty array `[]` na page load aagum bodhu oru thadava mattum; `[step]` na `step` maarum podhellam; array kudukkalana ovvoru render-kkum run aagum.
- **Why it is used:** Prevents infinite API loops (`setState` inside an effect without dependencies causes endless re-renders) and avoids stale values.
- **How it works:** React compares each value in the dependency array using `Object.is` between renders.
- **Small working code:** `learning-labs/day-05-react-advanced/DependencyArrayLab.jsx`
  - Key lines: `useEffect(() => { ... }, [])` vs `useEffect(() => { ... }, [step])` vs `useEffect(() => { ... })`.
- **VendorSphere example:** `client/src/pages/public/Products.jsx` (`useMemo` + `useDebounce` reactive dependencies `[debouncedSearch, category, maxPriceRupees, sortBy]`) and `client/src/pages/public/ProductDetails.jsx` (`[id]`).
- **Viva Q&A:**
  - *Q: What happens if you call `setState` unconditionally inside `useEffect` with no dependency array?* **A:** An infinite re-render loop.
- **Practical Exercise:** Click both **Increment step** and **Toggle unrelated state** in `DependencyArrayLab.jsx` and observe the three run counters.

---

## Topic 21: `useContext` – Context API
- **Simple English:** `useContext` reads shared state (like logged-in user, cart items, or toast alerts) from a Context Provider anywhere in the component tree without passing props through every intermediate component.
- **Thanglish:** `useContext` na parent-la irundhu child, grandchild nu ovvoru layer-kkum props pass pannama (prop drilling illama), direct ah global/shared data eduthukura vazhi.
- **Why it is used:** Eliminates prop drilling for app-wide state like authentication, shopping cart counts, and toast notifications.
- **How it works:** `createContext()` creates the channel -> `<Provider value={...}>` wraps components -> `useContext(Context)` subscribes to updates.
- **Small working code:** `learning-labs/day-05-react-advanced/ThemeContextLab.jsx`
  - Key lines: `const { theme, toggleTheme } = useContext(ThemeLabContext)`.
- **VendorSphere example:** `client/src/context/ToastContext.jsx`, `AuthContext.jsx`, and `CartContext.jsx` registered in `client/src/App.jsx`, consumed by `Navbar.jsx`, `ProductDetails.jsx`, and `CustomerCart.jsx`.
- **Viva Q&A:**
  - *Q: Why wrap `contextValue` in `useMemo` inside a Provider?* **A:** So consumers don't unnecessarily re-render when the provider re-renders with identical values.
- **Practical Exercise:** Click **Toggle Theme via useContext** in `ThemeContextLab.jsx`, then test adding/removing items in VendorSphere's `/customer/cart` and watching `Navbar` update.

---

## Topic 22: React Router – Navigation Without Full Page Reload
- **Simple English:** React Router maps browser URL paths to React components in memory using the History API, switching pages instantly without requesting a brand-new HTML document.
- **Thanglish:** React Router na URL maarumbodhu page full-ah reload aagama, thevaiyana React component mattum instant ah screen-la kaatum.
- **Why it is used:** Preserves SPA state (like `CartContext` and `ToastContext`) while navigating across Public, Auth, Customer, Vendor, and Admin screens.
- **How it works:** `<BrowserRouter>` tracks URL history -> `<Routes>` matches the best `<Route path="..." element={...} />` -> `<Link>` / `<NavLink>` updates URL smoothly.
- **Small working code:** `learning-labs/day-05-react-advanced/RouterLab.jsx`
  - Key lines: `<MemoryRouter>`, `<Link to="/about">`, `<Route path="/about" element={<LabAboutPage />} />`.
- **VendorSphere example:** `client/src/App.jsx` (`<BrowserRouter>`) and `client/src/routes/AppRoutes.jsx` (27 nested routes across `PublicLayout`, `AuthLayout`, and `DashboardLayout`).
- **Viva Q&A:**
  - *Q: What is the difference between `<a href="...">` and `<Link to="...">`?* **A:** `<a>` triggers a full browser reload (resetting React Context memory); `<Link>` performs client-side SPA routing.
- **Practical Exercise:** Switch between **Home** and **About** inside `RouterLab.jsx`, then navigate `/products` -> `/customer/cart` -> `/customer/checkout` in VendorSphere.

---

## Topic 23: Forms and Validation – React Hook Form and Zod
- **Simple English:** React Hook Form manages form inputs, submission state (`isSubmitting`), and errors with minimal re-renders, while Zod enforces strict schema rules (required fields, email format, min/max lengths, numbers).
- **Thanglish:** React Hook Form na form inputs, errors, submit state ellam easy-ah handle panna use aagum. Zod na input data correct format-la irukka (email, password length, number) nu check panra validation rule library.
- **Why it is used:** Cleaner, faster, and less error-prone than writing manual `if/else` validation for every input; matches backend validation schemas cleanly.
- **How it works:** Define `z.object({...})` -> pass `zodResolver(schema)` into `useForm()` -> attach `{...register("fieldName")}` -> display `errors.fieldName?.message`.
- **Small working code:** `learning-labs/day-05-react-advanced/RegistrationFormLab.jsx`
  - Key lines: `useForm({ resolver: zodResolver(registrationSchema) })` and `handleSubmit(onSubmit)`.
- **VendorSphere example:** `client/src/schemas/` (`auth.schema.js`, `contact.schema.js`, `vendor.schema.js`, `product.schema.js`, `address.schema.js`) wired into `Login.jsx`, `Register.jsx`, `ForgotPassword.jsx`, `Contact.jsx`, `VendorProfile.jsx`, `VendorProducts.jsx`, and `CustomerProfile.jsx`.
- **Viva Q&A:**
  - *Q: Why use `React.forwardRef` on custom `Input` and `Select` components?* **A:** Because React Hook Form's `register()` attaches a `ref` directly to the underlying DOM element.
- **Practical Exercise:** Submit `RegistrationFormLab.jsx` empty to trigger Zod errors, then test `http://localhost:5173/register` and `http://localhost:5173/customer/profile`.
