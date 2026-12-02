"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Home, Car, Utensils, Plane, Scissors, Truck, Wrench, ShoppingBag, Palette } from "lucide-react";
import Reveal from "@/components/anim/Reveal";

export type ServiceCard = {
  name: string;
  slug: string;
  icon: LucideIcon;
  color: string;
  bg: string;
  description: string;
  features: string[];
  external?: boolean;
};

type Props = { services?: ServiceCard[] };

/** Service definitions live here (client) so component references never cross the server/client boundary. */
const SERVICES: ServiceCard[] = [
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
];;

/**
 * "Every service under one roof" tile grid.
 *
 * Visual upgrades over the original flat cards:
 *  • Staggered scroll reveal so the grid assembles rather than popping in.
 *  • Indexed cards (01…09) for an editorial rhythm.
 *  • Layered hover: lift + shadow, icon wash grows, a diagonal sheen sweeps
 *    across, and the arrow slides — all on a single 300ms transition so it
 *    feels deliberate, not flashy.
 *  • Colour comes from the existing per-service tokens, so branding is intact.
 */
export default function ServiceGrid({ services = SERVICES }: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
      {services.map((s, i) => {
        const href = s.external ? "/marketplace" : `/services/${s.slug}`;
        return (
          <Reveal
            key={s.slug}
            variant="fade-up"
            delay={(i % 3) * 0.09}
            duration={0.75}
            as="div"
          >
            <Link
              href={href}
              className="group relative block h-full overflow-hidden rounded-2xl bg-white border border-slate-200 p-7
                transition-all duration-300 ease-out
                hover:-translate-y-1.5 hover:shadow-[0_22px_50px_-18px_rgba(15,23,42,0.30)]
                hover:border-transparent
                focus-visible:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              {/* Top hairline that lights up on hover */}
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-500 ease-out group-hover:scale-x-100"
                style={{ backgroundColor: s.color }}
              />

              {/* Diagonal sheen sweep */}
              <span
                aria-hidden
                className="pointer-events-none absolute -top-1/2 -left-1/2 h-[200%] w-1/2 rotate-12
                  translate-x-[-140%] bg-gradient-to-r from-transparent via-white/70 to-transparent
                  opacity-0 transition-all duration-700 ease-out
                  group-hover:translate-x-[320%] group-hover:opacity-100"
              />

              {/* Index */}
              <span className="absolute top-5 right-6 font-display text-sm font-black text-slate-200 tabular-nums transition-colors duration-300 group-hover:text-slate-300">
                {String(i + 1).padStart(2, "0")}
              </span>

              {/* Icon */}
              <span
                className="relative mb-6 grid h-14 w-14 place-items-center rounded-2xl shadow-sm transition-all duration-300
                  group-hover:scale-110 group-hover:-rotate-3"
                style={{ backgroundColor: s.bg }}
              >
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-2xl opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-70"
                  style={{ backgroundColor: s.color }}
                />
                <s.icon className="relative w-7 h-7" style={{ color: s.color }} strokeWidth={2.1} />
              </span>

              <h3 className="relative text-lg font-bold text-slate-900 mb-2 tracking-tight">
                {s.name}
              </h3>
              <p className="relative text-slate-500 text-sm mb-4 leading-relaxed">{s.description}</p>

              <ul className="relative space-y-1.5 mb-6 flex-1">
                {s.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-[13px] text-slate-600">
                    <span
                      className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    {f}
                  </li>
                ))}
              </ul>

              <span
                className="relative inline-flex items-center gap-1.5 text-sm font-semibold transition-all duration-300
                  group-hover:gap-3"
                style={{ color: s.color }}
              >
                Learn more <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}
