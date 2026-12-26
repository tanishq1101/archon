import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import Dialog from "@/components/common/Dialog";
import { Pills, SearchField } from "@/components/common/Filters";
import { ListSkeleton } from "@/components/common/Loaders";
import { LoadError, PageHeader, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

const members = (g) => (g.members ? `${g.members.toLocaleString()} ${g.members === 1 ? "member" : "members"}` : "No members yet");

function JoinButton({ group, busy, onToggle }) {
  return (
    <button type="button" aria-pressed={group.joined} disabled={busy} onClick={() => onToggle(group)} className={cn("btn-ghost", group.joined && "border-transparent bg-go-tint text-go hover:bg-go-tint")}>
      {busy ? <Spinner /> : group.joined && <Check className="h-4 w-4" />} {group.joined ? "Joined" : "Join"}
    </button>
  );
}

function LinkList({ title, items, to, empty }) {
  return (
    <section>
      <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
      {items.length ? (
        <ul className="mt-2 divide-y divide-line">
          {items.map((item) => (
            <li key={item.id}>
              <Link to={to(item)} className="block py-3 text-[15px] leading-6 text-ink-2 hover:text-ink hover:underline">
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[14.5px] text-ink-3">{empty}</p>
      )}
    </section>
  );
}

function GroupDialog({ group, open, onClose, busy, onToggle }) {
  const { data, error, reload } = useResource(open && group ? `/community/guilds/${group.id}` : null);
  const last = useRef(null);
  if (data) last.current = data;
  const detail = data || (last.current?.guild.id === group?.id ? last.current : null);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      side="right"
      size="max-w-lg"
      title={group?.name}
      description={group && `${group.tagline} ${members(group)}.`}
      footer={group && <JoinButton group={group} busy={busy} onToggle={onToggle} />}
    >
      {detail ? (
        <div className="space-y-8">
          <LinkList title="Posts" items={detail.posts} to={(p) => `/app/community?post=${p.id}`} empty="No posts in this group yet." />
          <LinkList title="Blueprints" items={detail.blueprints} to={(b) => `/app/blueprints?open=${b.id}`} empty="No blueprints in this group yet." />
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={reload} />
      ) : (
        <div className="space-y-4" role="status" aria-label="Loading group">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-6" style={{ width: `${88 - i * 12}%` }} />
          ))}
        </div>
      )}
    </Dialog>
  );
}

export default function Guilds() {
  const [params, setParams] = useSearchParams();
  const { data, setData, loading, error, reload } = useResource("/community/guilds");
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(null);
  const last = useRef(null);

  const groups = data?.guilds || [];
  const opened = groups.find((g) => g.id === params.get("group"));
  if (opened) last.current = opened;
  const ql = q.trim().toLowerCase();
  const shown = groups.filter((g) => (filter === "all" || g.joined) && (!ql || `${g.name} ${g.tagline} ${g.tags.join(" ")}`.toLowerCase().includes(ql)));

  const toggle = async (group) => {
    setBusy(group.id);
    try {
      const { data: updated } = await api.post(`/community/guilds/${group.id}/toggle`);
      setData((d) => ({ ...d, guilds: d.guilds.map((g) => (g.id === updated.id ? updated : g)) }));
      toast.success(updated.joined ? `Joined ${updated.name}` : `Left ${updated.name}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <PageHeader title="Groups" description="Posts and blueprints, gathered by topic." />
      {error && !data ? (
        <LoadError message={error} onRetry={reload} />
      ) : loading && !data ? (
        <ListSkeleton />
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Pills
              items={[
                { id: "all", label: "All", count: groups.length },
                { id: "joined", label: "Joined", count: groups.filter((g) => g.joined).length },
              ]}
              value={filter}
              onChange={setFilter}
              ariaLabel="Filter groups"
            />
            <SearchField value={q} onChange={setQ} label="Search groups" />
          </div>
          {shown.length ? (
            <ul className="divide-y divide-line rounded-xl border border-line bg-white">
              {shown.map((g) => (
                <li key={g.id} className="flex flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-7">
                  <div className="flex min-w-0 items-center gap-5">
                    {g.cover && (
                      <div className="img-frame hidden h-16 w-24 shrink-0 sm:block">
                        <img src={g.cover} alt="" loading="lazy" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="title text-[23px] leading-snug text-ink">
                        <button type="button" className="text-left hover:underline" onClick={() => setParams({ group: g.id })}>
                          {g.name}
                        </button>
                      </h2>
                      <p className="mt-1 max-w-[62ch] text-[15px] leading-7 text-ink-2">{g.tagline}</p>
                      {g.members > 0 && <p className="mt-1 text-[13.5px] text-ink-3">{members(g)}</p>}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <JoinButton group={g} busy={busy === g.id} onToggle={toggle} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-[15px] text-ink-2">
              {filter === "joined" && !ql ? "You haven't joined a group yet." : "No group matches."}{" "}
              <button
                type="button"
                className="font-medium text-ink underline underline-offset-4"
                onClick={() => {
                  setFilter("all");
                  setQ("");
                }}
              >
                Show all groups
              </button>
            </p>
          )}
        </>
      )}
      <GroupDialog group={opened || last.current} open={Boolean(opened)} onClose={() => setParams({}, { replace: true })} busy={busy === opened?.id} onToggle={toggle} />
    </div>
  );
}
