import { useEffect, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { AUTONOMY, BLUEPRINT_CATEGORIES } from "@/lib/constants";
import { copyText } from "@/lib/clipboard";
import { download, slug } from "@/lib/format";
import Dialog from "@/components/common/Dialog";
import { Field } from "@/components/common/Filters";
import Markdown from "@/components/common/Markdown";
import { ErrorNote, Spinner } from "@/components/common/States";

export function SettingsDialog({ open, mission, onClose, onSaved }) {
  const formId = useId();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm({
      title: mission.title,
      autonomy: mission.autonomy,
      budget_tokens: mission.budget_tokens,
      repo: mission.repo || "",
      constraints: mission.constraints || "",
      stack: (mission.stack || []).join(", "),
    });
  }, [open, mission]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.put(`/missions/${mission.id}`, {
        ...form,
        title: form.title.trim(),
        budget_tokens: Number(form.budget_tokens) || mission.budget_tokens,
        stack: form.stack.split(",").map((s) => s.trim()).filter(Boolean),
      });
      toast.success("Settings saved");
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Mission settings"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" form={formId} disabled={saving || !form.title?.trim()} className="btn-primary">
            {saving && <Spinner />} Save settings
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={save} className="space-y-5">
        <ErrorNote>{error}</ErrorNote>
        <Field label="Title">
          <input value={form.title || ""} onChange={set("title")} maxLength={120} required className="field" />
        </Field>
        <Field label="Who approves finished work" hint={AUTONOMY.find((a) => a.id === form.autonomy)?.hint}>
          <select value={form.autonomy || "supervised"} onChange={set("autonomy")} className="field">
            {AUTONOMY.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Token budget">
          <input type="number" min={0} max={100_000_000} value={form.budget_tokens ?? ""} onChange={set("budget_tokens")} className="field" />
        </Field>
        <Field label="Stack" hint="Separate with commas">
          <input value={form.stack || ""} onChange={set("stack")} className="field" />
        </Field>
        <Field label="Constraints">
          <textarea rows={4} maxLength={3000} value={form.constraints || ""} onChange={set("constraints")} className="field leading-6" />
        </Field>
        <Field label="Repository">
          <input value={form.repo || ""} onChange={set("repo")} maxLength={300} placeholder="github.com/acme/app" className="field" />
        </Field>
      </form>
    </Dialog>
  );
}

export function PublishDialog({ open, mission, units, onClose }) {
  const navigate = useNavigate();
  const formId = useId();
  const [category, setCategory] = useState(BLUEPRINT_CATEGORIES[0]);
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSummary((mission.description || mission.intent).slice(0, 320));
  }, [open, mission]);

  const publish = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post("/community/blueprints", {
        title: mission.title,
        category,
        summary: summary.trim(),
        intent: mission.intent.slice(0, 4000),
        constraints: (mission.constraints || "").slice(0, 2000),
        stack: mission.stack || [],
        autonomy: mission.autonomy,
        budget_tokens: Math.min(50_000_000, Math.max(100_000, mission.budget_tokens || 0)),
        waves: Math.min(12, Math.max(1, ...units.map((u) => u.wave || 1))),
        units_count: Math.min(30, Math.max(1, units.length)),
      });
      toast.success("Blueprint published", { action: { label: "Open blueprints", onClick: () => navigate("/app/blueprints") } });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Publish as a blueprint"
      description="Everyone signed in can see the title, goal, constraints and stack. Your spec, units and vault stay private."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" form={formId} disabled={saving} className="btn-primary">
            {saving && <Spinner />} Publish blueprint
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={publish} className="space-y-5">
        <ErrorNote>{error}</ErrorNote>
        <Field label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="field">
            {BLUEPRINT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Summary">
          <textarea rows={4} required minLength={10} maxLength={320} value={summary} onChange={(e) => setSummary(e.target.value)} className="field leading-6" />
        </Field>
      </form>
    </Dialog>
  );
}

export function HandoffDialog({ result, missionTitle, onClose }) {
  // Keep the last result so the dialog doesn't go blank while it closes.
  const [shown, setShown] = useState(result);
  if (result && result !== shown) setShown(result);
  return (
    <Dialog
      open={Boolean(result)}
      onClose={onClose}
      size="max-w-3xl"
      title={`Wave ${shown?.wave} is running`}
      description="Give each agent its prompt from this handoff."
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={() => download(`${slug(missionTitle)}-wave-${shown.wave}.md`, shown.handoff)}>
            <Download className="h-4 w-4" /> Download
          </button>
          <button type="button" className="btn-primary" onClick={() => copyText(shown.handoff, "Handoff copied")}>
            <Copy className="h-4 w-4" /> Copy handoff
          </button>
        </>
      }
    >
      <Markdown>{shown?.handoff}</Markdown>
    </Dialog>
  );
}
