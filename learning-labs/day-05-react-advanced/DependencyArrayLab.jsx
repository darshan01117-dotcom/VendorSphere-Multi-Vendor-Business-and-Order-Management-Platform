import { useEffect, useRef, useState } from "react";

// Topic 20: Dependency Array – [] vs [dep] vs omitted
export default function DependencyArrayLab() {
  const [step, setStep] = useState(0);
  const [unrelatedToggle, setUnrelatedToggle] = useState(false);

  const mountRunRef = useRef(0);
  const depRunRef = useRef(0);
  const everyRenderRunRef = useRef(0);
  const logBoxRef = useRef(null);

  // 1) Empty array []: runs ONCE after initial mount
  useEffect(() => {
    mountRunRef.current += 1;
  }, []);

  // 2) Specific dependency [step]: runs on mount AND whenever `step` changes
  useEffect(() => {
    depRunRef.current += 1;
  }, [step]);

  // 3) No dependency array: runs after EVERY render (never call setState unconditionally here!)
  useEffect(() => {
    everyRenderRunRef.current += 1;
    if (logBoxRef.current) {
      logBoxRef.current.textContent = `Runs -> Mount-only []: ${mountRunRef.current} | [step]: ${depRunRef.current} | No array (every render): ${everyRenderRunRef.current}`;
    }
  });

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 20: useEffect Dependency Array Behaviours
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Click both buttons to compare <code>[]</code>, <code>[step]</code>, and omitted dependency
        array runs safely without triggering infinite re-renders.
      </p>

      <div
        ref={logBoxRef}
        className="mt-3 rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-xs text-slate-100"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStep((s) => s + 1)}
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Increment step ({step})
        </button>
        <button
          type="button"
          onClick={() => setUnrelatedToggle((t) => !t)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Toggle unrelated state ({unrelatedToggle ? "ON" : "OFF"})
        </button>
      </div>
    </section>
  );
}
