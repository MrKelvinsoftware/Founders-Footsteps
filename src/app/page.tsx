import Link from "next/link";
import {
  ArrowRight, CheckCircle, Home, Car, Utensils, Plane,
  Scissors, Truck, Wrench, ShoppingBag, Palette,
  Phone, Shield, Clock, Headphones,
} from "lucide-react";
import RequestQuoteModal from "@/components/RequestQuoteModal";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Founders & Footsteps — Ghana's All-in-One Service Platform",
  description: "Construction, car rentals, vehicle sales, events, travel, tech repairs, logistics, salon, graphic design, and marketplace. One trusted brand. Accra, Ghana.",
};

const SERVICES = [
  {
    name: "Construction & Real Estate",
    slug: "construction",
    icon: Home,
    color: "#1e40af",
    bg: "#eff6ff",
    description: "New builds, renovations, roofing, and property sales.",
    features: ["New Home Construction", "Kitchen & Bathroom Renovation", "Property Sales & Rentals"],
  },
  {
    name: "Car Services",
    slug: "car-rental",
    icon: Car,
    color: "#1d4ed8",
    bg: "#eff6ff",
    description: "Rent a car, buy a vehicle, or find genuine spare parts.",
    features: ["Short & Long-Term Rentals", "New & Used Vehicle Sales", "Genuine Spare Parts"],
  },
  {
    name: "Catering & Events",
    slug: "catering-events",
    icon: Utensils,
    color: "#b45309",
    bg: "#fffbeb",
    description: "Full event planning and catering for any occasion.",
    features: ["Wedding & Private Events", "Corporate Events & Launches", "Custom Menus & Buffets"],
  },
  {
    name: "Global Logistics",
    slug: "logistics",
    icon: Truck,
    color: "#065f46",
    bg: "#ecfdf5",
    description: "Shipping, warehousing, and delivery with real-time tracking.",
    features: ["International Freight", "Domestic Delivery", "Live Shipment Tracking"],
  },
  {
    name: "Tech Repairs & IT",
    slug: "tech-repairs",
    icon: Wrench,
    color: "#5b21b6",
    bg: "#f5f3ff",
    description: "Device repairs, software development, and IT solutions.",
    features: ["Phone & Laptop Repairs", "Software Development", "Networking & IT Support"],
  },
  {
    name: "Travel & Trips",
    slug: "travel-trips",
    icon: Plane,
    color: "#0e7490",
    bg: "#ecfeff",
    description: "Curated travel packages with flights, hotels, and guides.",
    features: ["Holiday & Group Packages", "Hotel & Flight Bookings", "Guided Tours"],
  },
  {
    name: "Salon & Beauty",
    slug: "salon-beauty",
    icon: Scissors,
    color: "#86198f",
    bg: "#fdf4ff",
    description: "Professional salon services for all occasions.",
    features: ["Hair Styling & Braiding", "Spa & Nail Treatments", "Bridal Packages"],
  },
  {
    name: "Graphic Design",
    slug: "graphic-design",
    icon: Palette,
    color: "#c2410c",
    bg: "#fff7ed",
    description: "Logos, branding, and design that makes you stand out.",
    features: ["Logo & Brand Identity", "Social Media Graphics", "Print & Packaging"],
  },
  {
    name: "Online Marketplace",
    slug: "marketplace",
    icon: ShoppingBag,
    color: "#b91c1c",
    bg: "#fef2f2",
    description: "Phones, laptops, appliances, and more. Fast delivery.",
    features: ["Phones & Laptops", "Home Appliances & TVs", "Fast Delivery in Accra"],
    external: true,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">

      {/* ══════════════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════════════ */}
      <section className="relative min-h-[700px] flex items-center overflow-hidden">
        {/* Background photo */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1920&q=80')" }}
        />
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/80 via-slate-900/60 to-slate-900/85" />
        {/* Gold line */}
        <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

        <div className="relative z-10 container mx-auto px-4 pt-28 pb-20">
          <div className="max-w-3xl mx-auto text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-5 py-2 text-white/90 text-sm mb-8">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              One trusted brand for every service you need
            </div>

            {/* Headline */}
            <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-[1.05] tracking-tight">
              Build. Travel. Look Good.<br />
              <span className="text-amber-400">Live Without Stress.</span>
            </h1>

            <p className="text-lg md:text-xl text-white/75 mb-10 max-w-2xl mx-auto leading-relaxed">
              Founders &amp; Footsteps brings construction, car rental, catering, travel,
              logistics, tech repairs, salon, and shopping under one roof — one team, not eight.
            </p>

            <div className="flex flex-wrap justify-center gap-4 mb-12">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2.5 bg-amber-400 hover:bg-amber-300 text-slate-900 font-black px-8 py-4 rounded-full transition-all shadow-lg shadow-amber-400/30 text-base"
              >
                <ShoppingBag className="w-5 h-5" /> Shop Marketplace
              </Link>
              <RequestQuoteModal
                topic="General Inquiry"
                buttonLabel="Get a Free Quote"
                className="inline-flex items-center gap-2.5 bg-white hover:bg-slate-100 text-slate-900 font-black px-8 py-4 rounded-full transition-all shadow-lg text-base"
                variant="outline"
              />
            </div>

            {/* Trust signals */}
            <div className="flex flex-wrap justify-center gap-6 text-sm text-white/60">
              {[
                "Secure Paystack payments",
                "9 service lines",
                "Fast delivery in Accra",
                "Real human support",
              ].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-amber-400/80" /> {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>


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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICES.map((s) => {
              const href = s.external ? "/marketplace" : `/services/${s.slug}`;
              return (
                <Link
                  key={s.slug}
                  href={href}
                  className="group bg-white rounded-2xl border border-slate-200 p-7 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden relative"
                >
                  {/* Subtle background accent */}
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-[0.06] -translate-x-4 -translate-y-4 transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: s.color }} />

                  {/* Icon */}
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 shadow-sm" style={{ backgroundColor: s.bg }}>
                    <s.icon className="w-6 h-6" style={{ color: s.color }} />
                  </div>

                  {/* Text */}
                  <h3 className="text-base font-bold text-slate-900 mb-2">{s.name}</h3>
                  <p className="text-slate-500 text-sm mb-4 leading-relaxed">{s.description}</p>

                  {/* Features */}
                  <ul className="space-y-1.5 mb-5 flex-1">
                    {s.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-slate-600">
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                        {f}
                      </li>
                    ))}
                  </ul>

                  {/* CTA */}
                  <div className="flex items-center gap-1 text-sm font-semibold transition-all group-hover:gap-2" style={{ color: s.color }}>
                    Learn more <ArrowRight className="w-4 h-4" />
                  </div>
                </Link>
              );
            })}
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
