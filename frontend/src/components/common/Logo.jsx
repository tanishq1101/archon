import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Meridian architectural crest: twin-vault arch, prime-meridian brass needle & luminous keystone. */
export function LogoMark({ className = "h-7 w-7", live = false, dark = false }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill={dark ? "#132620" : "#0D1915"} />
      <rect
        x="2.25"
        y="2.25"
        width="59.5"
        height="59.5"
        rx="11.75"
        fill="none"
        stroke="#A88346"
        strokeOpacity="0.52"
        strokeWidth="1.5"
      />
      {/* Outer & inner architectural arch */}
      <path
        d="M18 47V30C18 22.268 24.268 16 32 16C39.732 16 46 22.268 46 30V47H18Z"
        fill="none"
        stroke="#F8F7F3"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M22.5 43V30.5C22.5 25.253 26.753 21 32 21C37.247 21 41.5 25.253 41.5 30.5V43H22.5Z"
        fill="none"
        stroke="#F8F7F3"
        strokeOpacity="0.38"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Prime meridian vertical brass axis */}
      <line x1="32" y1="10" x2="32" y2="54" stroke="#CCA96A" strokeWidth="2.1" strokeLinecap="round" />
      {/* Luminous keystone beacon */}
      <circle cx="32" cy="16" r="3.4" fill="#CCA96A">
        {live && <animate attributeName="opacity" values="0.6;1;0.6" dur="2.6s" repeatCount="indefinite" />}
      </circle>
    </svg>
  );
}

export default function Logo({ to = "/", className, live, dark = false }) {
  return (
    <Link to={to} className={cn("group flex items-center gap-2.5", className)} aria-label="Meridian home">
      <LogoMark className="h-7 w-7 transition-transform duration-300 group-hover:scale-[1.05]" live={live} dark={dark} />
      <span className={cn("font-serif text-[23px] font-medium tracking-[-0.02em] leading-none", dark ? "text-paper-50" : "text-ink")}>
        Meridian
      </span>
    </Link>
  );
}
