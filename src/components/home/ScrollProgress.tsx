"use client";

import { useEffect, useRef } from "react";

/**
 * Thin gold reading-progress bar pinned to the top of the viewport.
 *
 * Uses a single rAF-throttled passive scroll listener and a GPU-friendly
 * `scaleX` transform (no layout), so it costs essentially nothing. Purely
 * decorative — hidden from assistive tech and never intercepts clicks.
 */
export default function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = bar.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[3px]">
      <div
        ref={bar}
        className="h-full origin-left bg-gradient-to-r from-[#A8794E] via-[#DCCBB5] to-[#A8794E] shadow-[0_0_12px_rgba(168,121,78,0.7)]"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
