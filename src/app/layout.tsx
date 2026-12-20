import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import LayoutShell from "@/components/LayoutShell";
import PaystackPreloader from "@/components/PaystackPreloader";

/**
 * Browser chrome + mobile browser theming.
 *
 * `themeColor` colours the Safari/Chrome address bar and the Android status
 * bar so the app matches the brown/cream brand instead of defaulting to
 * white. Previously the site shipped no viewport export at all, so mobile
 * visitors saw a jarring white bar above the brown header.
 */
export const viewport: Viewport = {
  themeColor: "#3B241A",
  width: "device-width",
  initialScale: 1,
};

export const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const vercelHost = process.env.VERCEL_URL?.trim();
const metadataBaseUrl = (() => {
  try {
    if (configuredSiteUrl) return new URL(configuredSiteUrl);
    if (vercelHost) return new URL(`https://${vercelHost}`);
  } catch { /* use safe non-production fallback */ }
  return new URL("http://localhost:3000");
})();

const metadata: Metadata = {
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
  metadataBase: metadataBaseUrl,
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: metadataBaseUrl.origin,
    siteName: "Founders & Footsteps",
    title: "Founders & Footsteps — Ghana's Multi-Service Platform",
    description: "Explore products and business services from Founders & Footsteps in Ghana.",
    // Raster, not SVG: social crawlers (Facebook/Twitter/WhatsApp) ignore SVG,
    // so the previous /images/logo.svg preview never rendered. Declared at the
    // file's true pixel size, which matches the 1.9:1 social preview ratio.
    images: [{ url: "/images/og-cover.jpg", width: 1730, height: 909, alt: "Founders & Footsteps" }],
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
  // NOTE: no canonical here. `alternates` on the ROOT layout is inherited by
  // every page, so setting it here made all 80 routes claim the homepage as
  // their canonical URL. Each page now declares its own (see page metadata).
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#F5EBDD] text-[#3B241A] antialiased">
        <AuthProvider>
          {/* Preload Paystack so checkout opens instantly */}
          <PaystackPreloader />
          <LayoutShell>{children}</LayoutShell>
        </AuthProvider>
      </body>
    </html>
  );
}
