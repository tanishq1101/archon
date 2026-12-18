import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";

export function CountUp({ value = 0, format = (v) => Math.round(v).toLocaleString() }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, format);
  useEffect(() => {
    const controls = animate(mv, value, { duration: 1.0, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span className="num">{text}</motion.span>;
}

/** Refined segmented progress bar in forest obsidian and brushed bronze. */
export function Meter({ percent = 0, cells = 20, className = "" }) {
  const filled = Math.round((Math.min(100, Math.max(0, percent)) / 100) * cells);
  return (
    <div className={`flex gap-[3px] ${className}`} aria-label={`${percent}%`}>
      {Array.from({ length: cells }, (_, i) => (
        <motion.span
          key={i}
          className={`h-2 flex-1 rounded-full ${i < filled ? (i === filled - 1 && filled < cells ? "bg-sig" : "bg-forest") : "bg-paper-200"}`}
          initial={{ opacity: 0, scaleY: 0.4 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={{ delay: i * 0.018, duration: 0.35 }}
        />
      ))}
    </div>
  );
}

export function ProgressBar({ percent = 0, className = "" }) {
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-paper-200 ${className}`}>
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-forest to-sig"
        initial={{ width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
