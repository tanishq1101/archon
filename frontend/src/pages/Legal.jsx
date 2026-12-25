import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  Lock,
  Printer,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import { download } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRIVACY_SECTIONS = [
  {
    id: "scope-architecture",
    num: "01",
    title: "Scope & Control-Plane Architecture",
    paragraphs: [
      "This Privacy Policy explains how Meridian (\"Meridian\", \"we\", \"our\", or \"the Platform\") collects, processes, stores, and protects information when you browse our website, operate the Meridian Console, query APIs, or participate in the Engineering Collective.",
      "Meridian operates strictly as a planning, specification, and diff-verification control plane. Your source code repositories and coding agent CLIs (such as Claude Code, Codex CLI, Cursor, Gemini CLI, or Aider) continue executing locally on your own workstation or CI runner. Meridian never clones or accesses your private Git repositories directly unless you explicitly paste a specification, vault document, or unified diff into the Console.",
    ],
  },
  {
    id: "data-collected",
    num: "02",
    title: "Information We Collect & Store",
    paragraphs: [
      "We minimize data collection strictly to the engineering artifacts you create and the credentials required to authenticate your workspace:",
    ],
    bullets: [
      "Account & Identity Metadata: When Clerk authentication is enabled, we verify your user ID (`sub`), display name, primary email address, and profile avatar URL via RS256 JSON Web Key Sets (JWKS). Passwords and MFA secrets are handled exclusively by Clerk and never touch Meridian servers.",
      "Workspace Engineering Artifacts: Mission intents, compiled Specification Charters, decomposed Work Graph units (titles, file globs, dependency edges, token estimates, status), Context Vault records (ADRs, API contracts, runbooks, compiled `AGENTS.md` files), and Review Gate verdict summaries.",
      "Submitted Code Diffs: Unified `git diff` payloads or code snippets submitted to `/api/ai/review` are processed transiently to compute verification verdicts. Meridian stores only the resulting verdict metadata (`PASS`, `NEEDS CHANGES`, `FAIL`, timestamp, and summary line) on the associated work unit—not raw full-repository source trees.",
      "Operational Telemetry: Structured server logs (`request_id`, HTTP method, route path, status code, latency in seconds, and authenticated `user_id`) for rate limiting, abuse prevention, and debugging. We do not log request bodies, bearer tokens, or API keys.",
    ],
  },
  {
    id: "local-vs-cloud",
    num: "03",
    title: "Local Demo Mode vs. Cloud Persistence",
    paragraphs: [
      "Meridian supports two clear storage modes, visible at all times in the Command Center status bar:",
    ],
    bullets: [
      "Local Persistent SQLite (`DATA_BACKEND=sqlite`): Default outside production. Stores your missions, units, vault documents, and community activity locally in `backend/.data/meridian.db` with zero external database setup (`DATA_BACKEND=memory` is used for ephemeral test runs).",
      "Managed Postgres (`DATA_BACKEND=supabase`): Persists records in Supabase PostgreSQL protected by Row-Level Security (`001_enable_rls.sql`). Every database query is strictly scoped by `user_id` so one workspace can never read, modify, or enumerate another tenant's missions or vault documents.",
    ],
  },
  {
    id: "model-routing",
    num: "04",
    title: "AI Model Providers & Your Data",
    paragraphs: [
      "Meridian does not train, fine-tune or sell models on your mission specifications, Context Vault records or submitted diffs. When a model provider is configured, the text needed for each request is sent to that provider, and the provider's terms govern what it does with it.",
    ],
    bullets: [
      "Deterministic Local Engine (`AI_PROVIDER=mock`): Executes 100% locally in Python with zero outbound network calls—ideal for air-gapped evaluation, automated tests, and offline planning.",
      "Google Gemini API: with a Gemini key configured, prompts, vault excerpts and diffs are sent over TLS to `generativelanguage.googleapis.com`. On Google's unpaid tier, Google may use this content to improve its products and human reviewers may read it. On the paid tier, Google states that it does not use it to improve its products. Do not submit confidential or personal information unless the deployment uses a paid key.",
      "Bring-Your-Own-Key OpenRouter (`AI_PROVIDER=openrouter`): Used when no Gemini key is set, or if Gemini fails. Prompts and diffs are transmitted over TLS 1.3 directly to OpenRouter (`https://openrouter.ai/api/v1/chat/completions`) using your configured primary and fallback models.",
      "Credential Hygiene Best Practice: Even with strict transport encryption, you should sanitize live production secrets (`sk_live_*`, database passwords, private PEM keys) before pasting diffs into any model-backed review workflow. Meridian's deterministic pre-scanner actively flags accidental secret strings.",
    ],
  },
  {
    id: "cookies-security",
    num: "05",
    title: "Authentication, Cookies & Zero Ad Tracking",
    paragraphs: [
      "Meridian does not use third-party advertising cookies, behavioral fingerprinting scripts, cross-site tracking pixels, or analytics brokers.",
      "Session tokens are minted per request via Clerk (or kept in browser memory during local demo mode) and attached via standard `Authorization: Bearer` headers. Functional browser storage (`localStorage` / `sessionStorage`) is used solely for session continuity and UI preferences.",
    ],
  },
  {
    id: "community-privacy",
    num: "06",
    title: "Community Collective & Shared Blueprints",
    paragraphs: [
      "Private workspace missions and Context Vault documents remain private by default.",
      "When you explicitly click \"Publish Blueprint\" or \"Publish Post\" in the Community Hub, only the public title, domain category, summary, sanitized mission intent, constraints, and tech stack tags you submit in the publish modal become visible to other platform members. Your private Context Vault documents and historical diff reviews are never attached to published blueprints.",
    ],
  },
  {
    id: "subprocessors",
    num: "07",
    title: "Infrastructure Subprocessors",
    paragraphs: [
      "In production cloud deployments, Meridian relies on a minimal, auditable set of infrastructure providers:",
    ],
    bullets: [
      "Clerk (Authentication & Identity Verification — United States / Global Edge)",
      "Supabase (Managed PostgreSQL Storage with Row-Level Security — Configurable Region)",
      "Google Gemini API (Language model — Invoked only when a Gemini key is configured)",
      "OpenRouter (User-Configured LLM API Gateway — Invoked only when `OPENROUTER_API_KEY` is enabled)",
      "Vercel / Cloud Container Host (HTTPS Frontend & FastAPI Stateless Compute)",
    ],
  },
  {
    id: "retention-deletion",
    num: "08",
    title: "Data Retention, Export & Permanent Deletion",
    paragraphs: [
      "You retain complete self-serve control over the lifecycle of your workspace records:",
    ],
    bullets: [
      "Instant Markdown Portability: Export any mission charter and full multi-wave handoff (`GET /api/missions/{id}/handoff`) or export your entire Context Vault (`GET /api/vault/export`) as portable `.md` files at any time.",
      "Immediate Hard Deletion: Deleting a mission (`DELETE /api/missions/{id}`), work unit (`DELETE /api/units/{id}`), or vault record (`DELETE /api/vault/{id}`) permanently removes those rows from active storage immediately rather than hiding them behind a soft-delete lock.",
      "Full Workspace Closure: Upon account deletion request, all associated tenant records are purged within 14 days.",
    ],
  },
  {
    id: "global-rights",
    num: "09",
    title: "Your Global Privacy Rights (GDPR, CCPA & India DPDP Act)",
    paragraphs: [
      "Regardless of your jurisdiction—including under the EU/UK General Data Protection Regulation (GDPR), the California Consumer Privacy Act (CCPA/CPRA), and India's Digital Personal Data Protection Act (DPDP Act)—you have the right to:",
    ],
    bullets: [
      "Access and export a machine-readable copy of all personal and workspace records we hold about you.",
      "Correct inaccurate account or workspace metadata directly in the Console.",
      "Erase your missions, Context Vault records, community posts, or entire account permanently.",
      "Withdraw consent or disconnect third-party model keys at any time without penalty.",
    ],
  },
  {
    id: "contact-privacy",
    num: "10",
    title: "Policy Updates & Privacy Contact",
    paragraphs: [
      "Material changes to this Privacy Policy will be reflected on this page with an updated effective date and revision stamp prior to taking effect.",
      "For privacy requests, Data Processing Addendum (DPA) inquiries, or security vulnerability disclosures, contact our Data Protection & Governance Desk at privacy@meridian.engineering or open a governance issue on our official GitHub repository.",
    ],
  },
];

const TERMS_SECTIONS = [
  {
    id: "agreement-mandate",
    num: "01",
    title: "Acceptance of Terms & Platform Mandate",
    paragraphs: [
      "These Terms and Conditions (\"Terms\") govern your access to and use of the Meridian web application, Console, REST/SSE APIs, documentation, and Engineering Collective (\"the Service\"). By accessing or using Meridian, you agree to be bound by these Terms.",
      "Meridian provides software engineering teams with specification compilation, Directed Acyclic Graph (DAG) task decomposition, Context Vault retrieval, `AGENTS.md` generation, and automated code diff review gating.",
    ],
  },
  {
    id: "accounts-workspaces",
    num: "02",
    title: "Workspace Accounts, Security & Eligibility",
    paragraphs: [
      "You must be at least 18 years old (or the age of legal majority in your jurisdiction) and authorized to bind your organization if registering on behalf of a company or engineering team.",
      "You are responsible for safeguarding your authentication session, Clerk credentials, and any configured API keys (`OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). Notify us promptly if you suspect unauthorized access to your workspace.",
    ],
  },
  {
    id: "ip-ownership",
    num: "03",
    title: "Intellectual Property & 100% Customer Code Ownership",
    paragraphs: [
      "You own what you build. As between you and Meridian:",
    ],
    bullets: [
      "Your Inputs & Outputs: You retain 100% right, title, and ownership in all mission intents, constraints, Context Vault ADRs, API contracts, runbooks, compiled Specification Charters, generated `AGENTS.md` files, work unit briefs, and submitted code diffs.",
      "Limited Operational License: You grant Meridian a strictly limited, non-exclusive license to host, index, and transmit your workspace inputs solely as required to render the Console features you invoke.",
      "Platform IP: Meridian retains ownership of the underlying platform user interface, 3D visualization engine, DAG scheduling algorithms, deterministic diff scanner, and brand trademarks.",
    ],
  },
  {
    id: "acceptable-use",
    num: "04",
    title: "Acceptable Use & Autonomous Agent Governance",
    paragraphs: [
      "You agree to use Meridian responsibly and in compliance with applicable laws. You must not:",
    ],
    bullets: [
      "Use Meridian to plan, orchestrate, or verify malware, unauthorized intrusion tooling, denial-of-service attacks, credential harvesting, or unlawful surveillance software.",
      "Attempt to bypass tenant isolation, probe other users' mission IDs, scrape non-public endpoints, or circumvent API rate limiters (`slowapi` quotas).",
      "Publish real third-party secrets, private customer PII, or infringing proprietary source code into the public Community Hub or Blueprints Library.",
      "Delegate production deployments under `Autonomous` merge governance without maintaining appropriate CI test suites, branch protections, and rollback runbooks.",
    ],
  },
  {
    id: "review-disclaimer",
    num: "05",
    title: "Automated Review Gate & Verification Disclaimer",
    paragraphs: [
      "Meridian's Review Gate combines deterministic heuristic checks (for hardcoded credentials, raw SQL concatenation, swallowed exceptions, debug output, out-of-scope file edits, and missing tests) with optional LLM semantic evaluation.",
      "IMPORTANT ENGINEERING NOTICE: A `VERDICT: PASS` stamp indicates that no automated rule violations were detected against the supplied criteria and diff excerpt—it is NOT a formal security certification, legal compliance audit, or guarantee of bug-free execution. Human engineering principals remain responsible for final code review, automated test execution, dependency auditing, and production release approval.",
    ],
  },
  {
    id: "byok-models",
    num: "06",
    title: "Bring-Your-Own-Key (BYOK) & Third-Party AI Terms",
    paragraphs: [
      "Model usage is also subject to the terms and billing of the configured provider: the Gemini API Additional Terms for Google, or OpenRouter's terms and those of the model it routes to.",
      "Token budgets displayed on Meridian missions and work units (`est_tokens` and `actual_tokens`) are engineering planning estimates to help bound context size and cost; actual billed token counts are determined by your upstream model provider's tokenizer.",
    ],
  },
  {
    id: "collective-licensing",
    num: "07",
    title: "Community Hub & Shared Blueprints License",
    paragraphs: [
      "When you voluntarily publish an Engineering Post or Agent Blueprint to the Meridian Collective:",
    ],
    bullets: [
      "You represent that you have the right to share the template or write-up and that it contains no confidential employer secrets or third-party credentials.",
      "You grant Meridian and fellow platform users a non-exclusive, worldwide, royalty-free license to read, star, fork, clone, and adapt published Blueprints into their own missions.",
      "You may edit or delete your own published Community Posts directly from the Console at any time.",
    ],
  },
  {
    id: "availability-limits",
    num: "08",
    title: "Service Availability, Rate Limits & Changes",
    paragraphs: [
      "To maintain predictable latency for all operators, AI compilation and decomposition endpoints enforce fair-use per-minute rate limits (`HTTP 429 RateLimitExceeded`).",
      "We may evolve features, add model fallbacks, or apply non-breaking database migrations over time. Self-hosted and local-mode operators may pin any commit or release tag under the repository's open-source license.",
    ],
  },
  {
    id: "liability-warranty",
    num: "09",
    title: "Warranty Disclaimer & Limitation of Liability",
    paragraphs: [
      "THE SERVICE IS PROVIDED \"AS IS\" AND \"AS AVAILABLE\" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.",
      "TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, MERIDIAN AND ITS CONTRIBUTORS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR EXEMPLARY DAMAGES—INCLUDING PRODUCTION DOWNTIME, DATA LOSS, MERGED AGENT DEFECTS, OR UPSTREAM API CHARGES—ARISING FROM YOUR USE OF THE SERVICE.",
    ],
  },
  {
    id: "termination-law",
    num: "10",
    title: "Termination, Data Portability & Governing Law",
    paragraphs: [
      "You may stop using Meridian at any time and export all missions and Context Vault records in standard Markdown format prior to deleting your workspace.",
      "We reserve the right to suspend accounts that materially violate Section 04 (Acceptable Use) or threaten platform security. If any provision of these Terms is held unenforceable, the remaining provisions remain in full force. For legal notices or enterprise terms inquiries, contact legal@meridian.engineering.",
    ],
  },
];

function sectionsToMarkdown(title, updated, sections) {
  const out = [`# Meridian · ${title}`, `Effective: ${updated}`, ""];
  sections.forEach((s) => {
    out.push(`## ${s.num}. ${s.title}`, "");
    s.paragraphs.forEach((p) => out.push(p, ""));
    if (s.bullets) {
      s.bullets.forEach((b) => out.push(`- ${b}`));
      out.push("");
    }
  });
  return out.join("\n");
}

const withCode = (text) =>
  text.split("`").map((part, i) =>
    i % 2 ? (
      <code key={i} className="rounded bg-paper-50 px-1 font-mono text-[12.5px] text-ink">{part}</code>
    ) : (
      part
    ),
  );

export default function Legal({ kind }) {
  const isPrivacy = kind === "privacy";
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;
  const docTitle = isPrivacy ? "Privacy Policy" : "Terms & Conditions";
  const docCode = isPrivacy ? "DOC-GOV-PRIV-04" : "DOC-GOV-TERM-04";
  const effectiveDate = "December 19, 2026";

  const handleCopy = () => {
    const md = sectionsToMarkdown(docTitle, effectiveDate, sections);
    navigator.clipboard.writeText(md).then(() => toast.success(`${docTitle} copied as Markdown`));
  };

  const handleDownload = () => {
    const md = sectionsToMarkdown(docTitle, effectiveDate, sections);
    download(isPrivacy ? "meridian-privacy-policy.md" : "meridian-terms-and-conditions.md", md);
    toast.success(`Downloaded ${docTitle}`);
  };

  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />

      <main className="mx-auto max-w-[1280px] px-5 pb-24 pt-28 md:px-10 md:pt-32">
        {/* Top Breadcrumb & Document Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-3 transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Meridian
          </Link>

          <div className="inline-flex rounded-full border border-line-strong bg-paper-50 p-1 shadow-sm" role="tablist">
            <Link
              to="/privacy"
              role="tab"
              aria-selected={isPrivacy}
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all",
                isPrivacy ? "bg-forest text-paper-50 shadow-sm" : "text-ink-3 hover:text-ink",
              )}
            >
              <Lock className={cn("h-3.5 w-3.5", isPrivacy && "text-sig-light")} />
              Privacy Policy
            </Link>
            <Link
              to="/terms"
              role="tab"
              aria-selected={!isPrivacy}
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all",
                !isPrivacy ? "bg-forest text-paper-50 shadow-sm" : "text-ink-3 hover:text-ink",
              )}
            >
              <Scale className={cn("h-3.5 w-3.5", !isPrivacy && "text-sig-light")} />
              Terms &amp; Conditions
            </Link>
          </div>
        </div>

        {/* Hero Header */}
        <div className="mt-8 grid grid-cols-1 gap-6 border-b border-line pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="h-px w-7 bg-sig" />
              <span className="label text-sig-deep">Institutional Governance · {docCode}</span>
            </div>
            <h1 className="display text-[40px] text-ink sm:text-[54px]">{docTitle}</h1>
            <p className="mt-3 max-w-2xl text-[15.5px] leading-7 text-ink-2">
              {isPrivacy
                ? "Clear, verifiable commitments governing how Meridian handles workspace missions, Context Vault records, code diffs, and Bring-Your-Own-Key model routing."
                : "Transparent operational terms covering 100% customer code ownership, multi-agent autonomy governance, Review Gate verification, and Community Blueprint sharing."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-[11px] uppercase tracking-wider text-ink-3">
              <span>Effective: {effectiveDate}</span>
              <span>·</span>
              <span>Edition IV · Production &amp; Local Mode</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleCopy} className="btn-ghost btn-sm">
              <Copy className="h-3.5 w-3.5" /> Copy .md
            </button>
            <button type="button" onClick={handleDownload} className="btn-ghost btn-sm">
              <Download className="h-3.5 w-3.5" /> Download
            </button>
            <button type="button" onClick={() => window.print()} className="btn-ghost btn-sm">
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </div>
        </div>

        {/* 3 Core Commitments Summary Strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            [
              ShieldCheck,
              "No Training by Meridian",
              "Meridian does not train models on your work. The model provider's terms govern what it does with prompts.",
            ],
            [
              FileCheck2,
              "100% Code & Spec Ownership",
              "Every charter, work graph, AGENTS.md file, and diff you author remains strictly your intellectual property.",
            ],
            [
              BookOpenCheck,
              "Instant Export & Hard Delete",
              "Export all missions and vault records as portable Markdown or permanently delete them in one click.",
            ],
          ].map(([Icon, title, desc]) => (
            <div key={title} className="sheet flex items-start gap-3.5 p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest text-sig-light">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-ink">{title}</div>
                <p className="mt-1 text-[13px] leading-5 text-ink-3">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Two-Column Structured Legal Body: Sticky TOC + Numbered Clauses */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
          <aside className="sheet overflow-hidden lg:sticky lg:top-24">
            <div className="sheet-head bg-paper-100/70">
              <span className="label text-ink">Contents · {sections.length} Clauses</span>
            </div>
            <nav aria-label={`${docTitle} sections`} className="max-h-[70vh] overflow-y-auto p-2">
              <ul className="space-y-0.5">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ink-2 transition-colors hover:bg-paper-100 hover:text-ink"
                    >
                      <span className="font-mono text-[10.5px] font-semibold text-sig-deep">{s.num}</span>
                      <span className="truncate">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="border-t border-line bg-paper-100/50 p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-3">Companion Document</div>
              <Link
                to={isPrivacy ? "/terms" : "/privacy"}
                className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-sig-deep hover:underline"
              >
                Read {isPrivacy ? "Terms & Conditions" : "Privacy Policy"} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>

          <div className="sheet divide-y divide-line overflow-hidden">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24 p-6 sm:p-9">
                <div className="mb-2 flex items-center gap-2.5">
                  <span className="rounded-md bg-forest px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sig-light">
                    Clause {s.num}
                  </span>
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-ink-4">#{s.id}</span>
                </div>
                <h2 className="title text-[26px] text-ink sm:text-[30px]">{s.title}</h2>
                <div className="mt-4 space-y-3.5 text-[15px] leading-7 text-ink-2">
                  {s.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
                {s.bullets && (
                  <ul className="mt-4 space-y-2.5 rounded-2xl border border-line bg-paper-100/55 p-5 text-[14px] leading-6 text-ink-2">
                    {s.bullets.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-go" />
                        <span className="min-w-0 [overflow-wrap:anywhere]">{withCode(b)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* Footer CTA inside Legal Sheet */}
            <div className="flex flex-col justify-between gap-4 bg-paper-100/70 p-6 sm:flex-row sm:items-center sm:px-9">
              <div>
                <div className="text-[14.5px] font-semibold text-ink">
                  Ready to inspect Meridian&apos;s workspace controls firsthand?
                </div>
                <p className="text-[13px] text-ink-3">
                  Export or delete missions anytime from the Console, or review the companion{" "}
                  <Link to={isPrivacy ? "/terms" : "/privacy"} className="font-medium text-sig-deep underline underline-offset-4">
                    {isPrivacy ? "Terms & Conditions" : "Privacy Policy"}
                  </Link>
                  .
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <Link to={isPrivacy ? "/terms" : "/privacy"} className="btn-ghost btn-sm">
                  {isPrivacy ? "Terms & Conditions" : "Privacy Policy"}
                </Link>
                <Link to="/app" className="btn-primary btn-sm">
                  Open Console <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
