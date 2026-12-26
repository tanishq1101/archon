import { useEffect, useState } from "react";
import { LogoMark } from "@/components/common/Logo";
import { cn } from "@/lib/utils";

/** Clean architectural spinner matching Meridian's ink & brass palette. */
export function Spinner({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn("inline-block shrink-0 animate-spin", className)} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2.2" />
      <path d="M12 3a9 9 0 0 1 8.5 6.1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="3" r="1.4" fill="#A88346" />
    </svg>
  );
}

/** Whole-page wait with Meridian orbital crest & brass progress sweep. */
export function PageLoader({ label = "Loading Meridian", immediate = false }) {
  const [shown, setShown] = useState(immediate);
  useEffect(() => {
    if (immediate) return undefined;
    const id = setTimeout(() => setShown(true), 150);
    return () => clearTimeout(id);
  }, [immediate]);

  return (
    <div className="grid min-h-screen place-items-center bg-paper arch-grid px-6" role="status" aria-label={label}>
      <div className={cn("flex flex-col items-center transition-opacity duration-300", shown ? "opacity-100" : "opacity-0")}>
        <div className="relative grid h-24 w-24 place-items-center">
          <svg viewBox="0 0 96 96" className="absolute inset-0 h-full w-full animate-meridian-orbit" aria-hidden="true">
            <circle cx="48" cy="48" r="44" fill="none" stroke="rgba(13, 25, 21, 0.12)" strokeWidth="1.25" strokeDasharray="3 5" />
            <path d="M48 4 A44 44 0 0 1 92 48" fill="none" stroke="#A88346" strokeWidth="2" strokeLinecap="round" />
            <circle cx="92" cy="48" r="3" fill="#165B42" />
          </svg>
          <LogoMark live className="h-12 w-12 shadow-card" />
        </div>
        <div className="mt-6 w-36">
          <div className="loader-track" />
        </div>
        <span className="mt-3 font-mono text-[11.5px] uppercase tracking-[0.16em] text-ink-3">{label}</span>
      </div>
    </div>
  );
}

/** Isometric 3D-perspective placeholder shown while the Three.js scene mounts. */
export function SceneLoader({ className }) {
  const delays = [0, 120, 240, 180, 300, 420, 360, 480, 600];
  return (
    <div className={cn("relative grid h-full w-full place-items-center overflow-hidden", className)} role="status" aria-label="Loading 3D scene">
      <div className="relative flex flex-col items-center">
        <div className="isometric-stage grid grid-cols-3 gap-3.5 p-4">
          {delays.map((delay, i) => (
            <div
              key={i}
              style={{ animationDelay: `${delay}ms` }}
              className={cn(
                "h-11 w-16 rounded-md border shadow-card animate-tile-pulse sm:h-14 sm:w-20",
                i % 3 === 0 ? "border-go/25 bg-go/15" : "border-ink/10 bg-paper-50/85",
              )}
            />
          ))}
        </div>
        <div className="mt-4 w-32">
          <div className="loader-track" />
        </div>
      </div>
    </div>
  );
}

/** Wait inside the console, where the navigation stays in place. */
export function ViewLoader() {
  return (
    <div className="space-y-6 animate-strip-in" role="status" aria-label="Loading">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2.5">
          <div className="skeleton h-10 w-56" />
          <div className="skeleton h-4 w-80 max-w-full" />
        </div>
        <div className="skeleton hidden h-10 w-32 rounded-full sm:block" />
      </div>
      <div className="loader-track" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="skeleton h-56" />
        <div className="skeleton h-56" style={{ animationDelay: "120ms" }} />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-10 animate-strip-in" role="status" aria-label="Loading">
      <div className="rounded-2xl bg-sage/60 p-6 sm:p-9">
        <div className="skeleton-sage h-10 w-72 max-w-full" />
        <div className="skeleton-sage mt-5 h-24 w-full" />
        <div className="mt-4 flex gap-3">
          <div className="skeleton-sage h-11 w-36 rounded-full" />
          <div className="skeleton-sage h-11 w-44 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-20" />
          <div className="skeleton h-20" style={{ animationDelay: "100ms" }} />
          <div className="skeleton h-20" style={{ animationDelay: "200ms" }} />
        </div>
        <div className="space-y-4">
          <div className="skeleton h-8 w-44" />
          <div className="skeleton h-24" />
          <div className="skeleton h-24" style={{ animationDelay: "140ms" }} />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3 animate-strip-in" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-6 rounded-xl border border-line bg-paper-50 p-5">
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-5 w-2/3 max-w-md" style={{ animationDelay: `${i * 90}ms` }} />
            <div className="skeleton h-4 w-1/2 max-w-xs" style={{ animationDelay: `${i * 90 + 60}ms` }} />
          </div>
          <div className="skeleton hidden h-16 w-28 shrink-0 rounded-lg sm:block" style={{ animationDelay: `${i * 90 + 100}ms` }} />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 4, cols = "md:grid-cols-2" }) {
  return (
    <div className={cn("grid gap-5 animate-strip-in", cols)} role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-line bg-paper-50">
          <div className="skeleton h-36 rounded-none" style={{ animationDelay: `${i * 80}ms` }} />
          <div className="space-y-3 p-5">
            <div className="skeleton h-6 w-3/4" style={{ animationDelay: `${i * 80 + 60}ms` }} />
            <div className="skeleton h-4 w-full" style={{ animationDelay: `${i * 80 + 120}ms` }} />
            <div className="skeleton h-4 w-2/3" style={{ animationDelay: `${i * 80 + 160}ms` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-6 animate-strip-in" role="status" aria-label="Loading">
      <div className="skeleton h-4 w-28" />
      <div className="skeleton h-11 w-2/3 max-w-xl" />
      <div className="skeleton h-10 w-80 rounded-full" />
      <div className="loader-track" />
      <div className="skeleton h-[420px]" />
    </div>
  );
}
