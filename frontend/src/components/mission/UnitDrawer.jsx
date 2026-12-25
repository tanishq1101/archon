import { useEffect, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, ShieldCheck, Terminal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { AGENTS, LANES, RISK, STATUSES } from "@/lib/constants";
import { copyText } from "@/lib/clipboard";
import { unitPrompt } from "@/lib/graph";
import { duration, timeAgo } from "@/lib/format";
import Confirm from "@/components/common/Confirm";
import Dialog from "@/components/common/Dialog";
import { Field } from "@/components/common/Filters";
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
  actual_tokens: 0,
};

const LISTS = [
  ["files", "Files it may change", "src/routes/export.ts\ntests/export/**", true],
  ["acceptance", "Done when", "The CSV holds only the filtered rows", false],
  ["verify", "Commands to run", "pnpm test export", true],
];

const VERDICT = {
  PASS: ["Passed review", "bg-go-tint"],
  "NEEDS CHANGES": ["Review asked for changes", "bg-caution-tint"],
  FAIL: ["Failed review", "bg-stop-tint"],
};

const COMMAND = {
  "claude-code": (prompt, end) => `claude -p <<'${end}'\n${prompt}\n${end}`,
  codex: (prompt, end) => `codex exec - <<'${end}'\n${prompt}\n${end}`,
};

const toList = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);

function Select({ label, value, onChange, options }) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </Field>
  );
}

export default function UnitDrawer({ open, unit, mission, units, onClose, onSaved }) {
  const navigate = useNavigate();
  const formId = useId();
  const creating = !unit?.id;
  const [form, setForm] = useState(EMPTY);
  const [text, setText] = useState({ files: "", acceptance: "", verify: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!open) return;
    const u = { ...EMPTY, ...(unit || {}) };
    setForm(u);
    setText({ files: u.files.join("\n"), acceptance: u.acceptance.join("\n"), verify: u.verify.join("\n") });
    setError(null);
  }, [open, unit]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleDep = (key) =>
    setForm((f) => ({ ...f, depends_on: f.depends_on.includes(key) ? f.depends_on.filter((d) => d !== key) : [...f.depends_on, key] }));
  const lists = { files: toList(text.files), acceptance: toList(text.acceptance), verify: toList(text.verify) };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      title: form.title.trim(),
      brief: form.brief,
      agent: form.agent,
      risk: form.risk,
      lane: form.lane,
      complexity: Number(form.complexity),
      depends_on: form.depends_on,
      ...lists,
      est_tokens: Number(form.est_tokens) || 0,
    };
    try {
      if (creating) await api.post("/units", { ...payload, mission_id: mission.id });
      else await api.patch(`/units/${unit.id}`, { ...payload, status: form.status, actual_tokens: Number(form.actual_tokens) || 0 });
      toast.success(creating ? "Unit added" : `${unit.key} saved`);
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
      toast.success(`${unit.key} deleted`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const prompt = () => unitPrompt({ ...form, ...lists }, mission);
  const command = COMMAND[form.agent];
  const verdict = VERDICT[unit?.review?.verdict];
  const others = units.filter((u) => u.key !== form.key);

  return (
    <>
      <Dialog
        side="right"
        size="max-w-xl"
        open={open}
        onClose={onClose}
        title={creating ? "Add a unit" : `${unit.key}, wave ${unit.wave}`}
        footer={
          <>
            {!creating && (
              <button type="button" onClick={() => setConfirm(true)} className="btn-quiet mr-auto text-stop hover:text-stop">
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
            <button type="submit" form={formId} disabled={saving || form.title.trim().length < 2} className="btn-primary">
              {saving && <Spinner />} {creating ? "Add unit" : "Save changes"}
            </button>
          </>
        }
      >
        <form id={formId} onSubmit={save} className="space-y-6">
          <ErrorNote>{error}</ErrorNote>
          {!creating && (
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={() => copyText(prompt(), `Prompt for ${unit.key} copied`)} className="btn-ghost">
                <Copy className="h-4 w-4" /> Copy prompt
              </button>
              {command && (
                <button
                  type="button"
                  onClick={() => copyText(command(prompt(), `END_${form.key}`), "Terminal command copied")}
                  className="btn-ghost"
                  title={`Runs this unit with ${AGENTS[form.agent].label} from your repository folder`}
                >
                  <Terminal className="h-4 w-4" /> Copy as command
                </button>
              )}
              <button type="button" onClick={() => navigate(`/app/review?unit=${unit.id}&mission=${mission.id}`)} className="btn-ghost">
                <ShieldCheck className="h-4 w-4" /> Review its diff
              </button>
            </div>
          )}

          {verdict && (
            <div className={cn("rounded-lg px-4 py-3 text-[14.5px] leading-6 text-ink", verdict[1])}>
              <strong className="font-semibold">{verdict[0]}</strong>
              {unit.review.summary && <p className="text-ink-2">{unit.review.summary}</p>}
              {unit.review.policy?.reason && <p className="text-ink-2">{unit.review.policy.reason}</p>}
            </div>
          )}
          {!creating && unit.started_at && (
            <p className="text-[14px] text-ink-3">
              Started {timeAgo(unit.started_at)}
              {unit.completed_at && `, finished in ${duration(unit.started_at, unit.completed_at)}`}
            </p>
          )}

          <Field label="Title">
            <input value={form.title} maxLength={120} required onChange={(e) => set("title")(e.target.value)} placeholder="Build the CSV export endpoint" className="field" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            {!creating && <Select label="Status" value={form.status} onChange={set("status")} options={STATUSES.map((s) => [s.id, s.label])} />}
            <Select label="Agent" value={form.agent} onChange={set("agent")} options={Object.entries(AGENTS).map(([k, a]) => [k, a.label])} />
          </div>
          <Field label="Brief">
            <textarea
              value={form.brief}
              maxLength={8000}
              onChange={(e) => set("brief")(e.target.value)}
              rows={7}
              placeholder="What to build, and anything the agent must know first."
              className="field leading-6"
            />
          </Field>
          {LISTS.map(([k, label, placeholder, code]) => (
            <Field key={k} label={label} hint="One per line">
              <textarea
                value={text[k]}
                onChange={(e) => setText((t) => ({ ...t, [k]: e.target.value }))}
                rows={3}
                placeholder={placeholder}
                className={cn("field leading-6", code && "font-mono text-[13px]")}
              />
            </Field>
          ))}

          {others.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-[14px] font-semibold text-ink">Wait for these units</legend>
              <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-line-strong p-2">
                {others.map((o) => (
                  <label key={o.key} className="flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2 text-[14px] leading-5 text-ink hover:bg-paper-100">
                    <input type="checkbox" checked={form.depends_on.includes(o.key)} onChange={() => toggleDep(o.key)} className="mt-0.5 h-4 w-4 accent-forest" />
                    <span>
                      <span className="text-ink-3">{o.key}</span> {o.title}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <details className="rounded-xl border border-line-strong px-4 py-3">
            <summary className="cursor-pointer text-[14px] font-semibold text-ink">Risk, size and tokens</summary>
            <div className="mt-4 grid grid-cols-2 gap-4 pb-2">
              <Select label="Risk" value={form.risk} onChange={set("risk")} options={Object.entries(RISK).map(([k, r]) => [k, r.label])} />
              <Select label="Type" value={form.lane} onChange={set("lane")} options={Object.entries(LANES).map(([k, l]) => [k, l.label])} />
              <Select
                label="Size"
                value={String(form.complexity)}
                onChange={set("complexity")}
                options={[...new Set([1, 2, 3, 5, 8, 13, Number(form.complexity)])].sort((a, b) => a - b).map((n) => [String(n), `${n} points`])}
              />
              <Field label="Estimated tokens">
                <input type="number" min={0} max={5_000_000} value={form.est_tokens} onChange={(e) => set("est_tokens")(e.target.value)} className="field" />
              </Field>
              {!creating && (
                <Field label="Tokens used">
                  <input type="number" min={0} max={5_000_000} value={form.actual_tokens || 0} onChange={(e) => set("actual_tokens")(e.target.value)} className="field" />
                </Field>
              )}
            </div>
          </details>
        </form>
      </Dialog>
      <Confirm
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete ${unit?.key}?`}
        description="Units that wait for it will no longer wait, and the waves are worked out again."
        confirmLabel="Delete unit"
        onConfirm={remove}
      />
    </>
  );
}
