import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Row of choices. items: [{ id, label, count? }] */
export function Pills({ items, value, onChange, ariaLabel }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={ariaLabel}>
      {items.map(({ id, label, count }) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-colors",
              on ? "bg-forest text-white" : "text-ink-2 hover:bg-paper-200/70 hover:text-ink",
            )}
          >
            {label}{" "}
            {count != null && <span className={cn("num ml-1 font-normal", on ? "text-white/70" : "text-ink-3")}>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function SearchField({ value, onChange, label, className }) {
  return (
    <label className={cn("relative block sm:w-64", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} className="field pl-10" />
    </label>
  );
}

/** Label tied to its control. Pass the control as children. */
export function Field({ label, hint, className, children }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[14px] font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[13.5px] leading-5 text-ink-3">{hint}</span>}
    </label>
  );
}
