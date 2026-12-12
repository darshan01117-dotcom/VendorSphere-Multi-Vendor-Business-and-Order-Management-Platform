export default function StatCard({
  label,
  value,
  hint = "",
  icon: Icon = null,
  tone = "navy",
}) {
  const iconColors =
    tone === "green"
      ? "bg-emerald-50 text-emerald-600"
      : tone === "blue"
      ? "bg-brand-50 text-brand-600"
      : "bg-slate-100 text-navy-900";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold text-navy-950">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconColors}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
