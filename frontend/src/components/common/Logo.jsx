import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Institutional architectural crest: interlocking keystone arch & bronze meridian. */
export function LogoMark({ className = "h-7 w-7", live = false, dark = false }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill={dark ? "#162A23" : "#0D1915"} />
      <rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#A88346" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M18 46L32 16L46 46" fill="none" stroke="#F8F7F3" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 36H40" fill="none" stroke="#CCA96A" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="32" cy="16" r="3" fill="#CCA96A">
        {live && <animate attributeName="opacity" values="0.65;1;0.65" dur="2.8s" repeatCount="indefinite" />}
      </circle>
    </svg>
  );
}

export default function Logo({ to = "/", className, live, dark = false }) {
  return (
    <Link to={to} className={cn("group flex items-center gap-2.5", className)} aria-label="Archon home">
      <LogoMark className="h-7 w-7 transition-transform duration-300 group-hover:scale-[1.04]" live={live} dark={dark} />
      <span className={cn("font-serif text-[23px] font-medium tracking-[-0.02em] leading-none", dark ? "text-paper-50" : "text-ink")}>
        Archon
      </span>
    </Link>
  );
}
