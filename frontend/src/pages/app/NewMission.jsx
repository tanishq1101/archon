import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Network, Plus, ScrollText, ShieldCheck, Sparkles, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useStream } from "@/hooks/useStream";
import { AUTONOMY, STACK_SUGGESTIONS } from "@/lib/constants";
import { formatTokens } from "@/lib/format";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

const EXAMPLES = [
  "Add SAML single sign-on to our existing Next.js SaaS without breaking email login.",
  "Migrate the public REST API from Express to Fastify with zero downtime and identical responses.",
  "An internal on-call handoff board: open incidents, owners, and a Slack message at shift change.",
];

const BUDGETS = [250_000, 500_000, 1_000_000, 1_500_000, 3_000_000, 6_000_000, 10_000_000];

function Field({ n, label, hint, children, optional }) {
  return (
    <div className="grid border-b border-line last:border-b-0 md:grid-cols-[200px_minmax(0,1fr)]">
      <div className="border-line px-6 pb-2 pt-6 md:border-r md:pb-6">
        <div className="font-mono text-[10.5px] font-medium text-sig-deep">{n}</div>
        <label className="mt-1 block text-[14.5px] font-semibold text-ink">{label}</label>
        {optional && <div className="label mt-1">optional</div>}
        {hint && <div className="mt-1 font-mono text-[11px] text-ink-3">{hint}</div>}
      </div>
      <div className="min-w-0 px-6 pb-6 pt-3 md:pt-6">{children}</div>
    </div>
  );
}

export default function NewMission() {
  const navigate = useNavigate();
  const location = useLocation();
  const draft = location.state?.draft;
  const refine = useStream();

  const initialBudgetIdx = draft?.budget_tokens
    ? Math.max(0, BUDGETS.findIndex((b) => b >= draft.budget_tokens))
    : 3;

  const [form, setForm] = useState({
    intent: draft?.intent || "",
    title: draft?.title || "",
    constraints: draft?.constraints || "",
    autonomy: draft?.autonomy || "supervised",
    repo: "",
    stack: draft?.stack || [],
  });
  const [budgetIdx, setBudgetIdx] = useState(initialBudgetIdx === -1 ? 3 : initialBudgetIdx);
  const [custom, setCustom] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));
  const toggleStack = (s) =>
    setForm((f) => ({ ...f, stack: f.stack.includes(s) ? f.stack.filter((x) => x !== s) : [...f.stack, s] }));
  const addCustom = () => {
    const v = custom.trim();
    if (v && !form.stack.includes(v)) setForm((f) => ({ ...f, stack: [...f.stack, v] }));
    setCustom("");
  };

  const ready = form.intent.trim().length >= 12;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setSubmitting(true);
    setError(null);
    try {
      const { data } = await api.post("/missions", { ...form, budget_tokens: BUDGETS[budgetIdx] });
      toast.success("Mission charter created. Compiling specification…");
      navigate(`/app/missions/${data.id}?compile=1`);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={draft ? "Cloned From Collective Blueprint" : "Charter M-01 · New Mission"}
        title="What should exist when this ships?"
        description="Brief the mission with the rigor you would hand a principal architect. Archon compiles a specification charter and parallel execution graph."
      />

      <form onSubmit={submit} className="grid gap-7 xl:grid-cols-[minmax(0,1.65fr)_360px]">
        <div className="sheet min-w-0 overflow-hidden">
          <div className="sheet-head bg-paper-100/70">
            <span className="label text-ink">Mission Charter Brief</span>
            <span className="label">Optional fields may remain blank</span>
          </div>

          <Field n="01" label="Intent" hint={`${form.intent.length} / 6000`}>
            <div className="relative">
              <textarea
                value={form.intent}
                onChange={set("intent")}
                maxLength={6000}
                rows={6}
                autoFocus
                placeholder="e.g. Let customers export their invoices as CSV and PDF from the billing page, filtered by date range…"
                className="field resize-y pb-12 leading-6"
              />
              <button
                type="button"
                disabled={form.intent.trim().length < 8 || refine.streaming}
                onClick={() => refine.run("/ai/refine", { intent: form.intent })}
                className="btn-ghost btn-sm absolute bottom-3 right-3"
              >
                {refine.streaming ? <Spinner className="h-3 w-3" /> : <Wand2 className="h-3.5 w-3.5 text-sig-deep" />} Sharpen
              </button>
            </div>
            {!form.intent && (
              <div className="mt-3.5 space-y-1.5">
                <div className="label mb-1.5">Or begin from a reference brief</div>
                {EXAMPLES.map((ex, i) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, intent: ex }))}
                    className="group flex w-full items-start gap-3 rounded-xl border border-line bg-paper-100/40 px-3.5 py-2.5 text-left text-[13px] text-ink-2 transition-colors hover:border-ink/40 hover:bg-paper-100 hover:text-ink"
                  >
                    <span className="font-mono text-[11px] text-sig-deep">0{i + 1}</span>
                    <span className="min-w-0">{ex}</span>
                  </button>
                ))}
              </div>
            )}
            <AnimatePresence>
              {(refine.output || refine.error) && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="mt-4 overflow-hidden rounded-2xl border border-sig/40 bg-sig-tint/50">
                    <div className="flex items-center justify-between border-b border-sig/25 px-4 py-2">
                      <span className="label text-sig-deep">Sharpened Brief</span>
                      <Sparkles className="h-3.5 w-3.5 text-sig-deep" />
                    </div>
                    <div className="p-4">
                      <ErrorNote>{refine.error}</ErrorNote>
                      <p className={cn("text-sm leading-6 text-ink", refine.streaming && "caret")}>{refine.output}</p>
                      {!refine.streaming && refine.output && (
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => {
                              setForm((f) => ({ ...f, intent: refine.output.trim() }));
                              refine.reset();
                            }}
                          >
                            <Check className="h-3.5 w-3.5" /> Adopt Brief
                          </button>
                          <button type="button" className="btn-quiet btn-sm" onClick={refine.reset}>
                            Discard
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Field>

          <Field n="02" label="Mission Title" optional hint="Compiled automatically if blank">
            <input value={form.title} onChange={set("title")} maxLength={120} placeholder="Invoice Export Engine" className="field" />
          </Field>

          <Field n="03" label="Technology Stack" hint={`${form.stack.length} selected`}>
            <div className="flex flex-wrap gap-1.5">
              {[...new Set([...STACK_SUGGESTIONS, ...form.stack])].map((s) => {
                const on = form.stack.includes(s);
                return (
                  <button
                    type="button"
                    key={s}
                    onClick={() => toggleStack(s)}
                    aria-pressed={on}
                    className={cn(
                      "rounded-full border px-3 py-1 font-mono text-[11.5px] transition-all",
                      on
                        ? "border-forest bg-forest text-paper-50 shadow-sm"
                        : "border-line-strong bg-paper-50 text-ink-2 hover:border-ink/40 hover:text-ink",
                    )}
                  >
                    {on && <span className="mr-1.5 text-sig-light">●</span>}
                    {s}
                  </button>
                );
              })}
              <span className="flex items-center rounded-full border border-dashed border-ink-4 pl-3 pr-1">
                <input
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustom();
                    }
                  }}
                  placeholder="Add…"
                  className="w-20 bg-transparent py-1 font-mono text-[11.5px] text-ink placeholder:text-ink-4 focus:outline-none"
                />
                <button type="button" onClick={addCustom} className="p-1 text-ink-3 hover:text-ink" aria-label="Add stack item">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          </Field>

          <Field n="04" label="Constraints" optional>
            <textarea
              value={form.constraints}
              onChange={set("constraints")}
              rows={3}
              maxLength={3000}
              placeholder="Compliance bounds, latency targets, invariants that must not change…"
              className="field resize-y leading-6"
            />
          </Field>

          <Field n="05" label="Autonomy Governance" hint="Controls merge approval policy">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {AUTONOMY.map((a) => {
                const on = form.autonomy === a.id;
                return (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => setForm((f) => ({ ...f, autonomy: a.id }))}
                    aria-pressed={on}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-all",
                      on
                        ? "border-forest bg-forest text-paper-50 shadow-sm"
                        : "border-line-strong bg-paper-50 hover:border-ink/40",
                    )}
                  >
                    <div className="flex items-center justify-between text-[13.5px] font-semibold">
                      {a.label}
                      <span className={cn("h-3 w-3 rounded-full border", on ? "border-sig-light bg-sig-light" : "border-ink-4")} />
                    </div>
                    <p className={cn("mt-1.5 text-[12px] leading-5", on ? "text-paper-200/80" : "text-ink-3")}>{a.hint}</p>
                  </button>
                );
              })}
            </div>
          </Field>

          <Field n="06" label="Repository" optional>
            <input value={form.repo} onChange={set("repo")} maxLength={300} placeholder="github.com/acme/ledger" className="field font-mono text-[13px]" />
          </Field>

          <Field n="07" label="Token Budget Cap" hint="Bounds work graph estimation">
            <div className="flex items-center gap-4">
              <input
                type="range"
                min={0}
                max={BUDGETS.length - 1}
                value={budgetIdx}
                onChange={(e) => setBudgetIdx(Number(e.target.value))}
                className="w-full accent-forest"
                aria-label="Token budget"
              />
              <span className="display w-24 shrink-0 text-right text-[28px] text-ink">{formatTokens(BUDGETS[budgetIdx])}</span>
            </div>
          </Field>

          <div className="bg-paper-100/60 p-6">
            <ErrorNote>{error}</ErrorNote>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-quiet" onClick={() => navigate(-1)}>
                <X className="h-4 w-4" /> Cancel
              </button>
              <button type="submit" disabled={!ready || submitting} className="btn-signal h-12 px-7 text-[14.5px]">
                {submitting ? <Spinner /> : <ScrollText className="h-4 w-4" />} Create &amp; Compile Spec <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
          <div className="sheet overflow-hidden">
            <div className="relative h-32 overflow-hidden bg-forest-deep">
              <img src="/images/orchestration-studio.jpg" alt="" className="h-full w-full object-cover opacity-75" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/40 to-transparent" />
              <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">Charter Preview</span>
                <span className="rounded-full bg-sig/25 px-2.5 py-0.5 font-mono text-[10px] text-sig-light">DRAFT</span>
              </div>
            </div>
            <div className="p-5">
              <h3 className="title text-[26px] text-ink">{form.title || "Untitled Mission"}</h3>
              <p className={cn("mt-3 line-clamp-6 text-[13.5px] leading-6", form.intent ? "text-ink-2" : "text-ink-4")}>
                {form.intent || "Your mission intent renders here in real time as you compose."}
              </p>
              {!!form.stack.length && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {form.stack.map((s) => (
                    <span key={s} className="chip">{s}</span>
                  ))}
                </div>
              )}
            </div>
            <dl className="grid grid-cols-2 border-t border-line bg-paper-100/50">
              <div className="border-r border-line px-5 py-3.5">
                <dt className="label">Autonomy</dt>
                <dd className="mt-1 text-[13.5px] font-semibold text-ink">{AUTONOMY.find((a) => a.id === form.autonomy)?.label}</dd>
              </div>
              <div className="px-5 py-3.5">
                <dt className="label">Token Cap</dt>
                <dd className="mt-1 font-mono text-[13.5px] text-ink">{formatTokens(BUDGETS[budgetIdx])}</dd>
              </div>
            </dl>
          </div>

          <div className="sheet overflow-hidden">
            <div className="sheet-head">
              <span className="label text-ink">Execution Sequence</span>
            </div>
            <ol className="divide-y divide-line">
              {[
                [ScrollText, "Specification Charter", "Objective, non-goals, constraints, and testable checks grounded in your vault."],
                [Network, "Parallel Work Graph", "Decomposes into orthogonal units with explicit file ownership and verify commands."],
                [ShieldCheck, "Review Gate", "Every agent diff is audited against its acceptance criteria before merging."],
              ].map(([Icon, t, b], i) => (
                <li key={t} className="flex gap-3.5 p-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper-100 text-forest">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-semibold text-ink">
                      <span className="mr-1.5 font-mono text-[11px] text-sig-deep">0{i + 1}</span>
                      {t}
                    </div>
                    <p className="mt-0.5 text-[12.5px] leading-5 text-ink-3">{b}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </form>
    </div>
  );
}
