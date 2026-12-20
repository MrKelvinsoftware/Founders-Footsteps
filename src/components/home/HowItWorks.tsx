"use client";

import { useLayoutEffect, useRef } from "react";
import { Search, CreditCard, PackageCheck } from "lucide-react";
import { gsap, prefersReducedMotion } from "@/components/anim/motion";
import Reveal from "@/components/anim/Reveal";

const STEPS = [
  {
    icon: Search,
    title: "Pick what you need",
    body: "Browse the marketplace or choose from our nine service lines — construction to catering, travel to tech repairs.",
  },
  {
    icon: CreditCard,
    title: "Order, book or request a quote",
    body: "One account, one checkout. Pay securely with Paystack, or send a quote request for larger projects.",
  },
  {
    icon: PackageCheck,
    title: "We deliver, you stay informed",
    body: "Follow orders and shipments from your account, with updates landing in your inbox.",
  },
];

/**
 * Three-step process with a connecting line that "draws" itself as the section
 * scrolls through the viewport (scrubbed to scroll position, so it reverses
 * when scrolling back up). Static under `prefers-reduced-motion`.
 */
export default function HowItWorks() {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    const ln = line.current;
    if (!el || !ln || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ln,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 70%", end: "bottom 55%", scrub: 0.6 },
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative grid gap-6 md:grid-cols-3 md:gap-8">
      {/* Connector — sits behind the step badges, desktop only */}
      <div className="pointer-events-none absolute left-[16.6%] right-[16.6%] top-[34px] hidden md:block" aria-hidden="true">
        <div className="h-px w-full bg-[#DCCBB5]" />
        <div
          ref={line}
          className="absolute inset-0 h-px origin-left bg-gradient-to-r from-[#A8794E] via-[#DCCBB5] to-[#A8794E]"
        />
      </div>

      {STEPS.map((s, i) => (
        <Reveal key={s.title} variant="fade-up" delay={i * 0.12} className="relative">
          <div className="group relative h-full rounded-3xl border border-[#DCCBB5] bg-white p-7 pt-10 text-center shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_50px_-24px_rgba(59,36,26,0.35)]">
            {/* Badge */}
            <span className="absolute -top-0 left-1/2 grid h-[68px] w-[68px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#3B241A] text-white ring-[6px] ring-[#F5EBDD] shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:rotate-[8deg]">
              <s.icon className="h-7 w-7 text-[#DCCBB5]" strokeWidth={2} />
            </span>
            <span className="font-display text-xs font-black tracking-[0.3em] text-[#A8794E]">
              STEP {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-2 text-lg font-bold tracking-tight text-[#3B241A]">{s.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-[#3B241A]/70">{s.body}</p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
