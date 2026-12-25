import { cn } from "@/lib/utils";

/** The shape of a plan: one column per wave, one tile per unit. */
export default function WaveGlyph({ waves, units, className }) {
  const columns = Array.from({ length: Math.max(1, waves) }, (_, i) => Math.floor(units / waves) + (i < units % waves ? 1 : 0));
  return (
    <div className={cn("flex items-center gap-2", className)} aria-hidden="true">
      {columns.map((n, i) => (
        <span key={i} className="flex flex-col justify-center gap-1.5">
          {Array.from({ length: n }, (_, j) => (
            <span key={j} className={cn("h-3.5 w-8 rounded-[4px]", i === 0 ? "bg-go" : i === 1 ? "bg-sig" : "bg-white")} />
          ))}
        </span>
      ))}
    </div>
  );
}
