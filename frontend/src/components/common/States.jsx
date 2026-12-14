import { cn } from "@/lib/utils";

export function Spinner({ className = "h-4 w-4" }) {
  return <span className={cn("inline-block animate-spin border-2 border-current border-t-transparent", className)} />;
}

export function EmptyState({ icon: Icon, title, body, action, className }) {
  return (
    <div className={cn("sheet grid-paper relative flex flex-col items-start gap-0 px-6 py-10 sm:px-10", className)}>
      <div className="mb-6 flex items-center gap-3">
        {Icon && (
          <span className="grid h-10 w-10 place-items-center bg-ink text-paper-50">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <span className="label">Nothing here yet</span>
      </div>
      <h3 className="title text-3xl text-ink">{title}</h3>
      <p className="mt-3 max-w-md text-[15px] leading-6 text-ink-2">{body}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <div className="flex items-start gap-3 border border-stop/40 bg-stop-tint px-4 py-3 text-sm text-stop">
      <span className="mt-0.5 font-mono text-[11px] font-semibold uppercase">Error</span>
      <span className="text-ink">{children}</span>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-8 border-b border-ink pb-5">
      {eyebrow && <div className="label mb-3">{eyebrow}</div>}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="title text-[40px] text-ink md:text-[52px]">{title}</h1>
          {description && <p className="mt-3 max-w-2xl text-[15px] leading-6 text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
