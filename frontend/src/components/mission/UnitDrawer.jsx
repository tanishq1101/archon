import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Copy, Eye, PencilLine, ShieldAlert, ShieldCheck, ShieldX, Terminal, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useModal } from "@/hooks/useModal";
import { api, errorMessage } from "@/lib/api";
import { AGENTS, LANES, RISK, STATUS, STATUSES } from "@/lib/constants";
import { unitPrompt } from "@/lib/graph";
import Markdown from "@/components/common/Markdown";
import Confirm from "@/components/common/Confirm";
import { ErrorNote, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";
import { duration, timeAgo } from "@/lib/format";

const EMPTY = {
  title: "",
  brief: "",
  status: "todo",
  agent: "claude-code",
  risk: "medium",
  lane: "build",
  complexity: 3,
  depends_on: [],
  files: [],
  acceptance: [],
  verify: [],
  est_tokens: 60000,
  actual_tokens: 0,
};

const lines = (arr) => (arr || []).join("\n");
const toList = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);

function Select({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field py-2 text-[13px]">
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

function dispatchCommand(mode, prompt, key = "U1") {
  if (mode === "claude") {
    return `cat << 'MERIDIAN_${key}' | claude -p -\n${prompt}\nMERIDIAN_${key}`;
  }
  if (mode === "codex") {
    return `codex exec --approval-mode suggest "$(cat << 'MERIDIAN_${key}'\n${prompt}\nMERIDIAN_${key}\n)"`;
  }
  if (mode === "cursor") {
    return `# Paste into Cursor Composer (⌘I) for Unit ${key}\n\n${prompt}`;
  }
  return prompt;
}

export default function UnitDrawer({ open, unit, mission, units, onClose, onSaved, onDeleted }) {
  const navigate = useNavigate();
  const creating = !unit?.id;
  const [form, setForm] = useState(EMPTY);
  const [text, setText] = useState({ files: "", acceptance: "", verify: "" });
  const [editBrief, setEditBrief] = useState(false);
  const [dispatchMode, setDispatchMode] = useState("prompt");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!open) return;
    const u = { ...EMPTY, ...(unit || {}) };
    setForm(u);
    setText({ files: lines(u.files), acceptance: lines(u.acceptance), verify: lines(u.verify) });
    setEditBrief(creating);
    setDispatchMode("prompt");
    setError(null);
  }, [open, unit, creating]);

  useModal(open, onClose);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const others = units.filter((u) => u.key !== form.key);
  const toggleDep = (key) =>
    setForm((f) => ({ ...f, depends_on: f.depends_on.includes(key) ? f.depends_on.filter((d) => d !== key) : [...f.depends_on, key] }));

  const save = async () => {
    setSaving(true);
    setError(null);
    const payload = {
      title: form.title,
      brief: form.brief,
      agent: form.agent,
      risk: form.risk,
      lane: form.lane,
      complexity: Number(form.complexity),
      depends_on: form.depends_on,
      files: toList(text.files),
      acceptance: toList(text.acceptance),
      verify: toList(text.verify),
      est_tokens: Number(form.est_tokens) || 0,
      actual_tokens: Number(form.actual_tokens) || 0,
    };
    try {
      if (creating) {
        await api.post("/units", { ...payload, mission_id: mission.id });
        toast.success("Unit added to the work graph");
      } else {
        await api.patch(`/units/${unit.id}`, { ...payload, status: form.status });
        toast.success(`${unit.key} saved`);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/units/${unit.id}`);
      toast.success(`${unit.key} removed`);
      onDeleted();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const builtPrompt = mission
    ? unitPrompt({ ...form, files: toList(text.files), acceptance: toList(text.acceptance), verify: toList(text.verify) }, mission)
    : "";

  const copyPrompt = async () => {
    const content = dispatchCommand(dispatchMode, builtPrompt, form.key || "U1");
    await navigator.clipboard.writeText(content);
    toast.success("Full agent dispatch copied", { description: "Complete brief, file scope & verify commands ready to paste." });
  };

  const verdict = unit?.review?.verdict;
  const VerdictIcon = verdict === "PASS" ? CheckCircle2 : verdict === "FAIL" ? ShieldX : ShieldAlert;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-forest-deep/45 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label={creating ? "New unit" : `Unit ${unit.key}`}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-line bg-paper-50 shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
          >
            <div className="flex items-center border-b border-line bg-forest px-6 py-4 text-paper-50">
              <span className={cn("mr-3 h-2.5 w-2.5 rounded-full", creating ? "bg-sig-light" : STATUS[form.status]?.bar)} />
              <span className="font-mono text-[12.5px] font-semibold text-sig-light">{creating ? "NEW UNIT" : unit.key}</span>
              <span className="ml-3 font-mono text-[10.5px] uppercase tracking-wider text-paper-300/75">
                {creating ? "Execution Wave" : `Wave ${unit.wave}`}
              </span>
              <button onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
              {!creating && verdict && (
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3 text-[13px]",
                    verdict === "PASS"
                      ? "border-go/30 bg-go-tint text-go"
                      : verdict === "FAIL"
                        ? "border-stop/30 bg-stop-tint text-stop"
                        : "border-caution/40 bg-caution-tint text-caution-deep",
                  )}
                >
                  <VerdictIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-wider">Review Gate: {verdict}</div>
                    {unit.review.summary && <p className="mt-0.5 text-ink-2">{unit.review.summary}</p>}
                    {unit.review.policy?.reason && (
                      <p className="mt-1 font-mono text-[10.5px] text-ink-3">{unit.review.policy.reason}</p>
                    )}
                  </div>
                </div>
              )}

              {!creating && unit?.started_at && (
                <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-ink-3">
                  <span>Started {timeAgo(unit.started_at)}</span>
                  {unit.completed_at ? (
                    <span className="text-go">Cycle time {duration(unit.started_at, unit.completed_at)}</span>
                  ) : (
                    <span>Open for {duration(unit.started_at, new Date().toISOString())}</span>
                  )}
                </div>
              )}

              <input value={form.title} onChange={(e) => set("title")(e.target.value)} placeholder="Imperative title, e.g. Implement CSV export endpoint" className="title w-full border-b border-line bg-transparent pb-2 text-[28px] text-ink placeholder:text-ink-4 focus:border-sig focus:outline-none" />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {!creating && <Select label="Status" value={form.status} onChange={set("status")} options={STATUSES.map((s) => [s.id, s.label])} />}
                <Select label="Agent" value={form.agent} onChange={set("agent")} options={Object.entries(AGENTS).map(([k, a]) => [k, a.label])} />
                <Select label="Risk" value={form.risk} onChange={set("risk")} options={Object.entries(RISK).map(([k, r]) => [k, r.label])} />
                <Select label="Lane" value={form.lane} onChange={set("lane")} options={Object.entries(LANES).map(([k, l]) => [k, l.label])} />
                <Select label="Complexity" value={String(form.complexity)} onChange={set("complexity")} options={[1, 2, 3, 5, 8, 13].map((n) => [String(n), `${n} pts`])} />
                <label className="block">
                  <span className="label mb-1.5 block">Est. Tokens</span>
                  <input type="number" min={0} step={5000} value={form.est_tokens} onChange={(e) => set("est_tokens")(e.target.value)} className="field py-2 font-mono" />
                </label>
                {!creating && (
                  <label className="block">
                    <span className="label mb-1.5 block">Actual Tokens</span>
                    <input type="number" min={0} step={5000} value={form.actual_tokens || 0} onChange={(e) => set("actual_tokens")(e.target.value)} className="field py-2 font-mono" />
                  </label>
                )}
              </div>

              <div>
                <span className="label mb-2 block">Upstream Dependencies</span>
                <div className="flex flex-wrap gap-1.5">
                  {others.map((o) => {
                    const on = form.depends_on.includes(o.key);
                    return (
                      <button
                        key={o.key}
                        type="button"
                        onClick={() => toggleDep(o.key)}
                        title={o.title}
                        className={cn("rounded-full border px-3 py-1 font-mono text-[11px] transition-colors", on ? "border-forest bg-forest text-paper-50" : "border-line-strong text-ink-2 hover:border-ink/40")}
                      >
                        {o.key}
                      </button>
                    );
                  })}
                  {!others.length && <span className="text-xs text-ink-3">No other units yet.</span>}
                </div>
              </div>

              {!creating && (
                <div className="overflow-hidden rounded-2xl border border-line bg-forest text-paper-50">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
                    <span className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-sig-light">
                      <Terminal className="h-3.5 w-3.5" /> Agent Dispatch
                    </span>
                    <div className="flex gap-1">
                      {[
                        ["prompt", "Brief"],
                        ["claude", "Claude"],
                        ["codex", "Codex"],
                        ["cursor", "Cursor"],
                      ].map(([m, lbl]) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDispatchMode(m)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors",
                            dispatchMode === m ? "bg-sig text-white" : "bg-white/10 text-paper-200 hover:bg-white/20",
                          )}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre className="max-h-36 overflow-auto p-3.5 font-mono text-[11.5px] leading-5 text-paper-200">
                    {dispatchCommand(dispatchMode, builtPrompt, form.key || "U1")}
                  </pre>
                </div>
              )}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="label">Agent Brief</span>
                  <button type="button" onClick={() => setEditBrief((v) => !v)} className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-sig-deep hover:underline">
                    {editBrief ? <Eye className="h-3.5 w-3.5" /> : <PencilLine className="h-3.5 w-3.5" />} {editBrief ? "Preview" : "Edit"}
                  </button>
                </div>
                {editBrief ? (
                  <textarea value={form.brief} onChange={(e) => set("brief")(e.target.value)} rows={8} placeholder="Context, implementation steps, and constraints for the agent." className="field font-mono text-[12.5px] leading-6" />
                ) : (
                  <div className="rounded-2xl border border-line bg-paper-100/60 px-5 py-2">
                    <Markdown>{form.brief || "_No brief authored yet._"}</Markdown>
                  </div>
                )}
              </div>

              {[
                ["files", "Files in Scope", "src/routes/export.ts\ntests/export/**"],
                ["acceptance", "Acceptance Criteria", "CSV download contains the filtered rows"],
                ["verify", "Verify Commands", "pnpm test export"],
              ].map(([k, label, ph]) => (
                <label key={k} className="block">
                  <span className="label mb-1.5 block">
                    {label} <span className="normal-case tracking-normal text-ink-4">· one per line</span>
                  </span>
                  <textarea value={text[k]} onChange={(e) => setText((t) => ({ ...t, [k]: e.target.value }))} rows={3} placeholder={ph} className={cn("field leading-6", k !== "acceptance" && "font-mono text-[12.5px]")} />
                </label>
              ))}
              <ErrorNote>{error}</ErrorNote>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line bg-paper-100/70 px-6 py-4">
              {!creating && (
                <>
                  <button onClick={() => setConfirm(true)} className="btn-danger h-10 w-10 p-0" aria-label="Delete unit">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button onClick={copyPrompt} className="btn-ghost btn-sm">
                    <Copy className="h-3.5 w-3.5" /> Copy Dispatch
                  </button>
                  <button onClick={() => navigate(`/app/review?unit=${unit.id}&mission=${mission.id}`)} className="btn-ghost btn-sm">
                    <ShieldCheck className="h-3.5 w-3.5" /> Review Gate
                  </button>
                </>
              )}
              <button onClick={save} disabled={saving || form.title.trim().length < 2} className="btn-primary ml-auto">
                {saving && <Spinner />} {creating ? "Add Unit" : "Save Changes"}
              </button>
            </div>
          </motion.aside>
          <Confirm
            open={confirm}
            onOpenChange={setConfirm}
            title={`Delete ${unit?.key}?`}
            description="Dependent units are detached and execution waves are recomputed automatically."
            onConfirm={remove}
          />
        </>
      )}
    </AnimatePresence>
  );
}
