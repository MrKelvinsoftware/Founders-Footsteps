"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register once, on the client. ScrollTrigger must never run during SSR or
// Next.js would try to read `window` at module-evaluation time.
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };

/** True when the visitor asked for reduced motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Shared easing curves. Deliberately smooth and editorial — no bounce,
 * no elastic, nothing that pulls attention away from shopping.
 */
export const EASE = {
  soft: "power3.out",
  drift: "power2.out",
  crisp: "power2.inOut",
} as const;
