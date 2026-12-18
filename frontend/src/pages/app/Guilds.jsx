import { motion } from "framer-motion";
import { Check, Layers, MapPin, Plus, Rocket, Users } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { ErrorNote, PageHeader } from "@/components/common/States";
import { EDITORIAL_GALLERY } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function Guilds() {
  const { data, setData, loading, error } = useResource("/community/guilds", {
    initial: { guilds: [], fellows: [] },
  });

  const guilds = data?.guilds || [];
  const fellows = data?.fellows || [];

  const toggleJoin = async (guildId) => {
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

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Archon Collective · Builders & Circles"
        title="Guilds & Research Fellows"
        description="Join specialized engineering circles collaborating on multi-agent standards, security review rules, and reference blueprints."
      />
      <ErrorNote>{error}</ErrorNote>

      {/* Guilds Grid */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <div className="label text-sig-deep">Domain Circles</div>
            <h2 className="title mt-1 text-[30px] text-ink">Active Engineering Guilds</h2>
          </div>
          <span className="chip">{guilds.length} circles open</span>
        </div>

        {loading && !guilds.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-72" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {guilds.map((g, i) => (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="sheet-interactive flex flex-col overflow-hidden"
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
                      onClick={() => toggleJoin(g.id)}
                      className={cn("btn btn-sm", g.joined ? "border border-go/30 bg-go-tint text-go" : "btn-primary")}
                    >
                      {g.joined ? <><Check className="h-3.5 w-3.5" /> Joined</> : <><Plus className="h-3.5 w-3.5" /> Join Guild</>}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Research Fellows Directory */}
      <section>
        <div className="mb-5">
          <div className="label text-sig-deep">Principal Contributors</div>
          <h2 className="title mt-1 text-[30px] text-ink">Collective Fellows</h2>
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

      {/* Studio Visual Strip */}
      <section className="sheet overflow-hidden p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="label text-sig-deep">Collective Visual Archive</div>
            <h3 className="title mt-1 text-2xl text-ink">Residency &amp; Architecture Plates</h3>
          </div>
          <span className="font-mono text-[11px] text-ink-3">12 curated frames</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {EDITORIAL_GALLERY.slice(10, 22).map((img) => (
            <div key={img.id} className="media-frame aspect-[4/3]">
              <img src={img.src} alt={img.title} loading="lazy" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
