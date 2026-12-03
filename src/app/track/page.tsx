"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Package, Home } from "lucide-react";
import ShipmentTracker from "@/components/tracking/ShipmentTracker";

/**
 * Public shipment tracking.
 *
 * The tracker itself lives in @/components/tracking/ShipmentTracker so this
 * route and the Logistics page's "Track Shipment" tab share one
 * implementation — they previously duplicated the logic and could disagree
 * about which milestones a shipment had reached.
 *
 * ?tracking=AF010126X7Q2M auto-runs the lookup (also the link used in the
 * confirmation emails).
 */
function TrackContent() {
  // `useSearchParams` is safe here because the page wraps this in <Suspense>,
  // which Next requires for it during prerendering. Reading window.location
  // directly would render a different value on the server and the client.
  const params = useSearchParams();
  const initial = params.get("tracking") ?? "";

  return (
    <div className="min-h-screen bg-[#F5EBDD]">
      {/* Header */}
      <header className="border-b border-[#DCCBB5] bg-[#F5EBDD]">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-[#3B241A] transition-opacity hover:opacity-80"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#3B241A] text-sm font-bold text-[#F5EBDD]">
              F
            </span>
            <span className="hidden text-sm font-semibold sm:block">Founders &amp; Footsteps</span>
          </Link>
          <div className="flex items-center gap-2 text-sm text-[#3B241A]/70">
            <Package className="h-4 w-4 text-[#A8794E]" />
            <span>Shipment Tracker</span>
          </div>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-sm text-[#3B241A]/70 transition-colors hover:text-[#3B241A]"
          >
            <Home className="h-4 w-4" /> Home
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-4 py-12">
        <div className="mb-9 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl border border-[#DCCBB5] bg-white">
            <Package className="h-6 w-6 text-[#A8794E]" />
          </div>
          <h1 className="mb-1.5 text-3xl font-black tracking-tight text-[#3B241A]">
            Track Your Shipment
          </h1>
          <p className="text-sm text-[#3B241A]/70">
            Live status for air, sea, domestic and marketplace deliveries
          </p>
        </div>

        <ShipmentTracker initialTracking={initial} variant="page" />

        <div className="mt-10 rounded-2xl border border-[#DCCBB5] bg-white p-6">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-[#A8794E]">
            New to tracking?
          </h2>
          <ul className="space-y-1.5 text-sm text-[#3B241A]/75">
            <li>• Your tracking number is emailed the moment your booking is confirmed.</li>
            <li>• Numbers start with a mode prefix: AF0 (air), SM0 (sea), DOM (domestic), MKT (marketplace).</li>
            <li>• Status updates are pushed by our logistics team as the shipment moves.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/services/logistics"
              className="rounded-full bg-[#3B241A] px-5 py-2.5 text-sm font-bold text-[#F5EBDD] transition-colors hover:bg-[#A8794E]"
            >
              Book a shipment
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-[#DCCBB5] bg-white px-5 py-2.5 text-sm font-semibold text-[#3B241A] transition-colors hover:bg-[#F5EBDD]"
            >
              Contact logistics
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-[#F5EBDD]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#DCCBB5] border-t-[#3B241A]" />
        </div>
      }
    >
      <TrackContent />
    </Suspense>
  );
}
