import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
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

/** Two showroom photos: continuous automatic cross-fade and a slow cinematic zoom. */
export function HeroPhotoShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualChange, setManualChange] = useState(0);

  // Keep the timer independent of the background video's playback and of
  // OS motion settings. Users can pause the slideshow right on the photo.
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused, manualChange]);

  const showSlide = (index: number) => {
    setActiveIndex((index + slides.length) % slides.length);
    // Allow a full display interval after someone manually chooses an image.
    setManualChange((value) => value + 1);
  };

  return (
    <div className="group/showcase relative aspect-[4/3] w-full min-w-0 overflow-hidden rounded-[2rem] border border-white/15 bg-slate-900 shadow-2xl shadow-cyan-950/30 sm:aspect-[16/10]">
      {slides.map((slide, index) => (
        <img
          key={slide.src}
          src={siteUrl(slide.src)}
          alt={slide.alt}
          aria-hidden={activeIndex !== index}
          loading="eager"
          fetchPriority={index === 0 ? "high" : "low"}
          decoding="async"
          className={`hero-slide absolute inset-0 h-full w-full object-cover ${activeIndex === index ? "is-active" : ""}`}
        />
      ))}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/65 to-transparent" />

      <button
        type="button"
        onClick={() => showSlide(activeIndex - 1)}
        aria-label="Forrige bilde"
        className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white opacity-100 transition hover:bg-slate-950/85 focus-visible:outline-2 focus-visible:outline-cyan-400 sm:opacity-0 sm:group-hover/showcase:opacity-100 sm:focus-visible:opacity-100"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => showSlide(activeIndex + 1)}
        aria-label="Neste bilde"
        className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white opacity-100 transition hover:bg-slate-950/85 focus-visible:outline-2 focus-visible:outline-cyan-400 sm:opacity-0 sm:group-hover/showcase:opacity-100 sm:focus-visible:opacity-100"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-slate-950/65 px-3 py-2 backdrop-blur-sm" aria-label="Velg bilde">
        {slides.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => showSlide(index)}
            aria-label={`Vis bilde ${index + 1} av ${slides.length}`}
            aria-pressed={activeIndex === index}
            className={`h-2.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-cyan-400 ${activeIndex === index ? "w-6 bg-cyan-400" : "w-2.5 bg-white/60 hover:bg-white"}`}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Start automatisk bildefremvisning" : "Pause automatisk bildefremvisning"}
        title={paused ? "Start bildefremvisning" : "Pause bildefremvisning"}
        className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-white backdrop-blur-sm transition hover:bg-slate-950/85 focus-visible:outline-2 focus-visible:outline-cyan-400"
      >
        {paused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4 fill-current" />}
      </button>
    </div>
  );
}
