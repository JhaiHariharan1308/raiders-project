"use client";

import * as React from "react";
import {
  BadgeCheck,
  CarFront,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  ShieldCheck,
  Star,
} from "lucide-react";

const HERO_SLIDES = [
  {
    src: "/images/legacy/18-1.webp",
    alt: "Aerial view of an acting driver navigating a serene highway",
    caption: "Outstation & Highway Chauffeurs",
  },
  {
    src: "/images/legacy/20-1.webp",
    alt: "Professional acting driver hands on the steering wheel",
    caption: "Manual & Automatic Specialists",
  },
  {
    src: "/images/legacy/9.webp",
    alt: "White-gloved uniformed chauffeur opening a customer car door",
    caption: "Executive & Luxury Car Care",
  },
  {
    src: "/images/legacy/10-1.webp",
    alt: "Smiling verified acting driver seated inside a client vehicle",
    caption: "100% Police & Licence Verified",
  },
  {
    src: "/images/legacy/23.webp",
    alt: "Smooth sunset drive in a customer-owned car",
    caption: "24/7 Punctual Airport & City Drops",
  },
];

export function HeroVisual() {
  const [slideIdx, setSlideIdx] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const touchStartX = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused, slideIdx]);

  const goPrev = () =>
    setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);

  const currentSlide = HERO_SLIDES[slideIdx];

  return (
    <div
      className="animate-fade-up relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 p-5 text-white shadow-xl shadow-emerald-950/40 ring-1 ring-white/5 transition-shadow duration-500 hover:shadow-2xl hover:shadow-emerald-900/40 sm:p-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        aria-hidden="true"
        className="animate-blob pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl"
      />
      <div className="relative space-y-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            <BadgeCheck className="h-3.5 w-3.5" />
            Assigned Acting Driver
          </span>
          <span className="rounded-md bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-300 ring-1 ring-slate-800">
            100 km Offline Zone • Phone GPS
          </span>
        </div>

        {/* Legacy Website Photo Carousel */}
        <div
          className="group relative h-60 touch-pan-y overflow-hidden rounded-xl border border-slate-800 bg-slate-900 sm:h-68"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) < 40) return;
            if (dx < 0) goNext();
            else goPrev();
          }}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                idx === slideIdx ? "animate-slow-zoom opacity-100" : "opacity-0"
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

          {/* Auto-advance timer */}
          <div className="absolute inset-x-0 top-0 h-0.5 bg-white/10">
            <div
              key={`${slideIdx}-${paused}`}
              className="h-full origin-left bg-gradient-to-r from-emerald-400 to-amber-300"
              style={{
                animation: paused ? "none" : "progressFill 4.5s linear both",
                transform: paused ? "scaleX(0)" : undefined,
              }}
            />
          </div>

          <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-3">
            <div>
              <span
                key={currentSlide.caption}
                className="animate-slide-down inline-block rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-xs"
              >
                {currentSlide.caption}
              </span>
              <p className="mt-1 text-xs text-slate-200">
                Slide {slideIdx + 1} of {HERO_SLIDES.length} • Real Chauffeur Gallery
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous hero photo"
                onClick={goPrev}

                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/80 text-white ring-1 ring-white/20 transition-all duration-200 hover:scale-110 hover:bg-emerald-600 active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next hero photo"
                onClick={goNext}

                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/80 text-white ring-1 ring-white/20 transition-all duration-200 hover:scale-110 hover:bg-emerald-600 active:scale-95"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Slide indicator dots */}
        <div className="flex justify-center gap-1.5">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.src}
              type="button"
              aria-label={`Show slide ${idx + 1}`}
              onClick={() => setSlideIdx(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === slideIdx ? "w-6 bg-emerald-400" : "w-2 bg-slate-700 hover:w-3 hover:bg-slate-500"
              }`}
            />
          ))}
        </div>

        {/* Live Dispatch Telemetry Strip */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <CarFront className="h-3.5 w-3.5 text-emerald-400" />
              Customer Vehicle
            </div>
            <p className="mt-1 text-sm font-semibold text-white">
              Sedan • Automatic
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Star className="h-3.5 w-3.5 text-amber-400" />
              Rajesh Kumar
            </div>
            <p className="mt-1 text-sm font-semibold text-white">
              4.92★ • 9 Yrs Exp
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
              Handover OTP
            </div>
            <p className="mt-1 font-mono text-sm font-bold text-emerald-400">
              Verified • 4829
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Police &amp; Licence Verified
          </span>
          <span>Driver Phone GPS • Live to Drop</span>
        </div>
      </div>
    </div>
  );
}
