import type { Metadata } from "next";

// Metadata lives here because `page.tsx` is a client component — Next.js
// does not allow `export const metadata` from "use client" modules.
export const metadata: Metadata = {
  title: "Contact Us — Founders & Footsteps | Accra, Ghana",
  description:
    "Get in touch with Founders & Footsteps. Call, WhatsApp or visit us in Accra, Ghana. We respond to enquiries within 2 hours during business hours.",
  alternates: { canonical: "/contact" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
