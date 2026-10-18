import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import LayoutShell from "@/components/LayoutShell";
import PaystackPreloader from "@/components/PaystackPreloader";

export const metadata: Metadata = {
  title: "Founders & Footsteps — Apex Lifestyle Syndicate",
  description: "One platform for all your needs — Car Rental, Construction, Events, Travel, Salon & Beauty, Logistics, Tech Repairs, and Marketplace. Accra, Ghana.",
  keywords: "car rental Ghana, construction Accra, catering events Ghana, travel trips Ghana, salon beauty, logistics, tech repairs, marketplace Ghana",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          {/* Preload Paystack so checkout opens instantly */}
          <PaystackPreloader />
          <LayoutShell>{children}</LayoutShell>
        </AuthProvider>
      </body>
    </html>
  );
}
