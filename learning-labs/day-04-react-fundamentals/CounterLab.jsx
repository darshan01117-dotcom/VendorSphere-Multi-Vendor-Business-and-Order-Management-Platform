import { useState } from "react";

// Topic 18: useState – Isolated Counter Application
export default function CounterLab() {
  const [count, setCount] = useState(0);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 18: useState Counter Application
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Isolated counter exercise demonstrating React state updates via functional setter callbacks.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="rounded-lg bg-slate-100 px-4 py-2 text-lg font-bold text-slate-900">
          Count: {count}
        </span>
        <button
          type="button"
          onClick={() => setCount((prev) => prev + 1)}
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Increment (+1)
        </button>
        <button
          type="button"
          onClick={() => setCount((prev) => prev - 1)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Decrement (-1)
        </button>
        <button
          type="button"
          onClick={() => setCount(0)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Reset
        </button>
      </div>
    </section>
  );
}
