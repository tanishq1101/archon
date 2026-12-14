import { useId } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function LogoMark({ className = "h-7 w-7" }) {
  // A unique id per instance: a gradient defined inside a display:none copy
  // (the hidden desktop sidebar on mobile) would otherwise blank every other copy.
  const gid = `archon-g-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB547" />
          <stop offset="1" stopColor="#FF6A3D" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0D1017" stroke="rgba(255,255,255,.08)" />
      <path d="M32 11 52 46H12Z" fill="none" stroke={`url(#${gid})`} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="32" cy="34" r="5" fill="#5EE6D0" />
    </svg>
  );
}

export default function Logo({ to = "/", className }) {
  return (
    <Link to={to} className={cn("group flex items-center gap-2.5", className)} aria-label="Archon home">
      <LogoMark className="h-7 w-7 transition-transform duration-500 group-hover:rotate-[120deg]" />
      <span className="text-[15px] font-semibold tracking-tight text-fog">
        Archon<span className="text-ember">.</span>
      </span>
    </Link>
  );
}
