import { useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Copy, Download, PencilLine, Plus, Send, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { useResource } from "@/hooks/useResource";
import { useStream } from "@/hooks/useStream";
import { VAULT_KINDS } from "@/lib/constants";
import { download, slug, timeAgo } from "@/lib/format";
import Confirm from "@/components/common/Confirm";
import Dialog from "@/components/common/Dialog";
import { Field, SearchField } from "@/components/common/Filters";
import { ListSkeleton } from "@/components/common/Loaders";
import Markdown from "@/components/common/Markdown";
import SegmentedTabs from "@/components/common/SegmentedTabs";
import { EmptyState, ErrorNote, LoadError, PageHeader, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

const TEMPLATES = [
  {
    label: "Decision",
    kind: "adr",
    title: "Store money as integer cents",
    content: "# Store money as integer cents\n\n## Why\nWhat problem did this decision settle?\n\n## Decision\nThe rule every agent must follow.\n\n## What follows\n- What must never happen\n- What to check in review",
  },
  {
    label: "API contract",
    kind: "api",
    title: "API errors",
    content: "# API errors\n\n```json\n{\"error\": \"ValidationError\", \"message\": \"What went wrong\", \"request_id\": \"req_123\"}\n```\n\n- Check every request body against a schema.\n- Return 401 when signed out and 403 for the wrong tenant.",
  },
  {
    label: "Runbook",
    kind: "runbook",
    title: "Deploy and roll back",
    content: "# Deploy and roll back\n\n1. Run the tests and the build.\n2. Apply migrations that only add.\n3. Deploy, then check `/api/health`.\n4. To roll back, redeploy the last good version.",
  },
];

const QUESTIONS = ["How do we return API errors?", "How do we roll back a deploy?", "What keeps tenants apart?"];

/** The title already stands above the document, so skip a first-line "# Title". */
const withoutTitle = (text) => text.replace(/^\s*# .*\n?/, "") || text;

function DocEditor({ open, doc, missions, onClose, onSaved }) {
  const formId = useId();
  const [form, setForm] = useState({ title: "", content: "", kind: "convention", mission_id: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const editing = Boolean(doc?.id);

  useEffect(() => {
    if (!open) return;
    setForm({ title: doc?.title || "", content: doc?.content || "", kind: doc?.kind || "convention", mission_id: doc?.mission_id || "" });
    setError(null);
  }, [open, doc]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const body = { ...form, title: form.title.trim(), mission_id: form.mission_id || null };
      const { data } = editing ? await api.put(`/vault/${doc.id}`, body) : await api.post("/vault", body);
      toast.success(editing ? "Document saved" : "Document added");
      onSaved(data);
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
      title={editing ? "Edit document" : "Add a document"}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn-primary" disabled={saving || !form.title.trim() || !form.content.trim()}>
            {saving && <Spinner />} {editing ? "Save document" : "Add document"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={save} className="space-y-5">
        <ErrorNote>{error}</ErrorNote>
        {!editing && (
          <div className="flex flex-wrap items-center gap-2 text-[14px] text-ink-3">
            <span>Start from a template:</span>
            {TEMPLATES.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => setForm((f) => ({ ...f, title: t.title, kind: t.kind, content: t.content }))}
                className="rounded-full border border-line-strong bg-white px-3 py-1 font-medium text-ink hover:border-ink/40"
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
        <Field label="Title">
          <input value={form.title} onChange={set("title")} maxLength={160} required className="field" />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Type">
            <select value={form.kind} onChange={set("kind")} className="field">
              {Object.entries(VAULT_KINDS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Used for">
            <select value={form.mission_id} onChange={set("mission_id")} className="field">
              <option value="">All missions</option>
              {missions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Content" hint="Markdown works here.">
          <textarea value={form.content} onChange={set("content")} rows={12} maxLength={120_000} required className="field font-mono text-[13.5px] leading-6" />
        </Field>
      </form>
    </Dialog>
  );
}

function Turn({ question, sources, answer, streaming, error, onOpenSource }) {
  return (
    <article className="space-y-3 border-b border-line pb-7 last:border-b-0">
      <h3 className="text-[17px] font-semibold leading-snug text-ink">{question}</h3>
      {error && <ErrorNote>{error}</ErrorNote>}
      {answer ? (
        <Markdown streaming={streaming}>{answer}</Markdown>
      ) : (
        streaming && (
          <p className="flex items-center gap-2.5 text-[15px] text-ink-2" role="status">
            <Spinner className="h-[18px] w-[18px]" /> {sources.length ? "Reading the documents it found" : "Searching your vault"}
          </p>
        )
      )}
      {sources.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-ink-3">
          {sources.map((s) => (
            <button key={s.id} type="button" onClick={() => onOpenSource(s.id)} className="text-left underline underline-offset-4 hover:text-ink">
              [{s.n}] {s.title}
            </button>
          ))}
        </p>
      )}
    </article>
  );
}

function AskPanel({ onOpenSource }) {
  const ask = useStream();
  const [q, setQ] = useState("");
  const [history, setHistory] = useState([]);
  const [turn, setTurn] = useState(null);

  const send = async (text) => {
    const question = text.trim();
    if (question.length < 2 || ask.streaming) return;
    setQ("");
    let sources = [];
    setTurn({ question, sources });
    const { text: answer, status } = await ask.run(
      "/ai/ask",
      { question },
      {
        onMeta: (event) => {
          if (!event.sources) return;
          sources = event.sources;
          setTurn({ question, sources });
        },
      },
    );
    if (status === "failed") return; // the open turn shows the reason
    if (answer) setHistory((prev) => [...prev, { id: Date.now(), question, answer, sources }]);
    else setQ(question);
    setTurn(null);
    ask.reset();
  };

  return (
    <div className="max-w-3xl">
      {!history.length && !turn && (
        <div className="mb-6 rounded-xl bg-[#EDF2EE] px-7 py-8">
          <p className="title text-[26px] text-ink">Ask about your own rules</p>
          <p className="mt-2 text-[15px] leading-7 text-ink-2">Answers come only from your documents, with a link to each one used.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {QUESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className="rounded-full bg-white px-4 py-2 text-[14px] font-medium text-ink shadow-card hover:bg-paper-100">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-7">
        {history.map((t) => (
          <Turn key={t.id} {...t} onOpenSource={onOpenSource} />
        ))}
        {turn && <Turn {...turn} answer={ask.output} streaming={ask.streaming} error={ask.error} onOpenSource={onOpenSource} />}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(q);
        }}
        className="mt-6 flex gap-2.5"
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={2000} aria-label="Your question" placeholder="Ask your vault" className="field h-12 text-[15.5px]" />
        {ask.streaming ? (
          <button type="button" className="btn-ghost h-12" onClick={ask.stop}>
            <Square className="h-4 w-4" /> Stop
          </button>
        ) : (
          <button type="submit" className="btn-primary h-12" disabled={q.trim().length < 2}>
            <Send className="h-4 w-4" /> Ask
          </button>
        )}
      </form>
    </div>
  );
}

function AgentsPanel({ missions, onSaved }) {
  const gen = useStream();
  const [missionId, setMissionId] = useState("");
  const [complete, setComplete] = useState(false);
  const [saving, setSaving] = useState(false);
  const mission = missions.find((m) => m.id === missionId);

  const write = async () => {
    setComplete(false);
    const { status } = await gen.run("/ai/context-file", { mission_id: missionId || null });
    if (status === "stopped") gen.reset();
    setComplete(status === "done");
  };
  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post("/vault", {
        title: (mission ? `AGENTS.md for ${mission.title}` : "AGENTS.md").slice(0, 160),
        content: gen.output,
        kind: "agents",
        mission_id: missionId || null,
      });
      toast.success("Saved to the vault");
      onSaved(data);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <p className="text-[15.5px] leading-7 text-ink-2">AGENTS.md is the file coding agents read before they start. Meridian writes it from your documents.</p>
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <Field label="Write it for" className="min-w-[220px] flex-1 sm:max-w-sm">
          <select value={missionId} onChange={(e) => setMissionId(e.target.value)} className="field" disabled={gen.streaming}>
            <option value="">All missions</option>
            {missions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </Field>
        {gen.streaming ? (
          <button type="button" className="btn-ghost h-11" onClick={gen.stop}>
            <Square className="h-4 w-4" /> Stop
          </button>
        ) : (
          <button type="button" className="btn-primary h-11" onClick={write}>
            {gen.output ? "Write it again" : "Write AGENTS.md"}
          </button>
        )}
      </div>
      <div className="mt-6">
        <ErrorNote>{gen.error}</ErrorNote>
        {gen.streaming && !gen.output && (
          <p className="flex items-center gap-2.5 text-[15px] text-ink-2" role="status">
            <Spinner className="h-[18px] w-[18px]" /> Reading your documents
          </p>
        )}
        {gen.output && (
          <div className="sheet px-7 py-7">
            <Markdown streaming={gen.streaming}>{gen.output}</Markdown>
          </div>
        )}
        {complete && gen.output && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" className="btn-ghost" onClick={() => copyText(gen.output, "AGENTS.md copied")}>
              <Copy className="h-4 w-4" /> Copy
            </button>
            <button type="button" className="btn-ghost" onClick={() => download("AGENTS.md", gen.output)}>
              <Download className="h-4 w-4" /> Download
            </button>
            <button type="button" className="btn-primary" onClick={save} disabled={saving}>
              {saving && <Spinner />} Save to vault
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function IconButton({ label, icon: Icon, onClick, danger }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn("grid h-9 w-9 place-items-center rounded-full text-ink-3 hover:bg-paper-100", danger ? "hover:text-stop" : "hover:text-ink")}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

export default function Vault() {
  const [params, setParams] = useSearchParams();
  const { data: docs, setData: setDocs, loading, error, reload } = useResource("/vault", { initial: [] });
  const { data: missions } = useResource("/missions", { initial: [] });
  const [tab, setTab] = useState("docs");
  const [q, setQ] = useState("");
  const [editor, setEditor] = useState({ open: false, doc: null });
  const [toDelete, setToDelete] = useState(null);

  const chosen = params.get("doc");
  const openDoc = (id) => {
    setTab("docs");
    setParams(id ? { doc: id } : {}, { replace: true });
  };
  const ql = q.trim().toLowerCase();
  const shown = ql
    ? docs.filter((d) => d.title.toLowerCase().includes(ql) || d.content.toLowerCase().includes(ql) || (VAULT_KINDS[d.kind] || "").toLowerCase().includes(ql))
    : docs;
  const active = docs.find((d) => d.id === chosen) || shown[0];
  const scope = (d) => (d.mission_id ? missions.find((m) => m.id === d.mission_id)?.title || "One mission" : "All missions");

  const saved = (doc) => {
    setDocs((list) => [doc, ...list.filter((d) => d.id !== doc.id)]);
    openDoc(doc.id);
    reload();
  };
  const remove = async () => {
    try {
      await api.delete(`/vault/${toDelete.id}`);
      setDocs((list) => list.filter((d) => d.id !== toDelete.id));
      openDoc(null);
      toast.success("Document deleted");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const exportAll = async () => {
    try {
      const { data } = await api.get("/vault/export", { responseType: "text" });
      download("meridian-vault.md", data);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Vault"
        description="Your team's decisions, conventions and runbooks. Every spec reads the ones that apply."
        actions={
          <>
            {docs.length > 0 && (
              <button type="button" className="btn-ghost" onClick={exportAll}>
                <Download className="h-4 w-4" /> Export
              </button>
            )}
            <button type="button" className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
              <Plus className="h-4 w-4" /> Add document
            </button>
          </>
        }
      />
      <SegmentedTabs
        className="mb-7"
        ariaLabel="Vault views"
        value={tab}
        onChange={setTab}
        items={[
          { id: "docs", label: "Documents" },
          { id: "ask", label: "Ask" },
          { id: "agents", label: "AGENTS.md" },
        ]}
      />

      {/* Kept mounted, so an answer survives a look at its source. */}
      <div hidden={tab !== "ask"}>
        <AskPanel onOpenSource={openDoc} />
      </div>
      <div hidden={tab !== "agents"}>
        <AgentsPanel missions={missions} onSaved={saved} />
      </div>

      {tab === "docs" &&
        (error && !docs.length ? (
          <LoadError message={error} onRetry={reload} />
        ) : loading && !docs.length ? (
          <ListSkeleton />
        ) : !docs.length ? (
          <EmptyState
            title="Nothing in the vault yet"
            body="Add one rule your agents keep breaking. The next spec will include it."
            action={
              <button type="button" className="btn-primary" onClick={() => setEditor({ open: true, doc: null })}>
                Add document
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
            <div className={cn(chosen && "hidden lg:block")}>
              <SearchField value={q} onChange={setQ} label="Search documents" className="sm:w-full" />
              <ul className="mt-3 space-y-1">
                {shown.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      aria-current={active?.id === d.id || undefined}
                      onClick={() => openDoc(d.id)}
                      className={cn("w-full rounded-lg px-4 py-3 text-left hover:bg-paper-200/60", active?.id === d.id && "lg:bg-white lg:shadow-card")}
                    >
                      <span className="block text-[15px] font-semibold leading-snug text-ink">{d.title}</span>
                      <span className="mt-0.5 block text-[13.5px] text-ink-3">{VAULT_KINDS[d.kind] || "Note"}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {!shown.length && <p className="px-4 py-6 text-[14.5px] text-ink-3">No document matches your search.</p>}
            </div>
            {active && (
              <article className={cn("sheet min-w-0", !chosen && "hidden lg:block")}>
                <div className="px-6 pt-6 md:px-10 md:pt-8">
                  <button type="button" className="mb-4 inline-flex items-center gap-1.5 text-[14.5px] text-ink-3 lg:hidden" onClick={() => openDoc(null)}>
                    <ArrowLeft className="h-4 w-4" /> All documents
                  </button>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <h2 className="title text-[30px] text-ink">{active.title}</h2>
                    <div className="-ml-2 flex shrink-0 sm:ml-0">
                      <IconButton label="Edit document" icon={PencilLine} onClick={() => setEditor({ open: true, doc: active })} />
                      <IconButton label="Copy document" icon={Copy} onClick={() => copyText(active.content, "Document copied")} />
                      <IconButton label="Download document" icon={Download} onClick={() => download(`${slug(active.title)}.md`, active.content)} />
                      <IconButton label="Delete document" icon={Trash2} danger onClick={() => setToDelete(active)} />
                    </div>
                  </div>
                  <p className="mt-1.5 text-[14px] text-ink-3">
                    {VAULT_KINDS[active.kind] || "Note"} for {scope(active) === "All missions" ? "all missions" : scope(active)}, added {timeAgo(active.created_at)}
                  </p>
                </div>
                <div className="max-w-[80ch] px-6 pb-8 pt-5 md:px-10">
                  <Markdown>{withoutTitle(active.content)}</Markdown>
                </div>
              </article>
            )}
          </div>
        ))}

      <DocEditor open={editor.open} doc={editor.doc} missions={missions} onClose={() => setEditor((e) => ({ ...e, open: false }))} onSaved={saved} />
      <Confirm
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Delete "${toDelete?.title}"?`}
        description="New specs will no longer read it."
        confirmLabel="Delete document"
        onConfirm={remove}
      />
    </div>
  );
}
