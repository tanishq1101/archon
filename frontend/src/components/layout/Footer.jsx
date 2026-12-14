import { Link } from "react-router-dom";
import Logo from "@/components/common/Logo";

const COLS = [
  ["Product", [["Failure log", "/#log"], ["Method", "/#method"], ["Board", "/#board"], ["Spec sheet", "/#spec"]]],
  ["Console", [["Command center", "/app"], ["New mission", "/app/missions/new"], ["Context vault", "/app/vault"], ["Review gate", "/app/review"]]],
  ["Legal", [["Privacy", "/privacy"], ["Terms", "/terms"]]],
];

export default function Footer() {
  return (
    <footer className="border-t border-ink bg-paper">
      <div className="mx-auto grid max-w-[1360px] md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="border-b border-line px-5 py-8 md:border-b-0 md:border-r md:px-8">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-ink-2">
            Plans the work your coding agents do and holds every diff until it proves the checks pass.
          </p>
        </div>
        {COLS.map(([title, links]) => (
          <div key={title} className="border-b border-line px-5 py-8 md:border-b-0 md:border-r md:px-8 md:last:border-r-0">
            <div className="label mb-4">{title}</div>
            <ul className="space-y-2">
              {links.map(([label, href]) => (
                <li key={label}>
                  {href.startsWith("/#") ? (
                    <a href={href} className="text-sm text-ink-2 hover:text-ink hover:underline hover:decoration-sig hover:decoration-2 hover:underline-offset-4">{label}</a>
                  ) : (
                    <Link to={href} className="text-sm text-ink-2 hover:text-ink hover:underline hover:decoration-sig hover:decoration-2 hover:underline-offset-4">{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-2 px-5 py-4 font-mono text-[11px] uppercase tracking-wider text-ink-3 md:flex-row md:px-8">
          <span>© {new Date().getFullYear()} Archon · bring your own model via OpenRouter</span>
          <span>Rev 3.0 · spec / graph / gate</span>
        </div>
      </div>
    </footer>
  );
}
