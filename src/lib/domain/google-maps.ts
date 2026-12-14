import { haversineKm, nearestOfflinePlace } from "./offline-map";

export function getGoogleMapsApiKey(): string {
  return (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "").trim();
}

export function buildGoogleMapsDirectionsUrl(params: {
  pickupLat?: number;
  pickupLon?: number;
  dropLat?: number;
  dropLon?: number;
  pickupAddress?: string;
  dropAddress?: string;
}): string {
  const origin =
    params.pickupLat !== undefined && params.pickupLon !== undefined
      ? `${params.pickupLat},${params.pickupLon}`
      : params.pickupAddress || "Namakkal";
  const dest =
    params.dropLat !== undefined && params.dropLon !== undefined
      ? `${params.dropLat},${params.dropLon}`
      : params.dropAddress || "Paramathi Velur";
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}

export function buildGoogleMapsPointUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps?q=${lat},${lon}`;
}

export interface GeocodedPlaceResult {
  label: string;
  lat: number;
  lon: number;
}

/** Searches real streets & landmarks across Tamil Nadu (preferred viewbox) via Nominatim */
export async function searchRealPlaces(
  query: string,
  limit = 5
): Promise<GeocodedPlaceResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=${limit}&countrycodes=in&viewbox=76.2,13.6,80.4,8.0&q=${encodeURIComponent(
      trimmed
    )}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{
      display_name: string;
      lat: string;
      lon: string;
    }>;
    return data.map((item) => ({
      label: item.display_name.split(",").slice(0, 3).join(", "),
      lat: Number(Number(item.lat).toFixed(5)),
      lon: Number(Number(item.lon).toFixed(5)),
    }));
  } catch {
    return [];
  }
}

/** Resolves clicked GPS point to a real street label if online, or local town offline */
export async function resolvePlaceLabel(
  lat: number,
  lon: number
): Promise<string> {
  const offlineFallback = nearestOfflinePlace(lat, lon).label;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2800);
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=17&lat=${lat}&lon=${lon}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timer);
    if (!res.ok) return offlineFallback;
    const data = (await res.json()) as {
      name?: string;
      address?: {
        road?: string;
        suburb?: string;
        town?: string;
        village?: string;
        city?: string;
        state_district?: string;
      };
    };
    const a = data.address;
    if (!a) return offlineFallback;
    const parts = [
      data.name || a.road || a.suburb,
      a.town || a.village || a.city || a.state_district,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : offlineFallback;
  } catch {
    return offlineFallback;
  }
}

export interface OsrmRouteResult {
  coordinates: Array<[number, number]>;
  distanceKm: number;
  durationMins: number;
}

/** Fetches actual road-following coordinates between Pickup and Drop via OSRM */
export async function fetchOsrmDrivingRoute(
  pickupLat: number,
  pickupLon: number,
  dropLat: number,
  dropLon: number
): Promise<OsrmRouteResult> {
  const straight = haversineKm(pickupLat, pickupLon, dropLat, dropLon);
  const fallbackKm = Math.max(2, Math.round(straight * 1.25));
  const fallbackMins = Math.max(5, Math.round((fallbackKm / 40) * 60));

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url = `https://router.project-osrm.org/route/v1/driving/${pickupLon},${pickupLat};${dropLon},${dropLat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        coordinates: [
          [pickupLat, pickupLon],
          [dropLat, dropLon],
        ],
        distanceKm: fallbackKm,
        durationMins: fallbackMins,
      };
    }
    const json = (await res.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry: { coordinates: Array<[number, number]> };
      }>;
    };
    const r = json.routes?.[0];
    if (!r) {
      return {
        coordinates: [
          [pickupLat, pickupLon],
          [dropLat, dropLon],
        ],
        distanceKm: fallbackKm,
        durationMins: fallbackMins,
      };
    }
    return {
      coordinates: r.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
      distanceKm: Math.max(1, Math.round(r.distance / 1000)),
      durationMins: Math.max(3, Math.round(r.duration / 60)),
    };
  } catch {
    return {
      coordinates: [
        [pickupLat, pickupLon],
        [dropLat, dropLon],
      ],
      distanceKm: fallbackKm,
      durationMins: fallbackMins,
    };
  }
}
