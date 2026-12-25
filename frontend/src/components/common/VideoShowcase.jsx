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
  caption,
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
    <figure
      ref={wrapRef}
      className={cn("overflow-hidden rounded-2xl border border-white/10 bg-forest-mid shadow-panel", className)}
    >
      <div className={cn("relative bg-forest-deep", aspect)}>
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
          aria-label={title}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (barRef.current && el.duration) {
              barRef.current.style.width = `${(el.currentTime / el.duration) * 100}%`;
            }
          }}
          className="pointer-events-none h-full w-full select-none object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <div ref={barRef} className="h-full w-0 bg-sig-light transition-[width] duration-150" />
        </div>
      </div>
      {(title || caption) && (
        <figcaption className={compact ? "p-3" : "px-5 py-4"}>
          {title && <div className="font-serif text-[18px] leading-snug text-paper-50">{title}</div>}
          {caption && !compact && <p className="mt-1 text-[13px] leading-5 text-paper-200/75">{caption}</p>}
        </figcaption>
      )}
    </figure>
  );
}
