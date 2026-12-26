import { useEffect, useId, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { AUTONOMY, BLUEPRINT_CATEGORIES } from "@/lib/constants";
import Dialog from "@/components/common/Dialog";
import { Field, Pills, SearchField } from "@/components/common/Filters";
import { CardGridSkeleton } from "@/components/common/Loaders";
import { ErrorNote, LoadError, PageHeader, Spinner } from "@/components/common/States";
import WaveGlyph from "@/components/common/WaveGlyph";
import { cn } from "@/lib/utils";

const EMPTY = { title: "", category: BLUEPRINT_CATEGORIES[0], summary: "", intent: "", constraints: "", stack: "", autonomy: "supervised", waves: 3, units_count: 8 };

function PublishDialog({ open, onClose, onCreated }) {
  const formId = useId();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { data } = await api.post("/community/blueprints", {
        ...form,
        stack: form.stack.split(",").map((s) => s.trim()).filter(Boolean),
        waves: Number(form.waves),
        units_count: Number(form.units_count),
      });
      toast.success("Blueprint published");
      onCreated(data);
      setForm(EMPTY);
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
      size="max-w-2xl"
      title="Publish a blueprint"
      description="Everyone signed in can see it and start a mission from it."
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
      <form id={formId} onSubmit={submit} className="space-y-5">
        <ErrorNote>{error}</ErrorNote>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title">
            <input required minLength={4} maxLength={140} value={form.title} onChange={set("title")} className="field" />
          </Field>
          <Field label="Category">
            <select value={form.category} onChange={set("category")} className="field">
              {BLUEPRINT_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Summary">
          <input required minLength={10} maxLength={320} value={form.summary} onChange={set("summary")} placeholder="What it builds, in one sentence" className="field" />
        </Field>
        <Field label="Goal" hint="Becomes the goal of every mission started from it.">
          <textarea required minLength={10} maxLength={4000} rows={3} value={form.intent} onChange={set("intent")} className="field leading-6" />
        </Field>
        <Field label="Constraints">
          <textarea rows={2} maxLength={2000} value={form.constraints} onChange={set("constraints")} className="field leading-6" />
        </Field>
        <Field label="Stack" hint="Separate with commas">
          <input value={form.stack} onChange={set("stack")} placeholder="TypeScript, FastAPI, PostgreSQL" className="field" />
        </Field>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Waves">
            <input type="number" required min={1} max={12} value={form.waves} onChange={set("waves")} className="field" />
          </Field>
          <Field label="Units">
            <input type="number" required min={1} max={30} value={form.units_count} onChange={set("units_count")} className="field" />
          </Field>
          <Field label="Approval" className="col-span-2 sm:col-span-1">
            <select value={form.autonomy} onChange={set("autonomy")} className="field">
              {AUTONOMY.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Dialog>
  );
}

function StarButton({ bp, onToggle }) {
  return (
    <button
      type="button"
      aria-pressed={bp.starred}
      aria-label={`${bp.starred ? "Remove star from" : "Star"} ${bp.title}`}
      onClick={() => onToggle(bp)}
      className="num relative z-10 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] text-ink-2 hover:bg-paper-100"
    >
      <Star className={cn("h-4 w-4", bp.starred && "fill-sig text-sig")} /> {bp.stars}
    </button>
  );
}

const shape = (bp) => `${bp.units_count} ${bp.units_count === 1 ? "unit" : "units"} in ${bp.waves} ${bp.waves === 1 ? "wave" : "waves"}`;

export default function Blueprints() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data: blueprints, setData, loading, error, reload } = useResource("/community/blueprints", { initial: [] });
  const [category, setCategory] = useState("All");
  const [q, setQ] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [busy, setBusy] = useState(null); // "edit" | "start"
  const [last, setLast] = useState(null);

  const linkedSearch = params.get("q");
  useEffect(() => {
    if (linkedSearch) setQ(linkedSearch);
  }, [linkedSearch]);

  const openId = params.get("open");
  const opened = blueprints.find((b) => b.id === openId);
  if (opened && opened !== last) setLast(opened);
  const bp = opened || last; // keeps the text in place while the dialog closes
  const open = (id) => setParams(id ? { open: id } : {}, { replace: !id });

  const categories = useMemo(() => ["All", ...new Set(blueprints.map((b) => b.category))].map((c) => ({ id: c, label: c })), [blueprints]);
  const ql = q.trim().toLowerCase();
  const shown = blueprints
    .filter((b) => (category === "All" || b.category === category) && (!ql || `${b.title} ${b.summary} ${b.stack.join(" ")}`.toLowerCase().includes(ql)))
    .sort((a, b) => b.stars - a.stars);

  const replace = (next) => setData((list) => list.map((b) => (b.id === next.id ? next : b)));

  const toggleStar = async (item) => {
    const flipped = { ...item, starred: !item.starred, stars: Math.max(0, item.stars + (item.starred ? -1 : 1)) };
    replace(flipped);
    try {
      const { data } = await api.post(`/community/blueprints/${item.id}/star`);
      replace(data);
    } catch (err) {
      replace(item);
      toast.error(errorMessage(err));
    }
  };

  const use = async (mode) => {
    setBusy(mode);
    try {
      const { data } = await api.post(`/community/blueprints/${bp.id}/fork`);
      replace(data.blueprint);
      if (mode === "edit") {
        navigate("/app/missions/new", { state: { draft: data.mission_draft } });
      } else {
        const { data: mission } = await api.post("/missions", data.mission_draft);
        navigate(`/app/missions/${mission.id}?compile=1`);
      }
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Blueprints"
        description="Missions that already have a goal, constraints and a stack. Pick one and start from there."
        actions={
          <button type="button" onClick={() => setPublishing(true)} className="btn-ghost">
            <Plus className="h-4 w-4" /> Publish a blueprint
          </button>
        }
      />

      {error && !blueprints.length ? (
        <LoadError message={error} onRetry={reload} />
      ) : loading && !blueprints.length ? (
        <CardGridSkeleton count={6} cols="md:grid-cols-2 xl:grid-cols-3" />
      ) : (
        <>
          <div className="mb-7 flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
            <Pills items={categories} value={category} onChange={setCategory} ariaLabel="Filter by category" />
            <SearchField value={q} onChange={setQ} label="Search blueprints" className="shrink-0" />
          </div>
          {shown.length ? (
            <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((b) => (
                <li key={b.id} className="group card-editorial relative flex flex-col overflow-hidden">
                  <div className="relative flex h-36 items-center justify-center overflow-hidden bg-sage">
                    {b.cover ? (
                      <>
                        <img
                          src={b.cover}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/65 via-forest-deep/15 to-transparent" />
                        <div className="absolute bottom-3 right-3.5">
                          <WaveGlyph waves={b.waves} units={b.units_count} className="scale-75 origin-bottom-right" />
                        </div>
                      </>
                    ) : (
                      <WaveGlyph waves={b.waves} units={b.units_count} />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="title text-[22px] leading-snug text-ink">
                      <button type="button" onClick={() => open(b.id)} className="text-left after:absolute after:inset-0 group-hover:underline">
                        {b.title}
                      </button>
                    </h2>
                    <p className="mt-2 line-clamp-2 text-[14.5px] leading-6 text-ink-2">{b.summary}</p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-[13.5px] text-ink-3">
                      <span>
                        {shape(b)}
                        {b.sample && ", sample"}
                      </span>
                      <StarButton bp={b} onToggle={toggleStar} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-[15px] text-ink-2">
              No blueprint matches.{" "}
              <button
                type="button"
                className="font-medium text-ink underline underline-offset-4"
                onClick={() => {
                  setCategory("All");
                  setQ("");
                }}
              >
                Show all blueprints
              </button>
            </p>
          )}
        </>
      )}

      <Dialog
        open={Boolean(opened)}
        onClose={() => open(null)}
        size="max-w-2xl"
        title={bp?.title}
        description={bp?.summary}
        footer={
          <>
            <button type="button" className="btn-ghost" disabled={Boolean(busy)} onClick={() => use("edit")}>
              {busy === "edit" && <Spinner />} Edit first
            </button>
            <button type="button" className="btn-primary" disabled={Boolean(busy)} onClick={() => use("start")}>
              {busy === "start" && <Spinner />} Start this mission
            </button>
          </>
        }
      >
        {bp && (
          <div className="space-y-6">
            <div className="flex items-center gap-6 rounded-xl bg-[#DCE5DE] px-6 py-6">
              <WaveGlyph waves={bp.waves} units={bp.units_count} />
              <p className="text-[14.5px] leading-6 text-ink">
                About {shape(bp)}. {bp.sample ? "A sample that ships with Meridian." : `Published by ${bp.author}.`}
              </p>
            </div>
            {[
              ["Goal", bp.intent],
              ["Constraints", bp.constraints],
              ["Stack", bp.stack.join(", ")],
            ].map(
              ([label, text]) =>
                text && (
                  <div key={label}>
                    <h3 className="text-[14px] font-semibold text-ink">{label}</h3>
                    <p className="mt-1 text-[15px] leading-7 text-ink-2">{text}</p>
                  </div>
                ),
            )}
          </div>
        )}
      </Dialog>

      <PublishDialog open={publishing} onClose={() => setPublishing(false)} onCreated={(created) => setData((list) => [created, ...list])} />
    </div>
  );
}
