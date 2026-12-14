import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, Command, LayoutDashboard, LogOut, Menu, Plus, Rocket, Search, ShieldCheck, X } from "lucide-react";
import { LogoMark } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/app", label: "Command center", icon: LayoutDashboard, end: true },
  { to: "/app/missions", label: "Missions", icon: Rocket },
  { to: "/app/vault", label: "Context vault", icon: BookOpenCheck },
  { to: "/app/review", label: "Review gate", icon: ShieldCheck },
];

function RailLogo() {
  return (
    <Link to="/app" className="flex items-center gap-2" aria-label="Archon console">
      <span className="border border-paper-100/30">
        <LogoMark className="h-6 w-6" live />
      </span>
      <span className="display text-[22px] leading-none text-paper-50">Archon</span>
    </Link>
  );
}

function NavItems({ onNavigate }) {
  return (
    <nav className="border-t border-paper-100/15">
      {NAV.map((item, i) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group flex items-center gap-3 border-b border-paper-100/15 px-4 py-3 text-[13.5px] font-medium transition-colors",
              isActive ? "bg-paper text-ink" : "text-paper-200 hover:bg-paper-100/[0.06] hover:text-paper-50",
            )
          }
        >
          {({ isActive }) => (
            <>
              <span className={cn("font-mono text-[10.5px]", isActive ? "text-sig" : "text-paper-300/60")}>{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1">{item.label}</span>
              <item.icon className={cn("h-4 w-4", isActive ? "text-ink" : "text-paper-300/50 group-hover:text-paper-200")} />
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
    <div className="border-t border-paper-100/15">
      {demo && (
        <div className="hatch flex items-center justify-between bg-caution px-4 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-ink">
          <span className="bg-caution px-1">Demo workspace</span>
          <span className="bg-caution px-1">local</span>
        </div>
      )}
      <div className="flex items-center gap-3 px-4 py-3">
        {user?.avatar ? (
          <img src={user.avatar} alt="" className="h-8 w-8" />
        ) : (
          <span className="grid h-8 w-8 place-items-center bg-paper font-mono text-xs font-semibold text-ink">{initials}</span>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-paper-50">{user?.name}</div>
          <div className="truncate font-mono text-[10.5px] text-paper-300/70">{user?.email}</div>
        </div>
        <button onClick={signOut} className="p-1.5 text-paper-300/70 hover:bg-paper-100/10 hover:text-paper-50" aria-label="Sign out" title="Sign out">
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
        <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 px-4 pt-[14vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="w-full max-w-lg overflow-hidden border border-ink bg-paper-50"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 border-b border-ink px-4">
              <Search className="h-4 w-4 text-ink-3" />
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
                className="h-12 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-4 focus:outline-none"
              />
              <span className="kbd">esc</span>
            </div>
            <ul className="max-h-72 overflow-y-auto">
              {filtered.map((item, i) => (
                <li key={item.to + item.label}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(item)}
                    className={cn("flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left text-sm", i === active ? "bg-ink text-paper-50" : "text-ink")}
                  >
                    <item.icon className={cn("h-4 w-4", i === active ? "text-sig" : "text-ink-3")} />
                    <span className="flex-1 font-medium">{item.label}</span>
                    <span className={cn("font-mono text-[11px]", i === active ? "text-paper-300" : "text-ink-4")}>{item.hint}</span>
                  </button>
                </li>
              ))}
              {!filtered.length && <li className="px-4 py-6 text-sm text-ink-3">No matches</li>}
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

  const section = NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))?.label || "Console";

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] flex-col bg-ink lg:flex">
        <div className="px-4 pb-5 pt-5">
          <RailLogo />
        </div>
        <div className="px-4 pb-5">
          <Link to="/app/missions/new" className="btn w-full justify-between bg-sig text-white hover:bg-sig-deep">
            New mission <Plus className="h-4 w-4" />
          </Link>
          <button onClick={() => setPaletteOpen(true)} className="mt-2 flex w-full items-center gap-2 border border-paper-100/20 px-3 py-2 text-[13px] text-paper-300/80 hover:border-paper-100/40 hover:text-paper-50">
            <Search className="h-3.5 w-3.5" /> Jump to <span className="ml-auto font-mono text-[10.5px] text-paper-300/60">⌘K</span>
          </button>
        </div>
        <NavItems />
        <div className="mt-auto">
          <UserCard />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink bg-ink px-4 py-2.5 lg:hidden">
        <RailLogo />
        <div className="flex items-center gap-1">
          <Link to="/app/missions/new" className="grid h-9 w-9 place-items-center bg-sig text-white" aria-label="New mission">
            <Plus className="h-5 w-5" />
          </Link>
          <button className="grid h-9 w-9 place-items-center text-paper-50" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 flex w-[84%] max-w-xs flex-col bg-ink lg:hidden"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <div className="flex items-center justify-between px-4 py-4">
                <RailLogo />
                <button className="grid h-9 w-9 place-items-center text-paper-50" onClick={() => setMobileOpen(false)} aria-label="Close menu">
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

      <main className="relative lg:pl-[236px]">
        <div className="hidden h-10 items-center justify-between border-b border-line bg-paper-100 px-10 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-3 lg:flex">
          <span>
            Console <span className="px-1.5 text-ink-4">/</span> <span className="text-ink">{section}</span>
          </span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 bg-go" /> Link ok
            </span>
            <Clock />
          </span>
        </div>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 lg:px-10 lg:py-9"
        >
          <Outlet />
        </motion.div>
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
