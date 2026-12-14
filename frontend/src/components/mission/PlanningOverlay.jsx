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
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-paper/85 px-4 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" aria-live="polite">
          <motion.div initial={{ y: 10 }} animate={{ y: 0 }} className="w-full max-w-md border border-ink bg-paper-50 shadow-[6px_6px_0_0_#151513]">
            <div className="flex items-center justify-between bg-ink px-4 py-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-paper-50">Planning work graph</span>
              <span className="h-2 w-2 animate-pulse bg-sig" />
            </div>
            <div className="relative h-1 overflow-hidden bg-paper-200">
              <span className="absolute inset-y-0 w-1/3 animate-scan bg-sig" />
            </div>
            <ol className="p-4 font-mono text-[12.5px]">
              {LINES.map((l, k) => (
                <li key={l} className={cn(k > i && "text-ink-4", k === i && "text-ink", k < i && "text-ink-3")}>
                  <span className={cn("mr-3 inline-block w-8", k < i ? "text-go" : k === i ? "text-sig" : "")}>{k < i ? "[ok]" : k === i ? "[..]" : "[  ]"}</span>
                  {l}
                  {k === i && <span className="ml-0.5 animate-blink">_</span>}
                </li>
              ))}
            </ol>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function cn(...c) {
  return c.filter(Boolean).join(" ");
}
