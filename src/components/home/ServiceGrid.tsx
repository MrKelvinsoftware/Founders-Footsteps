"use client";

import Link from "next/link";
import { useRef, useEffect, useState } from "react";
import type { PointerEvent } from "react";
import {
  ArrowRight, Home, Car, Utensils, Plane, Scissors, Truck, Wrench, ShoppingBag, Palette,
  type LucideIcon,
} from "lucide-react";
import Reveal from "@/components/anim/Reveal";
import { prefersReducedMotion } from "@/components/anim/motion";
import { DEFAULT_SERVICE_LAUNCH, normalizeServiceLaunch } from "@/lib/serviceLaunch";

type Size = "wide" | "std" | "banner";

export type ServiceCard = {
  name: string;
  slug: string;
  image: string;
  size: Size;
  icon: LucideIcon;
  color: string;
  bg: string;
  description: string;
  features: string[];
  external?: boolean;
};

type Props = { services?: ServiceCard[] };

/**
 * Service definitions live here (client) so component references never cross
 * the server/client boundary. Photos are self-hosted in /public/images/services
 * (same-origin, so they satisfy the site's CSP and never hotlink).
 */
const SERVICES: ServiceCard[] = [
  {
    name: "Construction & Real Estate",
    slug: "construction",
    image: "/images/services/construction.jpg",
    size: "wide",
    icon: Home,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "New builds, renovations, roofing, and property sales.",
    features: ["New Home Construction", "Kitchen & Bathroom Renovation", "Property Sales & Rentals"],
  },
  {
    name: "Car Services",
    slug: "car-rental",
    image: "/images/services/car-rental.jpg",
    size: "std",
    icon: Car,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "Rent a car, buy a vehicle, or find genuine spare parts.",
    features: ["Short & Long-Term Rentals", "New & Used Vehicle Sales", "Genuine Spare Parts"],
  },
  {
    name: "Victory Events",
    slug: "catering-events",
    image: "/images/services/catering.jpg",
    size: "std",
    icon: Utensils,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "The Group’s events and catering business, being prepared for launch.",
    features: ["Wedding & Private Events", "Corporate Events & Launches", "Custom Menus & Buffets"],
  },
  {
    name: "Global Logistics",
    slug: "logistics",
    image: "/images/services/logistics.jpg",
    size: "std",
    icon: Truck,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "Shipping, warehousing, and delivery with real-time tracking.",
    features: ["International Freight", "Domestic Delivery", "Live Shipment Tracking"],
  },
  {
    name: "Tech Repairs & IT",
    slug: "tech-repairs",
    image: "/images/services/tech-repairs.jpg",
    size: "std",
    icon: Wrench,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "Device repairs, software development, and IT solutions.",
    features: ["Phone & Laptop Repairs", "Software Development", "Networking & IT Support"],
  },
  {
    name: "Travel & Trips",
    slug: "travel-trips",
    image: "/images/services/travel.jpg",
    size: "std",
    icon: Plane,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "Curated travel packages with flights, hotels, and guides.",
    features: ["Holiday & Group Packages", "Hotel & Flight Bookings", "Guided Tours"],
  },
  {
    name: "Salon & Beauty",
    slug: "salon-beauty",
    image: "/images/services/salon.jpg",
    size: "std",
    icon: Scissors,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "Professional salon services for all occasions.",
    features: ["Hair Styling & Braiding", "Spa & Nail Treatments", "Bridal Packages"],
  },
  {
    name: "Graphic Design",
    slug: "graphic-design",
    image: "/images/services/graphic-design.jpg",
    size: "std",
    icon: Palette,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "Logos, branding, and design that makes you stand out.",
    features: ["Logo & Brand Identity", "Social Media Graphics", "Print & Packaging"],
  },
  {
    name: "Online Marketplace",
    slug: "marketplace",
    image: "/images/services/marketplace.jpg",
    size: "banner",
    icon: ShoppingBag,
    color: "#A8794E",
    bg: "#F5EBDD",
    description: "Phones, laptops, appliances, and more. Fast delivery.",
    features: ["Phones & Laptops", "Home Appliances & TVs", "Fast Delivery in Accra"],
    external: true,
  },
];

/** Bento layout: 8+4 / 4+4+4 / 4+4+4 / 12 columns on large screens. */
const SPAN: Record<Size, string> = {
  wide: "lg:col-span-8",
  std: "lg:col-span-4",
  banner: "md:col-span-2 lg:col-span-12",
};
const HEIGHT: Record<Size, string> = {
  wide: "min-h-[340px] lg:min-h-[380px]",
  std: "min-h-[340px] lg:min-h-[380px]",
  banner: "min-h-[300px]",
};

/**
 * "Every service under one roof" — photographic tiles.
 *
 * Design rules (these came out of a real overlap/legibility complaint):
 *  • All copy sits in normal document flow at the bottom of the card. Nothing
 *    is absolutely positioned, so text can never collide with the number, the
 *    icon or the next card — the card simply grows if the copy is long.
 *  • One gradient only (transparent → near-black, bottom-up). An earlier
 *    version layered a `mix-blend-multiply` brand tint over the photo, which
 *    crushed the image and made the two layers fight each other.
 *  • Feature chips are always visible and never animate their height, so
 *    nothing shifts or overlaps mid-hover.
 *  • Reduced motion and touch input disable the zoom/tilt entirely.
 */
export default function ServiceGrid({ services = SERVICES }: Props) {
  const [launch, setLaunch] = useState(DEFAULT_SERVICE_LAUNCH);
  useEffect(() => {
    fetch("/api/admin/cms?slug=service-launch-config", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (d?.ok) setLaunch(normalizeServiceLaunch(d.data)); })
      .catch(() => setLaunch(DEFAULT_SERVICE_LAUNCH));
  }, []);
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-12">
      {services.map((s, i) => (
        <Reveal
          key={s.slug}
          variant="fade-up"
          delay={(i % 3) * 0.1}
          duration={0.85}
          className={`${SPAN[s.size]} h-full`}
        >
          <Tile s={s} index={i} comingSoon={!s.external && launch[s.slug] !== "live"} />
        </Reveal>
      ))}
    </div>
  );
}

function Tile({ s, index, comingSoon }: { s: ServiceCard; index: number; comingSoon: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const href = s.external ? "/marketplace" : `/services/${s.slug}`;

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    // Mouse only — touch/pen never tilts — and respect the OS motion setting.
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--ry", `${((px - 0.5) * 4).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-(py - 0.5) * 4).toFixed(2)}deg`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <Link
      ref={ref}
      href={comingSoon ? "#" : href}
      onClick={(event) => { if (comingSoon) event.preventDefault(); }}
      aria-disabled={comingSoon}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-3xl
        ring-1 ring-black/5 ${HEIGHT[s.size]}
        shadow-[0_16px_40px_-22px_rgba(59,36,26,0.55)]
        transition-[transform,box-shadow] duration-300 ease-out will-change-transform
        [transform:perspective(1200px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]
        hover:shadow-[0_36px_70px_-28px_rgba(59,36,26,0.75)]
        focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A8794E]`}
    >
      {/* Photograph — decorative, hence empty alt. Below the fold → lazy. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={s.image}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 -z-30 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
      />

      {/* Single legibility gradient.
          Steep and bottom-weighted: the copy band (lowest ~30%) is nearly
          opaque so text always reads, while the top of the card stays clear so
          the photograph is not buried under a flat wash. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[linear-gradient(to_top,rgba(59,36,26,0.96)_0%,rgba(59,36,26,0.86)_26%,rgba(59,36,26,0.44)_52%,rgba(59,36,26,0.05)_88%)]"
      />

      {/* Cursor spotlight (decorative only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,0.16), transparent 45%)",
        }}
      />

      {/* Brand accent rule along the bottom edge */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-10 h-[3px] origin-left scale-x-0 transition-transform duration-500 ease-out group-hover:scale-x-100"
        style={{ background: `linear-gradient(90deg, ${s.color}, #A8794E)` }}
      />

      {/* ── Copy: normal flow, bottom-anchored, never absolutely positioned ── */}
      <div className="relative z-10 p-6 md:p-7">
        <div className="mb-3.5 flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
            <s.icon className="h-5 w-5 text-white" strokeWidth={2.1} />
          </span>
          <span className="font-display text-xs font-black uppercase tracking-[0.28em] text-[#DCCBB5]">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>

        {comingSoon && <span className="mb-3 inline-flex w-fit rounded-full border border-white/30 bg-black/25 px-3 py-1 text-[10px] font-bold uppercase tracking-[.2em] text-white">Coming Soon</span>}
        <h3
          className={`font-display font-black leading-[1.15] tracking-tight text-white [text-wrap:balance] ${
            s.size === "std" ? "text-xl sm:text-2xl" : "text-2xl md:text-3xl"
          }`}
        >
          {s.name}
        </h3>

        <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">{s.description}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {s.features.map((f) => (
            <li
              key={f}
              className="rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white/90 ring-1 ring-white/15"
            >
              {f}
            </li>
          ))}
        </ul>

        <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#DCCBB5] transition-all duration-300 group-hover:gap-3">
          {s.external ? "Shop the marketplace" : comingSoon ? "Launching soon" : "Explore service"}
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
