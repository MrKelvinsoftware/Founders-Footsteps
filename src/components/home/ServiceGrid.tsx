"use client";

import Link from "next/link";
import { useRef } from "react";
import type { PointerEvent } from "react";
import {
  ArrowRight, Home, Car, Utensils, Plane, Scissors, Truck, Wrench, ShoppingBag, Palette,
  type LucideIcon,
} from "lucide-react";
import Reveal from "@/components/anim/Reveal";
import { prefersReducedMotion } from "@/components/anim/motion";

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
    color: "#1e40af",
    bg: "#eff6ff",
    description: "New builds, renovations, roofing, and property sales.",
    features: ["New Home Construction", "Kitchen & Bathroom Renovation", "Property Sales & Rentals"],
  },
  {
    name: "Car Services",
    slug: "car-rental",
    image: "/images/services/car-rental.jpg",
    size: "std",
    icon: Car,
    color: "#1d4ed8",
    bg: "#eff6ff",
    description: "Rent a car, buy a vehicle, or find genuine spare parts.",
    features: ["Short & Long-Term Rentals", "New & Used Vehicle Sales", "Genuine Spare Parts"],
  },
  {
    name: "Catering & Events",
    slug: "catering-events",
    image: "/images/services/catering.jpg",
    size: "std",
    icon: Utensils,
    color: "#b45309",
    bg: "#fffbeb",
    description: "Full event planning and catering for any occasion.",
    features: ["Wedding & Private Events", "Corporate Events & Launches", "Custom Menus & Buffets"],
  },
  {
    name: "Global Logistics",
    slug: "logistics",
    image: "/images/services/logistics.jpg",
    size: "std",
    icon: Truck,
    color: "#065f46",
    bg: "#ecfdf5",
    description: "Shipping, warehousing, and delivery with real-time tracking.",
    features: ["International Freight", "Domestic Delivery", "Live Shipment Tracking"],
  },
  {
    name: "Tech Repairs & IT",
    slug: "tech-repairs",
    image: "/images/services/tech-repairs.jpg",
    size: "std",
    icon: Wrench,
    color: "#5b21b6",
    bg: "#f5f3ff",
    description: "Device repairs, software development, and IT solutions.",
    features: ["Phone & Laptop Repairs", "Software Development", "Networking & IT Support"],
  },
  {
    name: "Travel & Trips",
    slug: "travel-trips",
    image: "/images/services/travel.jpg",
    size: "std",
    icon: Plane,
    color: "#0e7490",
    bg: "#ecfeff",
    description: "Curated travel packages with flights, hotels, and guides.",
    features: ["Holiday & Group Packages", "Hotel & Flight Bookings", "Guided Tours"],
  },
  {
    name: "Salon & Beauty",
    slug: "salon-beauty",
    image: "/images/services/salon.jpg",
    size: "std",
    icon: Scissors,
    color: "#86198f",
    bg: "#fdf4ff",
    description: "Professional salon services for all occasions.",
    features: ["Hair Styling & Braiding", "Spa & Nail Treatments", "Bridal Packages"],
  },
  {
    name: "Graphic Design",
    slug: "graphic-design",
    image: "/images/services/graphic-design.jpg",
    size: "std",
    icon: Palette,
    color: "#c2410c",
    bg: "#fff7ed",
    description: "Logos, branding, and design that makes you stand out.",
    features: ["Logo & Brand Identity", "Social Media Graphics", "Print & Packaging"],
  },
  {
    name: "Online Marketplace",
    slug: "marketplace",
    image: "/images/services/marketplace.jpg",
    size: "banner",
    icon: ShoppingBag,
    color: "#b91c1c",
    bg: "#fef2f2",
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
  wide: "min-h-[400px] lg:min-h-[430px]",
  std: "min-h-[400px] lg:min-h-[430px]",
  banner: "min-h-[320px]",
};

/**
 * "Every service under one roof" — photo tiles.
 *
 * Each tile is a full-bleed photograph with a dark gradient (for legible text)
 * and a tint in the service's own brand colour. Interactions, all disabled for
 * touch input and under prefers-reduced-motion:
 *   • slow Ken-Burns zoom on the photo
 *   • cursor-following spotlight
 *   • gentle 3D tilt toward the pointer
 * The feature chips slide open on hover/focus on desktop and are always
 * visible on touch devices, where there is no hover.
 */
export default function ServiceGrid({ services = SERVICES }: Props) {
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
          <Tile s={s} index={i} />
        </Reveal>
      ))}
    </div>
  );
}

function Tile({ s, index }: { s: ServiceCard; index: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const href = s.external ? "/marketplace" : `/services/${s.slug}`;
  const banner = s.size === "banner";

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    // Mouse only — touch/pen should never trigger tilt — and respect the OS motion setting.
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--ry", `${((px - 0.5) * 6).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-(py - 0.5) * 6).toFixed(2)}deg`);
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
      href={href}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`group relative isolate flex h-full flex-col justify-between overflow-hidden rounded-3xl text-white
        ring-1 ring-white/10 ${HEIGHT[s.size]}
        shadow-[0_14px_34px_-16px_rgba(15,23,42,0.55)]
        transition-[transform,box-shadow] duration-300 ease-out will-change-transform
        [transform:perspective(1100px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]
        hover:shadow-[0_34px_70px_-24px_rgba(15,23,42,0.7)]
        focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400`}
    >
      {/* Photograph — decorative, so empty alt. Lazy: tiles are below the fold. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={s.image}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 -z-30 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.09]"
      />

      {/* Legibility gradient */}
      <div className="absolute inset-0 -z-20 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/15" />
      {/* Brand-colour tint, strongest top-left */}
      <div
        className="absolute inset-0 -z-20 opacity-90 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: `linear-gradient(155deg, ${s.color}cc 0%, ${s.color}22 55%, transparent 80%)` }}
      />
      {/* Cursor spotlight */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,0.20), transparent 45%)",
        }}
      />
      {/* Accent line that draws across the top on hover */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-700 ease-out group-hover:scale-x-100"
        style={{ background: `linear-gradient(90deg, ${s.color}, #fbbf24)` }}
      />

      {/* Top row */}
      <div className="relative flex items-start justify-between p-6 md:p-7">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur-md transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
          <s.icon className="h-6 w-6" strokeWidth={2} />
        </span>
        <span className="font-display text-5xl font-black leading-none tabular-nums text-white/25 transition-all duration-500 group-hover:-translate-y-1 group-hover:text-amber-300 md:text-6xl">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      {/* Bottom content */}
      <div className="relative p-6 pt-0 md:p-7 md:pt-0">
        <h3
          className={`font-display font-black leading-[1.1] tracking-tight drop-shadow-sm ${
            s.size === "std" ? "text-2xl" : "text-2xl md:text-4xl"
          }`}
        >
          {s.name}
        </h3>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/80 md:text-[15px]">{s.description}</p>

        {/* Feature chips — slide open on hover/focus (desktop); always shown on touch & banner */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${
            banner
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[1fr] opacity-100 lg:grid-rows-[0fr] lg:opacity-0 lg:group-hover:grid-rows-[1fr] lg:group-hover:opacity-100 lg:group-focus-visible:grid-rows-[1fr] lg:group-focus-visible:opacity-100 [@media(hover:none)]:lg:grid-rows-[1fr] [@media(hover:none)]:lg:opacity-100"
          }`}
        >
          <div className="overflow-hidden">
            <ul className="flex flex-wrap gap-2 pt-4">
              {s.features.map((f) => (
                <li
                  key={f}
                  className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/20 backdrop-blur-sm"
                >
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-amber-300 transition-all duration-300 group-hover:gap-3.5">
          {banner ? "Shop the marketplace" : "Explore service"}
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
