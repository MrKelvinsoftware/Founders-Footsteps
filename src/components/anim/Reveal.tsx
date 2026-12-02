"use client";

import { useRef, useLayoutEffect, type ReactNode, type ElementType } from "react";
import { gsap, prefersReducedMotion, EASE } from "./motion";

type Variant = "fade-up" | "fade" | "slide-left" | "slide-right" | "scale" | "clip";

type Props = {
  children: ReactNode;
  variant?: Variant;
  /** Travel distance in px for the directional variants. */
  distance?: number;
  delay?: number;
  duration?: number;
  /** ScrollTrigger start position, e.g. "top 85%". */
  start?: string;
  /** Element to render — keeps `<section>`/`<li>` semantics where needed. */
  as?: ElementType;
  className?: string;
  /** Animate once and stay put (default) vs. replay on every re-entry. */
  once?: boolean;
};

/**
 * Scroll-triggered entrance.
 *
 * The element is in the DOM and visible at all times for SEO and for
 * no-JS users; GSAP applies the hidden "from" state inside a layout effect
 * (before paint) and animates it in when scrolled into view.
 *
 * When the visitor has `prefers-reduced-motion: reduce` set, no animation
 * is applied at all — the content simply renders statically.
 */
export default function Reveal({
  children,
  variant = "fade-up",
  distance = 48,
  delay = 0,
  duration = 0.9,
  start = "top 88%",
  as,
  className = "",
  once = true,
}: Props) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Respect the user's motion preference — never animate for them.
    if (prefersReducedMotion()) return;

    const from: gsap.TweenVars = { opacity: 0, duration, delay, ease: EASE.soft };
    switch (variant) {
      case "fade":
        break;
      case "slide-left":
        from.x = distance;
        break;
      case "slide-right":
        from.x = -distance;
        break;
      case "scale":
        from.scale = 0.94;
        from.y = Math.round(distance / 2);
        break;
      case "clip":
        from.clipPath = "inset(100% 0% 0% 0%)";
        from.y = Math.round(distance / 3);
        break;
      case "fade-up":
      default:
        from.y = distance;
    }

    const ctx = gsap.context(() => {
      gsap.from(el, {
        ...from,
        scrollTrigger: { trigger: el, start, once, toggleActions: "play none none none" },
      });
    }, el);

    return () => ctx.revert();
  }, [variant, distance, delay, duration, start, once]);

  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
