import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, Copy, Download, FileCode2, MessageSquareText, PencilLine, Plus, Save, Search, Send, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { useStream } from "@/hooks/useStream";
import { VAULT_KINDS } from "@/lib/constants";
import { download, timeAgo } from "@/lib/format";
import Markdown from "@/components/common/Markdown";
import Confirm from "@/components/common/Confirm";
import { EmptyState, ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

const KIND_TINT = {
  adr: "text-amber border-amber/30",
  convention: "text-ion border-ion/30",
  api: "text-signal border-signal/30",
  runbook: "text-ember-soft border-ember/30",
  agents: "text-ember-soft border-ember/40 bg-ember/10",
};

function DocEditor({ open, doc, missions, onClose, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const current = form || { title: doc?.title || "", content: doc?.content || "", kind: doc?.kind || "convention", mission_id: doc?.mission_id || "" };
  const set = (k) => (e) => setForm({ ...current, [k]: e.target.value });

  const close = () => {
    setForm(null);
    setError(null);
    onClose();
  };

  const save = async () => {
    setSaving(true);
    try {
      const body = { ...current, mission_id: current.mission_id || null };
      if (doc?.id) await api.put(`/vault/${doc.id}`, body);
      else await api.post("/vault", body);
      toast.success(doc?.id ? "Document updated" : "Added to vault");
      onSaved();
      close();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div
            role="dialog"
            aria-label="Vault document"
            className="panel flex max-h-[90vh] w-full max-w-2xl flex-col"
            initial={{ y: 16, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="font-semibold text-fog">{doc?.id ? "Edit document" : "Add to vault"}</h2>
              <button className="btn-quiet p-2" onClick={close} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <input value={current.title} onChange={set("title")} placeholder="Title, e.g. API error format" className="field text-base" />
              <div className="grid gap-3 sm:grid-cols-2">
                <select value={current.kind} onChange={set("kind")} className="field">
                  {Object.entries(VAULT_KINDS).map(([k, l]) => (
                    <option key={k} value={k} className="bg-ink-900">{l}</option>
                  ))}
                </select>
                <select value={current.mission_id} onChange={set("mission_id")} className="field">
                  <option value="" className="bg-ink-900">All missions (global)</option>
                  {missions.map((m) => (
                    <option key={m.id} value={m.id} className="bg-ink-900">{m.title}</option>
                  ))}
                </select>
              </div>
              <textarea value={current.content} onChange={set("content")} rows={14} placeholder="Paste the decision, convention, API notes or runbook. Markdown works." className="field font-mono text-[12.5px] leading-6" />
              <ErrorNote>{error}</ErrorNote>
            </div>
            <div className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <button className="btn-quiet" onClick={close}>Cancel</button>
              <button className="btn-primary" disabled={saving || !current.title.trim() || !current.content.trim()} onClick={save}>
                {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AskPanel() {
  const ask = useStream();
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [sources, setSources] = useState([]);

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setAsked(q);
    setSources([]);
    ask.run("/ai/ask", { question: q }, { onMeta: (m) => m.sources && setSources(m.sources) });
    setQ("");
  };

  return (
    <div className="panel flex min-h-[520px] flex-col">
      <div className="flex-1 px-6 py-6">
        {!asked ? (
          <div className="grid h-full place-items-center py-16 text-center">
            <div>
              <MessageSquareText className="mx-auto h-8 w-8 text-fog-4" />
              <p className="mt-4 font-medium text-fog">Ask your vault</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-fog-3">Answers cite the documents they come from, so you can check them.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {["How do we handle API errors?", "What is the deploy process?", "Which auth provider did we choose?"].map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="chip hover:text-fog">{s}</button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-white/[0.06] px-4 py-2.5 text-sm text-fog">{asked}</div>
            {sources.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {sources.map((s) => (
                  <span key={s.id} className="chip">
                    <span className="text-ember-soft">[{s.n}]</span> {s.title}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-4">
              <ErrorNote>{ask.error}</ErrorNote>
              {ask.output ? <Markdown streaming={ask.streaming}>{ask.output}</Markdown> : ask.streaming && <div className="skeleton h-24" />}
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-white/[0.06] p-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about conventions, decisions, APIs…" className="field" />
        <button className="btn-primary px-3" disabled={!q.trim() || ask.streaming} aria-label="Ask">
          {ask.streaming ? <Spinner /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
}

function AgentsPanel({ missions, onSaved }) {
  const gen = useStream();
  const [missionId, setMissionId] = useState("");
  const compile = () => gen.run("/ai/context-file", { mission_id: missionId || null });
  const saveToVault = async () => {
    try {
      const m = missions.find((x) => x.id === missionId);
      await api.post("/vault", { title: m ? `AGENTS.md · ${m.title}` : "AGENTS.md", content: gen.output, kind: "agents", mission_id: missionId || null });
      toast.success("AGENTS.md saved to the vault");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-white/[0.06] px-5 py-4 md:flex-row md:items-center">
        <div className="flex-1">
          <div className="font-medium text-fog">Compile AGENTS.md</div>
          <p className="text-xs text-fog-3">Standing instructions every coding agent reads first, built only from your vault. Unknowns become TODOs, never guesses.</p>
        </div>
        <select value={missionId} onChange={(e) => setMissionId(e.target.value)} className="field md:w-56">
          <option value="" className="bg-ink-900">Whole workspace</option>
          {missions.map((m) => (
            <option key={m.id} value={m.id} className="bg-ink-900">{m.title}</option>
          ))}
        </select>
        <button className="btn-primary" onClick={compile} disabled={gen.streaming}>
          {gen.streaming ? <Spinner /> : <Sparkles className="h-4 w-4" />} Compile
        </button>
      </div>
      <ErrorNote>{gen.error}</ErrorNote>
      {gen.output ? (
        <>
          <div className="max-h-[560px] overflow-y-auto px-6 py-4">
            <Markdown streaming={gen.streaming}>{gen.output}</Markdown>
          </div>
          {!gen.streaming && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] px-5 py-3">
              <button className="btn-quiet" onClick={() => navigator.clipboard.writeText(gen.output).then(() => toast.success("Copied"))}>
                <Copy className="h-4 w-4" /> Copy
              </button>
              <button className="btn-quiet" onClick={() => download("AGENTS.md", gen.output)}>
                <Download className="h-4 w-4" /> Download
              </button>
              <button className="btn-ghost" onClick={saveToVault}>
                <Save className="h-4 w-4" /> Save to vault
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="grid place-items-center px-6 py-20 text-center">
          <FileCode2 className="h-8 w-8 text-fog-4" />
          <p className="mt-3 max-w-sm text-sm text-fog-3">Commit the result to your repository root so Claude Code, Codex and Cursor pick it up automatically.</p>
        </div>
      )}
    </div>
  );
}

export default function Vault() {
  const { data: docs, loading, error, reload } = useResource("/vault", { initial: [] });
  const { data: missions } = useResource("/missions", { initial: [] });
  const [tab, setTab] = useState("docs");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [editor, setEditor] = useState({ open: false, doc: null });
  const [selected, setSelected] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const shown = docs.filter((d) => (kind === "all" || d.kind === kind) && `${d.title} ${d.content}`.toLowerCase().includes(q.toLowerCase()));
  const active = docs.find((d) => d.id === selected) || shown[0];

  const remove = async () => {
    try {
      await api.delete(`/vault/${toDelete.id}`);
      toast.success("Removed from vault");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Context vault"
        title="What your agents should know before they start"
        description="Decisions, conventions, API notes and runbooks. Specs are grounded in them, and AGENTS.md is compiled from them."
        actions={
          <button className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
            <Plus className="h-4 w-4" /> Add document
          </button>
        }
      />

      <div className="mb-6 flex gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1 sm:w-fit">
        {[
          ["docs", "Documents", BookOpenCheck],
          ["ask", "Ask", MessageSquareText],
          ["agents", "AGENTS.md", FileCode2],
        ].map(([k, label, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("relative flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px]", tab === k ? "text-fog" : "text-fog-4 hover:text-fog-2")}>
            {tab === k && <motion.span layoutId="vault-tab" className="absolute inset-0 rounded-lg bg-white/[0.07]" />}
            <Icon className="relative h-3.5 w-3.5" />
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>
      <ErrorNote>{error}</ErrorNote>

      {tab === "ask" && <AskPanel />}
      {tab === "agents" && <AgentsPanel missions={missions} onSaved={reload} />}
      {tab === "docs" &&
        (loading && !docs.length ? (
          <div className="skeleton h-96" />
        ) : !docs.length ? (
          <EmptyState
            icon={BookOpenCheck}
            title="The vault is empty"
            body="Start with the three documents agents get wrong most often: your API error format, your test conventions, and how deploys work."
            action={
              <button className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
                <Plus className="h-4 w-4" /> Add the first document
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            <div className="space-y-3">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fog-4" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter documents" className="field pl-9" />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {["all", ...Object.keys(VAULT_KINDS)].map((k) => (
                  <button key={k} onClick={() => setKind(k)} className={cn("chip", kind === k ? "border-ember/40 text-ember-soft" : "hover:text-fog")}>
                    {k === "all" ? "All" : VAULT_KINDS[k]}
                  </button>
                ))}
              </div>
              <ul className="space-y-1.5">
                {shown.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => setSelected(d.id)}
                      className={cn("w-full rounded-xl border px-3.5 py-3 text-left transition-colors", active?.id === d.id ? "border-ember/30 bg-ember/[0.05]" : "border-white/[0.06] bg-ink-900/50 hover:border-white/[0.12]")}
                    >
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-fog">{d.title}</span>
                        <span className={cn("chip ml-auto shrink-0 py-0 text-[10px]", KIND_TINT[d.kind])}>{VAULT_KINDS[d.kind] || d.kind}</span>
                      </div>
                      <div className="mt-1 flex gap-2 font-mono text-[10.5px] text-fog-4">
                        <span>{d.words} words</span>·<span>{d.mission_id ? missions.find((m) => m.id === d.mission_id)?.title || "mission" : "global"}</span>·<span>{timeAgo(d.created_at)}</span>
                      </div>
                    </button>
                  </li>
                ))}
                {!shown.length && <li className="py-6 text-center text-sm text-fog-4">No documents match.</li>}
              </ul>
            </div>
            {active && (
              <div className="panel overflow-hidden">
                <div className="flex items-center gap-2 border-b border-white/[0.06] px-6 py-4">
                  <h2 className="truncate font-semibold text-fog">{active.title}</h2>
                  <div className="ml-auto flex gap-1">
                    <button className="btn-quiet p-2" onClick={() => setEditor({ open: true, doc: active })} aria-label="Edit">
                      <PencilLine className="h-4 w-4" />
                    </button>
                    <button className="btn-quiet p-2" onClick={() => setToDelete(active)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="max-h-[640px] overflow-y-auto px-6 py-4">
                  <Markdown>{active.content}</Markdown>
                </div>
              </div>
            )}
          </div>
        ))}

      <DocEditor open={editor.open} doc={editor.doc} missions={missions} onClose={() => setEditor({ open: false, doc: null })} onSaved={reload} />
      <Confirm open={Boolean(toDelete)} onOpenChange={(o) => !o && setToDelete(null)} title={`Delete "${toDelete?.title}"?`} description="Specs compiled later will no longer see this document." onConfirm={remove} />
    </div>
  );
}
