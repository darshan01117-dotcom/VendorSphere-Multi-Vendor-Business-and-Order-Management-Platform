const STATUS_STYLES = {
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "in stock": "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",

  confirmed: "bg-brand-50 text-brand-700 border-brand-100",
  processing: "bg-brand-50 text-brand-700 border-brand-100",
  shipped: "bg-brand-50 text-brand-700 border-brand-100",
  "under review": "bg-brand-50 text-brand-700 border-brand-100",

  pending: "bg-amber-50 text-amber-800 border-amber-200",
  "correction required": "bg-amber-50 text-amber-800 border-amber-200",
  "return requested": "bg-amber-50 text-amber-800 border-amber-200",
  "low stock": "bg-amber-50 text-amber-800 border-amber-200",

  rejected: "bg-red-50 text-red-700 border-red-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  "out of stock": "bg-red-50 text-red-700 border-red-200",

  draft: "bg-slate-100 text-slate-700 border-slate-200",
  archived: "bg-slate-200 text-slate-600 border-slate-300",
  inactive: "bg-slate-200 text-slate-600 border-slate-300",
};

export default function StatusBadge({ status = "Pending", className = "" }) {
  const key = String(status).trim().toLowerCase();
  const badgeStyle = STATUS_STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle} ${className}`}
    >
      {status}
    </span>
  );
}
