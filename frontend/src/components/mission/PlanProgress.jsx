import { Square } from "lucide-react";
import { Spinner } from "@/components/common/Loaders";
import { ErrorNote } from "@/components/common/States";

/** The plan as it is written: one tile per unit, as soon as the model names it. */
export default function PlanProgress({ titles, streaming, error, onStop, onRetry }) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink/10 bg-sage p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-3 text-[16px] font-semibold text-ink" role="status">
          {streaming && <Spinner className="h-5 w-5" />}
          {!streaming
            ? "Planning stopped before it finished"
            : titles.length
              ? `Planning: ${titles.length} ${titles.length === 1 ? "unit" : "units"} so far`
              : "Reading the spec"}
        </p>
        {streaming ? (
          <button type="button" className="btn-ghost btn-sm" onClick={onStop}>
            <Square className="h-3.5 w-3.5" /> Stop
          </button>
        ) : (
          <button type="button" className="btn-primary btn-sm" onClick={onRetry}>
            Plan again
          </button>
        )}
      </div>
      {streaming && <div className="loader-track mt-4" aria-hidden="true" />}
      {error && (
        <div className="mt-5">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      <ol className="mt-6 grid min-h-[190px] content-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {titles.map((title, i) => (
          <li
            key={`${i}-${title}`}
            className="animate-strip-in flex items-center gap-2.5 rounded-lg bg-white px-4 py-3.5 text-[14.5px] font-medium leading-6 text-ink shadow-card"
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-go" aria-hidden="true" />
            <span className="min-w-0 truncate">{title}</span>
          </li>
        ))}
        {streaming && (
          <li
            className="flex items-center gap-2.5 rounded-lg border-2 border-dashed border-forest/20 bg-white/40 px-4 py-3.5 text-[14.5px] leading-6 text-ink-3"
            aria-hidden="true"
          >
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-sig" />
            {titles.length ? "Next unit" : "First unit"}
          </li>
        )}
      </ol>
    </div>
  );
}
