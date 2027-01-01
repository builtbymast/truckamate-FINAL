/**
 * Official rest areas from Supabase (the `stops_geo` view, roadmap Step 4).
 *
 * Talks to Supabase's REST API with plain fetch, so it needs no new package.
 * When Step 2 brings in @supabase/supabase-js, swap `fetchStopsNear` for a
 * client call; the helpers below stay the same.
 *
 * stops_geo columns: id, name, type, state, amenities, truck_size_ok,
 * source, licence, lat, lng.
 */

export interface SupabaseConfig {
  url: string;
  key: string;
}

export type StopType = "rest_area" | "roadhouse" | "truck_parking";

export interface OfficialStop {
  id: string;
  name: string;
  type: StopType;
  state: string;
  amenities: string[];
  source: string | null;
  licence: string | null;
  lat: number;
  lng: number;
}

export interface BBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

const KM_PER_DEG_LAT = 111.32;

/** A box roughly `km` each way from a point. Good enough for a first cut; we sort by real distance after. */
export function bboxAround(lat: number, lng: number, km: number): BBox {
  const dLat = km / KM_PER_DEG_LAT;
  const cos = Math.max(Math.cos((lat * Math.PI) / 180), 0.01);
  const dLng = km / (KM_PER_DEG_LAT * cos);
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}

/** Builds the stops_geo request URL. Only numbers go in the query, never user text. */
export function buildStopsUrl(baseUrl: string, box: BBox, limit = 200): string {
  const f = (n: number) => n.toFixed(5);
  const params = [
    "select=id,name,type,state,amenities,source,licence,lat,lng",
    `lat=gte.${f(box.minLat)}`,
    `lat=lte.${f(box.maxLat)}`,
    `lng=gte.${f(box.minLng)}`,
    `lng=lte.${f(box.maxLng)}`,
    `limit=${Math.max(1, Math.min(1000, Math.floor(limit)))}`,
  ];
  return `${baseUrl.replace(/\/+$/, "")}/rest/v1/stops_geo?${params.join("&")}`;
}

const TYPES: StopType[] = ["rest_area", "roadhouse", "truck_parking"];

/** Keeps only rows that look right. Bad rows are dropped, not guessed at. */
export function parseStops(data: unknown): OfficialStop[] {
  if (!Array.isArray(data)) return [];
  const out: OfficialStop[] = [];
  for (const r of data) {
    if (!r || typeof r !== "object") continue;
    const row = r as Record<string, unknown>;
    const lat = Number(row.lat);
    const lng = Number(row.lng);
    if (typeof row.id !== "string" || typeof row.name !== "string" || !row.name.trim()) continue;
    if (row.lat == null || row.lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat < -45 || lat > -9 || lng < 110 || lng > 155) continue; // outside Australia
    const type = TYPES.includes(row.type as StopType) ? (row.type as StopType) : "rest_area";
    out.push({
      id: row.id,
      name: row.name.trim(),
      type,
      state: typeof row.state === "string" ? row.state : "",
      amenities: Array.isArray(row.amenities) ? row.amenities.filter((a): a is string => typeof a === "string") : [],
      source: typeof row.source === "string" && row.source.trim() ? row.source.trim() : null,
      licence: typeof row.licence === "string" && row.licence.trim() ? row.licence.trim() : null,
      lat,
      lng,
    });
  }
  return out;
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface StopWithDistance extends OfficialStop {
  distKm: number;
}

/** Nearest first, within `maxKm`, capped at `max` results. */
export function nearest(stops: OfficialStop[], lat: number, lng: number, maxKm: number, max: number): StopWithDistance[] {
  return stops
    .map((s) => ({ ...s, distKm: distanceKm(lat, lng, s.lat, s.lng) }))
    .filter((s) => s.distKm <= maxKm)
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, max);
}

/**
 * The amenities drivers ask about most, from each state's raw tags.
 * A missing tag means "not on record", never "no", so we only list what's there.
 */
export const KEY_AMENITY_TAGS: { key: string; tags: string[] }[] = [
  {
    key: "amenTruckParking",
    tags: [
      "heavy-vehicle-rest-area",
      "heavy-vehicles-only",
      "truck-parking",
      "truck-parking-bays",
      "truck-informal-parking",
      "truck-layby",
      "hv-bays-1-5",
      "hv-bays-6+",
      "informal-heavy-rest-areas",
      "parking-area-heavy-rest-areas",
      "green-reflector-sites",
      "heavy-vehicle-parking-area",
    ],
  },
  { key: "amenToilets", tags: ["toilets", "toilet-water", "toilet-enviro", "accessible-toilets", "ambulant-toilet"] },
  { key: "amenShower", tags: ["shower", "accessible-shower"] },
  { key: "amenWater", tags: ["water", "water-potable", "water-non-potable", "water-not-potable"] },
  { key: "amenFood", tags: ["food"] },
  { key: "amenFuel", tags: ["fuel"] },
];

/** Returns the i18n keys of the key amenities this stop has on record. */
export function keyAmenities(tags: string[]): string[] {
  const have = new Set(tags.map((t) => t.trim().toLowerCase()));
  return KEY_AMENITY_TAGS.filter((a) => a.tags.some((t) => have.has(t))).map((a) => a.key);
}

/** One line per distinct source + licence, for the attribution footer. */
export function attributions(stops: OfficialStop[]): string[] {
  const seen = new Set<string>();
  for (const s of stops) {
    if (!s.source && !s.licence) continue;
    seen.add([s.source ?? "Unknown source", s.licence ?? "licence not recorded"].join(" — "));
  }
  return [...seen].sort();
}

/** Fetches stops in a box around a point. Throws on network or HTTP errors so the caller can fall back. */
export async function fetchStopsNear(
  cfg: SupabaseConfig,
  lat: number,
  lng: number,
  km: number,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<OfficialStop[]> {
  const res = await fetchImpl(buildStopsUrl(cfg.url, bboxAround(lat, lng, km)), {
    headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, Accept: "application/json" },
    signal,
  });
  if (!res.ok) throw new Error(`stops_geo request failed (${res.status})`);
  return parseStops(await res.json());
}
