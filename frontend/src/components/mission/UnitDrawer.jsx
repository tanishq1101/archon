import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Eye, PencilLine, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { AGENTS, LANES, RISK, STATUS, STATUSES } from "@/lib/constants";
import { unitPrompt } from "@/lib/graph";
import Markdown from "@/components/common/Markdown";
import Confirm from "@/components/common/Confirm";
import { ErrorNote, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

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
};

const lines = (arr) => (arr || []).join("\n");
const toList = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);

function Select({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field py-2 text-[13px]">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function UnitDrawer({ open, unit, mission, units, onClose, onSaved, onDeleted }) {
  const navigate = useNavigate();
  const creating = !unit?.id;
  const [form, setForm] = useState(EMPTY);
  const [text, setText] = useState({ files: "", acceptance: "", verify: "" });
  const [editBrief, setEditBrief] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!open) return;
    const u = { ...EMPTY, ...(unit || {}) };
    setForm(u);
    setText({ files: lines(u.files), acceptance: lines(u.acceptance), verify: lines(u.verify) });
    setEditBrief(creating);
    setError(null);
  }, [open, unit, creating]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && open && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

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
    };
    try {
      if (creating) {
        await api.post("/units", { ...payload, mission_id: mission.id });
        toast.success("Unit added to the graph");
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

  const copyPrompt = async () => {
    await navigator.clipboard.writeText(unitPrompt({ ...form, files: toList(text.files), acceptance: toList(text.acceptance), verify: toList(text.verify) }, mission));
    toast.success("Agent prompt copied", { description: "Paste it into Claude Code, Codex or Cursor." });
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label={creating ? "New unit" : `Unit ${unit.key}`}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-ink bg-paper-50 shadow-[-8px_0_0_0_rgba(21,21,19,.08)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
          >
            <div className="flex items-stretch border-b border-ink">
              <span className={cn("w-2 shrink-0", creating ? "bg-ink" : STATUS[form.status]?.bar)} />
              <span className="flex items-center border-r border-ink px-4 py-3 font-mono text-[13px] font-semibold text-ink">{creating ? "NEW" : unit.key}</span>
              <div className="flex min-w-0 flex-1 items-center gap-3 px-4">
                {creating ? <span className="label">New flight strip</span> : <span className="label">Wave {unit.wave}</span>}
                {!creating && unit.blocked_by?.length > 0 && <span className="chip truncate">waiting on {unit.blocked_by.join(", ")}</span>}
              </div>
              <button onClick={onClose} className="grid w-12 place-items-center border-l border-ink text-ink hover:bg-ink hover:text-paper-50" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
              <input value={form.title} onChange={(e) => set("title")(e.target.value)} placeholder="Imperative title, e.g. Add CSV export endpoint" className="title w-full border-b border-line bg-transparent pb-2 text-[30px] text-ink placeholder:text-ink-4 focus:border-sig focus:outline-none" />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {!creating && <Select label="Status" value={form.status} onChange={set("status")} options={STATUSES.map((s) => [s.id, s.label])} />}
                <Select label="Agent" value={form.agent} onChange={set("agent")} options={Object.entries(AGENTS).map(([k, a]) => [k, a.label])} />
                <Select label="Risk" value={form.risk} onChange={set("risk")} options={Object.entries(RISK).map(([k, r]) => [k, r.label])} />
                <Select label="Lane" value={form.lane} onChange={set("lane")} options={Object.entries(LANES).map(([k, l]) => [k, l.label])} />
                <Select label="Complexity" value={String(form.complexity)} onChange={set("complexity")} options={[1, 2, 3, 5, 8, 13].map((n) => [String(n), `${n} pts`])} />
                <label className="block">
                  <span className="label mb-1.5 block">Est. tokens</span>
                  <input type="number" min={0} step={5000} value={form.est_tokens} onChange={(e) => set("est_tokens")(e.target.value)} className="field py-2 font-mono" />
                </label>
              </div>

              <div>
                <span className="label mb-2 block">Depends on</span>
                <div className="flex flex-wrap gap-1.5">
                  {others.map((o) => {
                    const on = form.depends_on.includes(o.key);
                    return (
                      <button
                        key={o.key}
                        type="button"
                        onClick={() => toggleDep(o.key)}
                        title={o.title}
                        className={cn("border px-2 py-1 font-mono text-[11px] transition-colors", on ? "border-ink bg-ink text-paper-50" : "border-line-strong text-ink-2 hover:border-ink hover:text-ink")}
                      >
                        {o.key}
                      </button>
                    );
                  })}
                  {!others.length && <span className="text-xs text-ink-3">No other units yet.</span>}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="label">Agent brief</span>
                  <button type="button" onClick={() => setEditBrief((v) => !v)} className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-ink-2 hover:text-ink">
                    {editBrief ? <Eye className="h-3.5 w-3.5" /> : <PencilLine className="h-3.5 w-3.5" />} {editBrief ? "Preview" : "Edit"}
                  </button>
                </div>
                {editBrief ? (
                  <textarea value={form.brief} onChange={(e) => set("brief")(e.target.value)} rows={8} placeholder="Context, steps and constraints for the agent (Markdown)." className="field font-mono text-[12.5px] leading-6" />
                ) : (
                  <div className="border border-line bg-paper-100 px-4 py-1">
                    <Markdown>{form.brief || "_No brief yet._"}</Markdown>
                  </div>
                )}
              </div>

              {[
                ["files", "Files in scope", "src/routes/export.ts\ntests/export/**"],
                ["acceptance", "Acceptance criteria", "CSV download contains the filtered rows"],
                ["verify", "Verify commands", "pnpm test export"],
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

            <div className="flex flex-wrap items-center gap-2 border-t border-ink bg-paper-100 px-6 py-4">
              {!creating && (
                <>
                  <button onClick={() => setConfirm(true)} className="btn-danger w-10 px-0" aria-label="Delete unit">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button onClick={copyPrompt} className="btn-ghost">
                    <Copy className="h-4 w-4" /> Copy agent prompt
                  </button>
                  <button onClick={() => navigate(`/app/review?unit=${unit.id}&mission=${mission.id}`)} className="btn-ghost">
                    <ShieldCheck className="h-4 w-4" /> Review
                  </button>
                </>
              )}
              <button onClick={save} disabled={saving || form.title.trim().length < 2} className="btn-primary ml-auto">
                {saving && <Spinner />} {creating ? "Add unit" : "Save"}
              </button>
            </div>
          </motion.aside>
          <Confirm
            open={confirm}
            onOpenChange={setConfirm}
            title={`Delete ${unit?.key}?`}
            description="Units that depend on it are detached and waves are recomputed."
            onConfirm={remove}
          />
        </>
      )}
    </AnimatePresence>
  );
}
