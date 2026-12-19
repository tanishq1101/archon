import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * High-performance silent autoplay loop video showcase.
 * - Zero React state updates during playback (progress bar driven via DOM ref & requestAnimationFrame/timeupdate)
 * - IntersectionObserver pauses off-screen video decoding to eliminate scroll lag
 * - Strictly silent (muted, no audio stream) and continuous (no pause controls when ambient/seamless)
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
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const barRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const el = videoRef.current;
    if (!wrap || !el) return;

    let inView = false;
    const ensurePlay = () => {
      if (inView && el.paused) {
        el.muted = true;
        el.play().catch(() => {});
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          ensurePlay();
        } else if (!el.paused) {
          el.pause();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(wrap);
    el.addEventListener("pause", ensurePlay);

    return () => {
      io.disconnect();
      el.removeEventListener("pause", ensurePlay);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-white/10 bg-forest-deep shadow-panel",
        aspect,
        className,
      )}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (barRef.current && el.duration) {
            barRef.current.style.width = `${(el.currentTime / el.duration) * 100}%`;
          }
        }}
        className="pointer-events-none h-full w-full select-none object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/15 to-transparent" />

      <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2", compact ? "p-3" : "p-5")}>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && (
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-sig-light">
                <span className="h-1.5 w-1.5 rounded-full bg-go-light" />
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
          {duration && !compact && (
            <span className="shrink-0 rounded-full border border-white/15 bg-forest-deep/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-paper-200">
              Auto · {duration}
            </span>
          )}
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
          <div ref={barRef} className="h-full w-0 rounded-full bg-sig-light transition-[width] duration-150" />
        </div>
      </div>
    </div>
  );
}
