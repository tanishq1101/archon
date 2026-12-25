import { useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bookmark, Heart, MessageSquare, PencilLine, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { timeAgo } from "@/lib/format";
import Confirm from "@/components/common/Confirm";
import Dialog from "@/components/common/Dialog";
import { Field, Pills, SearchField } from "@/components/common/Filters";
import { ListSkeleton } from "@/components/common/Loaders";
import Markdown from "@/components/common/Markdown";
import { ErrorNote, LoadError, PageHeader, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

const CATEGORIES = ["Architecture", "Security", "Workflows", "Benchmarks", "Case Studies"];
const FILTERS = ["All", ...CATEGORIES, "Saved"].map((c) => ({ id: c, label: c }));
const GROUPS = ["Distributed Systems", "Security & Testing", "Context & Docs", "Financial & Billing Systems", "Frontend & UI Systems", "Performance & Cost"];
const COVERS = [
  ["/images/eng-workspace-terminal.jpg", "Terminal"],
  ["/images/eng-whiteboard-review.jpg", "Whiteboard"],
  ["/images/eng-server-racks.jpg", "Server racks"],
  ["/images/blueprint-security.jpg", "Security"],
  ["/images/blueprint-ledger.jpg", "Ledger"],
  ["/images/blueprint-knowledge.jpg", "Library"],
];
const EMPTY = { title: "", summary: "", body: "", category: CATEGORIES[0], guild: GROUPS[0], tags: "", cover: COVERS[0][0] };

function PostEditor({ open, post, onClose, onSaved }) {
  const formId = useId();
  const editing = Boolean(post?.id);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(post ? { ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, k === "tags" ? post.tags.join(", ") : post[k]])) } : EMPTY);
  }, [open, post]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      ...form,
      title: form.title.trim(),
      summary: form.summary.trim(),
      body: form.body.trim(),
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
    };
    try {
      const { data } = editing ? await api.put(`/community/posts/${post.id}`, payload) : await api.post("/community/posts", payload);
      toast.success(editing ? "Post saved" : "Post published");
      onSaved(data, editing);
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
      title={editing ? "Edit post" : "Write a post"}
      description={editing ? undefined : "Everyone signed in can read it."}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" form={formId} disabled={saving} className="btn-primary">
            {saving && <Spinner />} {editing ? "Save post" : "Publish post"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-5">
        <ErrorNote>{error}</ErrorNote>
        <Field label="Title">
          <input required minLength={4} maxLength={160} value={form.title} onChange={set("title")} className="field" />
        </Field>
        <Field label="Summary">
          <input required minLength={10} maxLength={320} value={form.summary} onChange={set("summary")} placeholder="The takeaway, in one sentence" className="field" />
        </Field>
        <Field label="Post" hint="Markdown works here.">
          <textarea required minLength={10} maxLength={6000} rows={9} value={form.body} onChange={set("body")} className="field leading-6" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Category">
            <select value={form.category} onChange={set("category")} className="field">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Group">
            <select value={form.guild} onChange={set("guild")} className="field">
              {[...new Set([...GROUPS, form.guild])].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </Field>
          <Field label="Tags">
            <input value={form.tags} onChange={set("tags")} placeholder="testing, billing" className="field" />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-[14px] font-semibold text-ink">Picture</legend>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {COVERS.map(([src, label]) => (
              <button
                key={src}
                type="button"
                aria-label={label}
                aria-pressed={form.cover === src}
                onClick={() => setForm((f) => ({ ...f, cover: src }))}
                className={cn("aspect-[4/3] overflow-hidden rounded-lg ring-2 ring-offset-2", form.cover === src ? "ring-forest" : "ring-transparent hover:ring-line-strong")}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}

function Replies({ post, onUpdate }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post(`/community/posts/${post.id}/comments`, { text: text.trim() });
      onUpdate(data);
      setText("");
      toast.success("Reply posted");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-8 border-t border-line pt-6">
      <h3 className="text-[16px] font-semibold text-ink">{post.comments.length ? `Replies (${post.comments.length})` : "No replies yet"}</h3>
      <ul className="mt-4 space-y-5">
        {post.comments.map((c) => (
          <li key={c.id}>
            <p className="text-[14px] text-ink-3">
              <strong className="font-semibold text-ink">{c.author}</strong>, {timeAgo(c.created_at)}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-[15px] leading-7 text-ink-2">{c.text}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="mt-5 flex gap-2.5">
        <input value={text} maxLength={1200} onChange={(e) => setText(e.target.value)} aria-label="Your reply" placeholder="Write a reply" className="field" />
        <button type="submit" className="btn-primary" disabled={sending || text.trim().length < 2}>
          {sending && <Spinner />} Reply
        </button>
      </form>
    </section>
  );
}

function Actions({ post, onLike, onSave, onReply }) {
  const cls = "num inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] text-ink-2 hover:bg-paper-200/70";
  return (
    <div className="-ml-3 flex flex-wrap items-center">
      <button type="button" className={cls} aria-pressed={post.liked} aria-label={`Like, ${post.likes} so far`} onClick={onLike}>
        <Heart className={cn("h-4 w-4", post.liked && "fill-stop text-stop")} /> {post.likes}
      </button>
      <button type="button" className={cls} aria-label={`Replies, ${post.comments.length}`} onClick={onReply}>
        <MessageSquare className="h-4 w-4" /> {post.comments.length}
      </button>
      <button type="button" className={cls} aria-pressed={post.bookmarked} onClick={onSave}>
        <Bookmark className={cn("h-4 w-4", post.bookmarked && "fill-forest")} /> {post.bookmarked ? "Saved" : "Save"}
      </button>
    </div>
  );
}

export default function Community() {
  const [params, setParams] = useSearchParams();
  const { data: posts, setData: setPosts, loading, error, reload } = useResource("/community/posts", { initial: [] });
  const [category, setCategory] = useState("All");
  const [q, setQ] = useState("");
  const [editor, setEditor] = useState({ open: false, post: null });
  const [toDelete, setToDelete] = useState(null);
  const last = useRef(null);

  const opened = posts.find((p) => p.id === params.get("post"));
  if (opened) last.current = opened;
  const post = opened || last.current; // keeps the text in place while the panel closes
  const open = (id) => setParams(id ? { post: id } : {}, { replace: !id });

  const ql = q.trim().toLowerCase();
  const shown = posts
    .filter((p) => category === "All" || (category === "Saved" ? p.bookmarked : p.category === category))
    .filter((p) => !ql || `${p.title} ${p.summary} ${p.guild} ${p.tags.join(" ")}`.toLowerCase().includes(ql))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));

  const update = (next) => setPosts((list) => list.map((p) => (p.id === next.id ? next : p)));

  // Show the change at once, then take the server's version of it.
  const toggle = async (item, path, change) => {
    update({ ...item, ...change });
    try {
      const { data } = await api.post(`/community/posts/${item.id}/${path}`);
      update(data);
    } catch (err) {
      update(item);
      toast.error(errorMessage(err));
    }
  };
  const actions = (p) => ({
    post: p,
    onLike: () => toggle(p, "like", { liked: !p.liked, likes: Math.max(0, p.likes + (p.liked ? -1 : 1)) }),
    onSave: () => toggle(p, "bookmark", { bookmarked: !p.bookmarked }),
  });

  const remove = async () => {
    try {
      await api.delete(`/community/posts/${toDelete.id}`);
      open(null);
      setPosts((list) => list.filter((p) => p.id !== toDelete.id));
      toast.success("Post deleted");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const byline = (p) => (p.sample ? "Sample post" : `${p.author?.name}, ${timeAgo(p.created_at)}`);

  return (
    <div>
      <PageHeader
        title="Community"
        description="What people learned from running coding agents."
        actions={
          <button type="button" onClick={() => setEditor({ open: true, post: null })} className="btn-primary">
            <Plus className="h-4 w-4" /> Write a post
          </button>
        }
      />

      {error && !posts.length ? (
        <LoadError message={error} onRetry={reload} />
      ) : loading && !posts.length ? (
        <ListSkeleton />
      ) : (
        <>
          <div className="mb-7 flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
            <Pills items={FILTERS} value={category} onChange={setCategory} ariaLabel="Filter posts" />
            <SearchField value={q} onChange={setQ} label="Search posts" className="shrink-0" />
          </div>
          {shown.length ? (
            <ul className="divide-y divide-line">
              {shown.map((p) => (
                <li key={p.id} className="flex gap-7 py-7 first:pt-0">
                  <div className="min-w-0 flex-1">
                    <h2 className="title text-[24px] leading-snug text-ink">
                      <button type="button" onClick={() => open(p.id)} className="text-left hover:underline">
                        {p.title}
                      </button>
                    </h2>
                    <p className="mt-2 max-w-[68ch] text-[15px] leading-7 text-ink-2">{p.summary}</p>
                    <p className="mt-2 text-[13.5px] text-ink-3">{byline(p)}</p>
                    <div className="mt-2">
                      <Actions {...actions(p)} onReply={() => open(p.id)} />
                    </div>
                  </div>
                  <img src={p.cover} alt="" loading="lazy" className="hidden h-[132px] w-[200px] shrink-0 rounded-xl object-cover sm:block" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-[15px] text-ink-2">
              {category === "Saved" && !ql ? "You haven't saved any posts yet." : "No post matches."}{" "}
              <button
                type="button"
                className="font-medium text-ink underline underline-offset-4"
                onClick={() => {
                  setCategory("All");
                  setQ("");
                }}
              >
                Show all posts
              </button>
            </p>
          )}
        </>
      )}

      <Dialog open={Boolean(opened)} onClose={() => open(null)} side="right" size="max-w-2xl" title={post?.title} description={post && `${byline(post)}, in ${post.guild}`}>
        {post && (
          <>
            <Markdown>{post.body}</Markdown>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Actions {...actions(post)} onReply={() => document.querySelector('[aria-label="Your reply"]')?.focus()} />
              {post.is_owner && (
                <div className="flex gap-2">
                  <button type="button" className="btn-ghost btn-sm" onClick={() => setEditor({ open: true, post })}>
                    <PencilLine className="h-4 w-4" /> Edit
                  </button>
                  <button type="button" className="btn-quiet btn-sm text-stop hover:text-stop" onClick={() => setToDelete(post)}>
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                </div>
              )}
            </div>
            <Replies key={post.id} post={post} onUpdate={update} />
          </>
        )}
      </Dialog>
      <PostEditor
        open={editor.open}
        post={editor.post}
        onClose={() => setEditor((e) => ({ ...e, open: false }))}
        onSaved={(saved, wasEdit) => (wasEdit ? update(saved) : setPosts((list) => [saved, ...list]))}
      />
      <Confirm
        open={Boolean(toDelete)}
        onOpenChange={(isOpen) => !isOpen && setToDelete(null)}
        title="Delete this post?"
        description="The post and its replies are deleted for good."
        confirmLabel="Delete post"
        onConfirm={remove}
      />
    </div>
  );
}
