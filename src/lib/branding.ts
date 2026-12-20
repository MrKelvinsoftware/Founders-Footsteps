/**
 * Branding helpers.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * THE SINGLE-LOGO RULE
 * ─────────────────────────────────────────────────────────────────────────
 * The admin can upload two kinds of brand image:
 *   • `logo`     — a full/rectangular logo, rendered ON ITS OWN
 *   • `logoMark` — a small square icon, rendered BESIDE the brand name
 *
 * They are mutually exclusive. If both are populated the site ends up with
 * two brand images on screen (a second logo in the nav, mobile drawer,
 * footer and admin), which is the "two logos instead of one" bug.
 *
 * `normalizeBranding()` enforces the invariant: `logo` always wins and
 * `logoMark` is dropped whenever a full logo exists. Call it on every read
 * and every write so bad data can never reach the UI again.
 */

export type Branding = {
  logo?: string;
  logoMark?: string;
  brandName?: string;
  tagline?: string;
  brandColor?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  footerText?: string;
  [key: string]: unknown;
};

/** True when `logo` should be treated as present and usable. */
export function hasFullLogo(b?: Branding | null): boolean {
  return typeof b?.logo === "string" && b.logo.trim().length > 0;
}

/**
 * Enforce the single-logo invariant on a branding record.
 * Returns a new object; never mutates the input.
 */
export function normalizeBranding<T extends Branding>(b: T): T {
  if (!b || typeof b !== "object") return b;
  if (!hasFullLogo(b)) return b;
  // A full logo exists → the mark must not render anywhere.
  const { logoMark: _drop, ...rest } = b as T & { logoMark?: string };
  return { ...rest, logoMark: "" } as T;
}

/**
 * Which image + text to render for a brand, given the current branding.
 * Mirrors the priority used by Navigation, Footer, AdminSidebar and the
 * sign-in page so every surface is consistent.
 */
export function resolveBrand(b?: Branding | null): {
  src?: string;
  /** "full" = rectangular logo shown alone, "mark" = icon + name, "initial" = generated initial + name */
  mode: "full" | "mark" | "initial";
  name: string;
  tagline?: string;
  color: string;
  initial: string;
} {
  const name = b?.brandName || "Founders & Footsteps";
  return {
    src: hasFullLogo(b) ? (b!.logo as string) : (b?.logoMark || undefined),
    mode: hasFullLogo(b) ? "full" : b?.logoMark ? "mark" : "initial",
    name,
    tagline: b?.tagline,
    color: b?.brandColor || "#2563eb",
    initial: (b?.brandName || "F").charAt(0).toUpperCase(),
  };
}
