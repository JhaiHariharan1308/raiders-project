"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Elements that get a scroll-reveal animation on public marketing pages.
 * Only content that starts BELOW the fold is hidden-then-revealed, so there is
 * never a flash of hidden content and nothing breaks if JS is slow.
 */
const AUTO_REVEAL_SELECTOR = [
  "[data-reveal]",
  "section h2",
  "section .grid > *",
  "section .space-y-3 > *",
].join(",");

/** Never animate interactive widgets (forms, maps, inputs). */
const SKIP_SELECTOR =
  "form, input, select, textarea, .leaflet-container, [data-no-reveal]";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Elements already considered for a reveal. Kept outside the DOM on purpose:
 * these effects can run before React has hydrated a streamed page segment,
 * so they must never add attributes, classes or inline styles to
 * server-rendered markup (that causes hydration mismatches). Everything here
 * uses the Web Animations API, which changes rendering without touching HTML.
 */
const revealSeen = new WeakSet<Element>();

const REVEAL_KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "translateY(28px) scale(0.985)" },
  { opacity: 1, transform: "none" },
];

function ScrollReveal() {
  const pathname = usePathname();

  React.useEffect(() => {
    if (prefersReducedMotion()) return;
    // Only on public marketing pages (portal dashboards stay snappy).
    if (!document.querySelector("[data-public-nav]")) return;
    if (typeof Element === "undefined" || !("animate" in Element.prototype)) return;

    /** Elements whose reveal is waiting or running (paused animation). */
    const pending = new Map<Element, Animation>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          observer.unobserve(el);
          const anim = pending.get(el);
          if (!anim) continue;
          anim.onfinish = () => pending.delete(el);
          anim.oncancel = () => pending.delete(el);
          anim.play();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    const insideReveal = (el: Element) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (pending.has(p)) return true;
      }
      return false;
    };

    const scan = () => {
      const viewportH = window.innerHeight;
      const nodes = document.querySelectorAll<HTMLElement>(AUTO_REVEAL_SELECTOR);
      nodes.forEach((el) => {
        if (revealSeen.has(el)) return;
        revealSeen.add(el);
        if (el.closest("header, footer, [role='dialog'], [data-no-reveal], .tn-map")) return;
        if (el.matches(SKIP_SELECTOR) || el.querySelector(SKIP_SELECTOR)) return;
        if (insideReveal(el)) return;
        // Leave anything already on screen alone (no flicker).
        if (el.getBoundingClientRect().top < viewportH) return;

        const siblings = el.parentElement
          ? Array.from(el.parentElement.children)
          : [el];
        const idx = Math.max(0, siblings.indexOf(el));
        // Paused at t=0 with backwards fill = hidden until it scrolls into view.
        const anim = el.animate(REVEAL_KEYFRAMES, {
          duration: 800,
          delay: (idx % 4) * 90,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "backwards",
        });
        anim.pause();
        pending.set(el, anim);
        observer.observe(el);
      });
    };

    const raf = requestAnimationFrame(scan);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mutation = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(scan, 120);
    });
    mutation.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      mutation.disconnect();
      observer.disconnect();
      // Make sure nothing stays hidden when the page changes.
      for (const anim of pending.values()) anim.cancel();
      pending.clear();
    };
  }, [pathname]);

  return null;
}

/** Radius of the spotlight glow; must match `.spotlight:hover` in globals.css. */
const SPOTLIGHT_RADIUS = 380;

/**
 * Card spotlight: moves the `.spotlight:hover` glow to the pointer by
 * animating background-position (Web Animations API, no DOM attributes).
 */
function SpotlightTracker() {
  React.useEffect(() => {
    if (typeof Element === "undefined" || !("animate" in Element.prototype)) return;
    let current: HTMLElement | null = null;
    let anim: Animation | null = null;
    let frame = 0;
    let last: { x: number; y: number } | null = null;

    const release = () => {
      anim?.cancel();
      anim = null;
      current = null;
    };

    const apply = () => {
      frame = 0;
      if (!current || !last) return;
      const rect = current.getBoundingClientRect();
      const pos = `${Math.round(last.x - rect.left - SPOTLIGHT_RADIUS)}px ${Math.round(
        last.y - rect.top - SPOTLIGHT_RADIUS
      )}px`;
      const frames: Keyframe[] = [{ backgroundPosition: pos }, { backgroundPosition: pos }];
      if (anim?.effect instanceof KeyframeEffect) {
        anim.effect.setKeyframes(frames);
      } else {
        anim = current.animate(frames, { duration: 1000, fill: "both" });
        anim.pause();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const target = (e.target as HTMLElement | null)?.closest?.(
        ".spotlight"
      ) as HTMLElement | null;
      if (target !== current) {
        release();
        current = target;
      }
      if (!target) return;
      last = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(apply);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      release();
    };
  }, []);
  return null;
}

function ScrollProgressAndTop() {
  const barRef = React.useRef<HTMLDivElement | null>(null);
  const [showTop, setShowTop] = React.useState(false);

  React.useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
      setShowTop(window.scrollY > 600);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]"
      >
        <div
          ref={barRef}
          className="h-full origin-left bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      <button
        type="button"
        aria-label="Back to top"
        title="Back to top"
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          })
        }
        className={cn(
          "fixed bottom-20 left-4 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/90 text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:bg-emerald-600 lg:bottom-6",
          showTop
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0"
        )}
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </>
  );
}

export function MotionEffects() {
  return (
    <>
      <ScrollReveal />
      <SpotlightTracker />
      <ScrollProgressAndTop />
    </>
  );
}
