// Topic 14: Basic React Functional Component
export default function BasicReactLab() {
  const courseTitle = "React Fundamentals Lab";
  const highlights = [
    "Component-based UI architecture",
    "Declarative JSX syntax",
    "Fast Virtual DOM diffing",
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 14: Basic React Application ({courseTitle})
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        React renders reusable JavaScript functions called components instead of reloading full HTML pages.
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
        {highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
