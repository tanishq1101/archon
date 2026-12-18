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

const KIND_CODE = { text: "NOTE", adr: "ADR", convention: "CONV", api: "API", runbook: "RUN", code: "CODE", url: "LINK", agents: "AGT" };
const KIND_TINT = {
  adr: "bg-caution-tint text-caution-deep",
  convention: "bg-forest text-paper-50",
  api: "bg-forest-soft text-paper-50",
  runbook: "bg-go text-white",
  agents: "bg-sig text-white",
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
      toast.success(doc?.id ? "Document updated" : "Added to Context Vault");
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
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div
            role="dialog"
            aria-label="Vault document"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
            initial={{ y: 16, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-forest px-6 py-4 text-paper-50">
              <h2 className="font-serif text-xl">{doc?.id ? "Edit Vault Record" : "Add to Context Vault"}</h2>
              <button className="grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10" onClick={close} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <input value={current.title} onChange={set("title")} placeholder="Title, e.g. API Error Envelope Standard" className="field text-base" />
              <div className="grid gap-3 sm:grid-cols-2">
                <select value={current.kind} onChange={set("kind")} className="field">
                  {Object.entries(VAULT_KINDS).map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
                <select value={current.mission_id} onChange={set("mission_id")} className="field">
                  <option value="">All missions (global)</option>
                  {missions.map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </div>
              <textarea value={current.content} onChange={set("content")} rows={13} placeholder="Document decisions, conventions, API contracts, or runbooks. Markdown supported." className="field font-mono text-[12.5px] leading-6" />
              <ErrorNote>{error}</ErrorNote>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-line bg-paper-100/70 px-6 py-4">
              <button className="btn-ghost" onClick={close}>Cancel</button>
              <button className="btn-primary" disabled={saving || !current.title.trim() || !current.content.trim()} onClick={save}>
                {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save Record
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
    <div className="sheet flex min-h-[520px] flex-col overflow-hidden">
      <div className="flex-1 px-6 py-6 sm:px-8">
        {!asked ? (
          <div className="grid h-full place-items-center py-14 text-center">
            <div>
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-forest text-sig-light shadow-sm">
                <MessageSquareText className="h-5 w-5" />
              </span>
              <p className="title mt-4 text-[30px] text-ink">Query the Context Vault</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-3">
                Answers cite verbatim vault documents so every engineering convention remains verifiable.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {["How do we handle API errors?", "What is our deployment process?", "Which auth provider did we standardize on?"].map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="chip cursor-pointer transition-colors hover:border-forest hover:bg-paper-50 hover:text-ink">{s}</button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="rounded-2xl border-l-4 border-sig bg-paper-100/70 px-5 py-3.5">
              <div className="label mb-0.5">Query</div>
              <div className="text-[15.5px] font-semibold text-ink">{asked}</div>
            </div>
            {sources.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {sources.map((s) => (
                  <span key={s.id} className="chip">
                    <span className="font-semibold text-sig-deep">[{s.n}]</span> {s.title}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-5">
              <ErrorNote>{ask.error}</ErrorNote>
              {ask.output ? <Markdown streaming={ask.streaming}>{ask.output}</Markdown> : ask.streaming && <div className="skeleton h-28" />}
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="flex gap-2.5 border-t border-line bg-paper-100/70 p-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about conventions, ADRs, APIs, or runbooks…" className="field rounded-full" />
        <button className="btn-primary px-5" disabled={!q.trim() || ask.streaming} aria-label="Ask">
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
      toast.success("AGENTS.md archived in the vault");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="sheet overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-line px-6 py-5 md:flex-row md:items-center">
        <div className="flex-1">
          <div className="title text-[26px] text-ink">Compile AGENTS.md Charter</div>
          <p className="mt-1 text-[13.5px] text-ink-3">
            Standing instructions every coding agent reads at startup, distilled strictly from your curated vault records.
          </p>
        </div>
        <select value={missionId} onChange={(e) => setMissionId(e.target.value)} className="field md:w-56">
          <option value="">Whole workspace</option>
          {missions.map((m) => (
            <option key={m.id} value={m.id}>{m.title}</option>
          ))}
        </select>
        <button className="btn-signal" onClick={compile} disabled={gen.streaming}>
          {gen.streaming ? <Spinner /> : <Sparkles className="h-4 w-4" />} Compile
        </button>
      </div>
      <ErrorNote>{gen.error}</ErrorNote>
      {gen.output ? (
        <>
          <div className="max-h-[560px] overflow-y-auto px-6 py-5 md:px-10">
            <Markdown streaming={gen.streaming}>{gen.output}</Markdown>
          </div>
          {!gen.streaming && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-paper-100/70 px-6 py-4">
              <button className="btn-quiet" onClick={() => navigator.clipboard.writeText(gen.output).then(() => toast.success("Copied"))}>
                <Copy className="h-4 w-4" /> Copy
              </button>
              <button className="btn-quiet" onClick={() => download("AGENTS.md", gen.output)}>
                <Download className="h-4 w-4" /> Download
              </button>
              <button className="btn-primary" onClick={saveToVault}>
                <Save className="h-4 w-4" /> Save to Vault
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="grid place-items-center px-6 py-20 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest text-sig-light">
            <FileCode2 className="h-5 w-5" />
          </span>
          <p className="mt-4 max-w-sm text-sm leading-6 text-ink-3">
            Commit the compiled <code className="rounded bg-paper-100 px-1.5 py-0.5 font-mono text-xs text-ink">AGENTS.md</code> to your repository root so Claude Code, Codex, and Cursor inherit identical ground truth.
          </p>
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
        eyebrow={`Institutional Memory · ${docs.length} records`}
        title="Context Vault"
        description="Architecture decisions, API contracts, conventions, and runbooks that ground every specification and compile into AGENTS.md."
        actions={
          <button className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
            <Plus className="h-4 w-4" /> Add Record
          </button>
        }
      />

      <div className="mb-6 inline-flex rounded-full border border-line-strong bg-paper-50 p-1 shadow-sm" role="tablist">
        {[
          ["docs", "Archive", BookOpenCheck],
          ["ask", "Ask Vault", MessageSquareText],
          ["agents", "AGENTS.md", FileCode2],
        ].map(([k, label, Icon]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all",
              tab === k ? "bg-forest text-paper-50 shadow-sm" : "text-ink-3 hover:text-ink",
            )}
          >
            <Icon className={cn("h-3.5 w-3.5", tab === k && "text-sig-light")} />
            {label}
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
            image="/images/blueprint-knowledge.jpg"
            title="The Context Vault is empty"
            body="Begin with the three institutional standards agents misinterpret most often: your API error envelope, test conventions, and production deployment checklist."
            action={
              <button className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
                <Plus className="h-4 w-4" /> Add First Record
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="space-y-3">
              <label className="relative block">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter records…" className="field rounded-full pl-10" />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {["all", ...Object.keys(VAULT_KINDS)].map((k) => (
                  <button
                    key={k}
                    onClick={() => setKind(k)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 font-mono text-[10.5px] transition-colors",
                      kind === k ? "border-forest bg-forest text-paper-50" : "border-line-strong bg-paper-50 text-ink-3 hover:text-ink",
                    )}
                  >
                    {k === "all" ? "All" : VAULT_KINDS[k]}
                  </button>
                ))}
              </div>
              <ul className="sheet divide-y divide-line overflow-hidden">
                {shown.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => setSelected(d.id)}
                      className={cn(
                        "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors",
                        active?.id === d.id ? "bg-sig-tint/60" : "hover:bg-paper-100/60",
                      )}
                    >
                      <span className={cn("rounded-lg px-2 py-1 font-mono text-[9.5px] font-semibold", KIND_TINT[d.kind] || "bg-paper-200 text-ink-2")}>
                        {KIND_CODE[d.kind] || "DOC"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold text-ink">{d.title}</span>
                        <span className="mt-0.5 flex gap-1.5 font-mono text-[10.5px] text-ink-3">
                          <span>{d.words}w</span>·<span className="truncate">{d.mission_id ? missions.find((m) => m.id === d.mission_id)?.title || "mission" : "global"}</span>·<span className="shrink-0">{timeAgo(d.created_at)}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
                {!shown.length && <li className="py-6 text-center font-mono text-xs text-ink-3">No matching records.</li>}
              </ul>
            </div>

            {active && (
              <div className="sheet min-w-0 overflow-hidden">
                <div className="flex items-center gap-3 border-b border-line bg-paper-100/60 px-6 py-4">
                  <span className={cn("rounded-lg px-2 py-1 font-mono text-[10px] font-semibold", KIND_TINT[active.kind] || "bg-paper-200 text-ink-2")}>
                    {KIND_CODE[active.kind] || "DOC"}
                  </span>
                  <h2 className="title truncate text-[26px] text-ink">{active.title}</h2>
                  <div className="ml-auto flex gap-1">
                    <button className="btn-quiet h-9 w-9 p-0" onClick={() => setEditor({ open: true, doc: active })} aria-label="Edit">
                      <PencilLine className="h-4 w-4" />
                    </button>
                    <button className="btn-quiet h-9 w-9 p-0 hover:text-stop" onClick={() => setToDelete(active)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="max-h-[640px] overflow-y-auto px-6 py-5 md:px-10">
                  <Markdown>{active.content}</Markdown>
                </div>
              </div>
            )}
          </div>
        ))}

      <DocEditor open={editor.open} doc={editor.doc} missions={missions} onClose={() => setEditor({ open: false, doc: null })} onSaved={reload} />
      <Confirm open={Boolean(toDelete)} onOpenChange={(o) => !o && setToDelete(null)} title={`Delete "${toDelete?.title}"?`} description="Future specifications will no longer reference this vault record." onConfirm={remove} />
    </div>
  );
}
