"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import AdminSidebar from "@/components/AdminSidebar";
import { usePathname, useRouter } from "next/navigation";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isAdmin, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isLoginPage = pathname === "/admin";

  // Redirect unauthenticated users away from sub-pages
  useEffect(() => {
    if (isLoading) return; // Wait until auth resolves
    if (!isLoginPage && (!user || !isAdmin)) {
      const next = encodeURIComponent(pathname);
      router.replace(`/admin?next=${next}`);
    }
  }, [isLoading, user, isAdmin, isLoginPage, pathname, router]);

  // ── Loading screen ─────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg animate-pulse">
            F
          </div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Loading…</p>
        </div>
      </div>
    );
  }

  // ── Login portal (/admin) ──────────────────────────────────────
  if (isLoginPage) {
    // Authenticated admin on the login page → show full dashboard layout
    if (user && isAdmin) {
      return (
        <div className="min-h-screen bg-[#eaeef5] flex">
          <AdminSidebar />
          <div className="flex-1 min-w-0 lg:ml-[var(--ff-admin-sidebar,288px)]">{children}</div>
        </div>
      );
    }
    // Not authenticated → show the login portal (admin/page.tsx handles the UI)
    return <>{children}</>;
  }

  // ── Admin sub-pages ────────────────────────────────────────────
  // Show placeholder while redirect is in-flight (useEffect above handles it)
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-white/10 border-t-white/40 rounded-full animate-spin" />
      </div>
    );
  }

  // ── Authenticated admin sub-page ───────────────────────────────
  return (
    <div className="min-h-screen bg-[#eaeef5] flex">
      <AdminSidebar />
      <div className="flex-1 min-w-0 lg:ml-[var(--ff-admin-sidebar,288px)]">{children}</div>
    </div>
  );
}
