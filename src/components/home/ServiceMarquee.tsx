import { ShoppingBag, CalendarDays, Building2, ArrowUpRight } from "lucide-react";

const ITEMS = [
  { icon: ShoppingBag, label: "Marketplace", status: "Now open" },
  { icon: CalendarDays, label: "Victory Events", status: "Coming soon" },
  { icon: Building2, label: "More Group businesses", status: "In development" },
];

export default function ServiceMarquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div aria-hidden="true" className="ff-marquee relative overflow-hidden border-y border-[#A8794E]/30 bg-[#DCCBB5] py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      <div className="ff-marquee-track flex w-max items-center gap-9">
        {row.map((item, index) => (
          <span key={`${item.label}-${index}`} className="flex items-center gap-9">
            <span className="flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.16em] text-[#3B241A]">
              <item.icon className="h-4 w-4" strokeWidth={2.4} />{item.label}
              <span className="rounded-full bg-[#3B241A]/10 px-2 py-1 text-[9px] tracking-wide">{item.status}</span>
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#3B241A]/40" />
          </span>
        ))}
      </div>
    </div>
  );
}
