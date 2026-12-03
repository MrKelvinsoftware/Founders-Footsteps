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

export type Town = { name: string; coords: LatLng };

export type RegionInfo = {
  name: string;
  capital: string;
  coords: LatLng;
  /** Regional capital first, then the towns customers most often ship to. */
  towns: Town[];
};

/** All 16 regions of Ghana with their capital and popular towns. */
export const GHANA_REGIONS: RegionInfo[] = [
  { name: "Greater Accra", capital: "Accra", coords: { lat: 5.6037, lng: -0.187 },
    towns: [
      { name: "Accra", coords: { lat: 5.6037, lng: -0.187 } },
      { name: "Tema", coords: { lat: 5.6699, lng: -0.0166 } },
      { name: "Ashaiman", coords: { lat: 5.6887, lng: -0.0386 } },
      { name: "Madina", coords: { lat: 5.6685, lng: -0.1665 } },
      { name: "East Legon", coords: { lat: 5.6414, lng: -0.1535 } },
      { name: "Spintex", coords: { lat: 5.6319, lng: -0.1065 } },
      { name: "Dansoman", coords: { lat: 5.5535, lng: -0.3025 } },
      { name: "Osu", coords: { lat: 5.5564, lng: -0.1826 } },
      { name: "Achimota", coords: { lat: 5.6192, lng: -0.2386 } },
      { name: "Adenta", coords: { lat: 5.7067, lng: -0.1525 } },
      { name: "Weija", coords: { lat: 5.5567, lng: -0.3333 } },
      { name: "Nungua", coords: { lat: 5.6011, lng: -0.0769 } },
    ] },
  { name: "Ashanti", capital: "Kumasi", coords: { lat: 6.6885, lng: -1.6244 },
    towns: [
      { name: "Kumasi", coords: { lat: 6.6885, lng: -1.6244 } },
      { name: "Obuasi", coords: { lat: 6.2027, lng: -1.6603 } },
      { name: "Mampong", coords: { lat: 7.0667, lng: -1.4 } },
      { name: "Konongo", coords: { lat: 6.6167, lng: -1.2167 } },
      { name: "Ejisu", coords: { lat: 6.7286, lng: -1.4733 } },
      { name: "Bekwai", coords: { lat: 6.4589, lng: -1.5844 } },
      { name: "Offinso", coords: { lat: 6.9933, lng: -1.6664 } },
      { name: "Nkawie", coords: { lat: 6.9167, lng: -1.6167 } },
      { name: "Agona", coords: { lat: 6.75, lng: -1.5333 } },
      { name: "Akropong", coords: { lat: 6.85, lng: -1.5833 } },
    ] },
  { name: "Western", capital: "Takoradi", coords: { lat: 4.901, lng: -1.7746 },
    towns: [
      { name: "Takoradi", coords: { lat: 4.901, lng: -1.7746 } },
      { name: "Sekondi", coords: { lat: 4.9267, lng: -1.7567 } },
      { name: "Tarkwa", coords: { lat: 5.3086, lng: -1.9945 } },
      { name: "Axim", coords: { lat: 4.8667, lng: -2.2417 } },
      { name: "Prestea", coords: { lat: 5.4333, lng: -2.1333 } },
      { name: "Bogoso", coords: { lat: 5.5769, lng: -2.0083 } },
      { name: "Agona Nkwanta", coords: { lat: 5.1833, lng: -1.95 } },
      { name: "Half Assini", coords: { lat: 4.9833, lng: -2.8833 } },
      { name: "Elubo", coords: { lat: 5.2833, lng: -2.85 } },
      { name: "Shama", coords: { lat: 4.9333, lng: -1.7167 } },
    ] },
  { name: "Eastern", capital: "Koforidua", coords: { lat: 6.0929, lng: -0.2565 },
    towns: [
      { name: "Koforidua", coords: { lat: 6.0929, lng: -0.2565 } },
      { name: "Nkwakwa", coords: { lat: 6.1167, lng: -0.2833 } },
      { name: "Nsawam", coords: { lat: 5.8083, lng: -0.35 } },
      { name: "Suhum", coords: { lat: 6.0408, lng: -0.45 } },
      { name: "Akim Oda", coords: { lat: 5.9244, lng: -0.9892 } },
      { name: "Akropong", coords: { lat: 5.975, lng: -0.0833 } },
      { name: "Begoro", coords: { lat: 6.3167, lng: -0.6333 } },
      { name: "Akosombo", coords: { lat: 6.275, lng: -0.05 } },
      { name: "Somanya", coords: { lat: 6.2, lng: -0.0167 } },
      { name: "Mpraeso", coords: { lat: 6.5833, lng: -0.7333 } },
    ] },
  { name: "Central", capital: "Cape Coast", coords: { lat: 5.1036, lng: -1.641 },
    towns: [
      { name: "Cape Coast", coords: { lat: 5.1036, lng: -1.641 } },
      { name: "Kasoa", coords: { lat: 5.5345, lng: -0.4166 } },
      { name: "Winneba", coords: { lat: 5.35, lng: -0.6167 } },
      { name: "Swedru", coords: { lat: 5.5333, lng: -0.7 } },
      { name: "Elmina", coords: { lat: 5.0847, lng: -1.3509 } },
      { name: "Saltpond", coords: { lat: 5.2, lng: -1.0667 } },
      { name: "Assin Fosu", coords: { lat: 5.7, lng: -1.2833 } },
      { name: "Dunkwa-on-Offin", coords: { lat: 5.9667, lng: -1.7833 } },
      { name: "Mankessim", coords: { lat: 5.2833, lng: -1.0167 } },
      { name: "Ajumako", coords: { lat: 5.35, lng: -0.9667 } },
    ] },
  { name: "Northern", capital: "Tamale", coords: { lat: 9.4034, lng: -0.8393 },
    towns: [
      { name: "Tamale", coords: { lat: 9.4034, lng: -0.8393 } },
      { name: "Yendi", coords: { lat: 9.4428, lng: -0.0092 } },
      { name: "Savelugu", coords: { lat: 9.6333, lng: -0.8167 } },
      { name: "Tolon", coords: { lat: 9.6, lng: -1.1 } },
      { name: "Kumbungu", coords: { lat: 9.5667, lng: -0.9667 } },
      { name: "Karaga", coords: { lat: 9.8667, lng: -0.4 } },
      { name: "Gushegu", coords: { lat: 9.9167, lng: -0.1667 } },
      { name: "Bimbilla", coords: { lat: 8.4667, lng: -0.2333 } },
      { name: "Saboba", coords: { lat: 9.6167, lng: 0.3 } },
      { name: "Zabzugu", coords: { lat: 9.7833, lng: -0.2333 } },
    ] },
  { name: "Volta", capital: "Ho", coords: { lat: 6.6013, lng: 0.4702 },
    towns: [
      { name: "Ho", coords: { lat: 6.6013, lng: 0.4702 } },
      { name: "Hohoe", coords: { lat: 7.15, lng: 0.4733 } },
      { name: "Keta", coords: { lat: 5.7833, lng: 0.9833 } },
      { name: "Aflao", coords: { lat: 6.1167, lng: 1.1833 } },
      { name: "Denu", coords: { lat: 6.0833, lng: 1.0167 } },
      { name: "Kpando", coords: { lat: 6.9983, lng: 0.2933 } },
      { name: "Sogakope", coords: { lat: 6.0, lng: 0.6 } },
      { name: "Akatsi", coords: { lat: 6.1333, lng: 0.8 } },
      { name: "Kpetoe", coords: { lat: 6.3, lng: 0.7 } },
      { name: "Anloga", coords: { lat: 5.7833, lng: 0.9 } },
    ] },
  { name: "Upper East", capital: "Bolgatanga", coords: { lat: 10.7856, lng: -0.8514 },
    towns: [
      { name: "Bolgatanga", coords: { lat: 10.7856, lng: -0.8514 } },
      { name: "Bawku", coords: { lat: 11.0667, lng: -0.2333 } },
      { name: "Navrongo", coords: { lat: 10.5267, lng: -1.0919 } },
      { name: "Zebilla", coords: { lat: 10.7333, lng: -0.5167 } },
      { name: "Paga", coords: { lat: 11.1333, lng: -1.2333 } },
      { name: "Bongo", coords: { lat: 10.9167, lng: -0.8833 } },
      { name: "Tongo", coords: { lat: 10.7333, lng: -0.35 } },
      { name: "Sandema", coords: { lat: 10.7333, lng: -1.1 } },
      { name: "Sirigu", coords: { lat: 11.05, lng: -0.3 } },
      { name: "Chuchuliga", coords: { lat: 10.8333, lng: -0.9833 } },
    ] },
  { name: "Upper West", capital: "Wa", coords: { lat: 10.0601, lng: -2.5013 },
    towns: [
      { name: "Wa", coords: { lat: 10.0601, lng: -2.5013 } },
      { name: "Lawra", coords: { lat: 10.3167, lng: -2.75 } },
      { name: "Nandom", coords: { lat: 10.5167, lng: -2.8 } },
      { name: "Jirapa", coords: { lat: 10.5, lng: -2.9333 } },
      { name: "Nadowli", coords: { lat: 10.3333, lng: -2.6 } },
      { name: "Tumu", coords: { lat: 10.8667, lng: -2.4667 } },
      { name: "Lambussie", coords: { lat: 10.4333, lng: -2.7667 } },
      { name: "Funsi", coords: { lat: 10.0667, lng: -2.3667 } },
      { name: "Gibo", coords: { lat: 10.2667, lng: -2.5833 } },
      { name: "Nsia", coords: { lat: 10.1833, lng: -2.65 } },
    ] },
  { name: "Bono", capital: "Sunyani", coords: { lat: 7.3348, lng: -2.3122 },
    towns: [
      { name: "Sunyani", coords: { lat: 7.3348, lng: -2.3122 } },
      { name: "Berekum", coords: { lat: 7.45, lng: -2.5833 } },
      { name: "Dormaa Ahenkro", coords: { lat: 7.2833, lng: -2.9167 } },
      { name: "Wenchi", coords: { lat: 7.7333, lng: -2.1 } },
      { name: "Sampa", coords: { lat: 7.4, lng: -3.1 } },
      { name: "Duayaw Nkwanta", coords: { lat: 7.1667, lng: -2.4833 } },
      { name: "Bechem", coords: { lat: 7.1333, lng: -2.1 } },
      { name: "Hwidiem", coords: { lat: 7.1667, lng: -1.9667 } },
      { name: "Tanoso", coords: { lat: 7.4333, lng: -2.2333 } },
      { name: "Kenyasi", coords: { lat: 7.1667, lng: -2.1833 } },
    ] },
  { name: "Bono East", capital: "Techiman", coords: { lat: 7.5933, lng: -1.9335 },
    towns: [
      { name: "Techiman", coords: { lat: 7.5933, lng: -1.9335 } },
      { name: "Kintampo", coords: { lat: 8.0667, lng: -1.3 } },
      { name: "Atebubu", coords: { lat: 7.75, lng: -0.9833 } },
      { name: "Nkoranza", coords: { lat: 7.5667, lng: -1.7167 } },
      { name: "Yeji", coords: { lat: 8.1667, lng: -0.2333 } },
      { name: "Prang", coords: { lat: 8.3167, lng: -0.65 } },
      { name: "Kwame Danso", coords: { lat: 7.9833, lng: -1.15 } },
      { name: "Drobo", coords: { lat: 7.1667, lng: -2.7667 } },
      { name: "Pru", coords: { lat: 8.0, lng: -1.15 } },
      { name: "Jaman", coords: { lat: 7.4, lng: -2.9 } },
    ] },
  { name: "Ahafo", capital: "Goaso", coords: { lat: 6.8041, lng: -2.5193 },
    towns: [
      { name: "Goaso", coords: { lat: 6.8041, lng: -2.5193 } },
      { name: "Bechem", coords: { lat: 7.1333, lng: -2.1 } },
      { name: "Hwidiem", coords: { lat: 7.1667, lng: -1.9667 } },
      { name: "Kenyasi", coords: { lat: 7.1667, lng: -2.1833 } },
      { name: "Asankragua", coords: { lat: 6.55, lng: -2.6333 } },
      { name: "Yamfo", coords: { lat: 7.0667, lng: -2.35 } },
      { name: "Tanoso", coords: { lat: 7.0333, lng: -2.4 } },
      { name: "Aboso", coords: { lat: 6.6, lng: -2.6833 } },
      { name: "Kukuruanto", coords: { lat: 6.9, lng: -2.4667 } },
      { name: "Mim", coords: { lat: 7.1, lng: -2.3 } },
    ] },
  { name: "Savannah", capital: "Damongo", coords: { lat: 9.0821, lng: -1.8214 },
    towns: [
      { name: "Damongo", coords: { lat: 9.0821, lng: -1.8214 } },
      { name: "Bole", coords: { lat: 9.0667, lng: -2.5 } },
      { name: "Salaga", coords: { lat: 8.45, lng: -0.5167 } },
      { name: "Sawla", coords: { lat: 9.5667, lng: -2.4833 } },
      { name: "Buipe", coords: { lat: 9.1, lng: -1.4 } },
      { name: "Daboya", coords: { lat: 9.0833, lng: -1.7833 } },
      { name: "Mankpogo", coords: { lat: 9.0, lng: -1.6 } },
      { name: "Jakpa", coords: { lat: 8.9, lng: -1.9 } },
      { name: "Tolon", coords: { lat: 9.6, lng: -1.1 } },
      { name: "Kpandai", coords: { lat: 8.4667, lng: -0.45 } },
    ] },
  { name: "North East", capital: "Nalerigu", coords: { lat: 10.5271, lng: -0.3695 },
    towns: [
      { name: "Nalerigu", coords: { lat: 10.5271, lng: -0.3695 } },
      { name: "Walewale", coords: { lat: 10.15, lng: -0.65 } },
      { name: "Gambaga", coords: { lat: 10.5333, lng: -0.15 } },
      { name: "Chereponi", coords: { lat: 10.4, lng: 0.3167 } },
      { name: "Bunkpurugu", coords: { lat: 10.55, lng: 0.05 } },
      { name: "Yunyoo", coords: { lat: 10.4333, lng: 0.0833 } },
      { name: "Nasiru", coords: { lat: 10.6, lng: 0.05 } },
      { name: "Kpassa", coords: { lat: 10.6167, lng: -0.05 } },
      { name: "Walewale North", coords: { lat: 10.3, lng: -0.7 } },
      { name: "Jingba", coords: { lat: 10.4, lng: -0.55 } },
    ] },
  { name: "Oti", capital: "Dambai", coords: { lat: 8.0633, lng: 0.0515 },
    towns: [
      { name: "Dambai", coords: { lat: 8.0633, lng: 0.0515 } },
      { name: "Jasikan", coords: { lat: 7.4167, lng: 0.4667 } },
      { name: "Kadjebi", coords: { lat: 7.55, lng: 0.6333 } },
      { name: "Nkwanta", coords: { lat: 7.5833, lng: 0.5167 } },
      { name: "Kete Krachi", coords: { lat: 7.7833, lng: 0.05 } },
      { name: "Worawora", coords: { lat: 7.7667, lng: 0.35 } },
      { name: "Kpando Tefor", coords: { lat: 6.9833, lng: 0.4167 } },
      { name: "Baidoa", coords: { lat: 7.85, lng: 0.2 } },
      { name: "Akpani", coords: { lat: 7.7, lng: 0.55 } },
      { name: "Fodome", coords: { lat: 7.35, lng: 0.55 } },
    ] },
  { name: "Western North", capital: "Sefwi Wiawso", coords: { lat: 6.2078, lng: -2.4744 },
    towns: [
      { name: "Sefwi Wiawso", coords: { lat: 6.2078, lng: -2.4744 } },
      { name: "Bibiani", coords: { lat: 6.45, lng: -2.3333 } },
      { name: "Enchi", coords: { lat: 6.1, lng: -2.8333 } },
      { name: "Juaboso", coords: { lat: 6.3667, lng: -2.9333 } },
      { name: "Awaso", coords: { lat: 6.3667, lng: -2.1 } },
      { name: "Sefwi Bekwai", coords: { lat: 6.1667, lng: -2.7833 } },
      { name: "Akontombra", coords: { lat: 6.2333, lng: -2.6 } },
      { name: "Dadieso", coords: { lat: 6.0667, lng: -3.05 } },
      { name: "Ayamfuri", coords: { lat: 6.4167, lng: -2.2167 } },
      { name: "Akropong", coords: { lat: 6.35, lng: -2.2833 } },
    ] },
];

export const REGION_NAMES = GHANA_REGIONS.map((r) => r.name);

/** Every town name across all 16 regions (capital included, once each). */
export const ALL_TOWNS: Town[] = GHANA_REGIONS.flatMap((r) => r.towns);

export function regionByName(name: string): RegionInfo | undefined {
  return GHANA_REGIONS.find((r) => r.name === name);
}

/** Resolve a region OR a town name to its coordinates. */
export function placeCoords(name: string): LatLng | undefined {
  const q = name.trim().toLowerCase();
  if (!q) return undefined;
  for (const r of GHANA_REGIONS) {
    if (r.name.toLowerCase() === q || r.capital.toLowerCase() === q) return r.coords;
    const town = r.towns.find((t) => t.name.toLowerCase() === q);
    if (town) return town.coords;
  }
  // Substring fallback so "Kumasi Ashanti" or "Tema Harbour" still resolve.
  for (const r of GHANA_REGIONS) {
    const town = r.towns.find((t) => t.name.toLowerCase().includes(q) || q.includes(t.name.toLowerCase()));
    if (town) return town.coords;
  }
  return undefined;
}

/** The region name a place belongs to — accepts regions, capitals and towns. */
export function regionOfPlace(name: string): string | undefined {
  const q = name.trim().toLowerCase();
  if (!q) return undefined;
  for (const r of GHANA_REGIONS) {
    if (r.name.toLowerCase() === q || r.capital.toLowerCase() === q) return r.name;
    if (r.towns.some((t) => t.name.toLowerCase() === q)) return r.name;
  }
  for (const r of GHANA_REGIONS) {
    if (r.towns.some((t) => t.name.toLowerCase().includes(q) || q.includes(t.name.toLowerCase()))) {
      return r.name;
    }
  }
  return undefined;
}

/** Which region a town belongs to (for the dependent town picker). */
export function townsOf(regionName: string): Town[] {
  return regionByName(regionName)?.towns ?? [];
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
/**
 * Route estimate between two places — a region, a capital OR any town we
 * list. Previously this only accepted region names, so adding towns to the
 * picker would have broken it; now both endpoints resolve through
 * `placeCoords` and the road floor handles the same-place case.
 */
export function estimateRoute(fromPlace: string, toPlace: string): RouteEstimate | null {
  const from = placeCoords(fromPlace);
  const to = placeCoords(toPlace);
  if (!from || !to) return null;

  const straightKm = haversineKm(from, to);
  // 12km floor: a same-address booking still costs a short hop, and two
  // different towns in one region now get their real distance instead of it
  // being forced flat.
  const roadKm = Math.max(LOCAL_MIN_KM, Math.round(straightKm * ROAD_FACTOR));
  const driveHours = roadKm / AVG_ROAD_SPEED_KMH;

  return {
    fromRegion: fromPlace,
    toRegion: toPlace,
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
