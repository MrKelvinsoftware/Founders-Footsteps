// ──────────────────────────────────────────────────────────────────────────
// Price helpers for the marketplace filters.
//
// WHY THIS EXISTS
// The catalogue spans GH₵199 (accessories) to GH₵1,850,000 (wheel loaders).
// The old price filter was hard-coded to a 20,000 ceiling, which silently
// removed 17 of 153 products — including every Heavy Machinery item — before
// sorting ever ran, so "Price: high → low" could never show the real top
// price. The ceiling is now derived from the live catalogue, and the slider
// is logarithmic so both a GH₵300 charger and a GH₵1.8M loader are reachable.
// ──────────────────────────────────────────────────────────────────────────

/** Number of discrete positions on the slider track. */
export const SLIDER_STEPS = 1000;

/** Lowest value the slider can select (log scale needs a positive floor). */
export const PRICE_FLOOR = 100;

/**
 * Tolerant numeric parse for prices/ratings/counts.
 * Handles numbers, "8999", "8,999.00" and "GH₵ 8,999" — admin-entered values
 * are not guaranteed to be clean, and `parseFloat("8,999")` is just 8.
 * Anything unparseable becomes 0 so sorting never receives NaN.
 */
export function toNum(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const n = parseFloat(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Smallest "nice" number that is >= the largest price, so the slider's right
 * edge always means "no limit" and can never exclude a real product.
 */
export function priceCeiling(prices: number[]): number {
  const max = prices.reduce((m, p) => (p > m ? p : m), 0);
  if (max <= PRICE_FLOOR) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(max)));
  const step = magnitude / 10;
  return Math.ceil(max / step) * step;
}

/** Round a raw slider value to a human-friendly figure. */
function roundNice(price: number): number {
  const step = price < 1000 ? 10 : price < 10000 ? 50 : price < 100000 ? 500 : 5000;
  return Math.max(PRICE_FLOOR, Math.round(price / step) * step);
}

/** Slider position (0…SLIDER_STEPS) → price, on a logarithmic scale. */
export function posToPrice(pos: number, ceiling: number): number {
  if (pos >= SLIDER_STEPS) return ceiling;
  if (pos <= 0) return PRICE_FLOOR;
  const ratio = ceiling / PRICE_FLOOR;
  return Math.min(ceiling, roundNice(PRICE_FLOOR * Math.pow(ratio, pos / SLIDER_STEPS)));
}

/** Price → slider position (inverse of `posToPrice`). */
export function priceToPos(price: number, ceiling: number): number {
  if (price >= ceiling) return SLIDER_STEPS;
  if (price <= PRICE_FLOOR) return 0;
  const ratio = ceiling / PRICE_FLOOR;
  return Math.round((Math.log(price / PRICE_FLOOR) / Math.log(ratio)) * SLIDER_STEPS);
}

/** Quick-pick caps shown as chips; only those below the ceiling are useful. */
export const PRICE_PRESETS = [1000, 5000, 20000, 100000] as const;
