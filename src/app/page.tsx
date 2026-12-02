import Link from "next/link";
import { ArrowRight, Phone, Shield, CheckCircle, Clock, Headphones } from "lucide-react";
import type { Metadata } from "next";
import HeroAnimated from "@/components/home/HeroAnimated";
import ServiceMarquee from "@/components/home/ServiceMarquee";
import StatsBand from "@/components/home/StatsBand";
import ServiceGrid from "@/components/home/ServiceGrid";
import HowItWorks from "@/components/home/HowItWorks";
import ShowcaseRail from "@/components/home/ShowcaseRail";
import ScrollProgress from "@/components/home/ScrollProgress";
import Reveal from "@/components/anim/Reveal";
import ParticleSilhouette from "@/components/anim/ParticleSilhouette";
import { getCatalogue } from "@/lib/catalogue";
import { categories } from "@/lib/products";

export const metadata: Metadata = {
  title: "Founders & Footsteps — Ghana's All-in-One Service Platform",
  description: "Construction, car rentals, vehicle sales, events, travel, tech repairs, logistics, salon, graphic design, and marketplace. One trusted brand. Accra, Ghana.",
};

// Static page, refreshed at most once a minute, so admin product changes show
// up on the homepage quickly without making every visit hit the database.
export const revalidate = 60;

/** Number of service lines — keep in sync with the tiles in ServiceGrid. */
const SERVICE_LINES = 9;

export default async function HomePage() {
  // Real, admin-aware catalogue: hidden products are excluded, edits applied.
  const catalogue = await getCatalogue();

  return (
    <div className="min-h-screen bg-white">
      <ScrollProgress />

      {/* ══════════════ HERO ══════════════ */}
      <HeroAnimated />

      {/* ══════════════ SERVICE RIBBON ══════════════ */}
      <ServiceMarquee />

      {/* ══════════════ MISSION + REAL NUMBERS ══════════════ */}
      <section className="relative overflow-hidden bg-slate-900 py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(245,185,66,0.10),transparent_60%)]" />
        <div className="relative container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto mb-14 max-w-3xl text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-amber-400">Our mission</p>
            <h2 className="mb-4 text-2xl font-black leading-snug text-white md:text-4xl">
              Nobody should waste time hunting for reliable services.
            </h2>
            <p className="text-base leading-relaxed text-slate-400">
              We built Founders &amp; Footsteps because we experienced the frustration first-hand —
              unreliable contractors, overpriced rentals, disorganised logistics.
              So we built one company that does it all properly.
            </p>
          </Reveal>

          {/* Every figure below is real: counted from the live catalogue or the site itself. */}
          <StatsBand
            stats={[
              { value: SERVICE_LINES, label: "Service lines" },
              { value: catalogue.length, label: "Products in the marketplace" },
              { value: categories.length, label: "Shopping categories" },
              { value: 1, label: "Account for everything" },
            ]}
          />
        </div>
      </section>

      {/* ══════════════ SERVICE TILES ══════════════ */}
      <section className="relative overflow-hidden bg-slate-50 py-24">
        {/* faint dot texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.5] [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,transparent,#000_15%,#000_85%,transparent)]"
        />
        <div className="relative container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-amber-500">What we do</p>
            <h2 className="mb-4 text-3xl font-black tracking-tight text-slate-900 md:text-5xl">
              Every Service Under One Roof
            </h2>
            <p className="text-base leading-relaxed text-slate-500">
              Whether you&apos;re building a house, planning a wedding, shipping goods, or shopping — we have a team for it.
            </p>
          </Reveal>

          <ServiceGrid />
        </div>
      </section>

      {/* ══════════════ HOW IT WORKS ══════════════ */}
      <section className="bg-white py-24">
        <div className="container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto mb-16 max-w-2xl text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-amber-500">Simple by design</p>
            <h2 className="mb-4 text-3xl font-black tracking-tight text-slate-900 md:text-5xl">How it works</h2>
            <p className="text-base leading-relaxed text-slate-500">
              From first click to delivery, one account keeps everything in one place.
            </p>
          </Reveal>
          <div className="mx-auto max-w-5xl">
            <HowItWorks />
          </div>
        </div>
      </section>

      {/* ══════════════ PARTICLE INTERLUDE ══════════════ */}
      <section className="relative overflow-hidden bg-slate-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(245,185,66,0.10),transparent_65%)]" />
        <div className="relative container mx-auto grid items-center gap-10 px-4 py-20 md:grid-cols-2 md:py-28">
          <Reveal variant="fade-up" className="order-2 md:order-1">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-amber-400">Innovation in motion</p>
            <h2 className="mb-5 text-3xl font-black leading-[1.1] tracking-tight text-white md:text-5xl">
              Built for the way<br />
              <span className="text-amber-400">modern Ghana shops.</span>
            </h2>
            <p className="mb-7 max-w-lg text-base leading-relaxed text-slate-400">
              Nine service lines, one account, one checkout. Explore the marketplace,
              track deliveries, and manage everything from a single place.
            </p>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-7 py-3.5 font-black text-slate-900 shadow-lg shadow-amber-400/25 transition-all hover:-translate-y-0.5 hover:bg-amber-300"
            >
              Explore now <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <div className="relative order-1 md:order-2">
            <ParticleSilhouette className="h-[340px] w-full md:h-[440px]" density={1} />
          </div>
        </div>
      </section>

      {/* ══════════════ WHY US ══════════════ */}
      <section className="bg-white py-24">
        <div className="container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-amber-500">Why us</p>
            <h2 className="mb-3 text-3xl font-black tracking-tight text-slate-900 md:text-4xl">Why Clients Choose Us</h2>
            <p className="text-slate-500">We are not the cheapest option — we are the most reliable one.</p>
          </Reveal>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Shield, color: "#1d4ed8", title: "One Point of Contact", body: "One number, one team. No juggling multiple vendors." },
              { icon: CheckCircle, color: "#059669", title: "Work We Stand Behind", body: "Every service carries our name. No cutting corners." },
              { icon: Clock, color: "#b45309", title: "We Respect Your Time", body: "Honest quotes, realistic timelines, proactive communication." },
              { icon: Headphones, color: "#7c3aed", title: "Real Human Support", body: "Call or WhatsApp — you reach someone who knows your project." },
            ].map((f, i) => (
              <Reveal key={f.title} variant="fade-up" delay={i * 0.09} className="h-full">
                <div className="group relative h-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 p-7 transition-all duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-[0_24px_50px_-24px_rgba(15,23,42,0.3)]">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100"
                    style={{ backgroundColor: f.color }}
                  />
                  <div
                    className="mb-5 grid h-12 w-12 place-items-center rounded-2xl transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6"
                    style={{ backgroundColor: `${f.color}18` }}
                  >
                    <f.icon className="h-6 w-6" style={{ color: f.color }} />
                  </div>
                  <h3 className="mb-2 text-base font-bold text-slate-900">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-500">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ CONTACT STRIP ══════════════ */}
      <section className="border-y border-slate-100 bg-slate-50 py-14">
        <div className="container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-7 md:flex-row">
            <div>
              <h3 className="mb-1 text-xl font-black text-slate-900">Ready to get started?</h3>
              <p className="text-sm text-slate-500">Call, WhatsApp, or email — we respond within 2 hours.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="tel:0261404904" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-blue-700">
                <Phone className="h-4 w-4" /> 0261404904
              </a>
              <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:-translate-y-0.5 hover:bg-slate-100">
                WhatsApp
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══════════════ LIVE PRODUCTS (real, admin-aware catalogue) ══════════════ */}
      <ShowcaseRail products={catalogue} categories={categories} />

      {/* ══════════════ FINAL CTA ══════════════ */}
      <section className="relative overflow-hidden bg-slate-900 py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(245,185,66,0.14),transparent_60%)]" />
        <Reveal variant="scale" className="relative container mx-auto max-w-2xl px-4 text-center">
          <div className="mx-auto mb-7 h-1 w-12 rounded bg-amber-400" />
          <h2 className="mb-4 text-3xl font-black leading-snug text-white md:text-5xl">One account. Every service.</h2>
          <p className="mx-auto mb-9 max-w-lg text-base leading-relaxed text-slate-400">
            Create a free account and book, order, or get a quote in minutes.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/auth/signup"
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-8 py-4 text-sm font-black text-slate-900 shadow-lg shadow-amber-400/25 transition-all hover:-translate-y-0.5 hover:bg-amber-300"
            >
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-8 py-4 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-white/10"
            >
              Contact Us
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
