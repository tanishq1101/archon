import { useId } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Pill tab bar with an animated active indicator.
 *
 * items: [{ id, label, icon?, count? }]
 * Full width (scrollable) on small screens so long labels never push the page
 * wider than the viewport; shrinks to its content from `md` up.
 */
export default function SegmentedTabs({ items, value, onChange, className, ariaLabel }) {
  const layoutId = useId();
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex w-full max-w-full overflow-x-auto rounded-full border border-line-strong bg-paper-50 p-1 shadow-sm [scrollbar-width:none] md:inline-flex md:w-auto [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {items.map(({ id, label, icon: Icon, count }) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(id)}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12.5px] sm:gap-2 sm:px-4 sm:text-[13px] font-medium transition-colors md:flex-none",
              on ? "text-paper-50" : "text-ink-3 hover:text-ink",
            )}
          >
            {on && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full bg-forest shadow-sm"
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            )}
            {Icon && <Icon className={cn("relative h-3.5 w-3.5", on && "text-sig-light")} />}
            <span className="relative">{label}</span>
            {count != null && count > 0 && (
              <span className={cn("relative font-mono text-[10.5px]", on ? "text-sig-light" : "text-ink-4")}>{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
