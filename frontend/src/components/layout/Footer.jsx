import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight, CheckCircle2, Copy, ShieldCheck, Terminal } from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/common/Logo";
import { HEALTH_LABEL, useHealth } from "@/hooks/useHealth";
import { cn } from "@/lib/utils";

const COLS = [
  [
    "Platform",
    [
      ["3D Architecture Overview", "/#hero-3d"],
      ["Interactive Live Walkthrough", "/#walkthrough-film"],
      ["Why Meridian & Use Cases", "/#use-cases"],
      ["5-Step Creation Guide", "/#how-to-create"],
      ["Interactive Demo Samples", "/#demo-samples"],
      ["Systems & Studio Gallery", "/#gallery"],
    ],
  ],
  [
    "Console",
    [
      ["Command Center", "/app"],
      ["Create New Mission", "/app/missions/new"],
      ["Mission Portfolio", "/app/missions"],
      ["Context Vault & AGENTS.md", "/app/vault"],
      ["Diff Review Gate", "/app/review"],
    ],
  ],
  [
    "Collective",
    [
      ["Engineering Posts & Guides", "/app/community"],
      ["Agent Blueprints Library", "/app/blueprints"],
      ["Domain Working Groups", "/app/guilds"],
      ["Security & Architecture", "/#governance"],
    ],
  ],
  [
    "Legal & Governance",
    [
      ["Privacy Policy", "/privacy"],
      ["Terms & Conditions", "/terms"],
      ["BYOK & Zero-Training Policy", "/privacy#model-routing"],
      ["Data Export & Hard Deletion", "/privacy#retention-deletion"],
      ["Acceptable Agent Use", "/terms#acceptable-use"],
      ["Review Gate Disclaimer", "/terms#review-disclaimer"],
    ],
  ],
];

const PIPELINE = ["01 Context Vault", "02 Spec Charter", "03 Parallel DAG", "04 Review Gate"];

export default function Footer() {
  const health = useHealth();
  const badge = HEALTH_LABEL[health.status] || HEALTH_LABEL.checking;

  const copyQuickStart = () => {
    navigator.clipboard
      .writeText("./scripts/start.sh")
      .then(() => toast.success("Local quick-start command copied"));
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer id="site-footer" className="border-t border-white/10 bg-forest-deep text-paper-200">
      {/* Top Pipeline & Quick-Start Strip */}
      <div className="border-b border-white/10 bg-forest-mid/55">
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-4 px-5 py-6 md:px-10 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">
              Delivery Loop:
            </span>
            {PIPELINE.map((stage, i) => (
              <span key={stage} className="flex items-center gap-2">
                <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-paper-100">
                  {stage}
                </span>
                {i < PIPELINE.length - 1 && <span className="font-mono text-xs text-sig-light">→</span>}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyQuickStart}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-2 font-mono text-[11.5px] text-paper-200 transition-colors hover:border-sig-light hover:text-white"
              title="Copy local quick-start command"
            >
              <Terminal className="h-3.5 w-3.5 text-go-light" />
              <span>./scripts/start.sh</span>
              <Copy className="h-3 w-3 text-paper-300/70" />
            </button>
            <Link
              to="/app"
              className="btn h-9 bg-paper-50 px-4 text-[12.5px] font-semibold text-forest hover:bg-sig-tint"
            >
              Open Console <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main 5-Column Directory */}
      <div className="mx-auto max-w-[1380px] px-5 py-16 md:px-10 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.55fr_1fr_1fr_1fr_1.1fr]">
          <div>
            <Logo dark />
            <p className="mt-5 max-w-sm text-[14px] leading-7 text-paper-300/85">
              Engineering control plane for autonomous coding agents. Ground specifications in your Context Vault,
              dispatch zero-collision parallel task waves, and gate every returned diff before merge.
            </p>

            <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-paper-100">
                <span className={cn("h-2 w-2 rounded-full", badge.dot)} />
                <CheckCircle2 className="h-3.5 w-3.5 text-go-light" />
                <span>{badge.text}</span>
              </div>
              <p className="text-[12.5px] leading-5 text-paper-300/75">
                Persistent SQLite &amp; Supabase RLS ready · OpenRouter BYOK · Private repositories &amp; diffs never used for model training.
              </p>
            </div>

            <div className="mt-5 flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-sig-light">
              <ShieldCheck className="h-3.5 w-3.5 text-sig-light" />
              Claude Code · Codex CLI · Cursor · Gemini CLI · Aider
            </div>
          </div>

          {COLS.map(([title, links]) => (
            <div key={title}>
              <div className="mb-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">{title}</div>
              <ul className="space-y-2.5">
                {links.map(([label, to]) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-[13.5px] text-paper-200/80 transition-colors hover:text-white hover:underline hover:decoration-sig-light hover:underline-offset-4"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Compliance & Copyright Bar */}
        <div className="mt-16 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-paper-300/65 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© {new Date().getFullYear()} Meridian Engineering Control Plane</span>
            <span className="hidden text-white/20 sm:inline">·</span>
            <span>Bring Your Own Model via OpenRouter</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy" className="text-paper-200 transition-colors hover:text-sig-light">
              Privacy Policy
            </Link>
            <Link to="/terms" className="text-paper-200 transition-colors hover:text-sig-light">
              Terms &amp; Conditions
            </Link>
            <Link to="/#governance" className="text-paper-200 transition-colors hover:text-sig-light">
              Governance
            </Link>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[10px] text-paper-100 transition-colors hover:border-sig-light hover:text-white"
              aria-label="Scroll back to top"
            >
              Top <ArrowUp className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
