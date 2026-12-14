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

function Field({ label, hint, children, optional }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label className="text-[13px] font-medium text-fog">
          {label} {optional && <span className="font-normal text-fog-4">· optional</span>}
        </label>
        {hint && <span className="text-[11px] text-fog-4">{hint}</span>}
      </div>
      {children}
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
      <PageHeader eyebrow="New mission" title="What should exist when this ships?" description="Write it the way you would brief a senior engineer. Archon turns it into a spec, then a work graph." />

      <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="panel space-y-7 p-6 md:p-8">
          <Field label="Intent" hint={`${form.intent.length}/6000`}>
            <div className="relative">
              <textarea
                value={form.intent}
                onChange={set("intent")}
                maxLength={6000}
                rows={6}
                autoFocus
                placeholder="e.g. Let customers export their invoices as CSV and PDF from the billing page, filtered by date range…"
                className="field resize-y leading-6"
              />
              <button
                type="button"
                disabled={form.intent.trim().length < 8 || refine.streaming}
                onClick={() => refine.run("/ai/refine", { intent: form.intent })}
                className="btn-ghost absolute bottom-3 right-3 py-1.5 text-xs"
              >
                {refine.streaming ? <Spinner className="h-3 w-3" /> : <Wand2 className="h-3.5 w-3.5" />} Sharpen
              </button>
            </div>
            {!form.intent && (
              <div className="mt-3 flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button key={ex} type="button" onClick={() => setForm((f) => ({ ...f, intent: ex }))} className="chip max-w-full truncate hover:border-white/20 hover:text-fog">
                    <Sparkles className="h-3 w-3 shrink-0 text-ember-soft" /> <span className="truncate">{ex}</span>
                  </button>
                ))}
              </div>
            )}
            <AnimatePresence>
              {(refine.output || refine.error) && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="mt-3 rounded-xl border border-ember/25 bg-ember/[0.05] p-4">
                    <div className="label mb-2 text-ember-soft">Sharpened brief</div>
                    <ErrorNote>{refine.error}</ErrorNote>
                    <p className={cn("text-sm leading-6 text-fog-2", refine.streaming && "caret")}>{refine.output}</p>
                    {!refine.streaming && refine.output && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          className="btn-primary py-1.5 text-xs"
                          onClick={() => {
                            setForm((f) => ({ ...f, intent: refine.output.trim() }));
                            refine.reset();
                          }}
                        >
                          <Check className="h-3.5 w-3.5" /> Use this
                        </button>
                        <button type="button" className="btn-quiet py-1.5 text-xs" onClick={refine.reset}>
                          Discard
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Field>

          <Field label="Mission name" optional hint="Generated from the spec if empty">
            <input value={form.title} onChange={set("title")} maxLength={120} placeholder="Invoice export" className="field" />
          </Field>

          <Field label="Stack" hint={`${form.stack.length} selected`}>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...STACK_SUGGESTIONS, ...form.stack])].map((s) => {
                const on = form.stack.includes(s);
                return (
                  <button
                    type="button"
                    key={s}
                    onClick={() => toggleStack(s)}
                    className={cn("rounded-lg border px-2.5 py-1 text-[12.5px] transition-all", on ? "border-ember/50 bg-ember/10 text-ember-soft" : "border-white/[0.08] text-fog-3 hover:border-white/20 hover:text-fog-2")}
                  >
                    {s}
                  </button>
                );
              })}
              <span className="flex items-center gap-1 rounded-lg border border-dashed border-white/15 pl-2.5">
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
                  className="w-20 bg-transparent py-1 text-[12.5px] text-fog placeholder:text-fog-4 focus:outline-none"
                />
                <button type="button" onClick={addCustom} className="px-1.5 text-fog-4 hover:text-fog" aria-label="Add stack item">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          </Field>

          <Field label="Constraints" optional>
            <textarea value={form.constraints} onChange={set("constraints")} rows={3} maxLength={3000} placeholder="Deadlines, compliance, performance targets, things that must not change…" className="field resize-y leading-6" />
          </Field>

          <Field label="Agent autonomy">
            <div className="grid gap-2 sm:grid-cols-3">
              {AUTONOMY.map((a) => (
                <button
                  type="button"
                  key={a.id}
                  onClick={() => setForm((f) => ({ ...f, autonomy: a.id }))}
                  className={cn("rounded-xl border p-3 text-left transition-all", form.autonomy === a.id ? "border-ember/50 bg-ember/[0.07]" : "border-white/[0.07] hover:border-white/15")}
                >
                  <div className="flex items-center justify-between text-sm font-medium text-fog">
                    {a.label}
                    <span className={cn("h-3.5 w-3.5 rounded-full border", form.autonomy === a.id ? "border-ember bg-ember shadow-[0_0_0_3px_rgba(255,106,61,.2)]" : "border-white/20")} />
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-fog-3">{a.hint}</p>
                </button>
              ))}
            </div>
          </Field>

          <div className="grid gap-6 md:grid-cols-2">
            <Field label="Repository" optional>
              <input value={form.repo} onChange={set("repo")} maxLength={300} placeholder="github.com/acme/billing" className="field font-mono text-[13px]" />
            </Field>
            <Field label="Token budget" hint={formatTokens(BUDGETS[budgetIdx])}>
              <input type="range" min={0} max={BUDGETS.length - 1} value={budgetIdx} onChange={(e) => setBudgetIdx(Number(e.target.value))} className="mt-3 w-full accent-ember" aria-label="Token budget" />
            </Field>
          </div>

          <ErrorNote>{error}</ErrorNote>
          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <button type="button" className="btn-quiet" onClick={() => navigate(-1)}>
              <X className="h-4 w-4" /> Cancel
            </button>
            <button type="submit" disabled={!ready || submitting} className="btn-primary px-5 py-3">
              {submitting ? <Spinner /> : <ScrollText className="h-4 w-4" />} Create and compile spec <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-10 xl:self-start">
          <div className="panel relative overflow-hidden p-6">
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-ember/15 blur-[70px]" />
            <div className="label relative mb-4">Mission preview</div>
            <h3 className="relative text-lg font-semibold text-fog">{form.title || "Untitled mission"}</h3>
            <p className={cn("relative mt-2 line-clamp-5 text-sm leading-6", form.intent ? "text-fog-2" : "text-fog-4")}>
              {form.intent || "Your intent appears here as you type."}
            </p>
            <div className="relative mt-4 flex flex-wrap gap-1.5">
              {form.stack.map((s) => (
                <span key={s} className="chip">{s}</span>
              ))}
            </div>
            <div className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4 text-xs">
              <div>
                <div className="label">Autonomy</div>
                <div className="mt-1 text-fog-2">{AUTONOMY.find((a) => a.id === form.autonomy)?.label}</div>
              </div>
              <div>
                <div className="label">Budget</div>
                <div className="mt-1 font-mono text-fog-2">{formatTokens(BUDGETS[budgetIdx])} tokens</div>
              </div>
            </div>
          </div>
          <div className="panel p-6">
            <div className="label mb-4">What happens next</div>
            <ol className="space-y-4">
              {[
                [ScrollText, "Spec", "Objective, non-goals, constraints and testable acceptance criteria, grounded in your vault."],
                [Network, "Work graph", "You review the spec, then plan agent-sized units with dependencies and verify commands."],
                [ShieldCheck, "Gate", "Each unit's diff is checked against its criteria before it can be marked merged."],
              ].map(([Icon, t, b], i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03]">
                    <Icon className="h-3.5 w-3.5 text-ember-soft" />
                  </span>
                  <div>
                    <div className="text-sm font-medium text-fog">
                      <span className="mr-1.5 font-mono text-[11px] text-fog-4">0{i + 1}</span>
                      {t}
                    </div>
                    <p className="mt-0.5 text-xs leading-5 text-fog-3">{b}</p>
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
