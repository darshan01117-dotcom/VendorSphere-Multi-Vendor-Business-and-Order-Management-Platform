import { useState } from "react";

// Topic 17: Props vs State Comparison
function GreetingChild({ fixedCourseName }) {
  const [clicks, setClicks] = useState(0);

  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-slate-800">
        <strong>Prop (read-only from parent):</strong> {fixedCourseName}
      </p>
      <p className="mt-1 text-sm text-slate-800">
        <strong>State (owned &amp; updated by child):</strong> Clicked {clicks} times
      </p>
      <button
        type="button"
        onClick={() => setClicks((prev) => prev + 1)}
        className="mt-3 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600"
      >
        Update Child State
      </button>
    </div>
  );
}

export default function PropsVsStateDemo() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">Topic 17: Props vs State</h3>
      <p className="mt-1 text-sm text-slate-600">
        Props flow downward from parent and cannot be mutated by the child. State is managed inside
        the component and triggers re-render when updated.
      </p>
      <GreetingChild fixedCourseName="MERN Stack Revision – Day 4" />
    </section>
  );
}
