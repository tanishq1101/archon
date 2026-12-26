import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Silent, viewport-aware architectural reel player.
 * - Pauses off-screen via IntersectionObserver to keep scrolling smooth
 * - Drives progress bar directly via DOM ref (zero per-frame React renders)
 * - Respects prefers-reduced-motion and offers a quiet play/pause button
 */
export default function VideoShowcase({ src, poster, title, caption, className, aspect = "aspect-video" }) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const barRef = useRef(null);
  const [pausedByUser, setPausedByUser] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const el = videoRef.current;
    if (!wrap || !el) return undefined;

    let inView = false;
    const syncPlayback = () => {
      if (inView && !pausedByUser) {
        el.muted = true;
        el.play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else {
        el.pause();
        setIsPlaying(false);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
      },
      { threshold: 0.15 },
    );
    io.observe(wrap);
    syncPlayback();

    return () => {
      io.disconnect();
      el.pause();
    };
  }, [pausedByUser]);

  const toggle = () => setPausedByUser((v) => !v);

  return (
    <figure className={cn("overflow-hidden rounded-2xl border border-ink/15 bg-forest-deep shadow-panel", className)} ref={wrapRef}>
      <div className={cn("relative bg-forest-deep", aspect)}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          loop
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-label={title}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (barRef.current && el.duration) {
              barRef.current.style.width = `${(el.currentTime / el.duration) * 100}%`;
            }
          }}
          className="h-full w-full select-none object-cover"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? "Pause product reel" : "Play product reel"}
          className="absolute right-3.5 top-3.5 inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-forest-deep/80 px-3.5 text-[12.5px] font-medium text-paper-50 backdrop-blur transition-colors hover:bg-forest"
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>{isPlaying ? "Pause" : "Play"}</span>
        </button>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <div ref={barRef} className="h-full w-0 bg-sig-light transition-[width] duration-150" />
        </div>
      </div>
      {(title || caption) && (
        <figcaption className="flex flex-col gap-1 border-t border-white/10 bg-forest px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          {title && <span className="font-serif text-[18px] leading-snug text-paper-50">{title}</span>}
          {caption && <span className="text-[13.5px] leading-5 text-paper-300">{caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}
