import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Plus, ScrollText, ShieldCheck, Sparkles, Network, Wand2, X } from "lucide-react";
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
    <div className="grid border-b border-line md:grid-cols-[180px_minmax(0,1fr)]">
      <div className="border-line px-5 pb-1 pt-5 md:border-r md:pb-5">
        <div className="font-mono text-[11px] text-sig">{n}</div>
        <label className="mt-1 block text-[14px] font-semibold text-ink">{label}</label>
        {optional && <div className="label mt-1">optional</div>}
        {hint && <div className="mt-1 font-mono text-[11px] text-ink-3">{hint}</div>}
      </div>
      <div className="min-w-0 px-5 pb-5 pt-3 md:pt-5">{children}</div>
    </div>
  );
}

export default function NewMission() {
  const navigate = useNavigate();
  const refine = useStream();
  const [form, setForm] = useState({ intent: "", title: "", constraints: "", autonomy: "supervised", repo: "", stack: [] });
  const [budgetIdx, setBudgetIdx] = useState(3);
  const [custom, setCustom] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));
  const toggleStack = (s) => setForm((f) => ({ ...f, stack: f.stack.includes(s) ? f.stack.filter((x) => x !== s) : [...f.stack, s] }));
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
      toast.success("Mission created. Compiling spec…");
      navigate(`/app/missions/${data.id}?compile=1`);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Form M-01 · New mission" title="What should exist when this ships?" description="Brief it the way you would brief a senior engineer. Archon compiles it into a spec, then a work graph." />

      <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="sheet min-w-0">
          <div className="sheet-head bg-paper-100">
            <span className="label text-ink">Mission brief</span>
            <span className="label">fields marked optional can stay blank</span>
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
                className="btn-ghost btn-sm absolute bottom-3 right-3 bg-paper-50"
              >
                {refine.streaming ? <Spinner className="h-3 w-3" /> : <Wand2 className="h-3.5 w-3.5" />} Sharpen
              </button>
            </div>
            {!form.intent && (
              <div className="mt-3 space-y-1">
                <div className="label mb-1.5">Or start from an example</div>
                {EXAMPLES.map((ex, i) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, intent: ex }))}
                    className="group flex w-full items-start gap-3 border border-line px-3 py-2 text-left text-[13px] text-ink-2 hover:border-ink hover:text-ink"
                  >
                    <span className="font-mono text-[11px] text-ink-4 group-hover:text-sig">E{i + 1}</span>
                    <span className="min-w-0">{ex}</span>
                  </button>
                ))}
              </div>
            )}
            <AnimatePresence>
              {(refine.output || refine.error) && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="mt-3 border border-ink bg-sig-tint/60">
                    <div className="flex items-center justify-between border-b border-ink px-3 py-1.5">
                      <span className="label text-ink">Sharpened brief</span>
                      <Sparkles className="h-3.5 w-3.5 text-sig" />
                    </div>
                    <div className="p-3">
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
                            <Check className="h-3.5 w-3.5" /> Use this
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

          <Field n="02" label="Mission name" optional hint="Generated from the spec if blank">
            <input value={form.title} onChange={set("title")} maxLength={120} placeholder="Invoice export" className="field" />
          </Field>

          <Field n="03" label="Stack" hint={`${form.stack.length} selected`}>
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
                      "border px-2 py-1 font-mono text-[11.5px] transition-colors",
                      on ? "border-ink bg-ink text-paper-50" : "border-line-strong text-ink-2 hover:border-ink hover:text-ink",
                    )}
                  >
                    {on && <span className="mr-1 text-sig">■</span>}
                    {s}
                  </button>
                );
              })}
              <span className="flex items-center border border-dashed border-ink-4 pl-2">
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
                <button type="button" onClick={addCustom} className="px-1.5 text-ink-3 hover:text-ink" aria-label="Add stack item">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          </Field>

          <Field n="04" label="Constraints" optional>
            <textarea value={form.constraints} onChange={set("constraints")} rows={3} maxLength={3000} placeholder="Deadlines, compliance, performance targets, things that must not change…" className="field resize-y leading-6" />
          </Field>

          <Field n="05" label="Agent autonomy" hint="How far agents go without you">
            <div className="grid border border-ink sm:grid-cols-3">
              {AUTONOMY.map((a, i) => {
                const on = form.autonomy === a.id;
                return (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => setForm((f) => ({ ...f, autonomy: a.id }))}
                    aria-pressed={on}
                    className={cn("p-3 text-left transition-colors", i > 0 && "border-t border-ink sm:border-l sm:border-t-0", on ? "bg-ink text-paper-50" : "hover:bg-paper-200")}
                  >
                    <div className="flex items-center justify-between text-[13.5px] font-semibold">
                      {a.label}
                      <span className={cn("h-3 w-3 border", on ? "border-sig bg-sig" : "border-ink-3")} />
                    </div>
                    <p className={cn("mt-1.5 text-[12px] leading-5", on ? "text-paper-300" : "text-ink-3")}>{a.hint}</p>
                  </button>
                );
              })}
            </div>
          </Field>

          <Field n="06" label="Repository" optional>
            <input value={form.repo} onChange={set("repo")} maxLength={300} placeholder="github.com/acme/billing" className="field font-mono text-[13px]" />
          </Field>

          <Field n="07" label="Token budget" hint="Caps what the plan may estimate">
            <div className="flex items-center gap-4">
              <input type="range" min={0} max={BUDGETS.length - 1} value={budgetIdx} onChange={(e) => setBudgetIdx(Number(e.target.value))} className="w-full accent-ink" aria-label="Token budget" />
              <span className="display w-20 shrink-0 text-right text-[28px] text-ink">{formatTokens(BUDGETS[budgetIdx])}</span>
            </div>
            <div className="ticks mt-1 h-2" />
          </Field>

          <div className="p-5">
            <ErrorNote>{error}</ErrorNote>
            <div className="mt-1 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-quiet" onClick={() => navigate(-1)}>
                <X className="h-4 w-4" /> Cancel
              </button>
              <button type="submit" disabled={!ready || submitting} className="btn-signal h-12 px-5">
                {submitting ? <Spinner /> : <ScrollText className="h-4 w-4" />} Create and compile spec <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
          <div className="sheet">
            <div className="sheet-head bg-ink">
              <span className="label text-paper-50">Work order preview</span>
              <span className="font-mono text-[10.5px] text-sig">DRAFT</span>
            </div>
            <div className="p-5">
              <h3 className="title text-[26px] text-ink">{form.title || "Untitled mission"}</h3>
              <p className={cn("mt-3 line-clamp-6 text-[13.5px] leading-6", form.intent ? "text-ink-2" : "text-ink-4")}>{form.intent || "Your intent appears here as you type."}</p>
              {!!form.stack.length && (
                <div className="mt-4 flex flex-wrap gap-1">
                  {form.stack.map((s) => (
                    <span key={s} className="chip">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <dl className="grid grid-cols-2 border-t border-line">
              <div className="border-r border-line px-5 py-3">
                <dt className="label">Autonomy</dt>
                <dd className="mt-1 text-[13.5px] font-semibold text-ink">{AUTONOMY.find((a) => a.id === form.autonomy)?.label}</dd>
              </div>
              <div className="px-5 py-3">
                <dt className="label">Budget</dt>
                <dd className="mt-1 font-mono text-[13.5px] text-ink">{formatTokens(BUDGETS[budgetIdx])} tok</dd>
              </div>
            </dl>
          </div>
          <div className="sheet">
            <div className="sheet-head">
              <span className="label text-ink">What happens next</span>
            </div>
            <ol>
              {[
                [ScrollText, "Spec", "Objective, non-goals, constraints and testable acceptance criteria, grounded in your vault."],
                [Network, "Work graph", "You review the spec, then plan agent-sized units with dependencies and verify commands."],
                [ShieldCheck, "Gate", "Each unit's diff is checked against its criteria before it can be marked merged."],
              ].map(([Icon, t, b], i) => (
                <li key={t} className="grid grid-cols-[44px_1fr] border-b border-line last:border-b-0">
                  <span className="grid place-items-center border-r border-line">
                    <Icon className="h-4 w-4 text-ink" />
                  </span>
                  <div className="px-4 py-3">
                    <div className="text-[13.5px] font-semibold text-ink">
                      <span className="mr-2 font-mono text-[11px] text-sig">0{i + 1}</span>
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
