import { cn } from "@/lib/utils";

export function Meter({ percent = 0, className }) {
  const value = Math.min(100, Math.max(0, percent));
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full bg-paper-200", className)}
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-go transition-[width] duration-500" style={{ width: `${value}%` }} />
    </div>
  );
}
