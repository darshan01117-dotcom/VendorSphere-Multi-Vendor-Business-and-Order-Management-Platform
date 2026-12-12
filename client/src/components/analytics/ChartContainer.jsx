import { BarChart3 } from "lucide-react";
import EmptyState from "../common/EmptyState.jsx";
import ErrorState from "../common/ErrorState.jsx";
import SkeletonLoader from "../common/SkeletonLoader.jsx";

export default function ChartContainer({
  title,
  subtitle,
  loading = false,
  error = "",
  isEmpty = false,
  emptyTitle = "No analytics data in this period",
  emptyDescription = "Try widening the selected date range or completing orders.",
  heightClass = "h-72",
  children,
}) {
  return (
    <section
      aria-label={title}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
    >
      <div className="mb-4">
        <h3 className="text-base font-semibold text-navy-950">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>

      {loading ? (
        <SkeletonLoader variant="card" count={1} />
      ) : error ? (
        <ErrorState title="Unable to load chart" message={error} />
      ) : isEmpty ? (
        <EmptyState icon={BarChart3} title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className={`w-full ${heightClass}`}>{children}</div>
      )}
    </section>
  );
}
