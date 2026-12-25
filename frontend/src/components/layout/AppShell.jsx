import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, Home, Layers, LogOut, Menu, MessagesSquare, Plus, Rocket, Search, ShieldCheck, Users, X } from "lucide-react";
import { useFocusTrap } from "@/components/common/Dialog";
import Logo from "@/components/common/Logo";
import { ViewLoader } from "@/components/common/Loaders";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import CommandPalette from "@/components/layout/CommandPalette";
import { useAuth } from "@/context/AuthContext";
import { useHealth } from "@/hooks/useHealth";
import { useModal } from "@/hooks/useModal";
import { prefetch } from "@/lib/cache";
import { cn } from "@/lib/utils";

const WORK = [
  { to: "/app", label: "Home", icon: Home, end: true, data: "/stats" },
  { to: "/app/missions", label: "Missions", icon: Rocket, data: "/missions" },
  { to: "/app/vault", label: "Vault", icon: BookOpenCheck, data: "/vault" },
  { to: "/app/review", label: "Review", icon: ShieldCheck, data: "/missions" },
];
const SHARED = [
  { to: "/app/blueprints", label: "Blueprints", icon: Layers, data: "/community/blueprints" },
  { to: "/app/community", label: "Community", icon: MessagesSquare, data: "/community/posts" },
  { to: "/app/guilds", label: "Groups", icon: Users, data: "/community/guilds" },
];
const ALL_NAV = [...WORK, ...SHARED];

function NavGroup({ items }) {
  return items.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      onPointerEnter={() => prefetch(item.data)}
      onFocus={() => prefetch(item.data)}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors",
          isActive ? "bg-white/[0.12] text-white" : "text-paper-200/80 hover:bg-white/[0.06] hover:text-white",
        )
      }
    >
      <item.icon className="h-[18px] w-[18px] shrink-0" />
      {item.label}
    </NavLink>
  ));
}

function Navigation() {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Console">
      <NavGroup items={WORK} />
      <div className="!my-4 border-t border-white/10" />
      <NavGroup items={SHARED} />
    </nav>
  );
}

const HEALTH = {
  offline: "Can't reach the server. Trying again.",
  degraded: "The server has a problem. Some saves may fail.",
};

function Account() {
  const { user, demo, signOut } = useAuth();
  const initials = (user?.name || "?").split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <div className="flex items-center gap-3 border-t border-white/10 px-5 py-4">
      {user?.avatar ? (
        <img src={user.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
      ) : (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-semibold text-white">{initials}</span>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-medium text-white">{user?.name}</div>
        <div className="truncate text-[12.5px] text-paper-300/75">{user?.email}</div>
      </div>
      <button
        type="button"
        onClick={signOut}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-paper-300 hover:bg-white/10 hover:text-white"
        aria-label={demo ? "Leave the console" : "Sign out"}
        title={demo ? "Leave the console" : "Sign out"}
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function Drawer({ onClose }) {
  const panel = useRef(null);
  useModal(true, onClose);
  useFocusTrap(true, panel);
  return (
    <motion.div
      className="fixed inset-0 z-40 flex justify-end bg-forest-deep/60 lg:hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
        className="flex h-full w-[84%] max-w-xs flex-col bg-forest focus:outline-none"
        initial={{ x: 60 }}
        animate={{ x: 0 }}
        exit={{ x: 60 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex justify-end px-4 py-3">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/10" onClick={onClose} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <Navigation />
        <Account />
      </motion.div>
    </motion.div>
  );
}

export default function AppShell() {
  const { pathname } = useLocation();
  const problem = HEALTH[useHealth().status];
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] flex-col bg-forest lg:flex">
        <div className="px-5 pb-6 pt-6">
          <Logo dark />
        </div>
        <div className="space-y-2 px-3 pb-5">
          <Link to="/app/missions/new" className="btn h-11 w-full bg-white text-[14.5px] font-semibold text-ink hover:bg-paper-100">
            <Plus className="h-4 w-4" /> New mission
          </Link>
          <button
            type="button"
            onClick={() => setPalette(true)}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-paper-200/80 hover:bg-white/[0.06] hover:text-white"
          >
            <Search className="h-[18px] w-[18px]" /> Search
            <kbd className="ml-auto font-sans text-[12.5px] text-paper-300/70">{/Mac|iP/.test(navigator.platform) ? "⌘K" : "Ctrl K"}</kbd>
          </button>
        </div>
        <Navigation />
        <Account />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-forest px-4 lg:hidden">
        <Logo dark />
        <div className="flex items-center gap-1 text-white">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" onClick={() => setPalette(true)} aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
          <Link to="/app/missions/new" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label="New mission">
            <Plus className="h-5 w-5" />
          </Link>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" onClick={() => setMenu(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="lg:pl-[236px]">
        {problem && (
          <div className="bg-caution-tint px-4 py-2.5 text-center text-[14px] text-ink" role="status">
            {problem}
          </div>
        )}
        <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6 lg:px-10 lg:py-11">
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<ViewLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>

      <AnimatePresence>{menu && <Drawer onClose={() => setMenu(false)} />}</AnimatePresence>
      <CommandPalette open={palette} nav={ALL_NAV} onClose={() => setPalette(false)} />
    </div>
  );
}
