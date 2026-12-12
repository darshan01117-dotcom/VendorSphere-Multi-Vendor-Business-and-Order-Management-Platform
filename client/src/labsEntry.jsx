import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

import BasicReactLab from "../../learning-labs/day-04-react-fundamentals/BasicReactLab.jsx";
import ReusableComponentLab from "../../learning-labs/day-04-react-fundamentals/ReusableComponentLab.jsx";
import PropsDemo from "../../learning-labs/day-04-react-fundamentals/PropsDemo.jsx";
import PropsVsStateDemo from "../../learning-labs/day-04-react-fundamentals/PropsVsStateDemo.jsx";
import CounterLab from "../../learning-labs/day-04-react-fundamentals/CounterLab.jsx";

import EffectLab from "../../learning-labs/day-05-react-advanced/EffectLab.jsx";
import DependencyArrayLab from "../../learning-labs/day-05-react-advanced/DependencyArrayLab.jsx";
import ThemeContextLab from "../../learning-labs/day-05-react-advanced/ThemeContextLab.jsx";
import RouterLab from "../../learning-labs/day-05-react-advanced/RouterLab.jsx";
import RegistrationFormLab from "../../learning-labs/day-05-react-advanced/RegistrationFormLab.jsx";

function LabsWorkspace() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-navy-800 bg-navy-950 px-4 py-4 text-white sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">Day 4 &amp; Day 5 Interactive React Labs</h1>
            <p className="text-xs text-slate-300">
              Isolated syllabus exercises kept separate from VendorSphere marketplace logic
            </p>
          </div>
          <a
            href="/"
            className="rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
          >
            Open VendorSphere App
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-navy-950">
            Day 4 – React Fundamentals (Topics 14–18)
          </h2>
          <BasicReactLab />
          <ReusableComponentLab />
          <PropsDemo />
          <PropsVsStateDemo />
          <CounterLab />
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-navy-950">
            Day 5 – React Advanced Concepts (Topics 19–23)
          </h2>
          <EffectLab />
          <DependencyArrayLab />
          <ThemeContextLab />
          <RouterLab />
          <RegistrationFormLab />
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("labs-root")).render(
  <StrictMode>
    <LabsWorkspace />
  </StrictMode>
);
