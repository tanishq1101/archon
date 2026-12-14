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

// Filing codes printed on each document, like a binder index.
const KIND_CODE = { text: "NOTE", adr: "ADR", convention: "CONV", api: "API", runbook: "RUN", code: "CODE", url: "LINK", agents: "AGT" };
const KIND_TINT = {
  adr: "bg-caution text-ink",
  convention: "bg-ink text-paper-50",
  api: "bg-ink-2 text-paper-50",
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
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div
            role="dialog"
            aria-label="Vault document"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col border border-ink bg-paper-50 shadow-[6px_6px_0_0_#151513]"
            initial={{ y: 16, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-ink py-2 pl-5 pr-2">
              <h2 className="font-mono text-[11.5px] uppercase tracking-wider text-paper-50">{doc?.id ? "Edit document" : "Add to vault"}</h2>
              <button className="grid h-8 w-8 place-items-center text-paper-50 hover:bg-ink-2" onClick={close} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <input value={current.title} onChange={set("title")} placeholder="Title, e.g. API error format" className="field text-base" />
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
              <textarea value={current.content} onChange={set("content")} rows={14} placeholder="Paste the decision, convention, API notes or runbook. Markdown works." className="field font-mono text-[12.5px] leading-6" />
              <ErrorNote>{error}</ErrorNote>
            </div>
            <div className="flex justify-end gap-2 border-t border-ink bg-paper-100 px-6 py-3">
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
    <div className="sheet flex min-h-[520px] flex-col">
      <div className="flex-1 px-6 py-6">
        {!asked ? (
          <div className="grid h-full place-items-center py-16 text-center">
            <div>
              <span className="mx-auto grid h-10 w-10 place-items-center bg-ink text-paper-50">
                <MessageSquareText className="h-5 w-5" />
              </span>
              <p className="title mt-4 text-[28px] text-ink">Ask your vault</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-ink-2">Answers cite the documents they come from, so you can check them.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {["How do we handle API errors?", "What is the deploy process?", "Which auth provider did we choose?"].map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="chip hover:border-ink hover:text-ink">{s}</button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="border-l-[3px] border-sig bg-paper-100 px-4 py-2.5">
              <div className="label mb-0.5">Question</div>
              <div className="text-[15px] font-semibold text-ink">{asked}</div>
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
            <div className="mt-4">
              <ErrorNote>{ask.error}</ErrorNote>
              {ask.output ? <Markdown streaming={ask.streaming}>{ask.output}</Markdown> : ask.streaming && <div className="skeleton h-24" />}
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-ink bg-paper-100 p-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about conventions, decisions, APIs…" className="field" />
        <button className="btn-primary w-11 px-0" disabled={!q.trim() || ask.streaming} aria-label="Ask">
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
    <div className="sheet">
      <div className="flex flex-col gap-3 border-b border-ink px-5 py-4 md:flex-row md:items-center">
        <div className="flex-1">
          <div className="title text-[24px] text-ink">Compile AGENTS.md</div>
          <p className="mt-1 text-[13px] text-ink-2">Standing instructions every coding agent reads first, built only from your vault. Unknowns become TODOs, never guesses.</p>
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
          <div className="max-h-[560px] overflow-y-auto px-6 py-4 md:px-10">
            <Markdown streaming={gen.streaming}>{gen.output}</Markdown>
          </div>
          {!gen.streaming && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-ink bg-paper-100 px-5 py-3">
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
        <div className="grid-paper grid place-items-center px-6 py-20 text-center">
          <span className="grid h-10 w-10 place-items-center bg-ink text-paper-50">
            <FileCode2 className="h-5 w-5" />
          </span>
          <p className="mt-4 max-w-sm text-sm text-ink-2">Commit the result to your repository root so Claude Code, Codex and Cursor pick it up automatically.</p>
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
        eyebrow={`Context vault · ${docs.length} documents`}
        title="What agents should know first"
        description="Decisions, conventions, API notes and runbooks. Specs are grounded in them, and AGENTS.md is compiled from them."
        actions={
          <button className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
            <Plus className="h-4 w-4" /> Add document
          </button>
        }
      />

      <div className="mb-5 flex border border-ink sm:w-fit" role="tablist">
        {[
          ["docs", "Documents", BookOpenCheck],
          ["ask", "Ask", MessageSquareText],
          ["agents", "AGENTS.md", FileCode2],
        ].map(([k, label, Icon], i) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn("flex flex-1 items-center justify-center gap-2 px-4 py-2 text-[13px] font-semibold transition-colors", i > 0 && "border-l border-ink", tab === k ? "bg-ink text-paper-50" : "text-ink-2 hover:bg-paper-200")}
          >
            <Icon className={cn("h-3.5 w-3.5", tab === k && "text-sig")} />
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
            title="The vault is empty"
            body="Start with the three documents agents get wrong most often: your API error format, your test conventions, and how deploys work."
            action={
              <button className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
                <Plus className="h-4 w-4" /> Add the first document
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="space-y-3">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter documents" className="field pl-9" />
              </label>
              <div className="flex flex-wrap gap-1">
                {["all", ...Object.keys(VAULT_KINDS)].map((k) => (
                  <button key={k} onClick={() => setKind(k)} className={cn("chip", kind === k ? "border-ink bg-ink text-paper-50" : "hover:border-ink hover:text-ink")}>
                    {k === "all" ? "All" : VAULT_KINDS[k]}
                  </button>
                ))}
              </div>
              <ul className="sheet">
                {shown.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => setSelected(d.id)}
                      className={cn(
                        "grid w-full grid-cols-[52px_minmax(0,1fr)] border-b border-line text-left transition-colors",
                        active?.id === d.id ? "bg-sig-tint/60" : "hover:bg-paper",
                      )}
                    >
                      <span className={cn("grid place-items-center border-r border-line font-mono text-[10px] font-semibold", KIND_TINT[d.kind] || "bg-paper-200 text-ink-2")} title={VAULT_KINDS[d.kind] || d.kind}>
                        {KIND_CODE[d.kind] || "DOC"}
                      </span>
                      <span className="block min-w-0 px-3 py-2.5">
                      <span className={cn("block truncate text-[14px] font-semibold", active?.id === d.id ? "text-ink underline decoration-sig decoration-2 underline-offset-4" : "text-ink")}>{d.title}</span>
                      <span className="mt-1 flex gap-1.5 font-mono text-[10.5px] text-ink-3">
                        <span>{d.words}w</span>·<span className="truncate">{d.mission_id ? missions.find((m) => m.id === d.mission_id)?.title || "mission" : "global"}</span>·<span className="shrink-0">{timeAgo(d.created_at)}</span>
                      </span>
                      </span>
                    </button>
                  </li>
                ))}
                {!shown.length && <li className="py-6 text-center font-mono text-[12px] text-ink-3">No documents match.</li>}
              </ul>
            </div>
            {active && (
              <div className="sheet min-w-0">
                <div className="flex items-center gap-3 border-b border-ink px-6 py-3">
                  <span className={cn("px-1.5 py-0.5 font-mono text-[10px] font-semibold", KIND_TINT[active.kind] || "bg-paper-200 text-ink-2")}>{KIND_CODE[active.kind] || "DOC"}</span>
                  <h2 className="title truncate text-[24px] text-ink">{active.title}</h2>
                  <div className="ml-auto flex gap-1">
                    <button className="btn-quiet w-9 px-0" onClick={() => setEditor({ open: true, doc: active })} aria-label="Edit">
                      <PencilLine className="h-4 w-4" />
                    </button>
                    <button className="btn-quiet w-9 px-0 hover:text-stop" onClick={() => setToDelete(active)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="max-h-[640px] overflow-y-auto px-6 py-4 md:px-10">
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
