"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, LayoutGrid, ShoppingCart, Heart, User } from "lucide-react";
import { getCartCount, getWishlist, CART_EVENT, WISHLIST_EVENT } from "@/lib/cartStorage";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/marketplace", label: "Categories", icon: LayoutGrid },
  { href: "/cart", label: "Cart", icon: ShoppingCart, badge: "cart" as const },
  { href: "/favorites", label: "Wishlist", icon: Heart, badge: "wish" as const },
  { href: "/account", label: "Account", icon: User },
];

/**
 * Fixed mobile bottom navigation (Home · Categories · Cart · Wishlist · Account).
 *
 *  • Highlights the active route.
 *  • Live cart/wishlist counts via the existing cart events — no new store.
 *  • Adds bottom padding to <main> so it never covers page content, and
 *    respects iPhone safe-area insets.
 *  • Hidden on desktop (lg+) and on /admin, where the sidebar already owns
 *    navigation.
 */
export default function MobileBottomNav() {
  const pathname = usePathname();
  const [cart, setCart] = useState(0);
  const [wish, setWish] = useState(0);

  useEffect(() => {
    const sync = () => {
      setCart(getCartCount());
      setWish(getWishlist().length);
    };
    sync();
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener(WISHLIST_EVENT, sync);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "ff_cart" || e.key === "ff_wishlist") sync();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const hidden = pathname.startsWith("/admin");

  // Reserve space for the bar so content is never obscured.
  useEffect(() => {
    if (hidden) return;
    const prev = document.documentElement.style.getPropertyValue("--ff-bottom-nav");
    document.documentElement.style.setProperty("--ff-bottom-nav", "64px");
    return () => document.documentElement.style.setProperty("--ff-bottom-nav", prev || "0px");
  }, [hidden]);

  if (hidden) return null;

  return (
    <nav
      aria-label="Mobile"
      className="lg:hidden fixed inset-x-0 bottom-0 z-[70] border-t border-slate-200 bg-white/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.25)]"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map((it) => {
          const active = it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
          const count = it.badge === "cart" ? cart : it.badge === "wish" ? wish : 0;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold transition-colors ${
                  active ? "text-blue-600" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {/* Active indicator pill */}
                <span
                  className={`absolute top-0 h-[3px] w-8 rounded-b-full transition-all duration-300 ${
                    active ? "bg-blue-600 opacity-100" : "opacity-0"
                  }`}
                />
                <span className="relative">
                  <it.icon className={`w-[22px] h-[22px] ${active ? "stroke-[2.4]" : "stroke-[1.8]"}`} />
                  {count > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold grid place-items-center leading-none">
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-full px-0.5">{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
