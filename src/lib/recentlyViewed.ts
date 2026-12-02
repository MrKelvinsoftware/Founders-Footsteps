"use client";

// ──────────────────────────────────────────────────────────────────────────
// Recently-viewed products.
//
// Stored locally per browser (there is no per-user server column for this),
// which keeps it private to the device and requires no migration. Only the
// product's stable id + the display fields the card needs are kept — no
// invented data: price/stock are re-read from the catalogue when rendered.
// ──────────────────────────────────────────────────────────────────────────

export type RecentEntry = {
  id: string;
  name: string;
  slug: string;
  price: string;
  image?: string;
  category?: string;
  viewedAt: number;
};

const KEY = "ff_recently_viewed";
export const RECENT_EVENT = "ff_recently_viewed_update";
const MAX = 12;

export function getRecentlyViewed(): RecentEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? (raw as RecentEntry[]) : [];
  } catch {
    return [];
  }
}

/**
 * Record a product view.
 * Newest first, duplicates collapsed (a product you re-view moves to the
 * front rather than appearing twice), capped at `MAX` entries.
 */
export function recordProductView(entry: Omit<RecentEntry, "viewedAt">): void {
  if (typeof window === "undefined" || !entry?.id) return;
  try {
    const rest = getRecentlyViewed().filter((e) => e.id !== entry.id);
    const next: RecentEntry[] = [{ ...entry, viewedAt: Date.now() }, ...rest].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(RECENT_EVENT));
  } catch {
    /* storage full/blocked — never break navigation */
  }
}

/** Remove a single entry. */
export function clearRecentlyViewed(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new CustomEvent(RECENT_EVENT));
  } catch {
    /* ignore */
  }
}
