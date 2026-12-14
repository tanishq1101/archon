import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";

export function CountUp({ value = 0, format = (v) => Math.round(v).toLocaleString() }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, format);
  useEffect(() => {
    const controls = animate(mv, value, { duration: 1.1, ease: [0.2, 0.7, 0.2, 1] });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span>{text}</motion.span>;
}

export function Ring({ percent = 0, size = 56, stroke = 5, color = "#5EE6D0" }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.07)" strokeWidth={stroke} fill="none" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - Math.min(100, percent) / 100) }}
        transition={{ duration: 1.2, ease: [0.2, 0.7, 0.2, 1] }}
      />
    </svg>
  );
}

export function ProgressBar({ percent = 0, className = "" }) {
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-white/[0.06] ${className}`}>
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-amber to-ember"
        initial={{ width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
      />
    </div>
  );
}
