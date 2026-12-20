"use client";

import { usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import ServiceLaunchGuard from "@/components/ServiceLaunchGuard";
import type { ReactNode } from "react";

export default function LayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <Navigation />
      {/* Bottom padding reserves room for the fixed mobile nav so it never
          covers content; --ff-bottom-nav is set by MobileBottomNav itself. */}
      <main className="min-h-screen pb-[calc(var(--ff-bottom-nav,0px)+env(safe-area-inset-bottom))] lg:pb-0">
        <ServiceLaunchGuard>{children}</ServiceLaunchGuard>
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
