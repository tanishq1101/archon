import { Link } from "react-router-dom";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";

export default function Legal({ kind }) {
  const privacy = kind === "privacy";
  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-32 md:px-8">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="h-px w-6 bg-sig" />
          <span className="label text-sig-deep">Institutional Governance</span>
        </div>
        <h1 className="title text-[42px] text-ink md:text-[54px]">{privacy ? "Privacy Policy" : "Terms of Service"}</h1>
        <p className="mt-4 font-mono text-[11.5px] uppercase tracking-wider text-ink-3">Effective December 2026</p>

        <div className="sheet mt-8 space-y-6 p-7 text-[15px] leading-7 text-ink-2 sm:p-10">
          {privacy ? (
            <>
              <p>Archon stores only the missions, work units, context vault documents, and review verdicts you explicitly create inside your tenant workspace.</p>
              <p>Authentication tokens are verified via Clerk JWKS. Model requests are routed through your configured OpenRouter API key; we never train models on private repository diffs or specifications.</p>
              <p>You may export or permanently delete any mission or vault document directly from the console at any time.</p>
            </>
          ) : (
            <>
              <p>Archon provides specification compilation, dependency work graph planning, context retrieval, and automated code review gating for engineering teams.</p>
              <p>Verification verdicts assist human principals and do not replace organizational security policies or production deployment safeguards.</p>
              <p>Community dispatches and shared blueprints published to the Collective are visible to members of the platform.</p>
            </>
          )}
          <div className="pt-4">
            <Link to="/" className="btn-ghost">Return to Archon</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
