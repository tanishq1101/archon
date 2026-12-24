import { Spinner as MeridianSpinner } from "@/components/common/Loaders";
import { cn } from "@/lib/utils";

export function Spinner({ className = "h-4 w-4" }) {
  return <MeridianSpinner className={className} />;
}

export function EmptyState({ icon: Icon, title, body, action, className, image }) {
  return (
    <div className={cn("sheet relative overflow-hidden", className)}>
      {image && (
        <div className="h-44 w-full overflow-hidden border-b border-line bg-forest-deep">
          <img src={image} alt="" className="h-full w-full object-cover" />
        </div>
      )}
      <div className="flex flex-col items-start px-7 py-10 sm:px-10">
        <div className="mb-5 flex items-center gap-3">
          {Icon && (
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest text-sig-light shadow-sm">
              <Icon className="h-5 w-5" />
            </span>
          )}
          <span className="label">Workspace Ready</span>
        </div>
        <h3 className="title text-3xl text-ink">{title}</h3>
        <p className="mt-3 max-w-md text-[15px] leading-7 text-ink-3">{body}</p>
        {action && <div className="mt-7">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl border border-stop/25 bg-stop-tint px-4 py-3 text-sm text-stop">
      <span className="mt-0.5 rounded-full bg-stop px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">Error</span>
      <span className="text-ink">{children}</span>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions, media }) {
  return (
    <div className="mb-8 border-b border-line pb-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <div className="mb-2.5 flex items-center gap-2.5">
              <span className="h-px w-6 bg-sig" />
              <span className="label text-sig-deep">{eyebrow}</span>
            </div>
          )}
          <h1 className="title text-[36px] text-ink sm:text-[46px]">{title}</h1>
          {description && <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ink-3">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {media}
          {actions}
        </div>
      </div>
    </div>
  );
}
