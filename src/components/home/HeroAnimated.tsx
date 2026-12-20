"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { ShoppingBag, CheckCircle } from "lucide-react";
import { gsap, prefersReducedMotion, EASE } from "@/components/anim/motion";


const TRUST = [
  "A growing Ghanaian business group",
  "Marketplace is now open",
  "More businesses launching over time",
];

/**
 * Animated homepage hero.
 *
 *  • Staggered entrance timeline — badge, headline, copy, CTAs, trust row.
 *  • Scroll-linked parallax on the background image plus a gentle fade/scale
 *    of the content, so the hero dissolves into the next section instead of
 *    cutting to it (the "cinematic" transition from the brief).
 *  • Fully static when the visitor prefers reduced motion.
 */
export default function HeroAnimated({ title, subtitle, heroImage }: { title?: string; subtitle?: string; heroImage?: string }) {
  const root = useRef<HTMLElement>(null);
  const bg = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // ── Entrance ──────────────────────────────────────────────────────
      const tl = gsap.timeline({ defaults: { ease: EASE.soft } });
      tl.from("[data-hero='badge']", { y: 24, opacity: 0, duration: 0.7 })
        .from(
          "[data-hero='line']",
          { y: 54, opacity: 0, duration: 1, stagger: 0.12 },
          "-=0.35",
        )
        .from("[data-hero='copy']", { y: 30, opacity: 0, duration: 0.85 }, "-=0.55")
        .from(
          "[data-hero='cta']",
          { y: 26, opacity: 0, duration: 0.7, stagger: 0.1, clearProps: "transform,opacity" },
          "-=0.5",
        )
        .from(
          "[data-hero='trust'] > *",
          { y: 18, opacity: 0, duration: 0.6, stagger: 0.07 },
          "-=0.4",
        );

      // ── Scroll parallax + dissolve ────────────────────────────────────
      // Background drifts slower than the page for depth.
      gsap.to(bg.current, {
        yPercent: 22,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
      });

      // Content eases out as you leave — the hand-off to the next section.
      gsap.to("[data-hero='content']", {
        y: -70,
        opacity: 0.25,
        scale: 0.97,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
      });

      // Headline gets a very subtle scale-up as it enters the viewport.
      gsap.fromTo(
        "[data-hero='line']",
        { letterSpacing: "0.04em" },
        {
          letterSpacing: "-0.02em",
          ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: "40% top", scrub: true },
        },
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      className="relative min-h-[720px] md:min-h-[820px] flex items-center overflow-hidden bg-[#3B241A]"
    >
      {/* Parallax backdrop */}
      <div
        ref={bg}
        className="absolute inset-0 -bottom-[15%] bg-cover bg-center bg-no-repeat will-change-transform"
        style={{ backgroundImage: `url('${heroImage || "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1920&q=80"}')` }}
      />
      {/* Layered overlays for depth */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#3B241A]/85 via-[#3B241A]/55 to-[#3B241A]/95" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(168,121,78,0.26),transparent_58%)]" />
      <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-[#A8794E] to-transparent" />

      {/* Drifting light orbs + faint grid, for depth (decorative; CSS-only) */}
      <div aria-hidden="true" className="ff-orb ff-orb-a" />
      <div aria-hidden="true" className="ff-orb ff-orb-b" />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.9)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.9)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,#000,transparent_72%)]"
      />

      <div data-hero="content" className="relative z-10 container mx-auto px-4 pt-28 pb-24 will-change-transform">
        <div className="max-w-3xl mx-auto text-center">
          <div
            data-hero="badge"
            className="inline-flex items-center gap-2 bg-[#F5EBDD]/10 backdrop-blur-sm border border-[#DCCBB5]/40 rounded-full px-5 py-2 text-[#F5EBDD]/90 text-sm mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-[#F5EBDD] animate-pulse" />
            A group of businesses. One growing vision.
          </div>

          <h1 className="text-5xl md:text-7xl font-black text-[#F5EBDD] mb-6 leading-[1.05] tracking-tight">
            {(title || "A group of businesses.\nOne growing vision.").split("\n").map((line, index) => (
              <span key={index} data-hero="line" className={`block ${index > 0 ? "ff-shine" : ""}`}>{line}</span>
            ))}
          </h1>

          <p data-hero="copy" className="text-lg md:text-xl text-[#F5EBDD]/75 mb-10 max-w-2xl mx-auto leading-relaxed">
            {subtitle || "Founders & Footsteps Group brings businesses together under one parent brand. Explore our Marketplace today, with Victory Events and more businesses joining the Group over time."}
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-12">
            <Link
              data-hero="cta"
              href="/marketplace"
              className="group inline-flex items-center gap-2.5 bg-[#F5EBDD] hover:bg-[#DCCBB5] text-[#3B241A] font-black px-8 py-4 rounded-full transition-all duration-300 shadow-lg shadow-[#3B241A]/30 hover:shadow-[#3B241A]/40 hover:-translate-y-0.5 text-base"
            >
              <ShoppingBag className="w-5 h-5" /> Shop Marketplace
            </Link>
            <div data-hero="cta">
              <Link
                data-hero="cta"
                href="/about"
                className="inline-flex items-center gap-2.5 border border-[#F5EBDD]/50 bg-white/10 px-8 py-4 text-base font-black text-[#F5EBDD] shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20"
              >
                Discover the Group
              </Link>
            </div>
          </div>

          <div data-hero="trust" className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-[#F5EBDD]/60">
            {TRUST.map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-[#DCCBB5]/80" /> {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll cue */}
      <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 text-[#F5EBDD]/45">
        <span className="text-[10px] uppercase tracking-[0.3em]">Scroll</span>
        <span className="w-px h-9 bg-gradient-to-b from-[#DCCBB5]/80 to-transparent" />
      </div>
    </section>
  );
}
