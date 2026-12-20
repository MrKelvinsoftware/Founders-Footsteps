"use client";

// ──────────────────────────────────────────────────────────────────────────
// Cart & Wishlist storage helpers
//
// Centralises all localStorage reads/writes for the cart (ff_cart) and
// wishlist (ff_wishlist) so every component stays in sync. Each write
// dispatches a custom DOM event that the Navigation header listens to,
// keeping the cart/wishlist badges live without a React context.
// ──────────────────────────────────────────────────────────────────────────

export type CartItem = {
  id: string;
  name: string;
  slug: string;
  price: number;
  quantity: number;
  image: string;
};

const CART_KEY = "ff_cart";
const WISHLIST_KEY = "ff_wishlist";

export const CART_EVENT = "ff_cart_update";
export const WISHLIST_EVENT = "ff_wishlist_update";

function dispatch(name: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(name));
  }
}

// ── Cart ────────────────────────────────────────────────────────────────────

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]") as CartItem[];
  } catch {
    return [];
  }
}

export function getCartCount(): number {
  return getCart().reduce((sum, i) => sum + i.quantity, 0);
}

export function addToCart(product: {
  id: string;
  name: string;
  slug: string;
  price: number;
  quantity?: number;
  image?: string;
}): void {
  const cart = getCart();
  const existing = cart.find((i) => i.id === product.id);
  if (existing) {
    existing.quantity += product.quantity ?? 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      quantity: product.quantity ?? 1,
      image: product.image ?? "",
    });
  }
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  dispatch(CART_EVENT);
}

export function removeFromCart(id: string): void {
  const cart = getCart().filter((i) => i.id !== id);
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  dispatch(CART_EVENT);
}

export function clearCart(): void {
  localStorage.removeItem(CART_KEY);
  dispatch(CART_EVENT);
}

// ── Wishlist ───────────────────────────────────────────────────────────────

export function getWishlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}

export function isWishlisted(id: string): boolean {
  return getWishlist().includes(id);
}

export function toggleWishlist(id: string): boolean {
  const wl = getWishlist();
  if (wl.includes(id)) {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wl.filter((x) => x !== id)));
    dispatch(WISHLIST_EVENT);
    return false;
  } else {
    wl.push(id);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wl));
    dispatch(WISHLIST_EVENT);
    return true;
  }
}

export function clearWishlist(): void {
  localStorage.removeItem(WISHLIST_KEY);
  dispatch(WISHLIST_EVENT);
}
