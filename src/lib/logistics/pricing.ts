// ──────────────────────────────────────────────────────────────────────────
// Logistics pricing engine.
//
// Principles (agreed with the business):
//   1. Price the journey, not a flat zone. Distance is the main cost driver,
//      so a short hop costs less than a cross-country haul.
//   2. Never hide a charge. Every component is its own breakdown line.
//   3. Same-day is only sold where it can physically be done — eligibility is
//      computed from distance + dispatch cut-off, and the customer is told
//      BEFORE booking (never after payment).
//   4. International freight is priced in USD (carrier rates are USD) and
//      converted at the live USD→GHS rate, shown on the quote.
//   5. Fragility is assessed, not flat-rated. A flat GH₵20/item overcharges
//      a phone in a sturdy box and undercharges a crate of glassware. The
//      risk model below prices handling from the item, its packaging, its
//      value and the length of the journey.
// ──────────────────────────────────────────────────────────────────────────

import { transitDaysFor, type RouteEstimate } from "./geo";

export type DomesticSpeed = "sameDay" | "nextDay" | "standard";

export type BreakdownLine = { label: string; amount: number };

/** Dispatch cut-off (Ghana time) for same-day collection. */
export const SAME_DAY_CUTOFF_HOUR = 14;
/** Longest route we will sell as same-day, in road km. */
export const SAME_DAY_MAX_KM = 150;
/** Longest route we will sell as next-day, in road km. */
export const NEXT_DAY_MAX_KM = 480;

/** Per-kilometre rates by service level (GH₵/km). */
const PER_KM: Record<DomesticSpeed, number> = {
  sameDay: 0.85,
  nextDay: 0.62,
  standard: 0.42,
};

/** Fixed dispatch + handling fee by service level (GH₵). */
const BASE_FEE: Record<DomesticSpeed, number> = {
  sameDay: 45,
  nextDay: 35,
  standard: 25,
};

/**
 * First kilograms included in the base fee, per item.
 * Raised from 2kg to 10kg: a delivery van carries that without extra effort,
 * so the common 5–8kg parcel no longer attracts a weight line at all.
 */
const INCLUDED_KG = 10;
/** Extra-weight rate per kg beyond the included allowance (GH₵/kg). */
const EXTRA_KG_RATE: Record<DomesticSpeed, number> = {
  sameDay: 3,
  nextDay: 2.5,
  standard: 2,
};

/**
 * Fuel & road levy removed — it was an 8% line the customer could not act on
 * and it sat on top of a distance charge that already prices fuel in.
 * (Kept as a zero constant only so any lingering import still resolves.)
 */
export const FUEL_LEVY_PCT = 0;

/** Insurance premium on the delivery fee when selected. */
export const DOMESTIC_INSURANCE_PCT = 5;

// ──────────────────────────────────────────────────────────────────────────
// Fragile / handling risk assessment
// ──────────────────────────────────────────────────────────────────────────

export type ItemCategory =
  | "general"
  | "documents"
  | "electronics"
  | "glass"
  | "liquids"
  | "furniture"
  | "machinery"
  | "perishable";

export type Packaging = "sturdy" | "basic" | "none";

export type FragilityInput = {
  category: ItemCategory;
  packaging: Packaging;
  /** Declared value in GH₵ (0 = not declared). */
  declaredValue: number;
  weightKg: number;
  items: number;
  roadKm: number;
};

export type FragilityLevel = "standard" | "careful" | "fragile" | "high-risk";

export type FragilityAssessment = {
  /** 0–100 risk score. */
  score: number;
  level: FragilityLevel;
  label: string;
  /** Handling fee in GH₵ (0 for standard). */
  fee: number;
  /** Packaging service fee in GH₵ (we pack it for you). */
  packagingFee: number;
  /** Human-readable reasons, shown to the customer. */
  reasons: string[];
  /** Whether insurance is strongly recommended. */
  insuranceRecommended: boolean;
};

const CATEGORY_RISK: Record<ItemCategory, number> = {
  general: 0,
  documents: 0,
  electronics: 30,
  glass: 45,
  liquids: 28,
  furniture: 16,
  machinery: 10,
  perishable: 24,
};

const CATEGORY_LABEL: Record<ItemCategory, string> = {
  general: "General goods",
  documents: "Documents",
  electronics: "Electronics / screens",
  glass: "Glass, ceramics & mirrors",
  liquids: "Liquids & oils",
  furniture: "Furniture",
  machinery: "Machinery & heavy parts",
  perishable: "Perishable / food",
};

/** Packaging-service fee per item when we must pack it (GH₵). */
const PACKAGING_FEE_PER_ITEM = 30;

export const ITEM_CATEGORIES = Object.keys(CATEGORY_LABEL) as ItemCategory[];
export const CATEGORY_LABELS = CATEGORY_LABEL;

/**
 * Assess handling risk from the item, its packaging, its value and the
 * length of the journey — instead of a flat per-item charge.
 *
 * Fee bands (as % of the delivery fee, with sensible floors):
 *   standard  (0–19)   no handling fee
 *   careful   (20–39)  4%  (min GH₵15)
 *   fragile   (40–69)  9%  (min GH₵35)
 *   high-risk (70+)    14% (min GH₵75)
 */
export function assessFragility(input: FragilityInput): FragilityAssessment {
  const reasons: string[] = [];
  let score = CATEGORY_RISK[input.category] ?? 0;

  if (input.category !== "general" && input.category !== "documents") {
    reasons.push(`${CATEGORY_LABEL[input.category]} needs careful handling`);
  }

  if (input.packaging === "none") {
    score += 25;
    reasons.push("No protective packaging supplied");
  } else if (input.packaging === "basic") {
    score += 10;
    reasons.push("Basic packaging only");
  } else if (input.packaging === "sturdy") {
    reasons.push("Packed in a sturdy box — good");
  }

  if (input.weightKg > 20) {
    score += 10;
    reasons.push("Heavy item — team lift required");
  } else if (input.weightKg > 10) {
    score += 5;
  }

  if (input.roadKm > 300) {
    score += 12;
    reasons.push(`Long journey (${Math.round(input.roadKm)} km) — more handling & vibration`);
  } else if (input.roadKm > 150) {
    score += 6;
    reasons.push("Inter-city journey");
  }

  if (input.declaredValue >= 5000) {
    score += 10;
    reasons.push("High declared value");
  }

  score = Math.min(100, score);

  const level: FragilityLevel =
    score >= 70 ? "high-risk" : score >= 40 ? "fragile" : score >= 20 ? "careful" : "standard";

  const LABELS: Record<FragilityLevel, string> = {
    standard: "Standard handling",
    careful: "Careful handling",
    fragile: "Fragile — extra care",
    "high-risk": "High-risk — specialist handling",
  };

  const packagingFee =
    input.packaging === "none"
      ? PACKAGING_FEE_PER_ITEM * Math.max(1, input.items)
      : 0;

  return {
    score,
    level,
    label: LABELS[level],
    fee: 0, // filled in by the caller, who knows the delivery fee
    packagingFee,
    reasons,
    insuranceRecommended:
      input.declaredValue >= 2000 || level === "fragile" || level === "high-risk",
  };
}

/** Handling fee for an assessed level, as % of the delivery fee with a floor. */
export function handlingFee(level: FragilityLevel, deliveryFee: number): number {
  const pct = level === "high-risk" ? 14 : level === "fragile" ? 9 : level === "careful" ? 4 : 0;
  const floor = level === "high-risk" ? 75 : level === "fragile" ? 35 : level === "careful" ? 15 : 0;
  if (!pct) return 0;
  return Math.round(Math.max(floor, deliveryFee * (pct / 100)));
}

// ──────────────────────────────────────────────────────────────────────────
// Domestic quote
// ──────────────────────────────────────────────────────────────────────────

export type ServiceEligibility = {
  speed: DomesticSpeed;
  eligible: boolean;
  /** Why not — shown to the customer before booking. */
  reason?: string;
  /** Suggested alternative speed, if any. */
  suggest?: DomesticSpeed;
  transitDays: number;
  etaLabel: string;
};

export type DomesticQuoteInput = {
  speed: DomesticSpeed;
  route: RouteEstimate;
  weightKg: number;
  items: number;
  /** Pickup date YYYY-MM-DD (empty = today). */
  pickupDate: string;
  insurance: boolean;
  fragility: FragilityInput;
  /** Ghana-time "now" — injectable for tests. */
  now?: Date;
};

export type DomesticQuote = {
  total: number;
  breakdown: BreakdownLine[];
  eligibility: ServiceEligibility;
  /** Service level actually charged (may differ from the one requested). */
  effectiveSpeed: DomesticSpeed;
  fragility: FragilityAssessment & { handlingFee: number };
  distanceKm: number;
  driveHours: number;
  etaDate: Date;
  etaLabel: string;
  chargeableKg: number;
};

/** Is it before today's dispatch cut-off in Ghana (UTC+0)? */
export function beforeCutoff(now: Date = new Date()): boolean {
  return now.getUTCHours() < SAME_DAY_CUTOFF_HOUR;
}

function etaFor(speed: DomesticSpeed, route: RouteEstimate, pickup: Date): { date: Date; label: string } {
  if (speed === "sameDay") return { date: pickup, label: "Today" };
  if (speed === "nextDay") {
    const d = new Date(pickup);
    d.setDate(d.getDate() + 1);
    return { date: d, label: "Tomorrow" };
  }
  const days = route.transitDays;
  const d = new Date(pickup);
  d.setDate(d.getDate() + days);
  return { date: d, label: days <= 1 ? "Tomorrow" : `In ${days} days` };
}

export function checkEligibility(
  speed: DomesticSpeed,
  route: RouteEstimate,
  pickupDate: string,
  now: Date = new Date(),
): ServiceEligibility {
  const pickup = parseDate(pickupDate) ?? now;
  const today = startOfDay(now);
  const pickupDay = startOfDay(pickup);
  const isToday = pickupDay.getTime() === today.getTime();
  const days = transitDaysFor(route.roadKm);
  const eta = etaFor(speed, route, pickup);

  if (speed === "sameDay") {
    if (route.roadKm > SAME_DAY_MAX_KM) {
      return {
        speed,
        eligible: false,
        reason: `${Math.round(route.roadKm)} km is too far to deliver the same day safely.`,
        suggest: route.roadKm <= NEXT_DAY_MAX_KM ? "nextDay" : "standard",
        transitDays: days,
        etaLabel: eta.label,
      };
    }
    if (!isToday) {
      return {
        speed,
        eligible: false,
        reason: "Same-day applies to pickups booked for today.",
        suggest: "nextDay",
        transitDays: days,
        etaLabel: eta.label,
      };
    }
    if (!beforeCutoff(now)) {
      return {
        speed,
        eligible: false,
        reason: `Past today's ${SAME_DAY_CUTOFF_HOUR}:00 dispatch cut-off. Next-day is available.`,
        suggest: "nextDay",
        transitDays: days,
        etaLabel: eta.label,
      };
    }
  }

  if (speed === "nextDay" && route.roadKm > NEXT_DAY_MAX_KM) {
    return {
      speed,
      eligible: false,
      reason: `${Math.round(route.roadKm)} km needs a second day on the road.`,
      suggest: "standard",
      transitDays: days,
      etaLabel: eta.label,
    };
  }

  return { speed, eligible: true, transitDays: days, etaLabel: eta.label };
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function parseDate(value: string): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function quoteDomestic(input: DomesticQuoteInput): DomesticQuote {
  const { speed, route } = input;
  const now = input.now ?? new Date();
  const items = Math.max(1, Math.round(input.items) || 1);
  const weight = Math.max(0, input.weightKg || 0);
  const pickup = parseDate(input.pickupDate) ?? now;

  const eligibility = checkEligibility(speed, route, input.pickupDate, now);

  // ── Never charge for a service that will not happen ─────────────────────
  // If same-day is too far, past the cut-off, or not booked for today, we
  // must not bill a same-day dispatch fee. Price the service that will
  // actually be performed instead, and keep `eligibility` so the UI can say
  // why the selection changed.
  const effectiveSpeed: DomesticSpeed = eligibility.eligible
    ? speed
    : (eligibility.suggest ?? "standard");

  const breakdown: BreakdownLine[] = [];

  // 1. Base dispatch fee (per shipment, not per item)
  breakdown.push({
    label: `${speedLabel(effectiveSpeed)} dispatch fee`,
    amount: BASE_FEE[effectiveSpeed],
  });

  // 2. Distance charge — the honest cost driver
  const distanceCharge = Math.round(route.roadKm * PER_KM[effectiveSpeed]);
  breakdown.push({
    label: `Distance · ${Math.round(route.roadKm)} km × GH₵${PER_KM[effectiveSpeed].toFixed(2)}`,
    amount: distanceCharge,
  });

  // 3. Fuel & road levy — removed (was an unactionable 8% on top).

  // 4. Extra weight beyond the included allowance (total shipment weight)
  const chargeableKg = Math.max(0, weight - INCLUDED_KG * items);
  if (chargeableKg > 0) {
    breakdown.push({
      label: `Extra weight · ${chargeableKg.toFixed(1)} kg`,
      amount: Math.round(chargeableKg * EXTRA_KG_RATE[effectiveSpeed]),
    });
  }

  // 5. Multi-item handling (small, per additional item — not a second journey)
  if (items > 1) {
    breakdown.push({
      label: `Additional items × ${items - 1}`,
      amount: Math.round((items - 1) * 12),
    });
  }

  const deliveryFee = breakdown.reduce((s, l) => s + l.amount, 0);

  // 6. Fragility — assessed, never flat-rated
  const assessment = assessFragility({ ...input.fragility, roadKm: route.roadKm });
  const handling = handlingFee(assessment.level, deliveryFee);
  if (handling > 0) {
    breakdown.push({ label: `${assessment.label} (risk ${assessment.score}/100)`, amount: handling });
  }
  if (assessment.packagingFee > 0) {
    breakdown.push({ label: "We pack it for you", amount: assessment.packagingFee });
  }

  // 7. Insurance on the delivery fee
  if (input.insurance) {
    breakdown.push({
      label: `Insurance (+${DOMESTIC_INSURANCE_PCT}%)`,
      amount: Math.round(deliveryFee * (DOMESTIC_INSURANCE_PCT / 100)),
    });
  }

  const total = breakdown.reduce((s, l) => s + l.amount, 0);
  const eta = etaFor(speed, route, pickup);

  return {
    total,
    breakdown,
    eligibility,
    /** The service actually priced — differs from `speed` when downgraded. */
    effectiveSpeed,
    fragility: { ...assessment, handlingFee: handling },
    distanceKm: route.roadKm,
    driveHours: route.driveHours,
    etaDate: eta.date,
    etaLabel: eta.label,
    chargeableKg,
  };
}

export function speedLabel(speed: DomesticSpeed): string {
  return speed === "sameDay" ? "Same-day" : speed === "nextDay" ? "Next-day" : "Standard";
}

// ──────────────────────────────────────────────────────────────────────────
// International quote (USD carrier rates → GHS at the live FX rate)
// ──────────────────────────────────────────────────────────────────────────

/** Base freight rates in USD, by region — carrier pricing is USD-denominated. */
export const INTL_RATES_USD = {
  air: { africa: 400, europe: 850, americas: 1200, asia: 950, oceania: 1400 },
  sea: { africa: 200, europe: 450, americas: 600, asia: 350, oceania: 800 },
  express: { africa: 600, europe: 1200, americas: 1800, asia: 1400, oceania: 2000 },
} as const;

export type IntlMethod = keyof typeof INTL_RATES_USD;
export type IntlRegion = keyof (typeof INTL_RATES_USD)["air"];

/** Typical door-to-door transit windows (days) by method + region. */
const INTL_TRANSIT: Record<IntlMethod, Record<IntlRegion, [number, number]>> = {
  air: { africa: [2, 4], europe: [3, 5], americas: [4, 7], asia: [4, 6], oceania: [6, 9] },
  express: { africa: [1, 2], europe: [1, 3], americas: [2, 3], asia: [2, 3], oceania: [3, 5] },
  sea: { africa: [12, 20], europe: [21, 30], americas: [28, 40], asia: [30, 45], oceania: [35, 50] },
};

export function intlTransitDays(method: IntlMethod, region: IntlRegion): [number, number] {
  return INTL_TRANSIT[method][region];
}

export type IntlQuoteInput = {
  method: IntlMethod;
  region: IntlRegion;
  country: string;
  weightKg: number;
  declaredValueGhs: number;
  insurance: boolean;
  customsClearance: boolean;
  /** Live USD→GHS rate. */
  usdRate: number;
};

export type IntlQuote = {
  totalGhs: number;
  totalUsd: number;
  breakdown: BreakdownLine[];
  usdRate: number;
  transitDays: [number, number];
  etaEarliest: Date;
  etaLatest: Date;
};

/** Per-kg rate beyond the included 10 kg (USD/kg), by method. */
const INTL_EXTRA_KG_USD: Record<IntlMethod, number> = { air: 15, express: 22, sea: 8 };
/** Customs handling, USD. */
const CUSTOMS_USD = 16;
/** Insurance premium on declared value. */
export const INTL_INSURANCE_PCT = 3.5;

export function quoteInternational(input: IntlQuoteInput): IntlQuote {
  const { method, region } = input;
  const rate = Math.max(1, input.usdRate || 15.5);
  const weight = Math.max(0, input.weightKg || 0);
  const regionRates = INTL_RATES_USD[method];
  const baseUsd = regionRates[region] ?? 850;

  const breakdown: BreakdownLine[] = [];
  const usdLines: { label: string; usd: number }[] = [];

  usdLines.push({
    label: `${methodLabel(method)} to ${input.country || region}`,
    usd: baseUsd,
  });

  const extraKg = Math.max(0, weight - 10);
  if (extraKg > 0) {
    usdLines.push({
      label: `Extra weight · ${extraKg.toFixed(1)} kg`,
      usd: Math.round(extraKg * INTL_EXTRA_KG_USD[method] * 100) / 100,
    });
  }

  if (input.customsClearance) {
    usdLines.push({ label: "Customs clearance", usd: CUSTOMS_USD });
  }

  const freightUsd = usdLines.reduce((s, l) => s + l.usd, 0);

  // Insurance is on the declared value in GHS — keep it in GHS.
  let insuranceGhs = 0;
  if (input.insurance && input.declaredValueGhs > 0) {
    insuranceGhs = Math.round(input.declaredValueGhs * (INTL_INSURANCE_PCT / 100));
  }

  // Convert each USD line to GHS so the customer sees the FX effect per line.
  for (const l of usdLines) {
    breakdown.push({ label: `${l.label} ($${l.usd.toLocaleString()})`, amount: Math.round(l.usd * rate) });
  }
  if (insuranceGhs > 0) {
    breakdown.push({ label: `Cargo insurance (${INTL_INSURANCE_PCT}%)`, amount: insuranceGhs });
  }

  const totalUsd = Math.round(freightUsd * 100) / 100;
  const totalGhs = breakdown.reduce((s, l) => s + l.amount, 0);

  const [minD, maxD] = intlTransitDays(method, region);
  const now = new Date();
  const etaEarliest = new Date(now);
  etaEarliest.setDate(etaEarliest.getDate() + minD);
  const etaLatest = new Date(now);
  etaLatest.setDate(etaLatest.getDate() + maxD);

  return { totalGhs, totalUsd, breakdown, usdRate: rate, transitDays: [minD, maxD], etaEarliest, etaLatest };
}

export function methodLabel(method: IntlMethod): string {
  return method === "air" ? "Air freight" : method === "sea" ? "Sea freight" : "Express air";
}

/** GH₵ formatting helper used across the logistics UI. */
export const ghs = (n: number) => `GH₵${Math.round(n).toLocaleString()}`;
