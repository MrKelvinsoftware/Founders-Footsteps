import Link from "next/link";
import { ArrowRight, Phone, Shield, CheckCircle, Clock, Headphones } from "lucide-react";
import type { Metadata } from "next";
import HeroAnimated from "@/components/home/HeroAnimated";
import ServiceMarquee from "@/components/home/ServiceMarquee";
import ServiceGrid from "@/components/home/ServiceGrid";
import HowItWorks from "@/components/home/HowItWorks";
import ShowcaseRail from "@/components/home/ShowcaseRail";
import ScrollProgress from "@/components/home/ScrollProgress";
import Reveal from "@/components/anim/Reveal";
// Lazy: three.js (~571 KB) is only fetched once the section nears the viewport.
import ParticleSilhouette from "@/components/anim/ParticleSilhouetteLazy";
import { getCatalogue } from "@/lib/catalogue";
import { categories } from "@/lib/products";
import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";

export const metadata: Metadata = {
  title: "Founders & Footsteps Group — Marketplace",
  description: "Discover the Founders & Footsteps Group Marketplace in Ghana. Explore our growing catalogue of products, with Victory Events and more businesses joining the Group over time.",
};

// Static page, refreshed at most once a minute, so admin product changes show
// up on the homepage quickly without making every visit hit the database.
export const revalidate = 60;

type HomepageCms = {
  title?: string;
  subtitle?: string;
  heroImage?: string;
  sections?: { heading: string; body: string; key?: string }[];
};

export default async function HomePage() {
  // Read the live catalogue and homepage copy together. Admin CMS changes are
  // revalidated by the CMS/product write routes.
  const getHomepageRow = async () => {
    try {
      const rows = await db.select().from(cmsContent).where(eq(cmsContent.slug, "homepage-content")).limit(1);
      return rows[0];
    } catch (error) {
      console.error("Homepage CMS unavailable; using safe defaults:", error);
      return undefined;
    }
  };
  const [catalogue, homepageRow] = await Promise.all([getCatalogue(), getHomepageRow()]);
  const homepage = (homepageRow?.content || {}) as HomepageCms;
  const copy = (key: string, fallback: string) =>
    homepage.sections?.find((section) => section.key === key || section.heading.toLowerCase() === key.toLowerCase())?.body || fallback;

  return (
    <div className="min-h-screen bg-white">
      <ScrollProgress />

      {/* ══════════════ HERO ══════════════ */}
      <HeroAnimated title={homepage.title} subtitle={homepage.subtitle} heroImage={homepage.heroImage} />

      {/* ══════════════ SERVICE RIBBON ══════════════ */}
      <ServiceMarquee />

      {/* ══════════════ MISSION + REAL NUMBERS ══════════════ */}
      <section className="relative overflow-hidden bg-[#3B241A] py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(168,121,78,0.20),transparent_60%)]" />
        <div className="relative container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto mb-14 max-w-3xl text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#DCCBB5]">Our mission</p>
            <h2 className="mb-4 text-2xl font-black leading-snug text-white md:text-4xl">
              {copy("mission-heading", "A group built to make everyday needs easier to access.")}
            </h2>
            <p className="text-base leading-relaxed text-[#DCCBB5]">
              {copy("mission-copy", "Founders & Footsteps is the parent group bringing distinct businesses together. Our Marketplace is the first public-facing service, with Victory Events and additional businesses planned as the Group grows.")}
            </p>
          </Reveal>
        </div>
      </section>

      {/* ══════════════ SERVICE TILES ══════════════ */}
      <section className="relative overflow-hidden bg-[#F5EBDD] py-24">
        {/* faint dot texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.5] [background-image:radial-gradient(#DCCBB5_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,transparent,#000_15%,#000_85%,transparent)]"
        />
        <div className="relative container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#A8794E]">What we do</p>
            <h2 className="mb-4 text-3xl font-black tracking-tight text-[#3B241A] md:text-5xl">
              {copy("businesses-heading", "A Growing Group of Businesses")}
            </h2>
            <p className="text-base leading-relaxed text-[#3B241A]/70">
              {copy("businesses-copy", "Explore the Marketplace today. Other businesses will be introduced as they are ready to serve customers.")}
            </p>
          </Reveal>

          <ServiceGrid />
        </div>
      </section>

      {/* ══════════════ HOW IT WORKS ══════════════ */}
      <section className="bg-white py-24">
        <div className="container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto mb-16 max-w-2xl text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#A8794E]">Simple by design</p>
            <h2 className="mb-4 text-3xl font-black tracking-tight text-[#3B241A] md:text-5xl">{copy("how-it-works-heading", "How it works")}</h2>
            <p className="text-base leading-relaxed text-[#3B241A]/70">
              {copy("how-it-works-copy", "Browse the catalogue, choose your items and follow the checkout steps to place an order.")}
            </p>
          </Reveal>
          <div className="mx-auto max-w-5xl">
            <HowItWorks />
          </div>
        </div>
      </section>

      {/* ══════════════ PARTICLE INTERLUDE ══════════════ */}
      <section className="relative overflow-hidden bg-[#3B241A]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(168,121,78,0.20),transparent_65%)]" />
        <div className="relative container mx-auto grid items-center gap-10 px-4 py-20 md:grid-cols-2 md:py-28">
          <Reveal variant="fade-up" className="order-2 md:order-1">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#DCCBB5]">Innovation in motion</p>
            <h2 className="mb-5 text-3xl font-black leading-[1.1] tracking-tight text-white md:text-5xl">
              {copy("group-story-heading", "A growing group of businesses.")}<br />
              <span className="text-[#DCCBB5]">Marketplace is our first public launch.</span>
            </h2>
            <p className="mb-7 max-w-lg text-base leading-relaxed text-[#DCCBB5]">
              {copy("group-story-copy", "Founders & Footsteps Group is building a portfolio of businesses. Start with our Marketplace, with more services to be introduced in stages.")}
            </p>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 rounded-full bg-[#F5EBDD] px-7 py-3.5 font-black text-[#3B241A] shadow-lg shadow-[#3B241A]/30 transition-all hover:-translate-y-0.5 hover:bg-[#DCCBB5]"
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
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#A8794E]">Why us</p>
            <h2 className="mb-3 text-3xl font-black tracking-tight text-[#3B241A] md:text-4xl">{copy("why-choose-us-heading", "Why Explore Founders & Footsteps")}</h2>
            <p className="text-[#3B241A]/70">{copy("why-choose-us-copy", "A clear, customer-focused approach across every business we launch.")}</p>
          </Reveal>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Shield, color: "#3B241A", title: "One Point of Contact", body: "Find the right starting point for your enquiry." },
              { icon: CheckCircle, color: "#A8794E", title: "Work We Stand Behind", body: "Each business is introduced when its offering is ready." },
              { icon: Clock, color: "#A8794E", title: "We Respect Your Time", body: "Clear product information and straightforward order steps." },
              { icon: Headphones, color: "#3B241A", title: "Real Human Support", body: "Use the published contact channels when you need assistance." },
            ].map((f, i) => (
              <Reveal key={f.title} variant="fade-up" delay={i * 0.09} className="h-full">
                <div className="group relative h-full overflow-hidden rounded-2xl border border-[#DCCBB5] bg-[#F5EBDD] p-7 transition-all duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-[0_24px_50px_-24px_rgba(59,36,26,0.3)]">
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
                  <h3 className="mb-2 text-base font-bold text-[#3B241A]">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-[#3B241A]/70">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ CONTACT STRIP ══════════════ */}
      <section className="border-y border-[#DCCBB5] bg-[#F5EBDD] py-14">
        <div className="container mx-auto px-4">
          <Reveal variant="fade-up" className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-7 md:flex-row">
            <div>
              <h3 className="mb-1 text-xl font-black text-[#3B241A]">{copy("contact-heading", "Ready to get started?")}</h3>
              <p className="text-sm text-[#3B241A]/70">{copy("contact-copy", "Contact the team through our published channels.")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="tel:0261404904" className="inline-flex items-center gap-2 rounded-full bg-[#3B241A] px-6 py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#A8794E]">
                <Phone className="h-4 w-4" /> 0261404904
              </a>
              <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#DCCBB5] bg-white px-6 py-3 text-sm font-semibold text-[#3B241A] transition-all hover:-translate-y-0.5 hover:bg-[#DCCBB5]/50">
                WhatsApp
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══════════════ LIVE PRODUCTS (real, admin-aware catalogue) ══════════════ */}
      <ShowcaseRail products={catalogue} categories={categories} />

      {/* ══════════════ FINAL CTA ══════════════ */}
      <section className="relative overflow-hidden bg-[#3B241A] py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(168,121,78,0.24),transparent_60%)]" />
        <Reveal variant="scale" className="relative container mx-auto max-w-2xl px-4 text-center">
          <div className="mx-auto mb-7 h-1 w-12 rounded bg-[#A8794E]" />
          <h2 className="mb-4 text-3xl font-black leading-snug text-white md:text-5xl">Start with the Marketplace.</h2>
          <p className="mx-auto mb-9 max-w-lg text-base leading-relaxed text-[#DCCBB5]">
            Explore the current product catalogue and place an order through our online store.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 rounded-full bg-[#F5EBDD] px-8 py-4 text-sm font-black text-[#3B241A] shadow-lg shadow-[#3B241A]/30 transition-all hover:-translate-y-0.5 hover:bg-[#DCCBB5]"
            >
              Shop Marketplace <ArrowRight className="h-4 w-4" />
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
