import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Precision dual-arc orbital SVG spinner for inline controls & buttons.
 */
export function Spinner({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("inline-block shrink-0 animate-spin", className)}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="2.1"
      />
      <path
        d="M12 2.75A9.25 9.25 0 0 1 21.25 12"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="2.75" r="1.35" fill="currentColor" />
    </svg>
  );
}

const BOOT_PHASES = [
  "Initializing control plane",
  "Synchronizing work graphs",
  "Mounting review gate",
];

/**
 * Full-screen architectural Meridian workspace bootstrap loader.
 * Draws the Meridian crest in SVG, rotates fine meridian orbital tracks,
 * and cycles live telemetry phrases.
 */
export function MeridianLoader({ label, fullscreen = true }) {
  const [phaseIdx, setPhaseIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setPhaseIdx((i) => (i + 1) % BOOT_PHASES.length), 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className={cn(
        "grid-paper relative grid place-items-center overflow-hidden bg-paper px-6 text-ink",
        fullscreen ? "min-h-screen" : "min-h-[48vh] rounded-3xl",
      )}
      role="status"
      aria-live="polite"
    >
      {/* Subtle warm radial ambient aura */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(168,131,70,0.09) 0%, rgba(13,25,21,0.02) 45%, transparent 72%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center text-center"
      >
        {/* Orbital Meridian Emblem */}
        <div className="relative grid h-24 w-24 place-items-center">
          {/* Outer slow-rotating dashed champagne meridian ring */}
          <svg
            viewBox="0 0 96 96"
            className="absolute inset-0 h-full w-full animate-orbit"
            aria-hidden="true"
          >
            <circle
              cx="48"
              cy="48"
              r="45"
              fill="none"
              stroke="#A88346"
              strokeOpacity="0.32"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <circle cx="48" cy="3" r="2.4" fill="#A88346" />
          </svg>

          {/* Counter-rotating subtle emerald arc */}
          <svg
            viewBox="0 0 96 96"
            className="absolute inset-0 h-full w-full animate-orbit-reverse"
            aria-hidden="true"
          >
            <path
              d="M48 9 A39 39 0 0 1 87 48"
              fill="none"
              stroke="#165B42"
              strokeOpacity="0.48"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Center Architectural Crest */}
          <svg viewBox="0 0 64 64" className="relative h-14 w-14 shadow-panel rounded-2xl" aria-hidden="true">
            <rect width="64" height="64" rx="14" fill="#0D1915" />
            <rect
              x="2.25"
              y="2.25"
              width="59.5"
              height="59.5"
              rx="11.75"
              fill="none"
              stroke="#A88346"
              strokeOpacity="0.55"
              strokeWidth="1.5"
            />
            <motion.path
              d="M18 47V30C18 22.268 24.268 16 32 16C39.732 16 46 22.268 46 30V47H18Z"
              fill="none"
              stroke="#F8F7F3"
              strokeWidth="2.6"
              strokeLinejoin="round"
              initial={{ pathLength: 0.15, opacity: 0.45 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.35, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
            />
            <line x1="32" y1="10" x2="32" y2="54" stroke="#CCA96A" strokeWidth="2.1" strokeLinecap="round" />
            <motion.circle
              cx="32"
              cy="16"
              r="3.4"
              fill="#CCA96A"
              animate={{ scale: [0.85, 1.2, 0.85], opacity: [0.65, 1, 0.65] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            />
          </svg>
        </div>

        <div className="mt-5 font-serif text-[26px] tracking-[-0.02em] text-ink">Meridian</div>

        {/* Sleek Bronze Sweeping Track */}
        <div className="mt-3.5 h-[3px] w-44 overflow-hidden rounded-full bg-paper-200">
          <div className="h-full w-1/2 animate-scan rounded-full bg-gradient-to-r from-transparent via-sig to-forest" />
        </div>

        <div className="mt-3 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-3">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-go" />
          <span>{label || BOOT_PHASES[phaseIdx]}</span>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Compact route-transition loader inside the console shell.
 */
export function ViewLoader({ label = "Loading workspace view" }) {
  return (
    <div className="grid min-h-[46vh] place-items-center py-12" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex items-center gap-2.5">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="flex items-center gap-2.5"
              initial={{ opacity: 0.35, y: 0 }}
              animate={{ opacity: [0.35, 1, 0.35], y: [0, -4, 0] }}
              transition={{ duration: 1.15, delay: i * 0.18, repeat: Infinity, ease: "easeInOut" }}
            >
              <span
                className={cn(
                  "h-3 w-8 rounded-md border shadow-sm",
                  i === 0
                    ? "border-forest/20 bg-forest"
                    : i === 1
                      ? "border-sig/40 bg-sig"
                      : "border-go/30 bg-go",
                )}
              />
              {i < 2 && <span className="h-px w-4 bg-ink/25" />}
            </motion.div>
          ))}
        </div>
        <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-3">
          <Spinner className="h-3.5 w-3.5 text-sig-deep" />
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Optical scanning loader used during Review Gate audit & Vault streaming before first token.
 */
export function AuditScanLoader({ label = "Scanning diff against acceptance criteria", sub = "Checking secret hygiene, SQL parameterization & scope bounds" }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-forest p-5 text-paper-50 shadow-card" role="status">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-sig-light">
          <Spinner className="h-3.5 w-3.5 text-sig-light" />
          <span>{label}</span>
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-go-light">
          Live Scan
        </span>
      </div>

      {/* Animated optical laser scan bars */}
      <div className="relative mt-4 space-y-2 overflow-hidden rounded-xl bg-forest-deep/80 p-3.5">
        <motion.div
          className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-go-light/25 to-transparent"
          animate={{ x: ["-100%", "480%"] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
        />
        {[78, 92, 64, 85].map((w, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <span className="h-2 w-6 rounded bg-white/10" />
            <div className="h-2 rounded-full bg-white/10" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>

      <p className="mt-3 font-mono text-[11px] text-paper-300/75">{sub}</p>
    </div>
  );
}

/**
 * Structured shimmering skeleton for Command Center metrics & panels.
 */
export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading Command Center">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="skeleton-dark h-36 p-6">
          <div className="h-3 w-24 rounded-full bg-white/10" />
          <div className="mt-5 h-10 w-16 rounded-xl bg-white/10" />
          <div className="mt-4 h-3 w-40 rounded-full bg-white/10" />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-36 p-6">
            <div className="h-3 w-24 rounded-full bg-paper-300/60" />
            <div className="mt-5 h-10 w-20 rounded-xl bg-paper-300/60" />
            <div className="mt-4 h-3 w-36 rounded-full bg-paper-300/50" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <div className="skeleton h-64" />
          <div className="skeleton h-52" />
        </div>
        <div className="space-y-6">
          <div className="skeleton h-64" />
          <div className="skeleton h-52" />
        </div>
      </div>
    </div>
  );
}

/**
 * Structured shimmering card-grid skeleton for Missions, Blueprints, and Groups.
 */
export function CardGridSkeleton({ count = 4, cols = "md:grid-cols-2" }) {
  return (
    <div className={cn("grid gap-5", cols)} aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-line bg-paper-50 shadow-card">
          <div className="skeleton-dark h-36 rounded-none border-0" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-6 w-3/4 rounded-lg" />
            <div className="skeleton h-4 w-full rounded-lg" />
            <div className="skeleton h-4 w-2/3 rounded-lg" />
            <div className="flex gap-2 pt-2">
              <div className="skeleton h-5 w-16 rounded-full" />
              <div className="skeleton h-5 w-20 rounded-full" />
              <div className="skeleton h-5 w-14 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Structured shimmering skeleton for MissionDetail view.
 */
export function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-3 border-b border-line pb-6">
        <div className="skeleton h-5 w-36 rounded-full" />
        <div className="skeleton h-11 w-2/3 max-w-xl rounded-xl" />
        <div className="skeleton h-5 w-full max-w-2xl rounded-lg" />
      </div>
      <div className="flex flex-wrap justify-between gap-3">
        <div className="skeleton h-10 w-80 rounded-full" />
        <div className="skeleton h-10 w-72 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div className="skeleton h-[460px]" />
        <div className="space-y-4">
          <div className="skeleton h-56" />
          <div className="skeleton h-44" />
        </div>
      </div>
    </div>
  );
}
