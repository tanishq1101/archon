import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS = [
  ["Product", "/#product"],
  ["How it works", "/#loop"],
  ["Principles", "/#principles"],
  ["FAQ", "/#faq"],
];

export default function MarketingNav() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const cta = user ? { to: "/app", label: "Open console" } : { to: "/sign-in", label: "Start free" };

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 md:px-6">
      <nav
        className={cn(
          "mx-auto flex max-w-6xl items-center justify-between rounded-2xl border px-4 py-2.5 transition-all duration-500",
          scrolled ? "border-white/[0.08] bg-ink-900/70 shadow-panel backdrop-blur-xl" : "border-transparent bg-transparent",
        )}
      >
        <Logo />
        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} className="rounded-lg px-3 py-2 text-[13.5px] text-fog-3 transition-colors hover:text-fog">
              {label}
            </a>
          ))}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {!user && (
            <Link to="/sign-in" className="btn-quiet text-[13.5px]">
              Sign in
            </Link>
          )}
          <Link to={cta.to} className="btn-primary py-2 text-[13.5px]">
            {cta.label} <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <button className="btn-quiet md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="panel mx-auto mt-2 flex max-w-6xl flex-col p-2 md:hidden"
          >
            {LINKS.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-sm text-fog-2 hover:bg-white/5">
                {label}
              </a>
            ))}
            <Link to={cta.to} className="btn-primary m-2">
              {cta.label}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
