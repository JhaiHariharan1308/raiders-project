/**
 * Tamil Nadu geography helpers (all 38 districts).
 *
 * Data sources (bundled under /public/maps, see README "Tamil Nadu map data"):
 *  - District boundaries: datta07/INDIAN-SHAPEFILES (MIT), LGD 2022 edition with
 *    all post-2019 districts. Simplified topology-aware for the web.
 *  - Cities & towns: OpenStreetMap place=city|town nodes (© OpenStreetMap
 *    contributors, ODbL); each place assigned to a district by point-in-polygon.
 *
 * Nothing in this module invents availability: coverage is derived purely from
 * the agency's configured service areas (backend `ServiceAreaRecord`s).
 */
import type { ServiceAreaRecord } from "@/lib/domain/types";

export const TN_DISTRICTS_URL = "/maps/tamil-nadu-districts.geojson";
export const TN_OUTLINE_URL = "/maps/tamil-nadu-outline.geojson";
export const TN_PLACES_URL = "/maps/tamil-nadu-places.json";

export const TAMIL_NADU_BOUNDS = {
  south: 8.0777,
  west: 76.2331,
  north: 13.5646,
  east: 80.3465,
} as const;

export const TAMIL_NADU_CENTER = { lat: 10.85, lon: 78.35 } as const;

export interface TnDistrict {
  id: string;
  name: string;
  /** Local Government Directory code */
  lgd: number;
  labelLat: number;
  labelLon: number;
  areaKm2: number;
  /** [west, south, east, north] */
  bbox: [number, number, number, number];
  headquarters: string;
}

const D = (
  id: string,
  name: string,
  lgd: number,
  labelLat: number,
  labelLon: number,
  areaKm2: number,
  bbox: [number, number, number, number],
  headquarters = name
): TnDistrict => ({ id, name, lgd, labelLat, labelLon, areaKm2, bbox, headquarters });

/** All 38 districts of Tamil Nadu (alphabetical). Generated from the boundary data. */
export const TAMIL_NADU_DISTRICTS: TnDistrict[] = [
  D("ariyalur", "Ariyalur", 610, 11.2064, 79.2846, 1948, [78.9462, 10.8866, 79.5102, 11.4197]),
  D("chengalpattu", "Chengalpattu", 730, 12.4739, 79.9632, 2755, [79.6404, 12.2288, 80.255, 13.0457]),
  D("chennai", "Chennai", 568, 13.0935, 80.2289, 339, [80.1344, 12.9651, 80.3319, 13.2354]),
  D("coimbatore", "Coimbatore", 569, 11.1098, 76.9774, 4748, [76.6558, 10.2201, 77.299, 11.4064]),
  D("cuddalore", "Cuddalore", 570, 11.483, 79.5791, 3732, [78.8776, 11.1506, 79.8129, 11.905]),
  D("dharmapuri", "Dharmapuri", 571, 12.1633, 78.0489, 4542, [77.6751, 11.776, 78.7452, 12.5137]),
  D("dindigul", "Dindigul", 572, 10.3857, 77.8837, 6077, [77.2666, 10.0181, 78.3399, 10.8351]),
  D("erode", "Erode", 573, 11.5574, 77.2439, 5150, [76.8304, 11.0233, 77.9331, 11.8485]),
  D("kallakurichi", "Kallakurichi", 729, 11.8072, 78.9692, 3536, [78.6268, 11.5053, 79.4827, 12.0811]),
  D("kancheepuram", "Kancheepuram", 574, 12.8727, 79.7617, 1765, [79.5567, 12.5319, 80.2678, 13.0562], "Kanchipuram"),
  D("kanniyakumari", "Kanniyakumari", 575, 8.3035, 77.3423, 1676, [77.0961, 8.0777, 77.5886, 8.5788], "Nagercoil"),
  D("karur", "Karur", 576, 10.9318, 78.0224, 2920, [77.7502, 10.5467, 78.5878, 11.0969]),
  D("krishnagiri", "Krishnagiri", 577, 12.6654, 77.9277, 5195, [77.4711, 12.1392, 78.6886, 12.8909]),
  D("madurai", "Madurai", 578, 9.862, 77.8932, 3718, [77.4643, 9.5631, 78.4736, 10.3102]),
  D("mayiladuthurai", "Mayiladuthurai", 735, 11.1448, 79.7272, 1185, [79.5086, 10.9596, 79.857, 11.4227]),
  D("nagapattinam", "Nagapattinam", 579, 10.4037, 79.7736, 1395, [79.6274, 10.2725, 79.8816, 10.9309]),
  D("namakkal", "Namakkal", 580, 11.3054, 78.147, 3444, [77.6844, 11.0132, 78.4898, 11.598]),
  D("nilgiris", "Nilgiris", 587, 11.4463, 76.7006, 2450, [76.2331, 11.1877, 77.0122, 11.705], "Udhagamandalam"),
  D("perambalur", "Perambalur", 581, 11.2544, 78.9145, 1769, [78.6346, 11.0556, 79.1681, 11.5235]),
  D("pudukkottai", "Pudukkottai", 582, 10.4247, 78.8969, 4671, [78.4468, 9.8491, 79.2661, 10.7346]),
  D("ramanathapuram", "Ramanathapuram", 583, 9.3495, 78.5509, 4115, [78.215, 9.0947, 79.4358, 9.944]),
  D("ranipet", "Ranipet", 731, 13.0067, 79.531, 1875, [79.1782, 12.6283, 79.792, 13.2105]),
  D("salem", "Salem", 584, 11.7469, 78.1292, 6056, [77.4154, 11.3157, 78.843, 11.9793]),
  D("sivaganga", "Sivaganga", 585, 9.965, 78.6576, 4254, [78.1232, 9.5201, 79.0139, 10.409]),
  D("tenkasi", "Tenkasi", 733, 9.1084, 77.4607, 2811, [77.1466, 8.7639, 77.7449, 9.4201]),
  D("thanjavur", "Thanjavur", 586, 10.7908, 79.1544, 3443, [78.7758, 10.1368, 79.5728, 11.1837]),
  D("theni", "Theni", 588, 9.9214, 77.4477, 2875, [77.1659, 9.5192, 77.7295, 10.2187]),
  D("thoothukudi", "Thoothukudi", 594, 9.0042, 77.9934, 4740, [77.6732, 8.3211, 78.3849, 9.372]),
  D("tiruchirappalli", "Tiruchirappalli", 591, 11.0743, 78.5237, 4519, [78.1633, 10.2937, 79.0123, 11.4089]),
  D("tirunelveli", "Tirunelveli", 592, 8.6107, 77.5918, 3879, [77.17, 8.1421, 77.9736, 8.9565]),
  D("tirupathur", "Tirupathur", 732, 12.5519, 78.624, 2141, [78.4067, 12.2584, 78.9179, 12.9107]),
  D("tiruppur", "Tiruppur", 634, 10.8756, 77.51, 5227, [77.0418, 10.2303, 77.8929, 11.3522]),
  D("tiruvallur", "Tiruvallur", 589, 13.3168, 80.1075, 3277, [79.284, 12.9451, 80.3465, 13.5646]),
  D("tiruvannamalai", "Tiruvannamalai", 593, 12.2957, 78.9681, 6269, [78.6305, 11.9841, 79.7562, 12.8743]),
  D("tiruvarur", "Tiruvarur", 590, 10.7043, 79.5036, 2276, [79.2679, 10.2809, 79.764, 11.0173]),
  D("vellore", "Vellore", 595, 12.8883, 79.052, 2135, [78.5093, 12.6317, 79.2945, 13.171]),
  D("viluppuram", "Viluppuram", 596, 12.1572, 79.4828, 3709, [79.1674, 11.7985, 80.0086, 12.4508]),
  D("virudhunagar", "Virudhunagar", 597, 9.4493, 77.8572, 4246, [77.3394, 9.2006, 78.4295, 9.7864]),
];

/** Major cities for 1-tap pickup/drop (coordinates from OpenStreetMap place nodes). */
export const TN_MAJOR_CITIES: Array<{ name: string; shortName: string; lat: number; lon: number }> = [
  { name: "Chennai Central, Chennai", shortName: "Chennai", lat: 13.08009, lon: 80.2808 },
  { name: "Coimbatore City", shortName: "Coimbatore", lat: 11.00181, lon: 76.96284 },
  { name: "Madurai City", shortName: "Madurai", lat: 9.92612, lon: 78.1141 },
  { name: "Tiruchirappalli City", shortName: "Trichy", lat: 10.80711, lon: 78.68809 },
  { name: "Salem City", shortName: "Salem", lat: 11.6552, lon: 78.15818 },
  { name: "Tirunelveli City", shortName: "Tirunelveli", lat: 8.73317, lon: 77.71026 },
  { name: "Tiruppur City", shortName: "Tiruppur", lat: 11.10178, lon: 77.34519 },
  { name: "Vellore City", shortName: "Vellore", lat: 12.90718, lon: 79.13097 },
  { name: "Thanjavur City", shortName: "Thanjavur", lat: 10.78603, lon: 79.13815 },
  { name: "Thoothukudi City", shortName: "Thoothukudi", lat: 8.80526, lon: 78.14527 },
  { name: "Hosur City", shortName: "Hosur", lat: 12.73288, lon: 77.83095 },
  { name: "Udhagamandalam (Ooty)", shortName: "Ooty", lat: 11.41268, lon: 76.70305 },
];

export const DISTRICT_BY_ID: Record<string, TnDistrict> = Object.fromEntries(
  TAMIL_NADU_DISTRICTS.map((d) => [d.id, d])
);

/** Common alternative spellings people actually type. */
const DISTRICT_ALIASES: Record<string, string[]> = {
  chennai: ["madras"],
  coimbatore: ["kovai"],
  kancheepuram: ["kanchipuram", "kanchi", "kanchepuram"],
  kanniyakumari: ["kanyakumari", "kanya kumari", "cape comorin"],
  nilgiris: ["the nilgiris", "nilgiri", "ooty"],
  thoothukudi: ["tuticorin", "thoothukkudi"],
  tiruchirappalli: ["trichy", "tiruchi", "trichirappalli", "tiruchirapalli"],
  tirunelveli: ["nellai", "thirunelveli"],
  tiruvallur: ["thiruvallur"],
  tiruvarur: ["thiruvarur"],
  tiruvannamalai: ["thiruvannamalai"],
  tirupathur: ["tirupattur", "thirupathur"],
  tiruppur: ["tirupur", "thiruppur"],
  viluppuram: ["villupuram", "vizhupuram"],
  sivaganga: ["sivagangai"],
  pudukkottai: ["pudukottai"],
  ramanathapuram: ["ramnad"],
  virudhunagar: ["virudunagar"],
  nagapattinam: ["nagai"],
  mayiladuthurai: ["mayavaram"],
};

/* ------------------------------------------------------------------ */
/*  Text normalisation & place index                                   */
/* ------------------------------------------------------------------ */

export function normalizePlaceText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export type TnPlaceKind = "district" | "city" | "town" | "local";

export interface TnPlace {
  name: string;
  districtId: string;
  kind: TnPlaceKind;
  lat: number;
  lon: number;
}

/** Raw shape of /maps/tamil-nadu-places.json entries (compact keys). */
export interface RawPlace {
  n: string;
  d: string;
  t: "c" | "t";
  la: number;
  lo: number;
}

export function placesFromRaw(raw: RawPlace[]): TnPlace[] {
  return raw
    .filter((p) => DISTRICT_BY_ID[p.d])
    .map((p) => ({
      name: p.n,
      districtId: p.d,
      kind: p.t === "c" ? "city" : "town",
      lat: p.la,
      lon: p.lo,
    }));
}

export interface PlaceIndex {
  places: TnPlace[];
  /** normalised name -> candidates */
  byName: Map<string, TnPlace[]>;
  /** normalised district names & aliases -> district id */
  districtNames: Map<string, string>;
  maxTokens: number;
}

export function buildPlaceIndex(places: TnPlace[]): PlaceIndex {
  const byName = new Map<string, TnPlace[]>();
  const districtNames = new Map<string, string>();
  let maxTokens = 1;

  const add = (name: string, place: TnPlace) => {
    const key = normalizePlaceText(name);
    if (!key) return;
    maxTokens = Math.max(maxTokens, key.split(" ").length);
    const list = byName.get(key);
    if (list) {
      if (!list.some((p) => p.districtId === place.districtId)) list.push(place);
    } else {
      byName.set(key, [place]);
    }
  };

  for (const d of TAMIL_NADU_DISTRICTS) {
    const names = [d.name, ...(DISTRICT_ALIASES[d.id] || [])];
    for (const n of names) {
      const key = normalizePlaceText(n);
      districtNames.set(key, d.id);
      maxTokens = Math.max(maxTokens, key.split(" ").length);
    }
  }
  for (const p of places) add(p.name, p);

  return { places, byName, districtNames, maxTokens };
}

export interface TextPlaceMatch {
  text: string;
  districtId: string;
  place?: TnPlace;
}

/**
 * Finds district names, aliases and known towns mentioned in free text,
 * using whole-word token matching (longest phrase wins).
 */
export function matchPlacesInText(text: string, index: PlaceIndex): TextPlaceMatch[] {
  const tokens = normalizePlaceText(text).split(" ").filter(Boolean);
  const used = new Array(tokens.length).fill(false);
  const matches: TextPlaceMatch[] = [];

  for (let len = Math.min(index.maxTokens, tokens.length); len >= 1; len--) {
    for (let i = 0; i + len <= tokens.length; i++) {
      if (used.slice(i, i + len).some(Boolean)) continue;
      const phrase = tokens.slice(i, i + len).join(" ");
      const districtId = index.districtNames.get(phrase);
      const candidates = index.byName.get(phrase);
      if (!districtId && !candidates) continue;
      for (let k = i; k < i + len; k++) used[k] = true;
      if (districtId) {
        const hq = candidates?.find((c) => c.districtId === districtId);
        matches.push({ text: phrase, districtId, place: hq });
      } else if (candidates) {
        matches.push({ text: phrase, districtId: candidates[0].districtId, place: candidates[0] });
      }
    }
  }
  return matches;
}

export function districtsForText(text: string, index: PlaceIndex): string[] {
  return [...new Set(matchPlacesInText(text, index).map((m) => m.districtId))];
}

/* ------------------------------------------------------------------ */
/*  Geometry                                                           */
/* ------------------------------------------------------------------ */

export type Ring = Array<[number, number]>; // [lon, lat]

export interface DistrictFeature {
  type: "Feature";
  properties: {
    id: string;
    name: string;
    lgd: number;
    labelLat: number;
    labelLon: number;
    areaKm2: number;
    bbox: [number, number, number, number];
  };
  geometry:
    | { type: "Polygon"; coordinates: Ring[] }
    | { type: "MultiPolygon"; coordinates: Ring[][] };
}

export interface DistrictCollection {
  type: "FeatureCollection";
  features: DistrictFeature[];
}

function pointInRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function pointInDistrict(lat: number, lon: number, feature: DistrictFeature): boolean {
  const [w, s, e, n] = feature.properties.bbox;
  if (lon < w || lon > e || lat < s || lat > n) return false;
  const polys =
    feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates;
  return polys.some(
    (poly) =>
      pointInRing(lon, lat, poly[0]) &&
      !poly.slice(1).some((hole) => pointInRing(lon, lat, hole))
  );
}

/** Returns the id of the district containing the point, or null if outside Tamil Nadu. */
export function locateDistrict(
  lat: number,
  lon: number,
  collection: DistrictCollection
): string | null {
  for (const f of collection.features) {
    if (pointInDistrict(lat, lon, f)) return f.properties.id;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Coverage (derived from backend service areas only)                 */
/* ------------------------------------------------------------------ */

export type CoverageStatus = "active" | "paused" | "none";

export interface DistrictCoverage {
  districtId: string;
  status: CoverageStatus;
  areas: Array<{ areaId: string; city: string; active: boolean }>;
  /** Service zones from the backend that we could place on the map. */
  zones: Array<{ zone: string; areaId: string; active: boolean; lat: number; lon: number }>;
}

export function computeDistrictCoverage(
  serviceAreas: ServiceAreaRecord[],
  index: PlaceIndex
): Record<string, DistrictCoverage> {
  const result: Record<string, DistrictCoverage> = {};
  for (const d of TAMIL_NADU_DISTRICTS) {
    result[d.id] = { districtId: d.id, status: "none", areas: [], zones: [] };
  }

  for (const area of serviceAreas) {
    const touched = new Set<string>();
    const cityMatches = matchPlacesInText(area.city, index);
    for (const m of cityMatches) {
      touched.add(m.districtId);
      if (m.place) {
        result[m.districtId].zones.push({
          zone: area.city,
          areaId: area.areaId,
          active: area.active,
          lat: m.place.lat,
          lon: m.place.lon,
        });
      }
    }
    for (const zone of area.zones) {
      const zm = matchPlacesInText(zone, index);
      for (const m of zm) {
        touched.add(m.districtId);
        if (m.place) {
          result[m.districtId].zones.push({
            zone,
            areaId: area.areaId,
            active: area.active,
            lat: m.place.lat,
            lon: m.place.lon,
          });
        }
      }
    }
    for (const id of touched) {
      const cov = result[id];
      if (!cov.areas.some((a) => a.areaId === area.areaId)) {
        cov.areas.push({ areaId: area.areaId, city: area.city, active: area.active });
      }
    }
  }

  for (const cov of Object.values(result)) {
    // de-duplicate identical marker positions
    const seen = new Set<string>();
    cov.zones = cov.zones.filter((z) => {
      const k = `${z.lat.toFixed(4)},${z.lon.toFixed(4)}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    cov.status = cov.areas.some((a) => a.active)
      ? "active"
      : cov.areas.length > 0
        ? "paused"
        : "none";
  }
  return result;
}

/* ------------------------------------------------------------------ */
/*  Search                                                             */
/* ------------------------------------------------------------------ */

export interface PlaceSearchResult {
  label: string;
  sublabel: string;
  kind: TnPlaceKind;
  districtId: string;
  lat: number;
  lon: number;
}

export function searchTamilNadu(
  query: string,
  places: TnPlace[],
  limit = 8
): PlaceSearchResult[] {
  const q = normalizePlaceText(query);
  if (q.length < 2) return [];

  const scored: Array<{ r: PlaceSearchResult; score: number }> = [];
  const scoreName = (name: string): number => {
    const n = normalizePlaceText(name);
    if (n === q) return 100;
    if (n.startsWith(q)) return 80;
    if (n.split(" ").some((w) => w.startsWith(q))) return 60;
    if (n.includes(q)) return 40;
    return 0;
  };

  for (const d of TAMIL_NADU_DISTRICTS) {
    const s = Math.max(
      scoreName(d.name),
      ...(DISTRICT_ALIASES[d.id] || []).map((a) => scoreName(a) - 5)
    );
    if (s > 0) {
      scored.push({
        score: s + 15,
        r: {
          label: `${d.name} District`,
          sublabel: `HQ ${d.headquarters} • ${d.areaKm2.toLocaleString("en-IN")} km²`,
          kind: "district",
          districtId: d.id,
          lat: d.labelLat,
          lon: d.labelLon,
        },
      });
    }
  }

  for (const p of places) {
    const s = scoreName(p.name);
    if (s <= 0) continue;
    scored.push({
      score: s + (p.kind === "city" ? 8 : p.kind === "town" ? 4 : 0),
      r: {
        label: p.name,
        sublabel: `${p.kind === "city" ? "City" : p.kind === "town" ? "Town" : "Locality"} • ${
          DISTRICT_BY_ID[p.districtId]?.name ?? ""
        } district`,
        kind: p.kind,
        districtId: p.districtId,
        lat: p.lat,
        lon: p.lon,
      },
    });
  }

  scored.sort((a, b) => b.score - a.score || a.r.label.localeCompare(b.r.label));
  const out: PlaceSearchResult[] = [];
  const seen = new Set<string>();
  for (const { r } of scored) {
    const k = `${r.label}|${r.districtId}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Services offered (agency-wide catalogue, same as /services)        */
/* ------------------------------------------------------------------ */

export const AGENCY_SERVICE_TYPES = [
  "City Driving",
  "Airport Transfers",
  "Outstation Driving",
  "Hourly Driver",
  "Round-Trip Driver",
  "Event Drivers",
  "Monthly / Permanent Driver",
  "Corporate Driver Services",
] as const;

/* ------------------------------------------------------------------ */
/*  Browser loader (cached)                                            */
/* ------------------------------------------------------------------ */

export interface TamilNaduGeoBundle {
  districts: DistrictCollection;
  outline: { type: "Feature"; geometry: { type: "MultiLineString"; coordinates: Ring[] } };
  places: TnPlace[];
}

let bundlePromise: Promise<TamilNaduGeoBundle> | null = null;

export function loadTamilNaduGeo(): Promise<TamilNaduGeoBundle> {
  if (!bundlePromise) {
    bundlePromise = Promise.all([
      fetch(TN_DISTRICTS_URL).then((r) => {
        if (!r.ok) throw new Error("Unable to load Tamil Nadu district boundaries");
        return r.json() as Promise<DistrictCollection>;
      }),
      fetch(TN_OUTLINE_URL).then((r) => r.json()),
      fetch(TN_PLACES_URL).then((r) => r.json() as Promise<{ places: RawPlace[] }>),
    ])
      .then(([districts, outline, placesJson]) => ({
        districts,
        outline,
        places: placesFromRaw(placesJson.places),
      }))
      .catch((err) => {
        bundlePromise = null; // allow retry
        throw err;
      });
  }
  return bundlePromise;
}

/** Adds extra named localities (e.g. the agency's offline map towns), assigning districts by boundary. */
export function withLocalPlaces(
  base: TnPlace[],
  extra: Array<{ name: string; lat: number; lon: number }>,
  districts: DistrictCollection
): TnPlace[] {
  const known = new Set(base.map((p) => normalizePlaceText(p.name)));
  const added: TnPlace[] = [];
  for (const e of extra) {
    const key = normalizePlaceText(e.name);
    if (known.has(key)) continue;
    const districtId = locateDistrict(e.lat, e.lon, districts);
    if (!districtId) continue;
    known.add(key);
    added.push({ name: e.name, districtId, kind: "local", lat: e.lat, lon: e.lon });
  }
  return [...base, ...added];
}
