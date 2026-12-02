"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/components/anim/motion";
import Reveal from "@/components/anim/Reveal";

export type Stat = { value: number; suffix?: string; label: string };

/**
 * Counts up from 0 once scrolled into view.
 * The final number is what's server-rendered, so no-JS visitors and search
 * engines always see the true value; the count-up is purely a flourish and is
 * skipped entirely under `prefers-reduced-motion`.
 */
function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [n, setN] = useState(to);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    setN(0);
    const state = { v: 0 };
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top 92%",
      once: true,
      onEnter: () => {
        gsap.to(state, {
          v: to,
          duration: 1.8,
          ease: "power2.out",
          onUpdate: () => setN(Math.round(state.v)),
        });
      },
    });
    return () => trigger.kill();
  }, [to]);

  return (
    <span ref={ref}>
      {n.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

/** Row of headline numbers. Every figure is supplied by the caller from real data. */
export default function StatsBand({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-10">
      {stats.map((s, i) => (
        <Reveal
          key={s.label}
          variant="fade-up"
          delay={i * 0.09}
          className={i > 0 ? "lg:border-l lg:border-white/10" : ""}
        >
          <div className="px-4 text-center">
            <p className="font-display text-4xl md:text-6xl font-black tabular-nums tracking-tight text-white">
              <span className="bg-gradient-to-b from-white to-amber-200 bg-clip-text text-transparent">
                <CountUp to={s.value} suffix={s.suffix} />
              </span>
            </p>
            <p className="mt-2 text-xs md:text-sm uppercase tracking-[0.18em] text-slate-400">
              {s.label}
            </p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
