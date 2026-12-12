# Day 4 Learning Lab – React Fundamentals (Topics 14–18)

Run interactively at `http://localhost:5173/labs.html` (after starting Vite with `npm run client`).

---

## Topic 14: React – Introduction and advantages
1. **Simple English:** React is a JavaScript library for building fast, interactive user interfaces using small reusable pieces called components.
2. **Thanglish:** React na oru JavaScript library. Periya website ah chinna chinna reusable blocks (components) ah pirichu build panna React romba useful ah irukkum.
3. **Why used:** Avoids manual, messy DOM updates and makes multi-screen apps like VendorSphere maintainable.
4. **How it works:** React builds a lightweight Virtual DOM in memory, compares changes when state updates, and updates only the changed parts in the real browser DOM.
5. **Real-world example:** On VendorSphere, filtering products updates only the product grid without reloading the header or footer.
6. **Code:** See `BasicReactLab.jsx`.
7. **Key lines:** `export default function BasicReactLab()` defines the component; `highlights.map(...)` renders dynamic JSX list items with a unique `key`.
8. **Advantages & Applications:** Reusable UI, predictable data flow, fast updates, huge ecosystem; used for dashboards, SPAs, e-commerce storefronts.
9. **Teach a classmate:** "Instead of changing HTML manually with `document.querySelector` everywhere, React lets us describe how UI looks for the current data and updates automatically."
10. **Viva Q&A:**
    - *Q: Is React a framework or a library?* **A:** A UI library focused on the view layer (paired with React Router for navigation).
    - *Q: What is Virtual DOM?* **A:** An in-memory copy of the UI tree that React diffs before touching the browser DOM.
11. **Practical task:** Add a fourth item to the `highlights` array in `BasicReactLab.jsx` and observe it render.

---

## Topic 15: Components and JSX
1. **Simple English:** A component is a JavaScript function that returns JSX — HTML-like markup written inside JavaScript.
2. **Thanglish:** Component na UI oda oru reusable part. Oru product card ah once create pannitu, different products ku same component reuse pannalam. JSX na JS ulla HTML maari code ezhudhuradhu.
3. **Why used:** Eliminates repeated HTML copy-pasting across pages.
4. **How it works:** Vite/Babel transforms JSX (`<div>Hello</div>`) into `React.createElement(...)` calls before the browser runs it.
5. **Real-world example:** VendorSphere's `ProductCard`, `Button`, `StatCard`, and `Navbar` components.
6. **Code:** See `ReusableComponentLab.jsx` (and `client/src/components/common/Button.jsx`).
7. **Key lines:** Component names MUST start with a capital letter (`ReusableInfoCard`); attributes use `className` instead of `class`.
8. **Advantages & Applications:** Clean modular structure, consistent styling, fast team collaboration.
9. **Teach a classmate:** "Think of a component like a stamp: you carve the design once (`ProductCard`), then stamp it for every product."
10. **Viva Q&A:**
    - *Q: Why must React component names start with an uppercase letter?* **A:** Lowercase tags like `<div>` mean HTML elements; uppercase tags tell JSX it is a custom React component.
11. **Practical task:** Render a third `<ReusableInfoCard />` inside `ReusableComponentLab.jsx`.

---

## Topic 16: Props – Parent-to-child communication
1. **Simple English:** Props (properties) are arguments passed from a parent component into a child component so the child displays dynamic data.
2. **Thanglish:** Props na parent component lerndhu child component ku data anupura method — function ku parameters anupura maari.
3. **Why used:** Makes one component display different products, students, or stats without hardcoding values inside it.
4. **How it works:** Parent passes attributes (`<StudentRowChild name={student.name} />`), and child destructures `{ name, rollNumber, department }`.
5. **Real-world example:** `ProductGrid` passes each `product` object via props into `ProductCard`.
6. **Code:** See `PropsDemo.jsx`.
7. **Key lines:** `function StudentRowChild({ name, rollNumber, department })` receives read-only props; `key={student.rollNumber}` uniquely identifies list rows.
8. **Advantages & Applications:** Clean separation of data owner and display component; reusable cards/tables.
9. **Teach a classmate:** "Props are like passing ingredients into a recipe function — the child uses them to cook the UI."
10. **Viva Q&A:**
    - *Q: Can a child component modify its own props?* **A:** No, props are read-only (immutable).
11. **Practical task:** Add a `grade` prop to `StudentRowChild` and pass it from `sampleStudents`.

---

## Topic 17: Props vs State
1. **Simple English:** Props come from outside (parent -> child) and are read-only; State lives inside a component and changes over time in response to user actions.
2. **Thanglish:** Props na parent kudukkura read-only data (change panna mudiyadhu). State na component kullaye irukkura data (click panna change aagum, UI automatic ah refresh aagum).
3. **Why used:** Knowing which data belongs to parent vs local UI prevents buggy state mutations.
4. **How it works:** Updating state calls a React setter (`setClicks`), scheduling a re-render; props only change if the parent re-renders with new values.
5. **Real-world example:** In `ProductDetails.jsx`, product info arrives as data/props, while selected `quantity` is local component state.
6. **Code:** See `PropsVsStateDemo.jsx`.
7. **Key lines:** `fixedCourseName` is a read-only prop; `[clicks, setClicks] = useState(0)` is mutable internal state.
8. **Advantages & Applications:** Predictable one-way data flow and responsive interactive controls.
9. **Teach a classmate:** "Props = gift from parents you can't alter; State = your own notebook you update whenever needed."
10. **Viva Q&A:**
    - *Q: Which one triggers a re-render when updated via its setter?* **A:** State.
11. **Practical task:** Add a second prop to `GreetingChild` and keep it fixed while incrementing `clicks`.

---

## Topic 18: useState – Counter application
1. **Simple English:** `useState` is a React Hook that gives a functional component memory (a state variable and a function to update it).
2. **Thanglish:** `useState` na React Hook; oru component la value ah store panni adha change panna help pannudhu. Value change aana udane screen update aagum.
3. **Why used:** Normal JavaScript `let` variables reset on every render and don't tell React to update the screen.
4. **How it works:** `const [count, setCount] = useState(0)` initializes `count` to `0`. Calling `setCount(prev => prev + 1)` schedules a re-render with the new value.
5. **Real-world example:** Cart quantity increment/decrement buttons, modal open/close toggles, search box inputs.
6. **Code:** See `CounterLab.jsx`.
7. **Key lines:** `setCount((prev) => prev + 1)` uses the functional updater form so rapid clicks never read stale state.
8. **Advantages & Applications:** Simple, reactive UI state for inputs, counters, tabs, and filters.
9. **Teach a classmate:** "`useState` gives you two things in an array: the current value (`count`) and the remote control button to change it (`setCount`)."
10. **Viva Q&A:**
    - *Q: Why should we use `setCount(prev => prev + 1)` instead of `setCount(count + 1)`?* **A:** Functional updates guarantee the latest value when multiple updates happen quickly.
11. **Practical task:** Prevent the counter in `CounterLab.jsx` from going below `0` using `Math.max(0, prev - 1)`.
