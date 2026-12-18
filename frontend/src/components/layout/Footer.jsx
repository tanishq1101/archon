import { Link } from "react-router-dom";
import Logo from "@/components/common/Logo";

const COLS = [
  [
    "Platform",
    [
      ["3D Walkthrough", "/#hero-3d"],
      ["Thesis & Mandate", "/#thesis"],
      ["Architecture Reel", "/#architecture"],
      ["Editorial Gallery", "/#gallery"],
      ["Governance", "/#governance"],
    ],
  ],
  [
    "Console",
    [
      ["Command Center", "/app"],
      ["New Mission", "/app/missions/new"],
      ["Context Vault", "/app/vault"],
      ["Review Gate", "/app/review"],
    ],
  ],
  [
    "Collective",
    [
      ["Community Dispatches", "/app/community"],
      ["Blueprints Library", "/app/blueprints"],
      ["Builders & Guilds", "/app/guilds"],
      ["Privacy & Terms", "/privacy"],
    ],
  ],
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-forest-deep text-paper-200">
      <div className="mx-auto max-w-[1380px] px-5 py-16 md:px-10 md:py-20">
        <div className="grid gap-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Logo dark />
            <p className="mt-5 max-w-sm text-[14.5px] leading-7 text-paper-300/80">
              Institutional orchestration for autonomous coding agents and the global engineering collective building
              verifiable software at scale.
            </p>
            <div className="mt-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-sig-light">
              <span className="h-1.5 w-1.5 rounded-full bg-go-light" />
              Zurich · San Francisco · London · Tokyo
            </div>
          </div>
          {COLS.map(([title, links]) => (
            <div key={title}>
              <div className="mb-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">{title}</div>
              <ul className="space-y-2.5">
                {links.map(([label, href]) => (
                  <li key={label}>
                    {href.startsWith("/#") ? (
                      <a href={href} className="text-[14px] text-paper-200/80 transition-colors hover:text-white">
                        {label}
                      </a>
                    ) : (
                      <Link to={href} className="text-[14px] text-paper-200/80 transition-colors hover:text-white">
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-paper-300/60 md:flex-row">
          <span>© {new Date().getFullYear()} Archon Collective · Bring your own model via OpenRouter</span>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-paper-100">Privacy</Link>
            <Link to="/terms" className="hover:text-paper-100">Terms</Link>
            <span>Edition IV · Institutional</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
