import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS = [
  ["How It Works", "/#hero-3d"],
  ["Thesis", "/#thesis"],
  ["Architecture", "/#architecture"],
  ["Gallery", "/#gallery"],
  ["Collective", "/#collective"],
  ["Governance", "/#governance"],
];

export default function MarketingNav({ transparent = false }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById("hero-3d");
      if (hero) {
        const rect = hero.getBoundingClientRect();
        setScrolled(rect.bottom <= 90);
      } else {
        setScrolled(window.scrollY > 36);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isDarkHero = transparent && !scrolled && !open;
  const cta = user ? { to: "/app", label: "Enter Console" } : { to: "/sign-in", label: "Enter Platform" };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        isDarkHero
          ? "border-b border-white/10 bg-forest-deep/30 backdrop-blur-md"
          : "border-b border-line bg-paper/92 shadow-sm backdrop-blur-xl",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-5 md:h-[72px] md:px-10">
        <div className="flex items-center gap-8">
          <Logo live dark={isDarkHero} />
          <div className="hidden items-center gap-7 lg:flex">
            {LINKS.map(([label, href]) => (
              <a
                key={href}
                href={href}
                className={cn(
                  "text-[13.5px] font-medium transition-colors",
                  isDarkHero ? "text-paper-200/85 hover:text-white" : "text-ink-3 hover:text-ink",
                )}
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/app/community"
            className={cn(
              "rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
              isDarkHero ? "text-paper-100/90 hover:bg-white/10 hover:text-white" : "text-ink-2 hover:bg-paper-200/70 hover:text-ink",
            )}
          >
            Community
          </Link>
          {!user && (
            <Link
              to="/sign-in"
              className={cn(
                "rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
                isDarkHero ? "text-paper-100/90 hover:bg-white/10 hover:text-white" : "text-ink-2 hover:bg-paper-200/70 hover:text-ink",
              )}
            >
              Sign in
            </Link>
          )}
          <Link
            to={cta.to}
            className={cn(
              "btn h-10 px-5 text-[13px]",
              isDarkHero
                ? "bg-paper-50 text-forest hover:bg-sig-tint"
                : "bg-forest text-paper-50 hover:bg-forest-soft",
            )}
          >
            {cta.label} <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          className={cn(
            "grid h-10 w-10 place-items-center rounded-full md:hidden",
            isDarkHero ? "text-paper-50 hover:bg-white/10" : "text-ink hover:bg-paper-200",
          )}
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="border-t border-line bg-paper-50 px-5 pb-6 pt-3 shadow-panel md:hidden"
          >
            <div className="flex flex-col">
              {LINKS.map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className="border-b border-line py-3.5 font-serif text-xl text-ink"
                >
                  {label}
                </a>
              ))}
              <Link
                to="/app/community"
                onClick={() => setOpen(false)}
                className="border-b border-line py-3.5 font-serif text-xl text-ink"
              >
                Community Collective
              </Link>
            </div>
            <div className="mt-5 flex gap-2.5">
              {!user && (
                <Link to="/sign-in" onClick={() => setOpen(false)} className="btn-ghost flex-1">
                  Sign in
                </Link>
              )}
              <Link to={cta.to} onClick={() => setOpen(false)} className="btn-primary flex-1">
                {cta.label} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
