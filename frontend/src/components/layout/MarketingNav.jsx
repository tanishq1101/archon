import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS = [
  ["How it works", "/#top"],
  ["Sample plans", "/#samples"],
  ["Questions", "/#questions"],
];

export default function MarketingNav() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const cta = user ? ["/app", "Open console"] : ["/sign-in", "Sign in"];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-colors duration-200",
        scrolled || open ? "border-b border-line bg-paper-50/95 backdrop-blur" : "border-b border-transparent",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-5 md:h-[72px] md:px-10" aria-label="Main">
        <div className="flex items-center gap-10">
          <Logo />
          <div className="hidden items-center gap-7 md:flex">
            {LINKS.map(([label, href]) => (
              <Link key={href} to={href} className="text-[14.5px] font-medium text-ink-2 hover:text-ink">
                {label}
              </Link>
            ))}
          </div>
        </div>
        <Link to={cta[0]} className="btn-primary hidden md:inline-flex">
          {cta[1]}
        </Link>
        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-ink/5 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-line bg-paper-50 px-5 pb-6 pt-2 shadow-panel md:hidden">
          {LINKS.map(([label, href]) => (
            <Link key={href} to={href} onClick={() => setOpen(false)} className="block border-b border-line py-3.5 text-[17px] font-medium text-ink">
              {label}
            </Link>
          ))}
          <Link to={cta[0]} onClick={() => setOpen(false)} className="btn-primary mt-5 h-11 w-full">
            {cta[1]}
          </Link>
        </div>
      )}
    </header>
  );
}
