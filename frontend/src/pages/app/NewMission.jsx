import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Wand2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useStream } from "@/hooks/useStream";
import { AUTONOMY, MISSION_SAMPLES, STACK_SUGGESTIONS } from "@/lib/constants";
import { formatTokens } from "@/lib/format";
import { Field } from "@/components/common/Filters";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

const BUDGETS = [250_000, 500_000, 1_000_000, 1_500_000, 3_000_000, 6_000_000, 10_000_000];
const DEFAULT_BUDGET = 1_500_000;

const toForm = (source = {}) => ({
  intent: source.intent || "",
  title: source.title || "",
  constraints: source.constraints || "",
  autonomy: source.autonomy || "supervised",
  repo: source.repo || "",
  stack: source.stack || [],
  budget_tokens: source.budget_tokens || DEFAULT_BUDGET,
});

export default function NewMission() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const refine = useStream();
  const linked = MISSION_SAMPLES.find((s) => s.id === params.get("sample"));
  const [form, setForm] = useState(() => toForm(location.state?.draft || linked || { intent: location.state?.intent }));
  const [sampleId, setSampleId] = useState(location.state?.draft ? null : linked?.id || null);
  const [custom, setCustom] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setSampleId(null);
  };
  const toggleStack = (s) => setForm((f) => ({ ...f, stack: f.stack.includes(s) ? f.stack.filter((x) => x !== s) : [...f.stack, s] }));
  const addCustom = () => {
    const value = custom.trim();
    if (value && !form.stack.some((s) => s.toLowerCase() === value.toLowerCase())) toggleStack(value);
    setCustom("");
  };
  const fillSample = (sample) => {
    setForm(toForm(sample));
    setSampleId(sample.id);
    refine.reset();
  };

  const ready = form.intent.trim().length >= 12;
  const budgets = [...new Set([...BUDGETS, form.budget_tokens])].sort((a, b) => a - b);

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const { data } = await api.post("/missions", form);
      navigate(`/app/missions/${data.id}?compile=1`);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="New mission" description="Say what you want built. Meridian writes the spec next, and you approve it before any planning." />

      <div className="mb-7 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[14.5px] text-ink-3">Try a sample:</span>
        {MISSION_SAMPLES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={sampleId === s.id}
            onClick={() => fillSample(s)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[14px] font-medium",
              sampleId === s.id ? "border-forest bg-forest text-white" : "border-line-strong bg-white text-ink hover:border-ink/40",
            )}
          >
            {s.short}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-7">
        <div>
          <Field label="Goal">
            <textarea
              value={form.intent}
              onChange={set("intent")}
              maxLength={6000}
              rows={5}
              autoFocus
              placeholder="Let customers export their invoices as CSV, filtered by date."
              className="field text-[16px] leading-7"
            />
          </Field>
          <button
            type="button"
            disabled={form.intent.trim().length < 8 || refine.streaming}
            onClick={() => refine.run("/ai/refine", { intent: form.intent })}
            className="btn-ghost btn-sm mt-2.5"
          >
            {refine.streaming ? <Spinner /> : <Wand2 className="h-4 w-4" />} {refine.streaming ? "Improving the wording" : "Improve the wording"}
          </button>
          {(refine.output || refine.error) && (
            <div className="mt-3 rounded-xl bg-[#EDF2EE] p-5">
              <ErrorNote>{refine.error}</ErrorNote>
              <p className={cn("whitespace-pre-wrap text-[15px] leading-7 text-ink", refine.streaming && "caret")}>{refine.output}</p>
              <div className="mt-4 flex gap-2.5">
                {!refine.streaming && !refine.error && (
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => {
                      setForm((f) => ({ ...f, intent: refine.output.trim().slice(0, 6000) }));
                      refine.reset();
                    }}
                  >
                    Use this
                  </button>
                )}
                <button type="button" className="btn-quiet btn-sm" onClick={refine.reset}>
                  {refine.streaming ? "Stop" : "Keep mine"}
                </button>
              </div>
            </div>
          )}
        </div>

        <Field label="Constraints" hint="Optional. Rules the work must never break.">
          <textarea
            value={form.constraints}
            onChange={set("constraints")}
            maxLength={3000}
            rows={3}
            placeholder="Signed-out requests get a 401. No new dependencies."
            className="field leading-6"
          />
        </Field>

        <fieldset>
          <legend className="mb-2 text-[14px] font-semibold text-ink">Stack</legend>
          <div className="flex flex-wrap gap-1.5">
            {[...new Set([...STACK_SUGGESTIONS, ...form.stack])].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={form.stack.includes(s)}
                onClick={() => toggleStack(s)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[13.5px]",
                  form.stack.includes(s) ? "border-forest bg-forest text-white" : "border-line-strong bg-white text-ink-2 hover:border-ink/40",
                )}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="mt-3 flex max-w-xs gap-2">
            <input
              value={custom}
              maxLength={40}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustom();
                }
              }}
              aria-label="Add another technology"
              placeholder="Something else"
              className="field"
            />
            <button type="button" className="btn-ghost" onClick={addCustom} disabled={!custom.trim()}>
              Add
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-[14px] font-semibold text-ink">Who approves finished work</legend>
          <div className="space-y-2">
            {AUTONOMY.map((a) => (
              <label
                key={a.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border bg-white px-4 py-3",
                  form.autonomy === a.id ? "border-forest" : "border-line-strong hover:border-ink/40",
                )}
              >
                <input type="radio" name="autonomy" value={a.id} checked={form.autonomy === a.id} onChange={set("autonomy")} className="mt-1 h-4 w-4 accent-forest" />
                <span>
                  <span className="block text-[15px] font-semibold text-ink">{a.label}</span>
                  <span className="block text-[14px] leading-6 text-ink-2">{a.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <details className="rounded-xl border border-line-strong bg-white px-5 py-3.5">
          <summary className="cursor-pointer text-[14.5px] font-semibold text-ink">Title, budget and repository</summary>
          <div className="mt-5 space-y-5 pb-3">
            <Field label="Title" hint="Leave blank to take it from the spec.">
              <input value={form.title} onChange={set("title")} maxLength={120} className="field" />
            </Field>
            <Field label="Token budget" hint="Meridian warns you when a plan goes over this. It doesn't stop your agents.">
              <select value={form.budget_tokens} onChange={(e) => setForm((f) => ({ ...f, budget_tokens: Number(e.target.value) }))} className="field">
                {budgets.map((b) => (
                  <option key={b} value={b}>
                    {formatTokens(b)} tokens
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Repository">
              <input value={form.repo} onChange={set("repo")} maxLength={300} placeholder="github.com/acme/app" className="field" />
            </Field>
          </div>
        </details>

        <ErrorNote>{error}</ErrorNote>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={!ready || submitting} className="btn-primary h-12 px-7 text-[15px]">
            {submitting && <Spinner />} Write the spec {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
          {!ready && <span className="text-[14px] text-ink-3">Add a goal of at least 12 characters.</span>}
        </div>
      </form>
    </div>
  );
}
