import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Clean interactive video showcase player for local HD walkthrough reels.
 * Features live progress bar with click-to-seek, mute toggle, replay, and keyboard-accessible theater mode.
 */
export default function VideoShowcase({
  src,
  poster,
  title,
  eyebrow,
  caption,
  duration,
  className,
  aspect = "aspect-video",
  compact = false,
}) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [theater, setTheater] = useState(false);

  useEffect(() => {
    if (!theater) return;
    const onKey = (e) => {
      if (e.key === "Escape") setTheater(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [theater]);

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

  const toggleMute = (e) => {
    e.stopPropagation();
    const el = ref.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  };

  const replay = (e) => {
    e.stopPropagation();
    const el = ref.current;
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {});
    setPlaying(true);
  };

  const seek = (e) => {
    e.stopPropagation();
    const el = ref.current;
    if (!el || !el.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    el.currentTime = ratio * el.duration;
    setProgress(ratio * 100);
  };

  return (
    <>
      <div
        onClick={toggle}
        className={cn("group relative cursor-pointer overflow-hidden rounded-2xl bg-forest-deep shadow-panel", aspect, className)}
      >
        <video
          ref={ref}
          src={src}
          poster={poster}
          autoPlay
          loop
          muted={muted}
          playsInline
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration) setProgress((el.currentTime / el.duration) * 100);
          }}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/20 to-transparent" />

        {/* Subtle centered play indicator when paused */}
        {!playing && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-forest-deep/25">
            <span className="grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-forest-deep/80 text-paper-50 backdrop-blur-md">
              <Play className="ml-0.5 h-5 w-5" />
            </span>
          </div>
        )}

        <div className={cn("absolute inset-x-0 bottom-0 flex flex-col gap-2", compact ? "p-3" : "p-5")}>
          <div className="flex items-end justify-between gap-3">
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
              {caption && !compact && (
                <p className="mt-1 line-clamp-1 text-[12px] text-paper-200/75">{caption}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {duration && !compact && (
                <span className="rounded-full bg-forest-deep/75 px-2.5 py-1 font-mono text-[10.5px] text-paper-200 backdrop-blur-md">
                  {duration}
                </span>
              )}
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause video" : "Play video"}
                className={cn(
                  "grid place-items-center rounded-full border border-white/20 bg-forest-deep/75 text-paper-50 backdrop-blur-md transition-all hover:border-sig-light hover:bg-forest",
                  compact ? "h-7 w-7" : "h-8 w-8",
                )}
              >
                {playing ? <Pause className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} /> : <Play className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />}
              </button>
              {!compact && (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? "Unmute video" : "Mute video"}
                    className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-forest-deep/75 text-paper-50 backdrop-blur-md transition-all hover:border-sig-light hover:bg-forest"
                  >
                    {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={replay}
                    aria-label="Restart video"
                    className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-forest-deep/75 text-paper-50 backdrop-blur-md transition-all hover:border-sig-light hover:bg-forest"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTheater(true);
                }}
                aria-label="Expand video"
                className={cn(
                  "grid place-items-center rounded-full border border-white/20 bg-forest-deep/75 text-paper-50 backdrop-blur-md transition-all hover:border-sig-light hover:bg-forest",
                  compact ? "h-7 w-7" : "h-8 w-8",
                )}
              >
                <Maximize2 className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
              </button>
            </div>
          </div>

          {/* Interactive timeline scrubber */}
          <div
            onClick={seek}
            role="slider"
            aria-label="Video timeline"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            tabIndex={0}
            className="h-1 w-full cursor-pointer overflow-hidden rounded-full bg-white/20 transition-all hover:h-1.5"
          >
            <div className="h-full rounded-full bg-sig-light transition-all duration-150" style={{ width: `${progress}%` }} />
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
            className="fixed inset-0 z-[60] grid place-items-center bg-forest-deep/92 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-forest-deep shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                  {eyebrow && <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">{eyebrow}</div>}
                  <div className="font-serif text-xl text-paper-50">{title || "Archon Walkthrough"}</div>
                  {caption && <p className="mt-0.5 text-xs text-paper-200/70">{caption}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setTheater(false)}
                  aria-label="Close video theater"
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
