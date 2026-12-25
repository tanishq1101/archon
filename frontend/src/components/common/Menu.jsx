import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/** Button that opens a short list of actions. items: [{ label, onSelect, icon?, danger?, disabled?, hint? }] */
export default function Menu({ label = "More", items }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    list.current?.querySelector("button:not([disabled])")?.focus();
    const onDown = (e) => !root.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === "Escape") {
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    if (e.key === "Tab") {
      setOpen(false);
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const buttons = [...list.current.querySelectorAll("button:not([disabled])")];
    const at = buttons.indexOf(document.activeElement);
    buttons[(at + step + buttons.length) % buttons.length]?.focus();
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        type="button"
        className="btn-ghost"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <MoreHorizontal className="h-4 w-4" /> {label}
      </button>
      {open && (
        <div
          ref={list}
          role="menu"
          aria-label={label}
          className="absolute left-0 top-full z-30 mt-2 w-60 rounded-xl border border-line-strong bg-paper-50 p-1.5 shadow-panel sm:left-auto sm:right-0"
        >
          {items.map(({ label: text, onSelect, icon: Icon, danger, disabled, hint }) => (
            <button
              key={text}
              type="button"
              role="menuitem"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
                onSelect();
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[14.5px] hover:bg-paper-100 focus:bg-paper-100 focus:outline-none disabled:opacity-45",
                danger ? "text-stop" : "text-ink",
              )}
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" />}
              <span>
                {text}
                {disabled && hint && <span className="block text-[12.5px] text-ink-3">{hint}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
