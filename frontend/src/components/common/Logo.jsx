import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Three flight strips in a bay; the live one is signal orange. */
export function LogoMark({ className = "h-6 w-6", live = false }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" fill="#151513" />
      <rect x="12" y="15" width="40" height="7" fill="#ECE9E1" />
      <rect x="12" y="28.5" width="28" height="7" fill="#FF4F00">
        {live && <animate attributeName="width" values="28;40;28" dur="2.4s" repeatCount="indefinite" />}
      </rect>
      <rect x="12" y="42" width="34" height="7" fill="#ECE9E1" />
    </svg>
  );
}

export default function Logo({ to = "/", className, live }) {
  return (
    <Link to={to} className={cn("group flex items-center gap-2", className)} aria-label="Archon home">
      <LogoMark className="h-6 w-6" live={live} />
      <span className="display text-[22px] leading-none text-ink">Archon</span>
    </Link>
  );
}
