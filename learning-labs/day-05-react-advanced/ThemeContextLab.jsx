import { createContext, useContext, useState } from "react";

// Topic 21: useContext – Isolated Theme Context Demonstration
const ThemeLabContext = createContext({ theme: "light", toggleTheme: () => {} });

function ThemeConsumerPanel() {
  const { theme, toggleTheme } = useContext(ThemeLabContext);
  const isNavy = theme === "navy";

  return (
    <div
      className={`mt-3 rounded-lg border p-4 transition-colors ${
        isNavy
          ? "border-slate-700 bg-slate-900 text-white"
          : "border-slate-200 bg-slate-50 text-slate-900"
      }`}
    >
      <p className="text-sm font-medium">
        Current Context Theme: <strong>{isNavy ? "Deep Navy" : "Light Surface"}</strong>
      </p>
      <button
        type="button"
        onClick={toggleTheme}
        className="mt-3 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
      >
        Toggle Theme via useContext
      </button>
    </div>
  );
}

export default function ThemeContextLab() {
  const [theme, setTheme] = useState("light");
  const toggleTheme = () => setTheme((prev) => (prev === "light" ? "navy" : "light"));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">Topic 21: useContext (Theme Provider)</h3>
      <p className="mt-1 text-sm text-slate-600">
        Shares theme state down the component tree without manual prop drilling.
      </p>
      <ThemeLabContext.Provider value={{ theme, toggleTheme }}>
        <ThemeConsumerPanel />
      </ThemeLabContext.Provider>
    </section>
  );
}
