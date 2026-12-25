import { cn } from "@/lib/utils";

export { Spinner } from "@/components/common/Loaders";

export function EmptyState({ title, body, action, className }) {
  return (
    <div className={cn("rounded-xl border border-dashed border-line-strong px-7 py-12 sm:px-10", className)}>
      <h3 className="title text-[27px] text-ink">{title}</h3>
      {body && <p className="mt-2.5 max-w-lg text-[15px] leading-7 text-ink-2">{body}</p>}
      {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}

/** A page or panel that could not load, with a way to try again. */
export function LoadError({ message, onRetry }) {
  return (
    <div className="rounded-xl border border-stop/25 bg-stop-tint px-6 py-6" role="alert">
      <h3 className="text-[16px] font-semibold text-ink">Couldn&apos;t load this</h3>
      <p className="mt-1 text-[14.5px] leading-6 text-ink-2">{message}</p>
      {onRetry && (
        <button type="button" className="btn-ghost btn-sm mt-4" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <div className="mb-4 rounded-lg border border-stop/25 bg-stop-tint px-4 py-3 text-[14.5px] leading-6 text-ink" role="alert">
      {children}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <h1 className="title text-[34px] text-ink sm:text-[42px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15.5px] leading-7 text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
