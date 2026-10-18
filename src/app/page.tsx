import {
  ArrowRight, Star, Shield, Headphones, Clock, CheckCircle,
  Home, Car, Utensils, Plane, Scissors, Truck, Wrench, ShoppingBag, Heart, Building2, Palette, Phone, Mail, MapPin,
} from "lucide-react";
import Link from "next/link";
import RequestQuoteModal from "@/components/RequestQuoteModal";

export default function HomePage() {
  const serviceLines = [
    { name: "Construction & Real Estate", slug: "construction", icon: Home, color: "#6b7280", description: "New builds, renovations, roofing, and full home remodels from start to finish.", features: ["New Home Construction", "Kitchen & Bathroom Renovation", "Roofing & Structural Work"] },
    { name: "Car Services", slug: "car-rental", icon: Car, color: "#3b82f6", description: "Quality car rental and trusted pre-owned vehicle sales across Ghana.", features: ["Short & Long-Term Rentals", "Pre-Owned Vehicle Sales", "Airport & City Transfers"] },
    { name: "Catering & Events", slug: "catering-events", icon: Utensils, color: "#f59e0b", description: "Full event planning and catering — from small gatherings to major celebrations.", features: ["Wedding Planning", "Corporate Events & Launches", "Custom Menus & Buffets"] },
    { name: "Global Logistics", slug: "logistics", icon: Truck, color: "#10b981", description: "Reliable shipping, warehousing, and last-mile delivery across Ghana and beyond.", features: ["International Freight", "Domestic Delivery", "Warehousing & Storage"] },
    { name: "Tech Repairs", slug: "tech-repairs", icon: Wrench, color: "#8b5cf6", description: "Fast, honest repairs for phones, laptops, tablets, and all electronics.", features: ["Phone & Tablet Screen Repairs", "Laptop & PC Servicing", "Data Recovery"] },
    { name: "Travel & Trips", slug: "travel-trips", icon: Plane, color: "#06b6d4", description: "Handpicked travel packages to top destinations — flights, hotels, and tours included.", features: ["Holiday & Group Packages", "Hotel & Flight Bookings", "Guided Tours"] },
    { name: "Salon & Beauty", slug: "salon-beauty", icon: Scissors, color: "#d946ef", description: "Professional salon services so you always look and feel your best.", features: ["Hair Styling & Braiding", "Spa & Nail Treatments", "Bridal Packages"] },
    { name: "Graphic Design", slug: "graphic-design", icon: Palette, color: "#f97316", description: "Logos, branding, print, and digital design that makes your business stand out.", features: ["Logo & Brand Identity", "Social Media Graphics", "Print & Packaging Design"] },
    { name: "Online Marketplace", slug: "marketplace", icon: ShoppingBag, color: "#ef4444", description: "Shop phones, laptops, TVs, appliances, machinery, and more — all in one place.", features: ["Phones & Laptops", "Home Appliances & TVs", "Fast Delivery in Accra"] },
  ];

  const testimonials = [
    { name: "Kwame Mensah", role: "Homeowner, East Legon", rating: 5, comment: "The construction team handled everything from permits to final paint. Honest pricing, no hidden charges, and they finished on time. I'd use them again without hesitation.", service: "Construction" },
    { name: "Ama Boateng", role: "Event Coordinator, Accra", rating: 5, comment: "I planned my sister's wedding through Founders & Footsteps — catering, décor, travel for the guests. One team, one bill. Everything was perfect on the day.", service: "Catering & Events" },
    { name: "David Asante", role: "Business Owner, Kumasi", rating: 5, comment: "They shipped a container from China and delivered straight to my shop. Tracked every step. The rates were fair and the customs clearance was handled for me.", service: "Logistics" },
  ];

  return (
    <div className="min-h-screen bg-white">

      {/* ── Hero ────────────────────────────────────────────────── */}
      <section className="relative min-h-[700px] flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1920&q=80')" }}>
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/75 via-slate-900/55 to-slate-900/80" />
        </div>
        <div className="relative z-10 container mx-auto px-4 pt-28 pb-20">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 px-5 py-2.5 rounded-full text-white/90 text-sm mb-8">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>One trusted brand for every service you need</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-[1.05] tracking-tight">
              Build. Travel. Look Good.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">Live Without Stress.</span>
            </h1>
            <p className="text-lg md:text-xl text-white/80 mb-10 max-w-2xl mx-auto leading-relaxed">
              Founders &amp; Footsteps brings construction, car rental, catering, travel, logistics, tech repairs, salon, and shopping under one roof — so you deal with one team, not eight.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/marketplace" className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-4 rounded-full font-semibold text-base transition-all shadow-lg shadow-orange-500/30 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" /> Shop Marketplace
              </Link>
              <RequestQuoteModal topic="General Inquiry" buttonLabel="Get a free quote" className="bg-white hover:bg-slate-100 text-slate-900 px-8 py-4 rounded-full font-semibold text-base transition-all shadow-lg flex items-center gap-2" variant="outline" />
            </div>
          </div>
        </div>
      </section>

      {/* ── Vision strip ────────────────────────────────────────── */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <p className="text-sm uppercase tracking-[0.28em] text-blue-400 font-semibold mb-4">Our mission</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-5 leading-tight">
            Nobody should waste time hunting for reliable services.
          </h2>
          <p className="text-white/70 text-lg leading-relaxed">
            We started Founders &amp; Footsteps because we experienced the frustration first-hand — unreliable contractors, overpriced rentals, disorganised logistics. So we built one company that does it all properly.
          </p>
        </div>
      </section>

      {/* ── Service lines ───────────────────────────────────────── */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14">
            <p className="text-blue-600 font-semibold text-sm uppercase tracking-wider mb-3">What we do</p>
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Every Service Under One Roof</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">Whether you are building a house, planning a wedding, shipping goods, or shopping for a new phone — we have a team for it.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {serviceLines.map((service) => (
              <Link
                key={service.slug}
                href={service.slug === "marketplace" ? "/marketplace" : `/services/${service.slug}`}
                className="group relative bg-white rounded-2xl p-7 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100 overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-28 h-28 rounded-full opacity-[0.07] group-hover:opacity-[0.12] transition-opacity -translate-x-4 -translate-y-4" style={{ backgroundColor: service.color }} />
                <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-5 shadow-sm" style={{ backgroundColor: `${service.color}15` }}>
                  <service.icon className="w-7 h-7" style={{ color: service.color }} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{service.name}</h3>
                <p className="text-slate-500 text-sm mb-4 leading-relaxed">{service.description}</p>
                <ul className="space-y-1.5 mb-5">
                  {service.features.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-slate-600">
                      <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: service.color }} />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: service.color }}>
                  Learn more <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why us ──────────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Why Clients Choose Us</h2>
            <p className="text-slate-600 text-lg max-w-xl mx-auto">We are not the cheapest option — we are the most reliable one.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Shield, title: "One Point of Contact", description: "One number to call, one team to manage. No juggling multiple vendors or chasing contractors.", color: "#2563eb" },
              { icon: CheckCircle, title: "Work We Stand Behind", description: "Every service carries our name on it. We do not cut corners or disappear after payment.", color: "#059669" },
              { icon: Clock, title: "We Respect Your Time", description: "Quotes are honest, timelines are realistic, and we communicate before problems happen.", color: "#d97706" },
              { icon: Headphones, title: "Real Support", description: "Call or WhatsApp us directly. You will always reach a human who knows your project.", color: "#7c3aed" },
            ].map((f, i) => (
              <div key={i} className="bg-slate-50 rounded-2xl p-7 border border-slate-100 hover:shadow-md transition-all">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5" style={{ backgroundColor: `${f.color}15` }}>
                  <f.icon className="w-6 h-6" style={{ color: f.color }} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────────── */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14">
            <p className="text-blue-600 font-semibold text-sm uppercase tracking-wider mb-3">What clients say</p>
            <h2 className="text-4xl font-bold text-slate-900">Real People. Real Projects.</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {testimonials.map((t, i) => (
              <div key={i} className="bg-white rounded-2xl p-7 border border-slate-100 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-center gap-0.5 mb-4">
                  {[...Array(t.rating)].map((_, j) => <Star key={j} className="w-4 h-4 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed mb-6 italic">&ldquo;{t.comment}&rdquo;</p>
                <div className="border-t border-slate-100 pt-4">
                  <p className="font-bold text-slate-900 text-sm">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role} &middot; {t.service}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact strip ───────────────────────────────────────── */}
      <section className="py-14 bg-white border-y border-slate-100">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8 max-w-4xl mx-auto">
            <div>
              <h3 className="text-2xl font-bold text-slate-900 mb-1">Ready to get started?</h3>
              <p className="text-slate-500">Call, WhatsApp, or email — we respond quickly.</p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <a href="tel:0261404904" className="flex items-center gap-2 px-5 py-3 rounded-full bg-slate-900 text-white font-semibold hover:bg-blue-700 transition">
                <Phone className="w-4 h-4" /> 0261404904
              </a>
              <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="flex items-center gap-2 px-5 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition">
                <Heart className="w-4 h-4 text-emerald-500" /> WhatsApp
              </a>
              <a href="mailto:phrimpongkelvin@gmail.com" className="flex items-center gap-2 px-5 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition">
                <Mail className="w-4 h-4 text-blue-500" /> Email us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────── */}
      <section className="py-20 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h2 className="text-4xl md:text-5xl font-bold mb-5 leading-tight">One account.<br />Every service.</h2>
          <p className="text-white/70 text-lg mb-10">
            Join Ghanaians who have stopped juggling vendors. Create a free account and book, order, or get a quote in minutes.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/auth/signup" className="bg-white text-slate-900 px-8 py-4 rounded-full font-bold text-base hover:bg-blue-50 transition shadow-lg">
              Create Free Account
            </Link>
            <Link href="/contact" className="border border-white/30 text-white px-8 py-4 rounded-full font-semibold text-base hover:bg-white/10 transition flex items-center gap-2">
              <MapPin className="w-4 h-4" /> Find Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
