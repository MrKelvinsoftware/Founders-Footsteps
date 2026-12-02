import type { Metadata } from "next";

// Metadata lives here because `page.tsx` is a client component — Next.js does
// not allow `export const metadata` from a "use client" module.
export const metadata: Metadata = {
  title: "Car Rental & Vehicle Sales in Ghana — Founders & Footsteps",
  description:
    "Rent a car or buy a vehicle in Ghana. Transparent daily rates, security deposit, insurance and mileage policy. Check availability before you book.",
  alternates: { canonical: "/services/car-rental" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
