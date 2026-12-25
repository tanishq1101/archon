import { useEffect, useState } from "react";
import { LogoMark } from "@/components/common/Logo";
import { cn } from "@/lib/utils";

export function Spinner({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn("inline-block shrink-0 animate-spin", className)} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.4" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Whole-page wait. Appears only if the wait is long enough to notice. */
export function PageLoader() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShown(true), 180);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="grid min-h-screen place-items-center bg-paper" role="status" aria-label="Loading">
      {shown && <LogoMark live className="h-14 w-14" />}
    </div>
  );
}

/** Wait inside the console, where the navigation stays in place. */
export function ViewLoader() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <div className="skeleton h-11 w-64" />
      <div className="skeleton h-72" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading">
      <div className="skeleton h-11 w-72" />
      <div className="skeleton h-24" />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="skeleton h-72" />
        <div className="skeleton h-72" />
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton h-24" />
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 4, cols = "md:grid-cols-2" }) {
  return (
    <div className={cn("grid gap-5", cols)} role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton h-52" />
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <div className="skeleton h-11 w-2/3 max-w-xl" />
      <div className="skeleton h-10 w-80" />
      <div className="skeleton h-[460px]" />
    </div>
  );
}
