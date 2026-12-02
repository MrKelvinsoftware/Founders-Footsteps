import type { Metadata } from "next";

// Metadata lives here because `page.tsx` is a client component — Next.js
// does not allow `export const metadata` from "use client" modules.
export const metadata: Metadata = {
  title: "Privacy Policy — Founders & Footsteps",
  description:
    "How Founders & Footsteps collects, uses and protects your personal data, and the rights you have over it.",
  alternates: { canonical: "/privacy" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
