import { Suspense, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenCheck,
  Command,
  Compass,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/common/Logo";
import VideoShowcase from "@/components/common/VideoShowcase";
import { useAuth } from "@/context/AuthContext";
import { HEALTH_LABEL, useHealth } from "@/hooks/useHealth";
import { useModal } from "@/hooks/useModal";
import { api } from "@/lib/api";
import { SHOWCASE_VIDEOS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/app", label: "Command Center", icon: LayoutDashboard, end: true },
      { to: "/app/missions", label: "Missions", icon: Rocket },
      { to: "/app/vault", label: "Context Vault", icon: BookOpenCheck },
      { to: "/app/review", label: "Review Gate", icon: ShieldCheck },
    ],
  },
  {
    label: "Community",
    items: [
      { to: "/app/community", label: "Community Hub", icon: MessageSquareHeart, badge: "Live" },
      { to: "/app/blueprints", label: "Blueprints Library", icon: Layers },
      { to: "/app/guilds", label: "Working Groups", icon: Users },
    ],
  },
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

function RailLogo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="Archon home">
      <LogoMark className="h-8 w-8 transition-transform duration-300 group-hover:scale-[1.04]" live dark />
      <div>
        <div className="font-serif text-[22px] font-medium leading-none tracking-[-0.02em] text-paper-50">Archon</div>
        <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-sig-light/85">Agent Platform</div>
      </div>
    </Link>
  );
}

function NavItems({ onNavigate }) {
  return (
    <nav className="space-y-5 px-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="mb-1.5 px-3 font-mono text-[9.5px] uppercase tracking-[0.16em] text-paper-300/50">
            {group.label}
          </div>
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200",
                    isActive
                      ? "bg-paper-50 text-forest shadow-sm"
                      : "text-paper-200/80 hover:bg-white/[0.06] hover:text-paper-50",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive ? "text-sig-deep" : "text-paper-300/60 group-hover:text-sig-light",
                      )}
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider",
                          isActive
                            ? "bg-sig-tint text-sig-deep"
                            : "bg-white/10 text-sig-light",
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarShowcase() {
  return (
    <div className="px-3.5 pt-4">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-mid/80 p-2">
        <VideoShowcase
          src={SHOWCASE_VIDEOS.sidebar.src}
          poster={SHOWCASE_VIDEOS.sidebar.poster}
          eyebrow="Platform Reel"
          title="Console Overview"
          compact
          className="rounded-xl shadow-none"
        />
        <Link
          to="/app/guilds"
          className="mt-2 flex items-center justify-between rounded-xl px-2 py-1.5 transition-colors hover:bg-white/[0.05]"
        >
          <div className="flex -space-x-1.5">
            {["EV", "MO", "AP", "KT"].map((init, i) => (
              <span
                key={init}
                className="grid h-6 w-6 place-items-center rounded-full border border-forest bg-forest-soft font-mono text-[9px] font-semibold text-sig-light"
                style={{ zIndex: 4 - i }}
              >
                {init}
              </span>
            ))}
          </div>
          <span className="font-mono text-[10px] text-paper-200/75">6.4k engineers</span>
        </Link>
      </div>
    </div>
  );
}

function UserCard() {
  const { user, demo, signOut } = useAuth();
  const initials = (user?.name || "?").split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <div className="border-t border-white/10 p-3">
      {demo && (
        <div className="mb-2 flex items-center justify-between rounded-lg bg-sig/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-sig-light">
          <span>Demo Workspace</span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-go-light" /> Local
          </span>
        </div>
      )}
      <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
        {user?.avatar ? (
          <img src={user.avatar} alt="" className="h-8 w-8 rounded-full object-cover ring-1 ring-white/20" />
        ) : (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sig/20 font-mono text-xs font-semibold text-sig-light ring-1 ring-sig/40">
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-paper-50">{user?.name}</div>
          <div className="truncate font-mono text-[10.5px] text-paper-300/65">{user?.email}</div>
        </div>
        <button
          onClick={signOut}
          className="grid h-8 w-8 place-items-center rounded-lg text-paper-300/70 transition-colors hover:bg-white/10 hover:text-paper-50"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="num">{now.toISOString().slice(11, 19)} UTC</span>;
}

function HealthPill({ health }) {
  const meta = HEALTH_LABEL[health.status];
  const info = health.info;
  const title = info
    ? `Storage: ${info.data} · AI: ${info.ai} · Auth: ${info.auth}${info.db ? ` · DB: ${info.db}` : ""}`
    : "Checking API status";
  return (
    <span className="flex items-center gap-1.5" title={title} aria-live="polite">
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} /> {meta.text}
      {info?.ai === "mock" && health.status === "online" && <span className="text-ink-4">· mock ai</span>}
    </span>
  );
}

function RouteFallback() {
  return (
    <div aria-busy="true" aria-label="Loading page">
      <div className="fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden bg-sig/15 lg:left-[268px]">
        <div className="h-full w-1/3 animate-scan bg-sig" />
      </div>
      <div className="space-y-4">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton h-12 w-80 max-w-full" />
        <div className="skeleton h-5 w-[32rem] max-w-full" />
        <div className="grid gap-4 pt-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-32" />
          ))}
        </div>
        <div className="skeleton h-72" />
      </div>
    </div>
  );
}

function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [liveItems, setLiveItems] = useState([]);
  useModal(open, onClose);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setActive(0);
    let alive = true;
    Promise.allSettled([
      api.get("/missions"),
      api.get("/vault"),
      api.get("/community/blueprints"),
    ]).then(([mRes, vRes, bRes]) => {
      if (!alive) return;
      const next = [];
      if (mRes.status === "fulfilled") {
        (mRes.value.data || []).slice(0, 8).forEach((m) =>
          next.push({ label: m.title, hint: `Mission · ${m.phase}`, to: `/app/missions/${m.id}`, icon: Rocket }),
        );
      }
      if (vRes.status === "fulfilled") {
        (vRes.value.data || []).slice(0, 8).forEach((d) =>
          next.push({ label: d.title, hint: `Vault · ${d.kind}`, to: `/app/vault?doc=${d.id}`, icon: BookOpenCheck }),
        );
      }
      if (bRes.status === "fulfilled") {
        (bRes.value.data || []).slice(0, 6).forEach((b) =>
          next.push({ label: b.title, hint: `Blueprint · ${b.category}`, to: `/app/blueprints?q=${encodeURIComponent(b.title)}`, icon: Layers }),
        );
      }
      setLiveItems(next);
    });
    return () => {
      alive = false;
    };
  }, [open]);

  const items = useMemo(
    () => [
      { label: "New Mission", hint: "Compile a spec from intent", to: "/app/missions/new", icon: Plus },
      ...ALL_NAV.map((n) => ({ label: n.label, hint: "Navigate", to: n.to, icon: n.icon })),
      { label: "3D Platform Walkthrough", hint: "Landing showcase", to: "/", icon: Compass },
      ...liveItems,
    ],
    [liveItems],
  );
  const filtered = items.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(q.toLowerCase()));

  const go = (item) => {
    if (!item) return;
    navigate(item.to);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-forest-deep/55 px-4 pt-[14vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-paper-50 shadow-panel"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 text-ink-3" />
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, Math.max(0, filtered.length - 1)));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  }
                  if (e.key === "Enter") go(filtered[active]);
                }}
                placeholder="Search missions, vault docs, blueprints, or routes…"
                className="h-12 flex-1 bg-transparent py-3.5 text-[15px] text-ink placeholder:text-ink-4 focus:outline-none"
              />
              <span className="kbd">esc</span>
            </div>
            <ul className="max-h-80 overflow-y-auto p-2">
              {filtered.map((item, i) => (
                <li key={item.to + item.label + i}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(item)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors",
                      i === active ? "bg-forest text-paper-50" : "text-ink hover:bg-paper-100",
                    )}
                  >
                    <item.icon className={cn("h-4 w-4 shrink-0", i === active ? "text-sig-light" : "text-ink-3")} />
                    <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
                    <span className={cn("shrink-0 font-mono text-[10.5px]", i === active ? "text-paper-300" : "text-ink-4")}>
                      {item.hint}
                    </span>
                  </button>
                </li>
              ))}
              {!filtered.length && <li className="px-4 py-6 text-center text-sm text-ink-3">No matching missions, records, or routes</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function AppShell() {
  const location = useLocation();
  const health = useHealth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const section =
    ALL_NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))?.label || "Console";

  return (
    <div className="min-h-screen bg-paper">
      {/* Desktop Institutional Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] flex-col border-r border-white/10 bg-forest lg:flex">
        <div className="px-5 pb-4 pt-5">
          <RailLogo />
        </div>
        <div className="space-y-2 px-4 pb-5">
          <Link to="/app/missions/new" className="btn-signal h-10 w-full justify-between px-4 text-[13px]">
            <span>New Mission</span>
            <Plus className="h-4 w-4" />
          </Link>
          <button
            onClick={() => setPaletteOpen(true)}
            className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[12.5px] text-paper-200/75 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-paper-50"
          >
            <Search className="h-3.5 w-3.5" /> Quick jump
            <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-paper-200">⌘K</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pb-4">
          <NavItems />
          <SidebarShowcase />
        </div>

        <UserCard />
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-forest px-4 py-3 lg:hidden">
        <RailLogo />
        <div className="flex items-center gap-2">
          <button
            className="grid h-9 w-9 place-items-center rounded-full text-paper-50 hover:bg-white/10"
            onClick={() => setPaletteOpen(true)}
            aria-label="Quick jump"
          >
            <Search className="h-4 w-4" />
          </button>
          <Link to="/app/missions/new" className="grid h-9 w-9 place-items-center rounded-full bg-sig text-white" aria-label="New mission">
            <Plus className="h-4 w-4" />
          </Link>
          <button className="grid h-9 w-9 place-items-center rounded-full text-paper-50 hover:bg-white/10" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-forest-deep/60 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 flex w-[85%] max-w-xs flex-col bg-forest shadow-2xl lg:hidden"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="flex items-center justify-between px-5 py-4">
                <RailLogo />
                <button className="grid h-9 w-9 place-items-center rounded-full text-paper-50 hover:bg-white/10" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto pb-4">
                <NavItems onNavigate={() => setMobileOpen(false)} />
                <SidebarShowcase />
              </div>
              <UserCard />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="relative lg:pl-[268px]">
        <div className="sticky top-0 z-20 hidden h-14 items-center justify-between border-b border-line bg-paper/85 px-10 backdrop-blur-md lg:flex">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
            <span>Archon Console</span>
            <span className="text-ink-4">/</span>
            <span className="text-ink">{section}</span>
          </div>
          <div className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">
            <Link to="/app/community" className="flex items-center gap-1.5 text-ink-2 transition-colors hover:text-sig-deep">
              <Command className="h-3.5 w-3.5 text-sig" />
              Community Hub
            </Link>
            <HealthPill health={health} />
            <Clock />
          </div>
        </div>

        <AnimatePresence>
          {health.status === "offline" && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-stop/25 bg-stop-tint"
              role="status"
            >
              <div className="mx-auto flex max-w-[1320px] items-center gap-2.5 px-4 py-2.5 text-[13px] text-ink sm:px-6 lg:px-10">
                <WifiOff className="h-4 w-4 shrink-0 text-stop" />
                <span>
                  <strong className="font-semibold text-stop">Can&apos;t reach the Archon API.</strong> Changes won&apos;t save until it is back. Retrying automatically.
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[1320px] px-4 py-7 sm:px-6 lg:px-10 lg:py-9"
        >
          {/* Route-level boundary: lazy page chunks show a skeleton inside the
              shell instead of replacing the whole console with the app loader. */}
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
