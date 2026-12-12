import { forwardRef } from "react";

const Select = forwardRef(function Select(
  { options = [], className = "", hasError = false, children, ...props },
  ref
) {
  const borderClass = hasError
    ? "border-red-500 focus:ring-red-500"
    : "border-slate-300 focus:border-brand-600 focus:ring-brand-600";

  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={`w-full min-h-[40px] rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:bg-slate-100 ${borderClass} ${className}`}
      {...props}
    >
      {children ||
        options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
    </select>
  );
});

export default Select;
