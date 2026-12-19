import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, Layers, MapPin, MessageSquare, Plus, Rocket, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useModal } from "@/hooks/useModal";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { EDITORIAL_GALLERY } from "@/lib/constants";
import { cn } from "@/lib/utils";

function GuildDetailModal({ guildId, onClose, onToggleJoin }) {
  const { data, loading, reload } = useResource(guildId ? `/community/guilds/${guildId}` : null, { skip: !guildId });
  const guild = data?.guild;
  const lead = data?.lead_fellow;
  useModal(Boolean(guildId), onClose);

  const handleToggle = async () => {
    await onToggleJoin(guild.id);
    reload();
  };

  return (
    <AnimatePresence>
      {guildId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
          >
            {loading || !guild ? (
              <div className="grid h-72 place-items-center">
                <Spinner className="h-6 w-6 text-sig" />
              </div>
            ) : (
              <>
                <div className="relative h-48 overflow-hidden bg-forest-deep">
                  <img src={guild.cover} alt={guild.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/35 to-transparent" />
                  <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-forest-deep/75 text-paper-50 backdrop-blur-md hover:bg-forest"
                    aria-label="Close guild detail"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">
                        {guild.members.toLocaleString()} members · Lead: {guild.lead}
                      </div>
                      <h2 className="title mt-1 text-[30px] text-paper-50">{guild.name}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggle}
                      className={cn("btn btn-sm", guild.joined ? "bg-go text-white" : "bg-paper-50 text-forest hover:bg-sig-tint")}
                    >
                      {guild.joined ? <><Check className="h-3.5 w-3.5" /> Joined</> : <><Plus className="h-3.5 w-3.5" /> Join Group</>}
                    </button>
                  </div>
                </div>

                <div className="flex-1 space-y-6 overflow-y-auto p-6">
                  <p className="text-[14.5px] leading-7 text-ink-2">{guild.tagline}</p>

                  {lead && (
                    <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper-100/60 p-4">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-forest font-serif text-lg text-sig-light">
                        {lead.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-ink">{lead.name} · <span className="font-mono text-[11px] font-normal text-sig-deep">{lead.role}</span></div>
                        <p className="mt-0.5 text-[12.5px] leading-5 text-ink-3">{lead.bio}</p>
                      </div>
                    </div>
                  )}

                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="label text-ink">Recent Posts</span>
                        <Link to="/app/community" onClick={onClose} className="font-mono text-[10.5px] text-sig-deep hover:underline">
                          Community →
                        </Link>
                      </div>
                      <div className="space-y-2.5">
                        {(data.posts || []).map((p) => (
                          <Link
                            key={p.id}
                            to="/app/community"
                            onClick={onClose}
                            className="block rounded-xl border border-line bg-paper-50 p-3 transition-colors hover:border-ink/35"
                          >
                            <div className="text-[13.5px] font-semibold text-ink">{p.title}</div>
                            <div className="mt-1 flex items-center gap-2 font-mono text-[10.5px] text-ink-3">
                              <span>{p.author?.name}</span>
                              <span>·</span>
                              <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {p.comments?.length || 0}</span>
                            </div>
                          </Link>
                        ))}
                        {!data.posts?.length && <p className="text-xs text-ink-3">No posts linked to this group yet.</p>}
                      </div>
                    </div>

                    <div>
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="label text-ink">Group Blueprints</span>
                        <Link to="/app/blueprints" onClick={onClose} className="font-mono text-[10.5px] text-sig-deep hover:underline">
                          Library →
                        </Link>
                      </div>
                      <div className="space-y-2.5">
                        {(data.blueprints || []).map((b) => (
                          <Link
                            key={b.id}
                            to="/app/blueprints"
                            onClick={onClose}
                            className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-50 p-3 transition-colors hover:border-ink/35"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[13.5px] font-semibold text-ink">{b.title}</div>
                              <div className="mt-0.5 font-mono text-[10.5px] text-ink-3">{b.waves} waves · {b.units_count} units</div>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-4" />
                          </Link>
                        ))}
                        {!data.blueprints?.length && <p className="text-xs text-ink-3">No blueprints linked yet.</p>}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Guilds() {
  const { data, setData, loading, error } = useResource("/community/guilds", {
    initial: { guilds: [], fellows: [] },
  });
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [openGuildId, setOpenGuildId] = useState(null);

  const guilds = useMemo(() => data?.guilds || [], [data]);
  const fellows = useMemo(() => data?.fellows || [], [data]);

  const galleryHighlight = useMemo(() => {
    const used = new Set([...guilds.map((g) => g.cover), ...fellows.map((f) => f.cover)]);
    return EDITORIAL_GALLERY.filter((img) => !used.has(img.src)).slice(0, 12);
  }, [guilds, fellows]);

  const shownGuilds = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return guilds.filter(
      (g) =>
        (filter === "all" || g.joined) &&
        (!ql ||
          g.name.toLowerCase().includes(ql) ||
          g.tagline.toLowerCase().includes(ql) ||
          g.tags.some((t) => t.toLowerCase().includes(ql))),
    );
  }, [guilds, filter, q]);

  const toggleJoin = async (guildId, e) => {
    e?.stopPropagation();
    try {
      const { data: updated } = await api.post(`/community/guilds/${guildId}/toggle`);
      setData((prev) => ({
        ...prev,
        guilds: prev.guilds.map((g) => (g.id === updated.id ? updated : g)),
      }));
      toast.success(updated.joined ? `Joined ${updated.name}` : `Left ${updated.name}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const joinedCount = guilds.filter((g) => g.joined).length;

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Engineering Community · Working Groups"
        title="Working Groups & Maintainers"
        description="Join focused engineering groups sharing agent workflow standards, security rules, and reusable mission templates. Click any group to view its lead, posts, and blueprints."
      />
      <ErrorNote>{error}</ErrorNote>

      {/* Working Groups Grid */}
      <section>
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="label text-sig-deep">Domain Groups</div>
            <h2 className="title mt-1 text-[30px] text-ink">Active Working Groups</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex gap-1.5">
              {[
                ["all", `All (${guilds.length})`],
                ["joined", `Joined (${joinedCount})`],
              ].map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all",
                    filter === id ? "bg-forest text-paper-50" : "border border-line-strong bg-paper-50 text-ink-3 hover:text-ink",
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <label className="relative sm:w-56">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter groups…" className="field rounded-full py-1.5 pl-9 text-[13px]" />
            </label>
          </div>
        </div>

        {loading && !guilds.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-72" />
            ))}
          </div>
        ) : !shownGuilds.length ? (
          <div className="sheet py-12 text-center text-sm text-ink-3">
            No working groups match this filter.{" "}
            <button type="button" onClick={() => { setFilter("all"); setQ(""); }} className="text-sig-deep underline">
              Show all groups
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {shownGuilds.map((g, i) => (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setOpenGuildId(g.id)}
                className="sheet-interactive flex cursor-pointer flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-forest-deep">
                  <img src={g.cover} alt={g.name} className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 flex items-center gap-3 font-mono text-[11px] text-paper-100">
                    <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5 text-sig-light" /> {g.members.toLocaleString()}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1"><Layers className="h-3.5 w-3.5" /> {g.blueprints} blueprints</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="title text-[22px] text-ink">{g.name}</h3>
                  <p className="mt-2 text-[13.5px] leading-6 text-ink-3">{g.tagline}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {g.tags.map((t) => (
                      <span key={t} className="chip text-[10.5px]">{t}</span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
                    <span className="text-[12px] text-ink-3">Lead: <strong className="text-ink">{g.lead}</strong></span>
                    <button
                      type="button"
                      onClick={(e) => toggleJoin(g.id, e)}
                      className={cn("btn btn-sm", g.joined ? "border border-go/30 bg-go-tint text-go" : "btn-primary")}
                    >
                      {g.joined ? <><Check className="h-3.5 w-3.5" /> Joined</> : <><Plus className="h-3.5 w-3.5" /> Join Group</>}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Maintainers Directory */}
      <section>
        <div className="mb-5">
          <div className="label text-sig-deep">Active Maintainers</div>
          <h2 className="title mt-1 text-[30px] text-ink">Maintainers &amp; Leads</h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {fellows.map((f, i) => (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="sheet-interactive overflow-hidden"
            >
              <div className="relative h-28 overflow-hidden bg-forest-deep">
                <img src={f.cover} alt={f.name} className="h-full w-full object-cover opacity-85" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 to-transparent" />
              </div>
              <div className="relative px-5 pb-5">
                <div className="-mt-7 flex items-end justify-between">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-paper-50 bg-forest font-serif text-xl text-sig-light shadow-md">
                    {f.initials}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[11px] text-ink-3">
                    <MapPin className="h-3 w-3 text-sig" /> {f.location}
                  </span>
                </div>
                <h3 className="title mt-3 text-[22px] text-ink">{f.name}</h3>
                <div className="font-mono text-[11px] text-sig-deep">{f.role}</div>
                <p className="mt-2.5 text-[13.5px] leading-6 text-ink-3">{f.bio}</p>
                <div className="mt-4 flex items-center gap-4 border-t border-line pt-3 font-mono text-[11px] text-ink-3">
                  <span className="flex items-center gap-1"><Rocket className="h-3 w-3 text-forest" /> {f.missions_shipped} missions</span>
                  <span className="flex items-center gap-1"><Layers className="h-3 w-3 text-sig" /> {f.blueprints} blueprints</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Studio Visual Strip (deduplicated against cards above) */}
      <section className="sheet overflow-hidden p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="label text-sig-deep">Studio &amp; Engineering Gallery</div>
            <h3 className="title mt-1 text-2xl text-ink">Workspace &amp; Architecture Highlights</h3>
          </div>
          <span className="font-mono text-[11px] text-ink-3">{galleryHighlight.length} unique images</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {galleryHighlight.map((img) => (
            <div key={img.id} className="media-frame aspect-[4/3]" title={img.title}>
              <img src={img.src} alt={img.title} loading="lazy" />
            </div>
          ))}
        </div>
      </section>

      <GuildDetailModal guildId={openGuildId} onClose={() => setOpenGuildId(null)} onToggleJoin={(id) => toggleJoin(id)} />
    </div>
  );
}
