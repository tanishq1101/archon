import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";

const LINKS = [
  ["01", "Failure log", "/#log"],
  ["02", "Method", "/#method"],
  ["03", "Board", "/#board"],
  ["04", "Spec sheet", "/#spec"],
];

export default function MarketingNav() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const cta = user ? { to: "/app", label: "Open console" } : { to: "/sign-in", label: "Open console" };

  return (
    <header className="sticky top-0 z-40 border-b border-ink bg-paper/95 backdrop-blur-[2px]">
      <div className="hidden border-b border-line bg-ink px-5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-paper-200 md:block">
        <div className="mx-auto flex max-w-[1360px] justify-between">
          <span>Archon · dispatch for AI coding agents</span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse bg-sig" /> Works with Claude Code · Codex CLI · Cursor · Copilot agent · Gemini CLI · Aider
          </span>
        </div>
      </div>
      <nav className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-5 md:px-8">
        <Logo live />
        <div className="hidden h-full items-stretch md:flex">
          {LINKS.map(([n, label, href]) => (
            <a key={href} href={href} className="group flex items-center gap-2 border-l border-line px-5 text-[13px] font-medium text-ink-2 last:border-r hover:bg-paper-50 hover:text-ink">
              <span className="font-mono text-[10.5px] text-ink-4 group-hover:text-sig">{n}</span>
              {label}
            </a>
          ))}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {!user && (
            <Link to="/sign-in" className="btn-quiet">
              Sign in
            </Link>
          )}
          <Link to={cta.to} className="btn-primary">
            <span className="h-2 w-2 bg-sig" /> {cta.label}
          </Link>
        </div>
        <button className="btn-quiet md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>
      {open && (
        <div className="border-t border-ink bg-paper-50 md:hidden">
          {LINKS.map(([n, label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 border-b border-line px-5 py-3.5 text-[15px] font-medium">
              <span className="font-mono text-[11px] text-ink-4">{n}</span>
              {label}
            </a>
          ))}
          <div className="flex gap-2 p-4">
            {!user && (
              <Link to="/sign-in" className="btn-ghost flex-1">
                Sign in
              </Link>
            )}
            <Link to={cta.to} className="btn-primary flex-1">
              <span className="h-2 w-2 bg-sig" /> {cta.label}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
