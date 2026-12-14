import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const LINES = [
  "Reading mission spec",
  "Extracting contracts and shared types",
  "Sizing units for single agent sessions",
  "Wiring dependencies",
  "Checking for cycles",
  "Computing waves and critical path",
];

export default function PlanningOverlay({ open }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!open) return undefined;
    setI(0);
    const id = setInterval(() => setI((v) => Math.min(v + 1, LINES.length - 1)), 1400);
    return () => clearInterval(id);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="flex flex-col items-center px-6 text-center">
            <div className="relative h-40 w-40">
              {[0, 1, 2].map((r) => (
                <motion.span
                  key={r}
                  className="absolute inset-0 rounded-full border border-ember/40"
                  animate={{ rotate: r % 2 ? -360 : 360, scale: [1 - r * 0.18, 1.04 - r * 0.18, 1 - r * 0.18] }}
                  transition={{ rotate: { duration: 8 + r * 4, repeat: Infinity, ease: "linear" }, scale: { duration: 2.4, repeat: Infinity } }}
                  style={{ borderStyle: r === 1 ? "dashed" : "solid" }}
                />
              ))}
              {Array.from({ length: 6 }).map((_, k) => (
                <motion.span
                  key={k}
                  className="absolute left-1/2 top-1/2 h-2 w-2 rounded-sm bg-amber"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3 + k * 0.4, repeat: Infinity, ease: "linear" }}
                  style={{ transformOrigin: `${-30 - k * 6}px 0px` }}
                />
              ))}
              <span className="absolute inset-[38%] rounded-full bg-gradient-to-br from-amber to-ember shadow-[0_0_60px_rgba(255,106,61,.7)]" />
            </div>
            <h2 className="mt-10 text-xl font-semibold text-fog">Planning the work graph</h2>
            <div className="mt-3 h-6 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p key={i} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="font-mono text-sm text-fog-3">
                  {LINES[i]}…
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
