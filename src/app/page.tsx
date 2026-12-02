import Link from "next/link";
import {
  ArrowRight, CheckCircle, Home, Car, Utensils, Plane,
  Scissors, Truck, Wrench, ShoppingBag, Palette,
  Phone, Shield, Clock, Headphones,
} from "lucide-react";
import type { Metadata } from "next";
import HeroAnimated from "@/components/home/HeroAnimated";
import ServiceGrid from "@/components/home/ServiceGrid";
import Reveal from "@/components/anim/Reveal";
import ParticleSilhouette from "@/components/anim/ParticleSilhouette";
import ShowcaseRail from "@/components/home/ShowcaseRail";

export const metadata: Metadata = {
  title: "Founders & Footsteps — Ghana's All-in-One Service Platform",
  description: "Construction, car rentals, vehicle sales, events, travel, tech repairs, logistics, salon, graphic design, and marketplace. One trusted brand. Accra, Ghana.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">

      {/* ══════════════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════════════ */}
      <HeroAnimated />


      {/* ══════════════════════════════════════════════════════
          MISSION STRIP
      ══════════════════════════════════════════════════════ */}
      <section className="py-16 bg-slate-900">
        <div className="container mx-auto px-4 max-w-3xl text-center">
          <p className="text-amber-400 font-semibold text-xs uppercase tracking-[0.3em] mb-4">Our mission</p>
          <h2 className="text-2xl md:text-3xl font-black text-white mb-4 leading-snug">
            Nobody should waste time hunting for reliable services.
          </h2>
          <p className="text-slate-400 text-base leading-relaxed">
            We built Founders &amp; Footsteps because we experienced the frustration first-hand —
            unreliable contractors, overpriced rentals, disorganised logistics.
            So we built one company that does it all properly.
          </p>
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════
          SERVICE LINES
      ══════════════════════════════════════════════════════ */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14">
            <p className="text-amber-500 font-semibold text-xs uppercase tracking-[0.3em] mb-3">What we do</p>
            <h2 className="text-3xl md:text-5xl font-black text-slate-900 mb-4">Every Service Under One Roof</h2>
            <p className="text-slate-500 max-w-2xl mx-auto text-base leading-relaxed">
              Whether you&apos;re building a house, planning a wedding, shipping goods, or shopping — we have a team for it.
            </p>
          </div>

          <ServiceGrid />
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════
          PARTICLE SILHOUETTE — futuristic brand interlude
      ══════════════════════════════════════════════════════ */}
      <section className="relative bg-slate-950 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(245,185,66,0.10),transparent_65%)]" />
        <div className="relative container mx-auto px-4 py-20 md:py-28 grid md:grid-cols-2 gap-10 items-center">
          <Reveal variant="fade-up" className="order-2 md:order-1">
            <p className="text-amber-400 font-semibold text-xs uppercase tracking-[0.3em] mb-4">
              Innovation in motion
            </p>
            <h2 className="text-3xl md:text-5xl font-black text-white leading-[1.1] tracking-tight mb-5">
              Built for the way<br />
              <span className="text-amber-400">modern Ghana shops.</span>
            </h2>
            <p className="text-slate-400 text-base leading-relaxed mb-7 max-w-lg">
              Nine service lines, one account, one checkout. Explore the marketplace,
              track deliveries, and manage everything from a single place.
            </p>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-black px-7 py-3.5 rounded-full transition-all hover:-translate-y-0.5 shadow-lg shadow-amber-400/25"
            >
              Explore now <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>

          <div className="order-1 md:order-2 relative">
            <ParticleSilhouette className="w-full h-[340px] md:h-[440px]" density={1} />
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════
          WHY US
      ══════════════════════════════════════════════════════ */}
      <section className="py-20 bg-white border-y border-slate-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-slate-900 mb-3">Why Clients Choose Us</h2>
            <p className="text-slate-500">We are not the cheapest option — we are the most reliable one.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Shield,     color: "#1d4ed8", title: "One Point of Contact",  body: "One number, one team. No juggling multiple vendors." },
              { icon: CheckCircle, color: "#059669", title: "Work We Stand Behind",  body: "Every service carries our name. No cutting corners." },
              { icon: Clock,      color: "#b45309", title: "We Respect Your Time",   body: "Honest quotes, realistic timelines, proactive communication." },
              { icon: Headphones, color: "#7c3aed", title: "Real Human Support",     body: "Call or WhatsApp — you reach someone who knows your project." },
            ].map((f) => (
              <div key={f.title} className="bg-slate-50 rounded-2xl border border-slate-100 p-6 hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5" style={{ backgroundColor: `${f.color}15` }}>
                  <f.icon className="w-5 h-5" style={{ color: f.color }} />
                </div>
                <h3 className="font-bold text-slate-900 mb-2 text-sm">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════
          CONTACT STRIP
      ══════════════════════════════════════════════════════ */}
      <section className="py-14 bg-white border-b border-slate-100">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-7 max-w-4xl mx-auto">
            <div>
              <h3 className="text-xl font-black text-slate-900 mb-1">Ready to get started?</h3>
              <p className="text-slate-500 text-sm">Call, WhatsApp, or email — we respond within 2 hours.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="tel:0261404904" className="inline-flex items-center gap-2 bg-slate-900 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-full transition-colors text-sm">
                <Phone className="w-4 h-4" /> 0261404904
              </a>
              <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold px-6 py-3 rounded-full transition-colors text-sm">
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════
          LIVE PRODUCT SHOWCASE — real catalogue, drag-scrollable
      ══════════════════════════════════════════════════════ */}
      <ShowcaseRail />


      {/* ══════════════════════════════════════════════════════
          FINAL CTA
      ══════════════════════════════════════════════════════ */}
      <section className="py-20 bg-slate-900">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <div className="w-12 h-1 bg-amber-400 rounded mx-auto mb-7" />
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4 leading-snug">
            One account. Every service.
          </h2>
          <p className="text-slate-400 text-base mb-8 max-w-lg mx-auto leading-relaxed">
            Create a free account and book, order, or get a quote in minutes.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/auth/signup"
              className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-black px-8 py-4 rounded-full transition-all text-sm"
            >
              Create Free Account <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 border border-white/20 text-white hover:bg-white/10 font-semibold px-8 py-4 rounded-full transition-colors text-sm"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
