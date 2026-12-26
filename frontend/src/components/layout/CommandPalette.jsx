import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useFocusTrap } from "@/components/common/Dialog";
import { useModal } from "@/hooks/useModal";
import { fetchCached } from "@/lib/cache";
import { cn } from "@/lib/utils";

const SOURCES = [
  ["/missions", (m) => ({ label: m.title, hint: "Mission", to: `/app/missions/${m.id}` })],
  ["/vault", (d) => ({ label: d.title, hint: "Vault", to: `/app/vault?doc=${d.id}` })],
  ["/community/blueprints", (b) => ({ label: b.title, hint: "Blueprint", to: `/app/blueprints?q=${encodeURIComponent(b.title)}` })],
];

function Palette({ nav, onClose }) {
  const navigate = useNavigate();
  const panel = useRef(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [found, setFound] = useState([]);
  useModal(true, onClose);
  useFocusTrap(true, panel);

  useEffect(() => {
    let alive = true;
    SOURCES.forEach(([path, toItem], i) => {
      fetchCached(path)
        .then((rows) => {
          if (alive) setFound((prev) => Object.assign([...prev], { [i]: (rows || []).map(toItem) }));
        })
        .catch(() => null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const items = useMemo(() => {
    const pages = [
      { label: "New mission", hint: "Create", to: "/app/missions/new" },
      ...nav.map((n) => ({ label: n.label, hint: "Page", to: n.to })),
      { label: "How it works", hint: "Guide", to: "/how-it-works" },
      { label: "Starter blueprints", hint: "Guide", to: "/blueprints" },
      { label: "Security", hint: "Guide", to: "/security" },
      { label: "Privacy", hint: "Page", to: "/privacy" },
      { label: "Terms", hint: "Page", to: "/terms" },
    ];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const records = found.flat().filter(Boolean);
    // With nothing typed, a short list of places to go beats every record there is.
    const all = words.length ? [...pages, ...records] : [...pages.slice(0, -5), ...(found[0] || []).slice(0, 5)];
    return all.filter((i) => words.every((w) => `${i.label} ${i.hint}`.toLowerCase().includes(w))).slice(0, 40);
  }, [nav, found, q]);

  const go = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, items.length - 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
    else if (e.key === "Enter") go(items[active]);
    else return;
    e.preventDefault();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-forest-deep/50 px-4 pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Search" className="w-full max-w-lg overflow-hidden rounded-2xl bg-paper-50 shadow-panel">
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search className="h-4 w-4 text-ink-3" />
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[active] ? `palette-${active}` : undefined}
            aria-label="Search missions, vault records and blueprints"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search missions, vault and blueprints"
            className="h-14 flex-1 bg-transparent text-[16px] text-ink placeholder:text-ink-4 focus:outline-none"
          />
        </div>
        <ul id="palette-list" role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto p-2">
          {items.map((item, i) => (
            <li
              key={`${item.to}-${item.label}`}
              id={`palette-${i}`}
              role="option"
              aria-selected={i === active}
              ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              onMouseMove={() => setActive(i)}
              onClick={() => go(item)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2.5 text-[15px] text-ink",
                i === active && "bg-paper-100",
              )}
            >
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              <span className="shrink-0 text-[13px] text-ink-3">{item.hint}</span>
            </li>
          ))}
        </ul>
        {!items.length && <p className="px-5 pb-6 pt-2 text-[15px] text-ink-2">Nothing matches &ldquo;{q}&rdquo;.</p>}
      </div>
    </div>
  );
}

export default function CommandPalette({ open, nav, onClose }) {
  return open ? <Palette nav={nav} onClose={onClose} /> : null;
}
