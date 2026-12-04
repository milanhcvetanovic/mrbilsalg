import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { siteUrl } from "../utils/siteUrl";

const slides = [
  {
    src: "media/showroom-1.webp",
    alt: "Sportsbil foran MR Bilsalg AS-bilutsalget",
  },
  {
    src: "media/showroom-2.webp",
    alt: "To biler i MR Bilsalg AS sitt utstillingslokale",
  },
];

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const smallScreenQuery = "(max-width: 639px)";

function prefersReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function savesData() {
  return Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
}

/** Decorative video layer: always behind a dark overlay, never required for content. */
export function HeroBackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [allowVideo, setAllowVideo] = useState(() => !prefersReducedMotion() && !savesData());
  const [smallScreen, setSmallScreen] = useState(() => window.matchMedia(smallScreenQuery).matches);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(smallScreenQuery);
    const update = () => setSmallScreen(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const media = window.matchMedia(reducedMotionQuery);
    const update = () => setAllowVideo(!media.matches && !savesData());
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!allowVideo || videoFailed) return;
    const update = () => {
      if (document.hidden) {
        videoRef.current?.pause();
      } else {
        // Muted + playsInline permits autoplay on most mobile browsers.
        void videoRef.current?.play().catch(() => { /* poster remains visible */ });
      }
    };
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [allowVideo, videoFailed]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Poster is visible immediately, and remains if autoplay is blocked. */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${siteUrl("media/hero-poster.webp")}")` }}
      />
      {allowVideo && !videoFailed && (
        <video
          key={smallScreen ? "mobile" : "desktop"}
          ref={videoRef}
          src={siteUrl(smallScreen ? "media/hero-mobile.mp4" : "media/hero-desktop.mp4")}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster={siteUrl("media/hero-poster.webp")}
          tabIndex={-1}
          onCanPlay={() => {
            if (!document.hidden) void videoRef.current?.play().catch(() => { /* show poster if blocked */ });
          }}
          onError={() => setVideoFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-slate-950/75" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-slate-950/15 to-slate-950/80" />
    </div>
  );
}

/** Two uploaded showroom photos: a soft cross-fade with a slow cinematic zoom. */
export function HeroPhotoShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [pageVisible, setPageVisible] = useState(!document.hidden);

  useEffect(() => {
    const media = window.matchMedia(reducedMotionQuery);
    const onMotionChange = () => setReducedMotion(media.matches);
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    media.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      media.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || !pageVisible) return;
    const timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % slides.length), 5200);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, pageVisible]);

  return (
    <div className="w-full min-w-0">
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-[2rem] border border-b-0 border-white/15 bg-slate-900 shadow-2xl shadow-cyan-950/30 sm:aspect-[16/10]">
        {slides.map((slide, index) => (
          <img
            key={slide.src}
            src={siteUrl(slide.src)}
            alt={slide.alt}
            aria-hidden={activeIndex !== index}
            loading="eager"
            fetchPriority={index === 0 ? "high" : "low"}
            decoding="async"
            className={`hero-slide absolute inset-0 h-full w-full object-cover ${index === 0 ? "is-base" : ""} ${activeIndex === index ? "is-active" : ""}`}
          />
        ))}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-slate-950/45 to-transparent" />
      </div>
      <div className="flex items-center justify-between gap-2 rounded-b-[2rem] border border-t-0 border-white/15 bg-slate-950/85 px-3 py-3 text-xs text-slate-300 backdrop-blur-sm sm:gap-3 sm:px-5">
        <span className="whitespace-nowrap text-[11px] font-semibold tracking-wide text-white sm:text-xs">MR BILSALG AS</span>
        <div className="flex items-center gap-1.5" aria-label="Velg bilde">
          {slides.map((slide, index) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Vis bilde ${index + 1} av ${slides.length}`}
              aria-pressed={activeIndex === index}
              className={`h-2.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-cyan-400 ${activeIndex === index ? "w-6 bg-cyan-400" : "w-2.5 bg-white/40 hover:bg-white/70"}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap tabular-nums max-[360px]:text-[10px]" aria-live="off">{String(activeIndex + 1).padStart(2, "0")} / 02</span>
          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setPaused((isPaused) => !isPaused)}
              aria-label={paused ? "Start bildefremvisning" : "Pause bildefremvisning"}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5 fill-current" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
