"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { normalizeBranding } from "@/lib/branding";
import {
  LayoutDashboard, Users, Package, Calendar, ShoppingCart, FileText, MapPin,
  TrendingUp, Menu, Home, LogOut, Mail, Tag, Plane, PenSquare, ChevronLeft,
  X, Palette, Receipt, Ship, Truck, Car, ChevronDown, ChevronRight,
  Wrench, Globe, Building2, Inbox, BarChart3, Settings, Image,
  Briefcase, MessageCircle, CreditCard, ClipboardList,
} from "lucide-react";
type NavItem = {
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { label: string; href: string; icon: React.ComponentType<{ className?: string }> }[];
};

const navGroups: { group: string; items: NavItem[] }[] = [
  {
    group: "Core",
    items: [
      { label: "Overview", href: "/admin", icon: LayoutDashboard },
      { label: "Reports", href: "/admin/reports", icon: BarChart3 },
      { label: "Customers", href: "/admin/customers", icon: Users },
    ],
  },
  {
    group: "Marketplace",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
      { label: "Products", href: "/admin/products", icon: Package },
    ],
  },
  {
    group: "Automotive",
    items: [
      { label: "Cars & Vehicles", href: "/admin/cars", icon: Car },
      { label: "Vehicle Inquiries", href: "/admin/bookings?type=car-rental", icon: FileText },
    ],
  },
  {
    group: "Services & Bookings",
    items: [
      { label: "All Bookings", href: "/admin/bookings", icon: Calendar },
      { label: "Services Overview", href: "/admin/services", icon: FileText },
      { label: "Trips", href: "/admin/trips", icon: Plane },
      { label: "Destinations", href: "/admin/destinations", icon: MapPin },
      { label: "Deals", href: "/admin/deals", icon: Tag },
      { label: "Graphic Design", href: "/admin/graphic-design", icon: Image },
    ],
  },
  {
    group: "Projects & Quotations",
    items: [
      { label: "Project Inquiries", href: "/admin/projects", icon: Briefcase },
      { label: "Quotations", href: "/admin/pos?type=quotation", icon: ClipboardList },
    ],
  },
  {
    group: "Logistics",
    items: [
      { label: "Shipments", href: "/admin/shipments", icon: Ship },
      { label: "Logistics CMS", href: "/admin/logistics", icon: Truck },
    ],
  },
  {
    group: "Real Estate",
    items: [
      { label: "Properties", href: "/admin/properties", icon: Building2 },
    ],
  },
  {
    group: "Customer Support",
    items: [
      { label: "Inbox / Broadcasts", href: "/admin/inbox", icon: Mail },
      { label: "Customer Messages", href: "/admin/messages", icon: MessageCircle },
    ],
  },
  {
    group: "Finance",
    items: [
      { label: "Quotations", href: "/admin/quotations", icon: FileText },
      { label: "POS / Receipts", href: "/admin/pos", icon: Receipt },
    ],
  },
  {
    group: "Content & Settings",
    items: [
      { label: "Content Editor", href: "/admin/content", icon: PenSquare },
      { label: "Branding", href: "/admin/branding", icon: Palette },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  // Publish the live sidebar width so the page content can reserve exactly
  // that much room. Content previously used a hard-coded lg:ml-64 (256px)
  // while the expanded sidebar is w-72 (288px) — a 32px overlap that clipped
  // the left edge of every admin page.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--ff-admin-sidebar", collapsed ? "80px" : "288px");
    return () => {
      root.style.removeProperty("--ff-admin-sidebar");
    };
  }, [collapsed]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [openSubMenus, setOpenSubMenus] = useState<Record<string, boolean>>({});
  const [branding, setBranding] = useState<{ logo?: string; logoMark?: string; brandName?: string; brandColor?: string } | null>(null);

  useEffect(() => {
    // Load branding for logo display — try localStorage first, then server
    try {
      const cached = localStorage.getItem("ff_branding");
      if (cached) setBranding(normalizeBranding(JSON.parse(cached)));
    } catch { /* ignore */ }
    fetch("/api/admin/branding")
      .then((r) => r.json())
      .then((d) => { if (d.ok && d.data) { const clean = normalizeBranding(d.data); setBranding(clean); localStorage.setItem("ff_branding", JSON.stringify(clean)); } })
      .catch(() => {});
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    router.push("/admin");
  }, [logout, router]);

  // Close the mobile drawer when the route changes, using React's documented
  // "adjust state during render" pattern (closes synchronously, no extra render).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  const isActive = (href?: string) => {
    if (!href) return false;
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  const toggleGroup = (group: string) => {
    setOpenGroups(prev => ({ ...prev, [group]: !prev[group] }));
  };

  const toggleSubMenu = (label: string) => {
    setOpenSubMenus(prev => ({ ...prev, [label]: !prev[label] }));
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo — mirrors the same logic as Navigation */}
      <div className="p-4 flex items-center gap-3 border-b border-slate-100 flex-shrink-0">
        {branding?.logo ? (
          <img src={branding.logo} alt={branding.brandName || "F&F"} className="h-8 max-w-[120px] object-contain flex-shrink-0" />
        ) : branding?.logoMark ? (
          <>
            <img src={branding.logoMark} alt="" className="w-9 h-9 rounded-lg object-cover flex-shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-bold text-sm leading-none truncate text-slate-900">{branding.brandName || "Founders & Footsteps"}</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400 mt-0.5">Control Room</p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-base text-white flex-shrink-0" style={{ backgroundColor: branding?.brandColor || "#2563eb" }}>
              {(branding?.brandName || "F").charAt(0).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-bold text-sm leading-none truncate text-slate-900">{branding?.brandName || "Founders & Footsteps"}</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400 mt-0.5">Control Room</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {navGroups.map((group) => {
          const isOpen = openGroups[group.group] !== false; // default open
          return (
            <div key={group.group} className="mb-1">
              {!collapsed && (
                <button
                  onClick={() => toggleGroup(group.group)}
                  className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] uppercase tracking-widest text-slate-400 font-semibold hover:text-slate-600 transition-colors"
                >
                  <span>{group.group}</span>
                  {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                </button>
              )}

              {(isOpen || collapsed) && group.items.map((item) => {
                if (item.children) {
                  const subOpen = openSubMenus[item.label] !== false;
                  const childActive = item.children.some(c => isActive(c.href));
                  return (
                    <div key={item.label}>
                      <button
                        onClick={() => toggleSubMenu(item.label)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm ${
                          childActive ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                        }`}
                        title={collapsed ? item.label : undefined}
                      >
                        <item.icon className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && (
                          <>
                            <span className="font-medium flex-1 text-left">{item.label}</span>
                            {subOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                          </>
                        )}
                      </button>
                      {!collapsed && subOpen && (
                        <div className="ml-7 mt-0.5 space-y-0.5 border-l border-slate-200 pl-3">
                          {item.children.map(child => (
                            <Link key={child.href} href={child.href}
                              className={`flex items-center gap-2 px-2 py-2 rounded-lg text-sm transition-all ${
                                isActive(child.href) ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              }`}>
                              <child.icon className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{child.label}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                const active = isActive(item.href);
                return (
                  <Link key={item.label} href={item.href!}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative ${
                      active ? "bg-slate-900 text-white shadow-sm" : "text-slate-700 hover:bg-slate-100"
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-400 rounded-r-full" />}
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-slate-100 space-y-1 flex-shrink-0">
        <Link href="/track" target="_blank"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-600 hover:bg-cyan-50 hover:text-cyan-700 text-sm transition-colors"
          title={collapsed ? "Track Shipment" : undefined}>
          <Globe className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Track Shipment</span>}
        </Link>
        <Link href="/"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-sm transition-colors"
          title={collapsed ? "Public Site" : undefined}>
          <Home className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Public Site</span>}
        </Link>
        <button onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-sm transition-colors"
          title={collapsed ? "Sign Out" : undefined}>
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-[60] p-2 rounded-lg bg-white border border-slate-200 shadow-sm text-slate-600 hover:bg-slate-50"
        aria-label="Open menu">
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[70] bg-black/40" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside className={`lg:hidden fixed inset-y-0 left-0 z-[80] w-72 bg-white border-r border-slate-200 transform transition-transform duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <button onClick={() => setMobileOpen(false)} className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
          <X className="w-5 h-5" />
        </button>
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex fixed inset-y-0 left-0 z-40 ${collapsed ? "w-20" : "w-72"} transition-all duration-300 bg-white border-r border-slate-200 flex-col`}>
        {sidebarContent}
        <button onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-50 shadow-sm z-50">
          <ChevronLeft className={`w-3.5 h-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </aside>

      {/* Spacer */}
      <div className={`hidden lg:block flex-shrink-0 ${collapsed ? "w-20" : "w-72"} transition-all duration-300`} />
    </>
  );
}
