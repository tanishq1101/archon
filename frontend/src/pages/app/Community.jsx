import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bookmark,
  Hash,
  Heart,
  Layers,
  MessageSquare,
  PencilLine,
  PenSquare,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useModal } from "@/hooks/useModal";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import Confirm from "@/components/common/Confirm";
import Markdown from "@/components/common/Markdown";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { EDITORIAL_GALLERY } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Saved", "Architecture", "Security", "Workflows", "Benchmarks", "Case Studies"];
const GROUP_OPTIONS = [
  "Distributed Systems",
  "Security & Testing",
  "Context & Docs",
  "Financial & Billing Systems",
  "Frontend & UI Systems",
  "Performance & Cost",
];
const COVER_CHOICES = EDITORIAL_GALLERY.slice(0, 12);

function ComposerModal({ open, initialPost, onClose, onSaved }) {
  useModal(open, onClose);
  const editing = Boolean(initialPost?.id);
  const [form, setForm] = useState({
    title: "",
    summary: "",
    body: "",
    category: "Architecture",
    guild: "Distributed Systems",
    tagsText: "Work Graphs, Testing",
    cover: COVER_CHOICES[0].src,
  });
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    if (initialPost) {
      setForm({
        title: initialPost.title || "",
        summary: initialPost.summary || "",
        body: initialPost.body || "",
        category: initialPost.category || "Architecture",
        guild: initialPost.guild || "Distributed Systems",
        tagsText: (initialPost.tags || []).join(", "),
        cover: initialPost.cover || COVER_CHOICES[0].src,
      });
    } else {
      setForm({
        title: "",
        summary: "",
        body: "",
        category: "Architecture",
        guild: "Distributed Systems",
        tagsText: "Work Graphs, Testing",
        cover: COVER_CHOICES[0].src,
      });
    }
  }, [open, initialPost]);

  const set = (k) => (e) => {
    setValidationError(null);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const title = form.title.trim();
    const body = form.body.trim();
    const summary = (form.summary.trim() || body.slice(0, 160)).trim();
    if (title.length < 4) {
      setValidationError("Title must be at least 4 characters.");
      return;
    }
    if (summary.length < 10) {
      setValidationError("Summary must be at least 10 characters.");
      return;
    }
    if (body.length < 10) {
      setValidationError("Post content must be at least 10 characters.");
      return;
    }
    setSubmitting(true);
    setValidationError(null);
    try {
      const payload = {
        title,
        summary,
        body,
        category: form.category,
        guild: form.guild,
        tags: form.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        cover: form.cover,
      };
      const { data } = editing
        ? await api.put(`/community/posts/${initialPost.id}`, payload)
        : await api.post("/community/posts", payload);
      toast.success(editing ? "Post updated" : "Post published to the community");
      onSaved(data, editing);
      onClose();
    } catch (err) {
      setValidationError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] grid place-items-center bg-forest-deep/60 p-4 backdrop-blur-sm"
        >
          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
          >
            <div className="flex items-center justify-between border-b border-line bg-forest px-6 py-4 text-paper-50">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">
                  {editing ? "Edit Post" : "New Engineering Post"}
                </div>
                <h2 className="font-serif text-xl">{editing ? "Update Write-Up" : "Share a Post-Mortem or Guide"}</h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Close post composer" className="grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <ErrorNote>{validationError}</ErrorNote>
              <div>
                <label className="label mb-1.5 block">Title</label>
                <input
                  required
                  minLength={4}
                  value={form.title}
                  onChange={set("title")}
                  placeholder="e.g. How We Migrated 80 API Routes With Zero Downtime"
                  className="field text-[15px]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="label mb-1.5 block">Category</label>
                  <select value={form.category} onChange={set("category")} className="field">
                    {CATEGORIES.filter((c) => c !== "All" && c !== "Saved").map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label mb-1.5 block">Working Group</label>
                  <select value={form.guild} onChange={set("guild")} className="field">
                    {GROUP_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label mb-1.5 block">Tags</label>
                  <input value={form.tagsText} onChange={set("tagsText")} className="field" />
                </div>
              </div>

              <div>
                <label className="label mb-1.5 block">Short Summary</label>
                <input
                  required
                  minLength={10}
                  value={form.summary}
                  onChange={set("summary")}
                  placeholder="One clear sentence describing the takeaway or lesson learned."
                  className="field"
                />
              </div>

              <div>
                <label className="label mb-1.5 block">Full Write-Up</label>
                <textarea
                  required
                  minLength={10}
                  rows={6}
                  value={form.body}
                  onChange={set("body")}
                  placeholder="Walk through your task breakdown, file boundaries, review catches, and results…"
                  className="field leading-6"
                />
              </div>

              <div>
                <label className="label mb-2 block">Cover Image</label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {COVER_CHOICES.map((img) => {
                    const selected = form.cover === img.src;
                    return (
                      <button
                        type="button"
                        key={img.id}
                        onClick={() => setForm((f) => ({ ...f, cover: img.src }))}
                        title={img.title}
                        className={cn(
                          "relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition-all",
                          selected ? "border-sig ring-2 ring-sig/30" : "border-transparent opacity-75 hover:opacity-100",
                        )}
                      >
                        <img src={img.src} alt={img.title} className="h-full w-full object-cover" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-line bg-paper-100/70 px-6 py-4">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? <Spinner /> : <PenSquare className="h-4 w-4" />} {editing ? "Save Changes" : "Publish Post"}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Community() {
  const { data: posts, setData: setPosts, loading, error } = useResource("/community/posts", { initial: [] });
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("recent");
  const [q, setQ] = useState("");
  const [composer, setComposer] = useState({ open: false, post: null });
  const [toDelete, setToDelete] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [commentText, setCommentText] = useState({});

  const trendingTags = useMemo(() => {
    const counts = {};
    posts.forEach((p) => (p.tags || []).forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [posts]);

  const contributors = useMemo(() => {
    const seen = new Map();
    posts.forEach((p) => {
      const name = p.author?.name;
      if (name && !seen.has(name)) {
        seen.set(name, { ...p.author, posts: 1, likes: p.likes || 0 });
      } else if (name) {
        const cur = seen.get(name);
        cur.posts += 1;
        cur.likes += p.likes || 0;
      }
    });
    return [...seen.values()].slice(0, 5);
  }, [posts]);

  const visible = useMemo(() => {
    const filtered = posts.filter((p) => {
      const catOk = category === "All" || (category === "Saved" ? p.bookmarked : p.category === category);
      const ql = q.trim().toLowerCase();
      const qOk =
        !ql ||
        p.title.toLowerCase().includes(ql) ||
        p.summary.toLowerCase().includes(ql) ||
        p.guild.toLowerCase().includes(ql) ||
        p.tags.some((t) => t.toLowerCase().includes(ql));
      return catOk && qOk;
    });
    return [...filtered].sort((a, b) => {
      if (sort === "popular") return (b.likes || 0) - (a.likes || 0);
      if (sort === "discussed") return (b.comments?.length || 0) - (a.comments?.length || 0);
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });
  }, [posts, category, q, sort]);

  const updatePost = (updated) => {
    setPosts((list) => list.map((p) => (p.id === updated.id ? updated : p)));
  };

  const toggleLike = async (postId) => {
    try {
      const { data } = await api.post(`/community/posts/${postId}/like`);
      updatePost(data);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const toggleBookmark = async (postId) => {
    try {
      const { data } = await api.post(`/community/posts/${postId}/bookmark`);
      updatePost(data);
      toast.success(data.bookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const deletePost = async (postId) => {
    try {
      await api.delete(`/community/posts/${postId}`);
      setPosts((list) => list.filter((p) => p.id !== postId));
      toast.success("Post deleted");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const submitComment = async (e, postId) => {
    e.preventDefault();
    const text = (commentText[postId] || "").trim();
    if (text.length < 2) return;
    try {
      const { data } = await api.post(`/community/posts/${postId}/comments`, { text });
      updatePost(data);
      setCommentText((c) => ({ ...c, [postId]: "" }));
      toast.success("Comment posted");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Engineering Posts & Discussions"
        description="Practical write-ups, benchmark results, security lessons, and workflow guides for people running coding agents. Entries marked Sample ship with Meridian."
        actions={
          <button type="button" onClick={() => setComposer({ open: true, post: null })} className="btn-primary">
            <PenSquare className="h-4 w-4" /> Write a Post
          </button>
        }
      />

      <ErrorNote>{error}</ErrorNote>

      {/* Filter, Sort & Search Bar */}
      <div className="mb-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-all",
                category === c
                  ? "bg-forest text-paper-50 shadow-sm"
                  : "border border-line-strong bg-paper-50 text-ink-3 hover:border-ink/40 hover:text-ink",
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort posts" className="field w-auto rounded-full py-2 text-[12.5px]">
            <option value="recent">Newest First</option>
            <option value="popular">Most Liked</option>
            <option value="discussed">Most Discussed</option>
          </select>
          <label className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search posts or tags…"
              className="field rounded-full pl-10"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-7 xl:grid-cols-[minmax(0,1.68fr)_340px]">
        {/* Main Feed */}
        <div className="space-y-5">
          {loading && !posts.length ? (
            <div className="space-y-5" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-paper-50 shadow-card sm:grid-cols-[248px_minmax(0,1fr)]">
                  <div className="skeleton-dark min-h-[200px] rounded-none border-0" />
                  <div className="space-y-3 p-6">
                    <div className="skeleton h-4 w-44 rounded-full" />
                    <div className="skeleton h-7 w-4/5 rounded-lg" />
                    <div className="skeleton h-4 w-full rounded-lg" />
                    <div className="skeleton h-4 w-2/3 rounded-lg" />
                    <div className="flex gap-2 pt-3">
                      <div className="skeleton h-6 w-16 rounded-full" />
                      <div className="skeleton h-6 w-20 rounded-full" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : !visible.length ? (
            <div className="sheet py-14 text-center">
              <p className="font-serif text-2xl text-ink">No matching posts</p>
              <p className="mt-2 text-sm text-ink-3">Clear your search filter or publish the first write-up on this topic.</p>
              <div className="mt-5 flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCategory("All");
                    setQ("");
                  }}
                  className="btn-ghost btn-sm"
                >
                  Reset Filters
                </button>
                <button type="button" onClick={() => setComposer({ open: true, post: null })} className="btn-primary btn-sm">
                  Write a Post
                </button>
              </div>
            </div>
          ) : (
            visible.map((post, idx) => {
              const open = expandedId === post.id;
              return (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.035, 0.25), duration: 0.35 }}
                  className="sheet-interactive overflow-hidden"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[248px_minmax(0,1fr)]">
                    <div className="relative aspect-[16/10] overflow-hidden bg-forest-deep sm:aspect-auto sm:h-full">
                      <img src={post.cover} alt={post.title} className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
                      <span className="absolute left-3 top-3 rounded-full bg-forest-deep/80 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-sig-light backdrop-blur-md">
                        {post.category}
                      </span>
                    </div>

                    <div className="flex flex-col justify-between p-5 sm:p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold text-paper-50"
                              style={{ background: post.author?.tone || "#14533C" }}
                            >
                              {post.author?.initials || "MR"}
                            </span>
                            <div>
                              <div className="text-[13px] font-semibold text-ink">{post.author?.name}</div>
                              <div className="font-mono text-[10.5px] text-ink-3">
                                {post.author?.role} · {timeAgo(post.created_at)}
                              </div>
                            </div>
                          </div>
                          <span className="flex items-center gap-1.5">
                            {post.sample && <span className="chip text-[10px]">Sample</span>}
                            <span className="hidden rounded-full bg-paper-100 px-2.5 py-0.5 font-mono text-[10px] text-ink-3 sm:inline">
                              {post.guild}
                            </span>
                          </span>
                        </div>

                        <h2
                          onClick={() => setExpandedId(open ? null : post.id)}
                          className="title mt-3.5 cursor-pointer text-[22px] leading-snug text-ink transition-colors hover:text-sig-deep"
                        >
                          {post.title}
                        </h2>
                        <p className="mt-2 text-[14px] leading-6 text-ink-2">{post.summary}</p>

                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {post.tags.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setQ(t)}
                              className="chip cursor-pointer text-[10.5px] transition-colors hover:border-forest hover:bg-sig-tint hover:text-ink"
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleLike(post.id)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11.5px] transition-colors",
                              post.liked
                                ? "border-sig bg-sig-tint text-sig-deep"
                                : "border-line-strong text-ink-3 hover:border-ink/40 hover:text-ink",
                            )}
                          >
                            <Heart className={cn("h-3.5 w-3.5", post.liked && "fill-current")} />
                            {post.likes}
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedId(open ? null : post.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3 py-1 font-mono text-[11.5px] text-ink-3 transition-colors hover:border-ink/40 hover:text-ink"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            {post.comments?.length || 0} replies
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleBookmark(post.id)}
                            aria-label="Save post"
                            className={cn(
                              "grid h-7 w-7 place-items-center rounded-full border transition-colors",
                              post.bookmarked
                                ? "border-forest bg-forest text-sig-light"
                                : "border-line-strong text-ink-3 hover:border-ink/40 hover:text-ink",
                            )}
                          >
                            <Bookmark className={cn("h-3.5 w-3.5", post.bookmarked && "fill-current")} />
                          </button>
                          {post.is_owner && (
                            <>
                              <button
                                type="button"
                                onClick={() => setComposer({ open: true, post })}
                                aria-label="Edit post"
                                title="Edit your post"
                                className="grid h-7 w-7 place-items-center rounded-full border border-line-strong text-ink-3 transition-colors hover:border-ink/40 hover:text-ink"
                              >
                                <PencilLine className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setToDelete(post)}
                                aria-label="Delete post"
                                title="Delete your post"
                                className="grid h-7 w-7 place-items-center rounded-full border border-line-strong text-ink-3 transition-colors hover:border-stop/40 hover:bg-stop-tint hover:text-stop"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedId(open ? null : post.id)}
                          className="font-mono text-[11px] uppercase tracking-wider text-sig-deep hover:underline"
                        >
                          {open ? "Hide full post" : "Read full post →"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Full Post & Comments */}
                  <AnimatePresence>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-line bg-paper-100/55"
                      >
                        <div className="space-y-6 p-6">
                          <Markdown>{post.body}</Markdown>

                          <div className="border-t border-line pt-5">
                            <div className="label mb-3">Discussion ({post.comments?.length || 0})</div>
                            <div className="space-y-3">
                              {(post.comments || []).map((c) => (
                                <div key={c.id} className="rounded-xl border border-line bg-paper-50 p-3.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="grid h-6 w-6 place-items-center rounded-full bg-forest font-mono text-[9.5px] font-semibold text-sig-light">
                                        {c.initials}
                                      </span>
                                      <span className="text-[13px] font-semibold text-ink">{c.author}</span>
                                      <span className="text-[11.5px] text-ink-3">· {c.role}</span>
                                    </div>
                                    <span className="font-mono text-[10.5px] text-ink-4">{timeAgo(c.created_at)}</span>
                                  </div>
                                  <p className="mt-2 text-[13.5px] leading-6 text-ink-2">{c.text}</p>
                                </div>
                              ))}
                              {!post.comments?.length && (
                                <p className="text-sm text-ink-3">No replies yet. Add a question or share how your team handles this.</p>
                              )}
                            </div>

                            <form onSubmit={(e) => submitComment(e, post.id)} className="mt-4 flex gap-2">
                              <input
                                value={commentText[post.id] || ""}
                                onChange={(e) => setCommentText((c) => ({ ...c, [post.id]: e.target.value }))}
                                placeholder="Write a reply…"
                                className="field flex-1 rounded-full"
                              />
                              <button type="submit" className="btn-primary shrink-0 px-4">
                                <Send className="h-3.5 w-3.5" /> Reply
                              </button>
                            </form>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })
          )}
        </div>

        {/* Structured Right Sidebar */}
        <aside className="space-y-5">
          <div className="sheet overflow-hidden">
            <div className="relative h-36 overflow-hidden bg-forest-deep">
              <img src="/images/meridian-agent-dispatch.jpg" alt="Engineering Collective" loading="lazy" className="h-full w-full object-cover opacity-90" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/30 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4">
                <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-sig-light">Collective Standard</div>
                <div className="font-serif text-lg text-paper-50">Share Reproducible Playbooks</div>
              </div>
            </div>
            <div className="p-4 text-[12.5px] leading-5 text-ink-2">
              Include your wave breakdown, file ownership rules, and Review Gate catches so fellow engineers can reproduce your results.
            </div>
          </div>

          <div className="sheet overflow-hidden">
            <div className="sheet-head">
              <span className="label text-ink">Trending Topics</span>
              <Hash className="h-3.5 w-3.5 text-sig-deep" />
            </div>
            <div className="flex flex-wrap gap-1.5 p-4">
              {trendingTags.map(([tag, count]) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setQ(q === tag ? "" : tag)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors",
                    q === tag
                      ? "border-forest bg-forest text-paper-50"
                      : "border-line-strong bg-paper-50 text-ink-2 hover:border-forest hover:text-ink",
                  )}
                >
                  <span>{tag}</span>
                  <span className={cn("text-[10px]", q === tag ? "text-sig-light" : "text-ink-4")}>{count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="sheet overflow-hidden">
            <div className="sheet-head">
              <span className="label text-ink">{posts.every((p) => p.sample) ? "Sample authors" : "Active contributors"}</span>
            </div>
            <div className="divide-y divide-line">
              {contributors.map((a) => (
                <div key={a.name} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold text-paper-50"
                    style={{ background: a.tone || "#14533C" }}
                  >
                    {a.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-ink">{a.name}</div>
                    <div className="truncate text-[11.5px] text-ink-3">{a.role}</div>
                  </div>
                  <span className="font-mono text-[10.5px] text-ink-4">{a.likes} ♥</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sheet overflow-hidden">
            <div className="sheet-head">
              <span className="label text-ink">Explore More</span>
            </div>
            <div className="divide-y divide-line">
              <Link to="/app/blueprints" className="group flex items-center justify-between px-5 py-4 transition-colors hover:bg-paper-100/70">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sig-tint text-sig-deep">
                    <Layers className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[14px] font-semibold text-ink">Blueprints Library</div>
                    <div className="text-[12px] text-ink-3">Reusable multi-agent templates</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
              <Link to="/app/guilds" className="group flex items-center justify-between px-5 py-4 transition-colors hover:bg-paper-100/70">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-go-tint text-go">
                    <Users className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[14px] font-semibold text-ink">Working Groups</div>
                    <div className="text-[12px] text-ink-3">Join 6 domain engineering groups</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <ComposerModal
        open={composer.open}
        initialPost={composer.post}
        onClose={() => setComposer({ open: false, post: null })}
        onSaved={(saved, wasEdit) =>
          setPosts((list) => (wasEdit ? list.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...list]))
        }
      />
      <Confirm
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete "${toDelete?.title}"?`}
        description="This engineering post and all its replies will be permanently removed."
        onConfirm={async () => {
          if (!toDelete) return;
          await deletePost(toDelete.id);
          setToDelete(null);
        }}
      />
    </div>
  );
}
