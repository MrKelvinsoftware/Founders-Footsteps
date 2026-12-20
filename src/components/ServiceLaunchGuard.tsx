"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock3, ShoppingBag } from "lucide-react";
import { DEFAULT_SERVICE_LAUNCH, normalizeServiceLaunch } from "@/lib/serviceLaunch";
import type { ReactNode } from "react";

const SERVICE_LABELS: Record<string, string> = {
  marketplace: "Marketplace",
  construction: "Construction & Real Estate",
  "car-rental": "Car Rental",
  vehicles: "Vehicle Sales",
  "catering-events": "Victory Events",
  "travel-trips": "Travel & Trips",
  "salon-beauty": "Salon & Beauty",
  logistics: "Logistics",
  "tech-repairs": "Tech & IT Solutions",
  "graphic-design": "Graphic Design",
};

export default function ServiceLaunchGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [config, setConfig] = useState(DEFAULT_SERVICE_LAUNCH);
  const [loaded, setLoaded] = useState(false);

  const isAuthPage = pathname.startsWith("/auth");
  const isTrackingPage = pathname.startsWith("/track");

  useEffect(() => {
    if (isAuthPage || isTrackingPage) {
      setLoaded(true);
      return;
    }

    let active = true;
    setLoaded(false);
    fetch("/api/admin/cms?slug=service-launch-config", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (active && data?.ok) setConfig(normalizeServiceLaunch(data.data));
        else if (active) setConfig(DEFAULT_SERVICE_LAUNCH);
      })
      .catch(() => {
        if (active) setConfig(DEFAULT_SERVICE_LAUNCH);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => { active = false; };
  }, [pathname, isAuthPage, isTrackingPage]);

  if (isAuthPage || isTrackingPage) return <>{children}</>;
  if (!loaded) {
    return <div className="min-h-[55vh] grid place-items-center bg-[#F7F5F0]"><div className="text-sm text-slate-500">Preparing this page…</div></div>;
  }

  const isPublicMarketplace = pathname === "/marketplace" ||
    pathname.startsWith("/marketplace/") ||
    pathname === "/cart";
  const serviceSlug = pathname.startsWith("/services/")
    ? pathname.split("/")[2]
    : "";
  const controlledKey = isPublicMarketplace ? "marketplace" : serviceSlug;

  const showComingSoon = (label: string, global = false) => (
    <section className="min-h-[68vh] grid place-items-center bg-[#F7F5F0] px-5 py-20">
      <div className="max-w-xl text-center">
        <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-[#3B241A] text-[#F5EBDD]"><Clock3 className="h-7 w-7" /></div>
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#A8794E]">Founders &amp; Footsteps Group</p>
        <h1 className="mb-4 text-3xl font-black tracking-tight text-[#3B241A] md:text-5xl">{global ? "We’re getting ready to launch." : `${label} is coming soon.`}</h1>
        <p className="mx-auto mb-8 max-w-lg leading-relaxed text-[#3B241A]/70">
          {global
            ? "Our platform is being prepared. Please check back soon."
            : "We’re preparing this business for launch. Please check back soon."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/auth/signin" className="inline-flex items-center gap-2 rounded-full bg-[#3B241A] px-6 py-3 font-semibold text-white hover:bg-[#68432F]">Account sign in</Link>
          <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-[#3B241A]/20 px-6 py-3 font-semibold text-[#3B241A] hover:bg-white"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
        </div>
      </div>
    </section>
  );

  if (config.site !== "live") return showComingSoon("Founders & Footsteps", true);
  if (controlledKey && config[controlledKey] !== "live") {
    return showComingSoon(SERVICE_LABELS[controlledKey] || "This service");
  }

  return <>{children}</>;
}
