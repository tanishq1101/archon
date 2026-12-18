import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bookmark,
  Heart,
  Layers,
  MessageSquare,
  PenSquare,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import VideoShowcase from "@/components/common/VideoShowcase";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { EDITORIAL_GALLERY, SHOWCASE_VIDEOS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Architecture", "Security Gates", "Playbooks", "Research", "Showcase"];
const COVER_CHOICES = EDITORIAL_GALLERY.slice(0, 8);

function ComposerModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: "",
    summary: "",
    body: "",
    category: "Architecture",
    guild: "Distributed Systems",
    tagsText: "Work Graphs, Verification",
    cover: COVER_CHOICES[0].src,
  });
  const [submitting, setSubmitting] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 4 || form.body.trim().length < 10) return;
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        summary: form.summary || form.body.slice(0, 160),
        body: form.body,
        category: form.category,
        guild: form.guild,
        tags: form.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        cover: form.cover,
      };
      const { data } = await api.post("/community/posts", payload);
      toast.success("Dispatch published to the Collective");
      onCreated(data);
      setForm({
        title: "",
        summary: "",
        body: "",
        category: "Architecture",
        guild: "Distributed Systems",
        tagsText: "Work Graphs, Verification",
        cover: COVER_CHOICES[0].src,
      });
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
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
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/60 p-4 backdrop-blur-sm"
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
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">New Collective Dispatch</div>
                <h2 className="font-serif text-xl">Publish Research or Showcase</h2>
              </div>
              <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div>
                <label className="label mb-1.5 block">Headline</label>
                <input
                  required
                  value={form.title}
                  onChange={set("title")}
                  placeholder="e.g. Zero-Downtime Postgres Sharding with Parallel Agent Waves"
                  className="field text-[15px]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label mb-1.5 block">Category</label>
                  <select value={form.category} onChange={set("category")} className="field">
                    {CATEGORIES.filter((c) => c !== "All").map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label mb-1.5 block">Tags (comma separated)</label>
                  <input value={form.tagsText} onChange={set("tagsText")} className="field" />
                </div>
              </div>

              <div>
                <label className="label mb-1.5 block">Executive Summary</label>
                <input
                  required
                  value={form.summary}
                  onChange={set("summary")}
                  placeholder="One crisp sentence summarizing the finding or playbook."
                  className="field"
                />
              </div>

              <div>
                <label className="label mb-1.5 block">Dispatch Content</label>
                <textarea
                  required
                  rows={5}
                  value={form.body}
                  onChange={set("body")}
                  placeholder="Share architecture invariants, wave design, review gate catches, or lessons learned…"
                  className="field leading-6"
                />
              </div>

              <div>
                <label className="label mb-2 block">Editorial Cover Plate</label>
                <div className="grid grid-cols-4 gap-2">
                  {COVER_CHOICES.map((img) => {
                    const selected = form.cover === img.src;
                    return (
                      <button
                        type="button"
                        key={img.id}
                        onClick={() => setForm((f) => ({ ...f, cover: img.src }))}
                        className={cn(
                          "relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition-all",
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
                {submitting ? <Spinner /> : <PenSquare className="h-4 w-4" />} Publish Dispatch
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
  const [q, setQ] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [commentText, setCommentText] = useState({});

  const visible = useMemo(() => {
    return posts.filter((p) => {
      const catOk = category === "All" || p.category === category;
      const ql = q.trim().toLowerCase();
      const qOk =
        !ql ||
        p.title.toLowerCase().includes(ql) ||
        p.summary.toLowerCase().includes(ql) ||
        p.tags.some((t) => t.toLowerCase().includes(ql));
      return catOk && qOk;
    });
  }, [posts, category, q]);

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
      toast.success(data.bookmarked ? "Saved to your reading folio" : "Removed from saved");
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
      toast.success("Reply posted");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Archon Collective · Community Hub"
        title="Engineering Dispatches & Dialogues"
        description="Read verified post-mortems, review-gate studies, and orchestration playbooks published by builders across the Collective."
        actions={
          <button type="button" onClick={() => setComposerOpen(true)} className="btn-primary">
            <PenSquare className="h-4 w-4" /> Publish Dispatch
          </button>
        }
      />

      <ErrorNote>{error}</ErrorNote>

      {/* Filter & Search Bar */}
      <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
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
        <label className="relative md:w-72">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search dispatches or tags…"
            className="field rounded-full pl-10"
          />
        </label>
      </div>

      <div className="grid gap-7 xl:grid-cols-[minmax(0,1.65fr)_340px]">
        {/* Main Editorial Feed */}
        <div className="space-y-6">
          {loading && !posts.length ? (
            <div className="space-y-4">
              <div className="skeleton h-64" />
              <div className="skeleton h-64" />
            </div>
          ) : (
            visible.map((post, idx) => {
              const open = expandedId === post.id;
              return (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.4 }}
                  className="sheet-interactive overflow-hidden"
                >
                  <div className="grid sm:grid-cols-[240px_minmax(0,1fr)]">
                    <div className="relative aspect-[16/10] overflow-hidden bg-forest-deep sm:aspect-auto sm:h-full">
                      <img src={post.cover} alt={post.title} className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
                      <span className="absolute left-3 top-3 rounded-full bg-forest-deep/75 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-sig-light backdrop-blur-md">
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
                              {post.author?.initials || "AR"}
                            </span>
                            <div>
                              <div className="text-[13px] font-semibold text-ink">{post.author?.name}</div>
                              <div className="font-mono text-[10.5px] text-ink-3">
                                {post.author?.role} · {timeAgo(post.created_at)}
                              </div>
                            </div>
                          </div>
                          <span className="hidden rounded-full bg-paper-100 px-2.5 py-0.5 font-mono text-[10px] text-ink-3 sm:inline">
                            {post.guild}
                          </span>
                        </div>

                        <h2
                          onClick={() => setExpandedId(open ? null : post.id)}
                          className="title mt-4 cursor-pointer text-[24px] leading-snug text-ink transition-colors hover:text-sig-deep"
                        >
                          {post.title}
                        </h2>
                        <p className="mt-2 text-[14px] leading-6 text-ink-2">{post.summary}</p>

                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {post.tags.map((t) => (
                            <span key={t} className="chip text-[10.5px]">
                              {t}
                            </span>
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
                            aria-label="Bookmark dispatch"
                            className={cn(
                              "grid h-7 w-7 place-items-center rounded-full border transition-colors",
                              post.bookmarked
                                ? "border-forest bg-forest text-sig-light"
                                : "border-line-strong text-ink-3 hover:border-ink/40 hover:text-ink",
                            )}
                          >
                            <Bookmark className={cn("h-3.5 w-3.5", post.bookmarked && "fill-current")} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedId(open ? null : post.id)}
                          className="font-mono text-[11px] uppercase tracking-wider text-sig-deep hover:underline"
                        >
                          {open ? "Collapse thread" : "Read full dispatch →"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Full Dispatch & Live Comments Thread */}
                  <AnimatePresence>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-line bg-paper-100/55"
                      >
                        <div className="space-y-6 p-6">
                          <div className="whitespace-pre-line text-[14.5px] leading-7 text-ink-2">{post.body}</div>

                          <div className="border-t border-line pt-5">
                            <div className="label mb-3">Collective Discussion ({post.comments?.length || 0})</div>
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
                                <p className="text-sm text-ink-3">No comments yet. Start the architectural review below.</p>
                              )}
                            </div>

                            <form onSubmit={(e) => submitComment(e, post.id)} className="mt-4 flex gap-2">
                              <input
                                value={commentText[post.id] || ""}
                                onChange={(e) => setCommentText((c) => ({ ...c, [post.id]: e.target.value }))}
                                placeholder="Add a technical insight or question…"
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

        {/* Right Collective Rail */}
        <aside className="space-y-6">
          <VideoShowcase
            src={SHOWCASE_VIDEOS.community.src}
            poster={SHOWCASE_VIDEOS.community.poster}
            eyebrow="Collective Film"
            title="Builder Showcase Reel"
            duration={SHOWCASE_VIDEOS.community.duration}
          />

          <div className="sheet overflow-hidden">
            <div className="sheet-head">
              <span className="label text-ink">Quick Links</span>
              <span className="label text-sig-deep">Collective</span>
            </div>
            <div className="divide-y divide-line">
              <Link to="/app/blueprints" className="group flex items-center justify-between px-5 py-4 transition-colors hover:bg-paper-100/70">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sig-tint text-sig-deep">
                    <Layers className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[14px] font-semibold text-ink">Blueprints Library</div>
                    <div className="text-[12px] text-ink-3">8 verified multi-agent templates</div>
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
                    <div className="text-[14px] font-semibold text-ink">Guilds &amp; Fellows</div>
                    <div className="text-[12px] text-ink-3">Join 6 domain engineering guilds</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            </div>
          </div>

          <div className="sheet overflow-hidden p-4">
            <div className="label mb-3">Visual Monograph Preview</div>
            <div className="grid grid-cols-3 gap-2">
              {EDITORIAL_GALLERY.slice(4, 13).map((item) => (
                <div key={item.id} className="aspect-square overflow-hidden rounded-lg bg-forest-deep">
                  <img src={item.src} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-110" />
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <ComposerModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        onCreated={(post) => setPosts((list) => [post, ...list])}
      />
    </div>
  );
}
