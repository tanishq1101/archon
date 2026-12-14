import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Spinner({ className = "h-4 w-4" }) {
  return <span className={cn("inline-block animate-spin rounded-full border-2 border-current border-t-transparent", className)} />;
}

export function EmptyState({ icon: Icon, title, body, action, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("panel relative flex flex-col items-center overflow-hidden px-6 py-14 text-center", className)}
    >
      <div className="bg-dots mask-fade-b absolute inset-0 opacity-60" />
      <div className="relative mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-ink-800">
        <span className="absolute inset-0 animate-pulse-ring rounded-2xl border border-ember/40" />
        {Icon && <Icon className="h-6 w-6 text-ember-soft" />}
      </div>
      <h3 className="relative text-lg font-semibold text-fog">{title}</h3>
      <p className="relative mt-2 max-w-sm text-sm leading-6 text-fog-3">{body}</p>
      {action && <div className="relative mt-6">{action}</div>}
    </motion.div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return <div className="rounded-xl border border-red-500/25 bg-red-500/[0.07] px-4 py-3 text-sm text-red-300">{children}</div>;
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <div className="label mb-2">{eyebrow}</div>}
        <h1 className="text-[28px] font-semibold tracking-tight text-fog md:text-[32px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-fog-3">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
