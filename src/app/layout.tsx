import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import LayoutShell from "@/components/LayoutShell";
import PaystackPreloader from "@/components/PaystackPreloader";

export const metadata: Metadata = {
  title: {
    default: "Founders & Footsteps — Multi-Service Business Platform | Ghana",
    template: "%s | Founders & Footsteps",
  },
  description: "Ghana's all-in-one business platform. Buy products, rent cars, buy vehicles, book services, order spare parts, commission software, plan events, travel, and more. Based in Accra.",
  keywords: [
    "car rental Ghana", "buy car Ghana", "spare parts Accra",
    "construction Accra", "catering events Ghana", "travel trips Ghana",
    "salon beauty Accra", "logistics Ghana", "tech repairs Accra",
    "marketplace Ghana", "Founders Footsteps", "online shopping Ghana",
  ],
  metadataBase: new URL("https://founders-footsteps.vercel.app"),
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: "https://founders-footsteps.vercel.app",
    siteName: "Founders & Footsteps",
    title: "Founders & Footsteps — Ghana's Multi-Service Platform",
    description: "One trusted brand for construction, car rentals, vehicle sales, events, travel, tech repairs, marketplace, logistics, salon, and graphic design.",
    images: [{ url: "/images/logo.svg", width: 1200, height: 630, alt: "Founders & Footsteps" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Founders & Footsteps",
    description: "Ghana's all-in-one business platform.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  alternates: {
    canonical: "https://founders-footsteps.vercel.app",
  },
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
