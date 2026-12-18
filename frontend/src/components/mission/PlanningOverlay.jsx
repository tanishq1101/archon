import { AnimatePresence, motion } from "framer-motion";
import { Network } from "lucide-react";

export default function PlanningOverlay({ open }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/65 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-forest p-8 text-center text-paper-50 shadow-2xl"
          >
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sig/20 text-sig-light ring-1 ring-sig/40">
              <Network className="h-6 w-6 animate-pulse" />
            </div>
            <h3 className="title mt-5 text-[28px] text-paper-50">Composing Work Graph</h3>
            <p className="mt-2 text-sm leading-6 text-paper-200/75">
              Partitioning your charter into orthogonal agent units, resolving dependencies, and calculating parallel waves…
            </p>
            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/2 animate-scan rounded-full bg-sig-light" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
