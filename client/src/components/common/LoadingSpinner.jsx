import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading...", size = "md" }) {
  const iconSize = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-8 w-8" : "h-6 w-6";

  return (
    <div className="flex items-center justify-center gap-2 py-6 text-slate-600" role="status">
      <Loader2 className={`${iconSize} animate-spin text-brand-600`} aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
