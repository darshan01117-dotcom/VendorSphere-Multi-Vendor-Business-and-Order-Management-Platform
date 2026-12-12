import { Calendar } from "lucide-react";

const PRESETS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "this_month", label: "This Month" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

const GRANULARITIES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export default function DateRangeFilter({
  preset = "30d",
  startDate = "",
  endDate = "",
  granularity = "daily",
  showGranularity = true,
  onChange,
}) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-center gap-2 text-xs font-semibold text-navy-950">
        <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
        <span>Date Range (UTC)</span>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          <span>Period</span>
          <select
            value={preset}
            onChange={(e) => onChange({ preset: e.target.value })}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-navy-950 focus:border-brand-500 focus:outline-none"
          >
            {PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        {preset === "custom" && (
          <>
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              <span>Start Date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => onChange({ startDate: e.target.value })}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-navy-950 focus:border-brand-500 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              <span>End Date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => onChange({ endDate: e.target.value })}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-navy-950 focus:border-brand-500 focus:outline-none"
              />
            </label>
          </>
        )}

        {showGranularity && (
          <label className="flex flex-col gap-1 text-xs text-slate-600">
            <span>Granularity</span>
            <select
              value={granularity}
              onChange={(e) => onChange({ granularity: e.target.value })}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-navy-950 focus:border-brand-500 focus:outline-none"
            >
              {GRANULARITIES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  );
}
