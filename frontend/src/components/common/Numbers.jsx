import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";

export function CountUp({ value = 0, format = (v) => Math.round(v).toLocaleString() }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, format);
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span className="num">{text}</motion.span>;
}

/** Segmented meter: one cell per 5%, filled cells in ink, the leading edge in signal. */
export function Meter({ percent = 0, cells = 20, className = "" }) {
  const filled = Math.round((Math.min(100, Math.max(0, percent)) / 100) * cells);
  return (
    <div className={`flex gap-[2px] ${className}`} aria-label={`${percent}%`}>
      {Array.from({ length: cells }, (_, i) => (
        <motion.span
          key={i}
          className={`h-2.5 flex-1 ${i < filled ? (i === filled - 1 && filled < cells ? "bg-sig" : "bg-ink") : "bg-paper-300/70"}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.02 }}
        />
      ))}
    </div>
  );
}

export function ProgressBar({ percent = 0, className = "" }) {
  return (
    <div className={`h-1 bg-paper-300/70 ${className}`}>
      <motion.div
        className="h-full bg-ink"
        initial={{ width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
      />
    </div>
  );
}
