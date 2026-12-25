import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useModal } from "@/hooks/useModal";
import { cn } from "@/lib/utils";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])';

/** Keeps Tab inside the panel, and moves focus into it on open. */
export function useFocusTrap(open, ref) {
  useEffect(() => {
    if (!open) return undefined;
    const panel = ref.current;
    if (!panel) return undefined;
    if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== "Tab") return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener("keydown", onKey);
    return () => panel.removeEventListener("keydown", onKey);
  }, [open, ref]);
}

/** Centred modal, or a panel on the right with side="right". */
export default function Dialog({ open, onClose, title, description, children, footer, size = "max-w-xl", side }) {
  const panel = useRef(null);
  useModal(open, onClose);
  useFocusTrap(open, panel);
  const right = side === "right";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={cn("fixed inset-0 z-50 flex bg-forest-deep/50", right ? "justify-end" : "items-center justify-center p-4")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            initial={right ? { x: 40 } : { y: 10 }}
            animate={{ x: 0, y: 0 }}
            exit={right ? { x: 40 } : { y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "flex w-full flex-col bg-paper-50 shadow-panel focus:outline-none",
              right ? "h-full" : "max-h-[90vh] rounded-2xl",
              size,
            )}
          >
            <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6 sm:px-7">
              <div className="min-w-0">
                <h2 className="title text-[26px] text-ink">{title}</h2>
                {description && <p className="mt-1.5 text-[14.5px] leading-6 text-ink-2">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-paper-100 hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line px-6 py-4 sm:px-7">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
