import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenCheck,
  Command,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/app", label: "Command center", icon: LayoutDashboard, end: true },
  { to: "/app/missions", label: "Missions", icon: Rocket },
  { to: "/app/vault", label: "Context vault", icon: BookOpenCheck },
  { to: "/app/review", label: "Review gate", icon: ShieldCheck },
];

function NavItems({ onNavigate }) {
  return (
    <nav className="space-y-1">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors",
              isActive ? "bg-white/[0.06] text-fog" : "text-fog-3 hover:bg-white/[0.03] hover:text-fog-2",
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId="nav-pill" className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-ember" />}
              <item.icon className={cn("h-4 w-4", isActive ? "text-ember-soft" : "text-fog-4 group-hover:text-fog-3")} />
              {item.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function UserCard() {
  const { user, demo, signOut } = useAuth();
  const initials = (user?.name || "?").split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
      {demo && (
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-amber/10 px-2.5 py-1.5 text-[11px] text-amber">
          <FlaskConical className="h-3.5 w-3.5" /> Demo workspace
        </div>
      )}
      <div className="flex items-center gap-3">
        {user?.avatar ? (
          <img src={user.avatar} alt="" className="h-8 w-8 rounded-lg" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-amber to-ember text-xs font-semibold text-ink-950">{initials}</span>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-fog">{user?.name}</div>
          <div className="truncate text-[11px] text-fog-4">{user?.email}</div>
        </div>
        <button onClick={signOut} className="rounded-lg p-1.5 text-fog-4 hover:bg-white/5 hover:text-fog" aria-label="Sign out" title="Sign out">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const items = useMemo(
    () => [
      { label: "New mission", hint: "Compile a spec from intent", to: "/app/missions/new", icon: Plus },
      ...NAV.map((n) => ({ label: n.label, hint: "Go to", to: n.to, icon: n.icon })),
      { label: "Landing page", hint: "Go to", to: "/", icon: Command },
    ],
    [],
  );
  const filtered = items.filter((i) => i.label.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
    }
  }, [open]);

  const go = (item) => {
    if (!item) return;
    navigate(item.to);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-ink-950/70 px-4 pt-[14vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="panel w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-4">
              <Search className="h-4 w-4 text-fog-4" />
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, filtered.length - 1));
                  if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
                  if (e.key === "Enter") go(filtered[active]);
                  if (e.key === "Escape") onClose();
                }}
                placeholder="Jump to…"
                className="h-12 flex-1 bg-transparent text-sm text-fog placeholder:text-fog-4 focus:outline-none"
              />
              <span className="kbd">esc</span>
            </div>
            <ul className="max-h-72 overflow-y-auto p-2">
              {filtered.map((item, i) => (
                <li key={item.to + item.label}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(item)}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm", i === active ? "bg-white/[0.06] text-fog" : "text-fog-2")}
                  >
                    <item.icon className="h-4 w-4 text-fog-3" />
                    <span className="flex-1">{item.label}</span>
                    <span className="text-xs text-fog-4">{item.hint}</span>
                  </button>
                </li>
              ))}
              {!filtered.length && <li className="px-3 py-6 text-center text-sm text-fog-4">No matches</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function AppShell() {
  const location = useLocation();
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

  return (
    <div className="min-h-screen bg-ink-950">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(900px_circle_at_85%_-10%,rgba(255,106,61,.07),transparent_60%),radial-gradient(700px_circle_at_0%_110%,rgba(94,230,208,.05),transparent_60%)]" />

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-white/[0.06] bg-ink-950/80 px-4 py-5 backdrop-blur-xl lg:flex">
        <Logo to="/app" className="px-2" />
        <button onClick={() => setPaletteOpen(true)} className="mt-6 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[13px] text-fog-4 hover:border-white/[0.12] hover:text-fog-3">
          <Search className="h-3.5 w-3.5" /> Jump to… <span className="kbd ml-auto">⌘K</span>
        </button>
        <Link to="/app/missions/new" className="btn-primary mt-3 w-full">
          <Plus className="h-4 w-4" /> New mission
        </Link>
        <div className="label mb-2 mt-8 px-3">Workspace</div>
        <NavItems />
        <div className="mt-auto">
          <UserCard />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-ink-950/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Logo to="/app" />
        <div className="flex items-center gap-1">
          <Link to="/app/missions/new" className="btn-quiet" aria-label="New mission">
            <Plus className="h-5 w-5" />
          </Link>
          <button className="btn-quiet" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink-950/70 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 flex w-[82%] max-w-xs flex-col border-l border-white/[0.08] bg-ink-900 p-4 lg:hidden"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo to="/app" />
                <button className="btn-quiet" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <NavItems onNavigate={() => setMobileOpen(false)} />
              <div className="mt-auto">
                <UserCard />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="relative lg:pl-[248px]">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
          className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10"
        >
          <Outlet />
        </motion.div>
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
