import { Link } from "react-router-dom";
import Logo from "@/components/common/Logo";

export default function Footer() {
  return (
    <footer className="relative border-t border-white/[0.06] px-6 pb-10 pt-14">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-fog-3">
            Mission control for AI coding agents. Specs in, verified code out.
          </p>
        </div>
        {[
          ["Product", [["Spec compiler", "/#product"], ["Work graph", "/#product"], ["Review gate", "/#product"], ["Context vault", "/#product"]]],
          ["Workflow", [["The loop", "/#loop"], ["Principles", "/#principles"], ["FAQ", "/#faq"]]],
          ["Legal", [["Privacy", "/privacy"], ["Terms", "/terms"]]],
        ].map(([title, links]) => (
          <div key={title}>
            <div className="label mb-4">{title}</div>
            <ul className="space-y-2.5">
              {links.map(([label, href]) => (
                <li key={label}>
                  {href.startsWith("/#") ? (
                    <a href={href} className="text-sm text-fog-3 transition-colors hover:text-fog">{label}</a>
                  ) : (
                    <Link to={href} className="text-sm text-fog-3 transition-colors hover:text-fog">{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-14 flex max-w-6xl flex-col justify-between gap-3 border-t border-white/[0.05] pt-6 text-xs text-fog-4 md:flex-row">
        <span>© {new Date().getFullYear()} Archon. Bring your own model via OpenRouter.</span>
        <span className="font-mono">v2.0 · spec → graph → gate</span>
      </div>
    </footer>
  );
}
