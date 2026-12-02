import { Home, Car, Utensils, Plane, Scissors, Truck, Wrench, ShoppingBag, Palette } from "lucide-react";

const ITEMS = [
  { icon: Home, label: "Construction & Real Estate" },
  { icon: Car, label: "Car Services" },
  { icon: Utensils, label: "Catering & Events" },
  { icon: Truck, label: "Global Logistics" },
  { icon: Wrench, label: "Tech Repairs & IT" },
  { icon: Plane, label: "Travel & Trips" },
  { icon: Scissors, label: "Salon & Beauty" },
  { icon: Palette, label: "Graphic Design" },
  { icon: ShoppingBag, label: "Online Marketplace" },
];

/**
 * Slow, continuous ribbon of the nine service lines.
 *
 * Pure CSS (see `.ff-marquee-track` in globals.css): no JavaScript, no layout
 * work, paused on hover, and switched off under `prefers-reduced-motion`. The
 * list is rendered twice and shifted by exactly -50% so the loop is seamless.
 * It duplicates the navigation, so it's hidden from assistive tech.
 */
export default function ServiceMarquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div
      aria-hidden="true"
      className="ff-marquee relative overflow-hidden bg-[#DCCBB5] py-4 border-y border-[#A8794E]/30
        [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
    >
      <div className="ff-marquee-track flex w-max items-center gap-9">
        {row.map((it, i) => (
          <span key={i} className="flex items-center gap-9">
            <span className="flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.2em] text-[#3B241A]">
              <it.icon className="h-4 w-4" strokeWidth={2.4} />
              {it.label}
            </span>
            <span className="text-[#3B241A]/40 text-xs">◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}
