import {
  ArrowRight, Shield, Headphones, Clock, CheckCircle,
  Home, Car, Utensils, Plane, Scissors, Truck, Wrench,
  ShoppingBag, Palette, Phone, Mail, MapPin,
} from "lucide-react";
import Link from "next/link";
import RequestQuoteModal from "@/components/RequestQuoteModal";
import FeaturedProducts from "@/components/FeaturedProducts";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Founders & Footsteps — Ghana's All-in-One Service Platform",
  description: "Construction, car rentals, vehicle sales, events, travel, tech repairs, logistics, salon, graphic design, and marketplace. One trusted brand. Based in Accra, Ghana.",
};

export default function HomePage() {
  const serviceLines = [
    {
      name: "Construction & Real Estate",
      slug: "construction", icon: Home, color: "#1e40af",
      description: "New builds, renovations, roofing, and property sales.",
      features: ["New Home Construction", "Renovation & Remodelling", "Property Sales & Rentals"],
    },
    {
      name: "Car Services",
      slug: "car-rental", icon: Car, color: "#1e40af",
      description: "Rent a car, buy a vehicle, or find genuine spare parts.",
      features: ["Short & Long-Term Rentals", "New & Used Vehicle Sales", "Genuine Spare Parts"],
    },
    {
      name: "Catering & Events",
      slug: "catering-events", icon: Utensils, color: "#1e40af",
      description: "Full event planning and catering for any occasion.",
      features: ["Wedding Planning", "Corporate Events", "Custom Menus & Buffets"],
    },
    {
      name: "Global Logistics",
      slug: "logistics", icon: Truck, color: "#1e40af",
      description: "Shipping, warehousing, and delivery with real-time tracking.",
      features: ["International Freight", "Domestic Delivery", "Live Shipment Tracking"],
    },
    {
      name: "Tech Repairs & IT",
      slug: "tech-repairs", icon: Wrench, color: "#1e40af",
      description: "Device repairs, software development, and IT solutions.",
      features: ["Phone & Laptop Repairs", "Software Development", "Networking & IT Support"],
    },
    {
      name: "Travel & Trips",
      slug: "travel-trips", icon: Plane, color: "#1e40af",
      description: "Curated travel packages with flights, hotels, and guides.",
      features: ["Holiday & Group Packages", "Hotel & Flight Bookings", "Guided Tours"],
    },
    {
      name: "Salon & Beauty",
      slug: "salon-beauty", icon: Scissors, color: "#1e40af",
      description: "Professional salon services for all occasions.",
      features: ["Hair Styling & Braiding", "Spa & Nail Treatments", "Bridal Packages"],
    },
    {
      name: "Graphic Design",
      slug: "graphic-design", icon: Palette, color: "#1e40af",
      description: "Logos, branding, and design that makes you stand out.",
      features: ["Logo & Brand Identity", "Social Media Graphics", "Print & Packaging"],
    },
    {
      name: "Online Marketplace",
      slug: "marketplace", icon: ShoppingBag, color: "#1e40af",
      description: "Phones, laptops, appliances, and more. Fast delivery.",
      features: ["Phones & Laptops", "Home Appliances & TVs", "Fast Delivery in Accra"],
    },
  ];

  return (
    <div className="min-h-screen bg-white">

      {/* ─────────────────────────────────────────────────────────────────
          HERO — premium dark navy with subtle gold accent strip
      ──────────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[680px] flex items-center overflow-hidden bg-[#0b1220]">
        {/* Background image with dark overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1920&q=80')" }}
        />
        {/* Subtle gold accent bar at top */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500" />

        <div className="relative z-10 container mx-auto px-4 pt-28 pb-20">
          <div className="max-w-3xl">
            {/* Trust badge */}
            <div className="inline-flex items-center gap-2.5 border border-amber-400/30 bg-amber-400/10 px-4 py-2 rounded-full text-amber-300 text-sm mb-7">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Accra&apos;s trusted all-in-one service platform
            </div>

            {/* Headline — clean, no rainbow gradients */}
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-5 leading-[1.07] tracking-tight">
              Every service you need.<br />
              <span className="text-amber-400">One trusted team.</span>
            </h1>

            <p className="text-lg text-slate-300 mb-9 max-w-xl leading-relaxed">
              From construction and car rentals to events, travel, tech repairs, and shopping —
              Founders &amp; Footsteps handles everything so you don&apos;t have to juggle eight different vendors.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm transition-colors"
              >
                <ShoppingBag className="w-4 h-4" /> Explore Marketplace
              </Link>
              <Link
                href="/services/car-rental"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors"
              >
                Discover Our Services <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap gap-6 mt-10 text-sm text-slate-400">
              {["9 service divisions", "Fast delivery in Accra", "Secure Paystack payments", "Real human support"].map((t) => (
                <div key={t} className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  {t}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────
          MISSION STRIP — clean navy, no gradient
      ──────────────────────────────────────────────────────────────── */}
      <section className="py-14 bg-[#0f172a]">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <p className="text-amber-400 font-semibold text-xs uppercase tracking-[0.28em] mb-3">Our mission</p>
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4 leading-snug">
            Nobody should waste time hunting for reliable services.
          </h2>
          <p className="text-slate-400 text-base leading-relaxed">
            We built Founders &amp; Footsteps because we experienced the frustration first-hand —
            unreliable contractors, overpriced rentals, disorganised logistics.
            So we built one company that does it all properly.
          </p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────
          SERVICE LINES — clean card grid, consistent style
      ──────────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-blue-600 font-semibold text-xs uppercase tracking-[0.28em] mb-3">What we do</p>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">Every Service Under One Roof</h2>
            <p className="text-slate-500 max-w-xl mx-auto text-sm leading-relaxed">
              Whether you&apos;re building a house, planning a wedding, shipping goods, or shopping for a new phone — we have a team for it.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {serviceLines.map((service) => (
              <Link
                key={service.slug}
                href={service.slug === "marketplace" ? "/marketplace" : `/services/${service.slug}`}
                className="group bg-white rounded-xl border border-slate-200 p-6 hover:border-blue-300 hover:shadow-lg transition-all duration-200"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center mb-4">
                  <service.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1.5">{service.name}</h3>
                <p className="text-slate-500 text-sm mb-4 leading-relaxed">{service.description}</p>
                <ul className="space-y-1 mb-5">
                  {service.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="w-1 h-1 rounded-full bg-blue-400 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-1 text-sm font-semibold text-blue-600 group-hover:gap-2 transition-all">
                  Learn more <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────
          WHY CHOOSE US — clean 4-column grid, no rainbow colours
      ──────────────────────────────────────────────────────────────── */}
      <section className="py-16 bg-white border-y border-slate-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Why Clients Choose Us</h2>
            <p className="text-slate-500 text-sm">We are not the cheapest option — we are the most reliable one.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Shield,     title: "One Point of Contact", desc: "One number, one team. No juggling multiple vendors or chasing contractors." },
              { icon: CheckCircle, title: "Work We Stand Behind", desc: "Every service carries our name. We never cut corners or disappear after payment." },
              { icon: Clock,      title: "We Respect Your Time", desc: "Honest quotes, realistic timelines, and we communicate before problems happen." },
              { icon: Headphones, title: "Real Human Support",   desc: "Call or WhatsApp us directly. You will always reach someone who knows your project." },
            ].map((f) => (
              <div key={f.title} className="bg-slate-50 rounded-xl border border-slate-100 p-6">
                <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center mb-4">
                  <f.icon className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-slate-500 text-xs leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────
          FEATURED MARKETPLACE PRODUCTS — real data
      ──────────────────────────────────────────────────────────────── */}
      <section className="py-16 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-amber-600 font-semibold text-xs uppercase tracking-[0.28em] mb-1">Marketplace picks</p>
              <h2 className="text-2xl font-bold text-slate-900">Featured Products</h2>
            </div>
            <Link href="/marketplace" className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700">
              View all products <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <FeaturedProducts />
          <div className="text-center mt-8">
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900 hover:bg-blue-700 text-white font-semibold text-sm transition-colors"
            >
              <ShoppingBag className="w-4 h-4" /> Browse Full Marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────
          CONTACT STRIP — clean, no emoji, professional
      ──────────────────────────────────────────────────────────────── */}
      <section className="py-14 bg-white border-t border-slate-100">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-7 max-w-4xl mx-auto">
            <div>
              <h3 className="text-xl font-bold text-slate-900 mb-1">Ready to get started?</h3>
              <p className="text-slate-500 text-sm">Call, WhatsApp, or email us — we respond within 2 hours.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="tel:0261404904" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-sm hover:bg-blue-700 transition-colors">
                <Phone className="w-4 h-4" /> 0261404904
              </a>
              <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors">
                <Phone className="w-4 h-4 text-green-600" /> WhatsApp
              </a>
              <a href="mailto:phrimpongkelvin@gmail.com" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors">
                <Mail className="w-4 h-4 text-blue-500" /> Email Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────
          FINAL CTA — navy, gold accent button
      ──────────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#0b1220]">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          {/* Gold accent line */}
          <div className="w-12 h-1 bg-amber-400 rounded mx-auto mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 leading-snug">
            One account.<br />Every service.
          </h2>
          <p className="text-slate-400 mb-8 text-sm leading-relaxed max-w-lg mx-auto">
            Create a free account and book, order, or get a quote in minutes.
            No need to deal with eight different vendors ever again.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/auth/signup"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm transition-colors"
            >
              Create Free Account <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg border border-white/20 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              <MapPin className="w-4 h-4" /> Find Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
