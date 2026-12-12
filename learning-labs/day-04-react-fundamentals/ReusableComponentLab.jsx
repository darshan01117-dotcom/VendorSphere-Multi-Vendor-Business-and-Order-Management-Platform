// Topic 15: Components and JSX (Reusable Component Example)
function ReusableInfoCard({ title, summary, tag }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <span className="inline-block rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
        {tag}
      </span>
      <h4 className="mt-2 text-sm font-semibold text-slate-900">{title}</h4>
      <p className="mt-1 text-xs text-slate-600">{summary}</p>
    </div>
  );
}

export default function ReusableComponentLab() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 15: Reusable Components &amp; JSX
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        One component definition is reused below with different JSX attributes.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ReusableInfoCard
          tag="JSX Rule 1"
          title="Return a Single Root Element"
          summary="Wrap sibling elements in a parent container or React Fragment."
        />
        <ReusableInfoCard
          tag="JSX Rule 2"
          title="Use className Instead of class"
          summary="Because class is a reserved keyword in JavaScript."
        />
      </div>
    </section>
  );
}
