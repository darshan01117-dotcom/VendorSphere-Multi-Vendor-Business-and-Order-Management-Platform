import { AlertTriangle } from "lucide-react";
import Button from "./Button.jsx";

export default function ErrorState({
  title = "Unable to load content",
  message = "Something went wrong while preparing this section.",
  onRetry = null,
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 px-6 py-8 text-center"
      role="alert"
    >
      <AlertTriangle className="h-8 w-8 text-red-600" aria-hidden="true" />
      <h3 className="mt-3 text-base font-semibold text-navy-950">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}
