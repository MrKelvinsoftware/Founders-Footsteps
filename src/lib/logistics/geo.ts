// ──────────────────────────────────────────────────────────────────────────
// Ghana geography — regional capitals, distances and transit estimates.
//
// Distances between regional capitals are first computed with the haversine
// formula (straight-line), then inflated by ROAD_FACTOR to approximate the
// actual road distance. When the server can reach the OSRM routing engine it
// replaces the estimate with a real road distance + drive time between the
// same two points (see /api/logistics/route) — the UI always labels which
// one it is using, so an estimate is never dressed up as a live route.
// ──────────────────────────────────────────────────────────────────────────

export type LatLng = { lat: number; lng: number };

export type RegionInfo = {
  name: string;
  capital: string;
  coords: LatLng;
};

/** All 16 regions of Ghana with their regional capitals. */
export const GHANA_REGIONS: RegionInfo[] = [
  { name: "Greater Accra", capital: "Accra", coords: { lat: 5.6037, lng: -0.187 } },
  { name: "Ashanti", capital: "Kumasi", coords: { lat: 6.6885, lng: -1.6244 } },
  { name: "Western", capital: "Takoradi", coords: { lat: 4.901, lng: -1.7746 } },
  { name: "Eastern", capital: "Koforidua", coords: { lat: 6.0929, lng: -0.2565 } },
  { name: "Central", capital: "Cape Coast", coords: { lat: 5.1036, lng: -1.641 } },
  { name: "Northern", capital: "Tamale", coords: { lat: 9.4034, lng: -0.8393 } },
  { name: "Volta", capital: "Ho", coords: { lat: 6.6013, lng: 0.4702 } },
  { name: "Upper East", capital: "Bolgatanga", coords: { lat: 10.7856, lng: -0.8514 } },
  { name: "Upper West", capital: "Wa", coords: { lat: 10.0601, lng: -2.5013 } },
  { name: "Bono", capital: "Sunyani", coords: { lat: 7.3348, lng: -2.3122 } },
  { name: "Bono East", capital: "Techiman", coords: { lat: 7.5933, lng: -1.9335 } },
  { name: "Ahafo", capital: "Goaso", coords: { lat: 6.8041, lng: -2.5193 } },
  { name: "Savannah", capital: "Damongo", coords: { lat: 9.0821, lng: -1.8214 } },
  { name: "North East", capital: "Nalerigu", coords: { lat: 10.5271, lng: -0.3695 } },
  { name: "Oti", capital: "Dambai", coords: { lat: 8.0633, lng: 0.0515 } },
  { name: "Western North", capital: "Sefwi Wiawso", coords: { lat: 6.2078, lng: -2.4744 } },
];

export const REGION_NAMES = GHANA_REGIONS.map((r) => r.name);

export function regionByName(name: string): RegionInfo | undefined {
  return GHANA_REGIONS.find((r) => r.name === name);
}

/** Straight-line (great-circle) distance in kilometres. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Road-distance estimate from straight-line distance.
 * Ghanaian trunk roads are fairly direct on the main corridors, so 1.18 is a
 * good central estimate; the OSRM route (when available) supersedes it.
 */
export const ROAD_FACTOR = 1.18;

/** Minimum billable distance for a same-region delivery (door-to-door). */
export const LOCAL_MIN_KM = 12;

/** Average road speed used for transit estimates (km/h, incl. stops). */
export const AVG_ROAD_SPEED_KMH = 52;

export type RouteEstimate = {
  fromRegion: string;
  toRegion: string;
  /** Straight-line distance between regional capitals. */
  straightKm: number;
  /** Road distance estimate (straight-line × ROAD_FACTOR, min LOCAL_MIN_KM). */
  roadKm: number;
  /** Estimated pure driving time in hours. */
  driveHours: number;
  /** Source: "osrm" = real routed distance, "estimate" = geometric estimate. */
  source: "osrm" | "estimate";
  /** Door-to-door days for the standard service. */
  transitDays: number;
  /** Human-readable drive time, e.g. "3h 14m". */
  driveLabel: string;
};

/** Driving days needed: an 8-hour driving day, minimum 1. */
export function transitDaysFor(roadKm: number): number {
  const hours = roadKm / AVG_ROAD_SPEED_KMH;
  return Math.max(1, Math.ceil(hours / 8));
}

export function formatDriveTime(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** Geometric route estimate between two regions (no network call). */
export function estimateRoute(fromRegion: string, toRegion: string): RouteEstimate | null {
  const from = regionByName(fromRegion);
  const to = regionByName(toRegion);
  if (!from || !to) return null;

  const straightKm = haversineKm(from.coords, to.coords);
  const sameRegion = fromRegion === toRegion;
  const roadKm = sameRegion
    ? LOCAL_MIN_KM
    : Math.max(LOCAL_MIN_KM, Math.round(straightKm * ROAD_FACTOR));
  const driveHours = roadKm / AVG_ROAD_SPEED_KMH;

  return {
    fromRegion,
    toRegion,
    straightKm: Math.round(straightKm),
    roadKm,
    driveHours: Math.round(driveHours * 10) / 10,
    source: "estimate",
    transitDays: transitDaysFor(roadKm),
    driveLabel: formatDriveTime(driveHours),
  };
}

/** Add whole days to a date (returns a new Date at local midnight). */
export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Parse an ISO date (YYYY-MM-DD) as local midnight; invalid → today. */
export function parseLocalDate(value: string): Date {
  const t = new Date(`${value}T00:00:00`);
  return Number.isNaN(t.getTime()) ? new Date() : t;
}
