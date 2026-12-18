import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, Pause, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Institutional cinema player for locally rendered HD showcase reels.
 * Supports smooth autoplay, pause/play, hover polish, and fullscreen theater lightbox.
 */
export default function VideoShowcase({
  src,
  poster,
  title,
  eyebrow,
  duration,
  className,
  aspect = "aspect-video",
  compact = false,
}) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [theater, setTheater] = useState(false);

  const toggle = (e) => {
    e.stopPropagation();
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <>
      <div className={cn("group relative overflow-hidden rounded-2xl bg-forest-deep shadow-panel", aspect, className)}>
        <video
          ref={ref}
          src={src}
          poster={poster}
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/15 to-transparent" />

        <div className={cn("absolute inset-x-0 bottom-0 flex items-end justify-between gap-3", compact ? "p-3" : "p-5")}>
          <div className="min-w-0">
            {eyebrow && (
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-sig-light">
                <span className="h-1.5 w-1.5 rounded-full bg-sig-light" />
                {eyebrow}
              </div>
            )}
            {title && (
              <div className={cn("truncate font-serif text-paper-50", compact ? "text-[14px] leading-snug" : "text-[20px] leading-tight")}>
                {title}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {duration && !compact && (
              <span className="rounded-full bg-forest-deep/70 px-2.5 py-1 font-mono text-[10.5px] text-paper-200 backdrop-blur-md">
                {duration}
              </span>
            )}
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause showcase video" : "Play showcase video"}
              className={cn(
                "grid place-items-center rounded-full border border-white/20 bg-forest-deep/70 text-paper-50 backdrop-blur-md transition-all hover:border-sig-light hover:bg-forest",
                compact ? "h-7 w-7" : "h-9 w-9",
              )}
            >
              {playing ? <Pause className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} /> : <Play className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />}
            </button>
            <button
              type="button"
              onClick={() => setTheater(true)}
              aria-label="Open cinema view"
              className={cn(
                "grid place-items-center rounded-full border border-white/20 bg-forest-deep/70 text-paper-50 backdrop-blur-md transition-all hover:border-sig-light hover:bg-forest",
                compact ? "h-7 w-7" : "h-9 w-9",
              )}
            >
              <Maximize2 className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {theater && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTheater(false)}
            className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/90 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-forest-deep shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                  {eyebrow && <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">{eyebrow}</div>}
                  <div className="font-serif text-xl text-paper-50">{title || "Archon Showcase Film"}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setTheater(false)}
                  aria-label="Close cinema view"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-paper-200 hover:border-sig-light hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <video src={src} poster={poster} controls autoPlay loop className="aspect-video w-full bg-black object-cover" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
