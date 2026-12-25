import { useEffect, useRef } from "react";

// Open dialogs, innermost last. Escape only closes the top one, so a confirm
// opened over a settings modal does not take the modal down with it.
const stack = [];
let lockCount = 0;
let savedOverflow = "";
let savedPadding = "";

function lockScroll() {
  if (lockCount++ > 0) return;
  const body = document.body;
  const gap = window.innerWidth - document.documentElement.clientWidth;
  savedOverflow = body.style.overflow;
  savedPadding = body.style.paddingRight;
  body.style.overflow = "hidden";
  // Keep layout from jumping when the scrollbar disappears.
  if (gap > 0) body.style.paddingRight = `${gap}px`;
}

function unlockScroll() {
  if (--lockCount > 0) return;
  lockCount = 0;
  document.body.style.overflow = savedOverflow;
  document.body.style.paddingRight = savedPadding;
}

/**
 * Shared dialog behaviour: Escape to close (topmost dialog only), background
 * scroll lock, and focus returned to whatever was focused before opening.
 */
export function useModal(open, onClose) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const token = {};
    stack.push(token);
    lockScroll();
    const previouslyFocused = document.activeElement;

    const onKey = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && stack[stack.length - 1] === token) {
        e.stopPropagation();
        closeRef.current?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      const i = stack.indexOf(token);
      if (i >= 0) stack.splice(i, 1);
      unlockScroll();
      if (previouslyFocused instanceof HTMLElement && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open]);
}
