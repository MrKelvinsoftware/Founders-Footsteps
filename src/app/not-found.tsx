import Link from "next/link";
import { ArrowRight, Compass, Home, Phone } from "lucide-react";

/**
 * Shared 404 boundary.
 *
 * Rendered for every unmatched route (the [...catchAll] segment calls
 * notFound()) and for any notFound() raised deeper in the tree. Served with a
 * real HTTP 404 status — see the catch-all page for why that matters.
 */
export default function NotFound() {
  const suggestions = [
    { href: "/marketplace", label: "Marketplace", note: "Shop every product line" },
    { href: "/services/logistics", label: "Logistics", note: "Ship and track parcels" },
    { href: "/services/travel-trips", label: "Travel & Trips", note: "Book a seat" },
    { href: "/services/vehicles", label: "Vehicles", note: "Rent or buy a car" },
  ];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5EBDD] px-5 py-20 text-center">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.35em] text-[#A8794E]">
        Error 404
      </p>

      <div className="mb-6 flex items-center gap-4">
        <span className="font-display text-7xl font-black tracking-tight text-[#3B241A] md:text-8xl">4</span>
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#3B241A] md:h-20 md:w-20">
          <Compass className="h-8 w-8 text-[#F5EBDD] md:h-10 md:w-10" aria-hidden="true" />
        </span>
        <span className="font-display text-7xl font-black tracking-tight text-[#3B241A] md:text-8xl">4</span>
      </div>

      <h1 className="mb-3 max-w-xl text-2xl font-black tracking-tight text-[#3B241A] md:text-3xl">
        This page has walked off the map
      </h1>
      <p className="mb-8 max-w-md text-[#3B241A]/70">
        The link may be old or mistyped. Nothing is broken on your side — try one
        of these instead, or head back to the homepage.
      </p>

      <div className="mb-10 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#3B241A] px-6 py-3 font-semibold text-[#F5EBDD] shadow-lg shadow-[#3B241A]/20 transition-all hover:-translate-y-0.5 hover:bg-[#4A2E20]"
        >
          <Home className="h-4 w-4" /> Back to home
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-full border border-[#3B241A]/25 px-6 py-3 font-semibold text-[#3B241A] transition-colors hover:bg-[#3B241A]/5"
        >
          <Phone className="h-4 w-4" /> Contact us
        </Link>
      </div>

      <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
        {suggestions.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group flex items-center justify-between gap-3 rounded-xl border border-[#3B241A]/12 bg-white/70 px-5 py-4 text-left transition-all hover:border-[#A8794E]/40 hover:bg-white"
          >
            <span>
              <span className="block font-semibold text-[#3B241A]">{s.label}</span>
              <span className="block text-sm text-[#3B241A]/60">{s.note}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#A8794E] transition-transform group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </div>
  );
}
