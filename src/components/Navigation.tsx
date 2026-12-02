"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Menu, X, ShoppingCart, ChevronDown, LogOut, LayoutDashboard,
  Home, Car, Utensils, Plane, Scissors, Truck, Wrench, ShoppingBag,
  Inbox, Palette, Heart, User,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getCartCount, getWishlist, CART_EVENT, WISHLIST_EVENT } from "@/lib/cartStorage";
import { normalizeBranding } from "@/lib/branding";

type BrandingData = {
  logo?: string;
  logoMark?: string;
  brandName?: string;
  tagline?: string;
  brandColor?: string;
};

const serviceLinks = [
  { name: "Construction",      slug: "/services/construction",    icon: Home,       color: "#A8794E" },
  { name: "Car Services",      slug: "/services/car-rental",      icon: Car,        color: "#A8794E" },
  { name: "Catering & Events", slug: "/services/catering-events", icon: Utensils,   color: "#A8794E" },
  { name: "Travel & Trips",    slug: "/services/travel-trips",    icon: Plane,      color: "#A8794E" },
  { name: "Salon & Beauty",    slug: "/services/salon-beauty",    icon: Scissors,   color: "#A8794E" },
  { name: "Logistics",         slug: "/services/logistics",       icon: Truck,      color: "#A8794E" },
  { name: "Tech Repairs",      slug: "/services/tech-repairs",    icon: Wrench,     color: "#A8794E" },
  { name: "Graphic Design",    slug: "/services/graphic-design",  icon: Palette,    color: "#A8794E" },
  { name: "Marketplace",       slug: "/marketplace",              icon: ShoppingBag, color: "#A8794E" },
];

export default function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [unreadInbox, setUnreadInbox] = useState(0);
  const [branding, setBranding] = useState<BrandingData>({});
  const servicesRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load branding
    try { const c = localStorage.getItem("ff_branding"); if (c) setBranding(normalizeBranding(JSON.parse(c))); } catch { /* ignore */ }
    fetch("/api/admin/branding").then(r => r.json()).then(d => { if (d.ok && d.data) { const clean = normalizeBranding(d.data); setBranding(clean); try { localStorage.setItem("ff_branding", JSON.stringify(clean)); } catch { /* ignore */ } } }).catch(() => {});

    // Scroll
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    onScroll();

    // Cart / wishlist badges
    const syncCart = () => setCartCount(getCartCount());
    const syncWishlist = () => setWishlistCount(getWishlist().length);
    syncCart(); syncWishlist();
    window.addEventListener(CART_EVENT, syncCart);
    window.addEventListener(WISHLIST_EVENT, syncWishlist);
    window.addEventListener("storage", (e) => { if (e.key === "ff_cart") syncCart(); if (e.key === "ff_wishlist") syncWishlist(); });

    // Close dropdowns on outside click
    const onClick = (e: MouseEvent) => {
      if (servicesRef.current && !servicesRef.current.contains(e.target as Node)) setServicesOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    };
    document.addEventListener("mousedown", onClick);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(CART_EVENT, syncCart);
      window.removeEventListener(WISHLIST_EVENT, syncWishlist);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    if (user) {
      fetch("/api/inbox?count=true").then(r => r.json()).then(d => setUnreadInbox(d.unreadCount || 0)).catch(() => {});
    }
  }, [user]);

  // Close transient menus when the route changes.
  // The previous effect depended on `router`, which is a stable object, so it only
  // ran once on mount and menus were never actually closed on navigation. Using the
  // pathname plus React's documented "adjust state during render" pattern closes
  // them synchronously on route change without an extra render pass.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setServicesOpen(false);
    setUserOpen(false);
  }

  const handleLogout = useCallback(() => { logout(); setUserOpen(false); setMobileOpen(false); router.push("/"); }, [logout, router]);

  // ── Logo rendering ────────────────────────────────────────────────────────
  // ── Single-logo rule ──────────────────────────────────────────────────────
  // A full `logo` renders ALONE (no mark, no name beside it) so the brand only
  // appears once in the header. No CSS filter is applied: inverting a logo that
  // has its own baked-in background produced a solid white box.
  const logoEl = branding.logo ? (
    <img src={branding.logo} alt={branding.brandName || "Founders & Footsteps"} className="h-10 max-w-[180px] object-contain transition-all" />
  ) : branding.logoMark ? (
    <div className="flex items-center gap-2.5">
      <img src={branding.logoMark} alt="" className="w-8 h-8 rounded-lg object-cover" />
      <span className={`font-bold text-sm hidden sm:block transition-colors ${scrolled ? "text-[#3B241A]" : "text-white"}`}>{branding.brandName || "Founders & Footsteps"}</span>
    </div>
  ) : (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-sm" style={{ backgroundColor: branding.brandColor || "#2563eb" }}>
        {(branding.brandName || "F").charAt(0).toUpperCase()}
      </div>
      <span className={`font-bold text-sm hidden sm:block transition-colors ${scrolled ? "text-[#3B241A]" : "text-white"}`}>{branding.brandName || "Founders & Footsteps"}</span>
    </div>
  );

  const linkCls = `text-sm font-medium transition-colors ${scrolled ? "text-[#3B241A] hover:text-[#3B241A]" : "text-white/80 hover:text-white"}`;
  const iconBtnCls = `relative p-2 rounded-lg transition-colors ${scrolled ? "text-[#3B241A]/75 hover:bg-[#DCCBB5]/60" : "text-white/80 hover:bg-white/10"}`;

  return (
    <>
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-200 ${scrolled ? "bg-white shadow-sm border-b border-[#DCCBB5]" : "bg-transparent"}`}>
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">

          {/* Logo */}
          <Link href="/" className="flex-shrink-0">{logoEl}</Link>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-1">
            <Link href="/" className={`${linkCls} px-3 py-2 rounded-lg`}>Home</Link>

            {/* Services dropdown */}
            <div className="relative" ref={servicesRef}>
              <button
                onClick={() => setServicesOpen(!servicesOpen)}
                className={`${linkCls} px-3 py-2 rounded-lg flex items-center gap-1`}
              >
                Services <ChevronDown className={`w-3.5 h-3.5 transition-transform ${servicesOpen ? "rotate-180" : ""}`} />
              </button>
              {servicesOpen && (
                <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl shadow-[#3B241A]/10/80 border border-[#DCCBB5] p-3 grid grid-cols-1 gap-0.5">
                  {serviceLinks.map((s) => (
                    <Link
                      key={s.slug}
                      href={s.slug}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#F5EBDD] transition-colors group"
                    >
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${s.color}18` }}>
                        <s.icon className="w-3.5 h-3.5" style={{ color: s.color }} />
                      </div>
                      <span className="text-sm font-medium text-[#3B241A] group-hover:text-[#3B241A]">{s.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link href="/marketplace" className={`${linkCls} px-3 py-2 rounded-lg`}>Marketplace</Link>
            <Link href="/about" className={`${linkCls} px-3 py-2 rounded-lg`}>About</Link>
            <Link href="/contact" className={`${linkCls} px-3 py-2 rounded-lg`}>Contact</Link>
          </div>

          {/* Right icons */}
          <div className="flex items-center gap-1">
            {/* Inbox */}
            {user && (
              <Link href="/inbox" className={iconBtnCls}>
                <Inbox className="w-5 h-5" />
                {unreadInbox > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{unreadInbox > 9 ? "9+" : unreadInbox}</span>}
              </Link>
            )}

            {/* Wishlist */}
            <Link href="/favorites" className={iconBtnCls} aria-label="Wishlist">
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-pink-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{wishlistCount > 9 ? "9+" : wishlistCount}</span>}
            </Link>

            {/* Cart */}
            <Link href="/cart" className={iconBtnCls} aria-label="Cart">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#A8794E] text-white text-[9px] font-bold rounded-full flex items-center justify-center">{cartCount > 9 ? "9+" : cartCount}</span>}
            </Link>

            {/* User */}
            {user ? (
              <div className="relative hidden lg:block" ref={userRef}>
                <button onClick={() => setUserOpen(!userOpen)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-colors ${scrolled ? "bg-[#DCCBB5]/60 text-[#3B241A] hover:bg-[#DCCBB5]" : "bg-white/10 text-white hover:bg-white/20"}`}>
                  <div className="w-6 h-6 rounded-full bg-[#3B241A] text-white flex items-center justify-center text-xs font-bold">{user.firstName?.charAt(0)}</div>
                  <span className="text-sm font-medium hidden xl:block">{user.firstName}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {userOpen && (
                  <div className="absolute top-full right-0 mt-2 w-52 bg-white rounded-2xl shadow-2xl shadow-[#3B241A]/10/80 border border-[#DCCBB5] py-2">
                    <div className="px-4 py-2.5 border-b border-[#DCCBB5] mb-1">
                      <p className="font-semibold text-[#3B241A] text-sm">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-[#3B241A]/50 truncate">{user.email}</p>
                    </div>
                    {isAdmin && <Link href="/admin" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#A8794E] hover:bg-[#F5EBDD] transition-colors" onClick={() => setUserOpen(false)}><LayoutDashboard className="w-4 h-4" /> Admin Portal</Link>}
                    <Link href="/account" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#3B241A] hover:bg-[#F5EBDD] transition-colors" onClick={() => setUserOpen(false)}><User className="w-4 h-4" /> My Account</Link>
                    <Link href="/inbox" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#3B241A] hover:bg-[#F5EBDD] transition-colors" onClick={() => setUserOpen(false)}><Inbox className="w-4 h-4" /> Inbox {unreadInbox > 0 && <span className="ml-auto text-xs bg-red-100 text-red-600 rounded-full px-1.5">{unreadInbox}</span>}</Link>
                    <div className="border-t border-[#DCCBB5] mt-1 pt-1">
                      <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"><LogOut className="w-4 h-4" /> Sign Out</button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/auth/signin" className={`hidden lg:flex items-center px-5 py-2 rounded-full text-sm font-semibold transition-colors ${scrolled ? "bg-[#3B241A] text-[#F5EBDD] hover:bg-[#A8794E]" : "bg-white text-[#3B241A] hover:bg-[#DCCBB5]"}`}>
                Sign In
              </Link>
            )}

            {/* Mobile hamburger */}
            <button onClick={() => setMobileOpen(!mobileOpen)} className={`lg:hidden p-2 rounded-lg transition-colors ${scrolled ? "text-[#3B241A] hover:bg-[#DCCBB5]/60" : "text-white/90 hover:bg-white/10"}`} aria-label="Menu">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-[#3B241A]/70" onClick={() => setMobileOpen(false)} />
          <div className="absolute top-0 right-0 h-full w-80 max-w-[85vw] bg-white shadow-2xl overflow-y-auto">
            {/* Drawer header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCCBB5]">
              <div className="flex items-center gap-2.5">
                {branding.logoMark
                  ? <img src={branding.logoMark} alt="" className="w-8 h-8 rounded-lg object-cover" />
                  : <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-sm" style={{ backgroundColor: branding.brandColor || "#2563eb" }}>{(branding.brandName || "F").charAt(0)}</div>
                }
                <span className="font-bold text-[#3B241A] text-sm">{branding.brandName || "Founders & Footsteps"}</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="p-2 hover:bg-[#DCCBB5]/60 rounded-lg"><X className="w-4 h-4 text-[#3B241A]/70" /></button>
            </div>

            <nav className="p-4 space-y-0.5">
              <Link href="/" className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#3B241A] hover:bg-[#F5EBDD] font-medium text-sm" onClick={() => setMobileOpen(false)}>
                <Home className="w-4 h-4 text-[#3B241A]/50" /> Home
              </Link>

              <div className="pt-2 pb-1 px-4 text-[10px] uppercase tracking-widest text-[#3B241A]/50 font-semibold">Services</div>
              {serviceLinks.map((s) => (
                <Link key={s.slug} href={s.slug} className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-[#3B241A] hover:bg-[#F5EBDD] text-sm" onClick={() => setMobileOpen(false)}>
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${s.color}18` }}>
                    <s.icon className="w-3 h-3" style={{ color: s.color }} />
                  </div>
                  {s.name}
                </Link>
              ))}

              <div className="border-t border-[#DCCBB5] my-2" />
              <Link href="/about" className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#3B241A] hover:bg-[#F5EBDD] font-medium text-sm" onClick={() => setMobileOpen(false)}>About Us</Link>
              <Link href="/contact" className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#3B241A] hover:bg-[#F5EBDD] font-medium text-sm" onClick={() => setMobileOpen(false)}>Contact</Link>
              <Link href="/favorites" className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#3B241A] hover:bg-[#F5EBDD] font-medium text-sm" onClick={() => setMobileOpen(false)}><Heart className="w-4 h-4 text-pink-500" /> Wishlist</Link>
              <Link href="/cart" className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#3B241A] hover:bg-[#F5EBDD] font-medium text-sm" onClick={() => setMobileOpen(false)}><ShoppingCart className="w-4 h-4 text-[#A8794E]" /> Cart {cartCount > 0 && <span className="ml-auto text-xs bg-[#DCCBB5] text-[#3B241A] font-bold rounded-full px-2">{cartCount}</span>}</Link>

              <div className="border-t border-[#DCCBB5] my-2" />
              {user ? (
                <>
                  <div className="px-4 py-2"><p className="font-semibold text-[#3B241A] text-sm">{user.firstName} {user.lastName}</p><p className="text-xs text-[#3B241A]/50">{user.email}</p></div>
                  {isAdmin && <Link href="/admin" className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#A8794E] hover:bg-[#F5EBDD] font-medium text-sm" onClick={() => setMobileOpen(false)}><LayoutDashboard className="w-4 h-4" /> Admin Portal</Link>}
                  <Link href="/account" className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#3B241A] hover:bg-[#F5EBDD] font-medium text-sm" onClick={() => setMobileOpen(false)}><User className="w-4 h-4" /> My Account</Link>
                  <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 font-medium text-sm"><LogOut className="w-4 h-4" /> Sign Out</button>
                </>
              ) : (
                <Link href="/auth/signin" className="block px-4 py-3 rounded-xl bg-[#3B241A] text-[#F5EBDD] text-center font-semibold text-sm" onClick={() => setMobileOpen(false)}>Sign In / Register</Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
