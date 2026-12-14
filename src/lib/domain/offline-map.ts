export interface OfflineRoadSegment {
  id: string;
  name: string;
  kind: "highway" | "arterial" | "ring" | "water";
  points: Array<[number, number]>; // [lat, lon]
}

export interface OfflinePlaceLabel {
  name: string;
  kind: "hub" | "zone" | "airport" | "landmark";
  lat: number;
  lon: number;
  minZoom?: number;
}

export interface OfflineTerrainFeature {
  lat: number;
  lon: number;
  rx: number;
  ry: number;
  label: string;
  minZoom?: number;
}

export interface OfflineMapPack {
  id: string;
  city: string;
  hubName: string;
  centerLat: number;
  centerLon: number;
  operatingRadiusKm: number;
  generatedAt: string;
  places: OfflinePlaceLabel[];
  roads: OfflineRoadSegment[];
  parks?: OfflineTerrainFeature[];
  lakes?: OfflineTerrainFeature[];
}

export const OPERATING_HUB = {
  city: "Namakkal, Paramathi Velur & 100 km Region",
  hubName: "DRIVARZ Central Dispatch Hub (100 km Offline Zone)",
  centerLat: 11.16,
  centerLon: 78.086,
  operatingRadiusKm: 100,
};

export const QUICK_PIN_TOWNS: Array<{
  name: string;
  shortName: string;
  lat: number;
  lon: number;
}> = [
  { name: "Namakkal Bus Stand, Trichy Main Rd", shortName: "Namakkal", lat: 11.2189, lon: 78.1677 },
  { name: "Paramathi Velur NH-44 Bypass", shortName: "Paramathi Velur", lat: 11.103, lon: 78.0052 },
  { name: "Karur Central Bus Stand", shortName: "Karur", lat: 10.9601, lon: 78.0766 },
  { name: "Rasipuram Salem Main Rd", shortName: "Rasipuram", lat: 11.4631, lon: 78.1873 },
  { name: "Tiruchengode Main Town", shortName: "Tiruchengode", lat: 11.3804, lon: 77.8935 },
  { name: "Salem Junction & Bus Stand", shortName: "Salem", lat: 11.6643, lon: 78.146 },
  { name: "Erode Central Junction", shortName: "Erode", lat: 11.341, lon: 77.7172 },
  { name: "Trichy Chatram / Central", shortName: "Trichy", lat: 10.7905, lon: 78.7047 },
  { name: "Kolli Hills Semmedu", shortName: "Kolli Hills", lat: 11.248, lon: 78.338 },
  { name: "Mohanur Cauvery Bridge", shortName: "Mohanur", lat: 11.0575, lon: 78.1415 },
];

export const NAMAKKAL_VELUR_OFFLINE_MAP: OfflineMapPack = {
  id: "namakkal-velur-100km-v1",
  city: OPERATING_HUB.city,
  hubName: OPERATING_HUB.hubName,
  centerLat: OPERATING_HUB.centerLat,
  centerLon: OPERATING_HUB.centerLon,
  operatingRadiusKm: OPERATING_HUB.operatingRadiusKm,
  generatedAt: "2026-12-11T00:00:00.000Z",
  places: [
    // Primary Dispatch Hubs (always visible)
    { name: "DRIVARZ Hub", kind: "hub", lat: 11.16, lon: 78.086, minZoom: 1.55 },
    { name: "Namakkal", kind: "hub", lat: 11.2189, lon: 78.1677 },
    { name: "Paramathi Velur", kind: "hub", lat: 11.103, lon: 78.0052 },
    { name: "Karur", kind: "hub", lat: 10.9601, lon: 78.0766 },
    { name: "Salem", kind: "hub", lat: 11.6643, lon: 78.146 },
    { name: "Erode", kind: "hub", lat: 11.341, lon: 77.7172 },
    { name: "Trichy", kind: "hub", lat: 10.7905, lon: 78.7047 },
    { name: "Tiruppur", kind: "hub", lat: 11.1085, lon: 77.3411 },
    { name: "Dindigul", kind: "hub", lat: 10.3673, lon: 77.9803 },

    // Core 25-50 km Ring Towns
    { name: "Rasipuram", kind: "zone", lat: 11.4631, lon: 78.1873 },
    { name: "Tiruchengode", kind: "zone", lat: 11.3804, lon: 77.8935 },
    { name: "Kolli Hills", kind: "landmark", lat: 11.248, lon: 78.338 },
    { name: "Thuraiyur", kind: "zone", lat: 11.147, lon: 78.594 },
    { name: "Kulithalai", kind: "zone", lat: 10.935, lon: 78.415 },
    { name: "Kodumudi", kind: "zone", lat: 11.0785, lon: 77.887, minZoom: 1.35 },
    { name: "Kangeyam", kind: "zone", lat: 11.0055, lon: 77.562 },
    { name: "Aravakurichi", kind: "zone", lat: 10.774, lon: 77.9175 },

    // Wide 50-100 km Destinations
    { name: "Mettur Dam", kind: "landmark", lat: 11.7862, lon: 77.8008 },
    { name: "Yercaud Hills", kind: "landmark", lat: 11.7753, lon: 78.2093 },
    { name: "Attur", kind: "zone", lat: 11.5945, lon: 78.601 },
    { name: "Thoppur", kind: "zone", lat: 11.941, lon: 78.049 },
    { name: "Gobichettipalayam", kind: "zone", lat: 11.454, lon: 77.442 },
    { name: "Dharapuram", kind: "zone", lat: 10.738, lon: 77.532 },
    { name: "Oddanchatram", kind: "zone", lat: 10.483, lon: 77.752 },
    { name: "Manapparai", kind: "zone", lat: 10.6065, lon: 78.4105 },
    { name: "Perambalur", kind: "zone", lat: 11.232, lon: 78.88 },
    { name: "Trichy Airport", kind: "airport", lat: 10.7654, lon: 78.7097, minZoom: 1.45 },

    // Detailed Namakkal–Velur Local Towns (appear cleanly as user zooms in)
    { name: "Paramathi", kind: "zone", lat: 11.1585, lon: 78.0558, minZoom: 1.6 },
    { name: "Kabilarmalai", kind: "landmark", lat: 11.151, lon: 77.939, minZoom: 1.4 },
    { name: "Jedarpalayam Dam", kind: "landmark", lat: 11.1995, lon: 77.9055, minZoom: 1.5 },
    { name: "Solasiramani", kind: "zone", lat: 11.236, lon: 77.893, minZoom: 1.6 },
    { name: "Mohanur", kind: "zone", lat: 11.0575, lon: 78.1415, minZoom: 1.4 },
    { name: "Pugalur (TNPL)", kind: "zone", lat: 11.076, lon: 77.997, minZoom: 1.6 },
    { name: "Sendamangalam", kind: "zone", lat: 11.2775, lon: 78.2295, minZoom: 1.45 },
    { name: "Erumapatti", kind: "zone", lat: 11.157, lon: 78.299, minZoom: 1.5 },
    { name: "Thottiam", kind: "zone", lat: 10.996, lon: 78.268, minZoom: 1.5 },
    { name: "Musiri", kind: "zone", lat: 10.946, lon: 78.442, minZoom: 1.5 },
    { name: "Sankari", kind: "zone", lat: 11.473, lon: 77.873, minZoom: 1.4 },
    { name: "Bhavani", kind: "zone", lat: 11.448, lon: 77.682, minZoom: 1.45 },
    { name: "Perundurai", kind: "zone", lat: 11.276, lon: 77.587, minZoom: 1.35 },
    { name: "Vedasandur", kind: "zone", lat: 10.5315, lon: 77.9465, minZoom: 1.5 },
    { name: "Samayapuram", kind: "zone", lat: 10.935, lon: 78.742, minZoom: 1.45 },
  ],
  parks: [
    { lat: 11.26, lon: 78.35, rx: 28, ry: 20, label: "Kolli Hills Forest" },
    { lat: 11.79, lon: 78.23, rx: 30, ry: 18, label: "Shevaroy / Yercaud" },
    { lat: 11.31, lon: 78.64, rx: 28, ry: 16, label: "Pachaimalai Hills" },
    { lat: 11.48, lon: 78.27, rx: 18, ry: 12, label: "Bodamalai Hills", minZoom: 1.4 },
    { lat: 11.378, lon: 77.899, rx: 10, ry: 7, label: "Tiruchengode Hill", minZoom: 1.6 },
  ],
  lakes: [
    { lat: 11.815, lon: 77.795, rx: 22, ry: 11, label: "Mettur Reservoir" },
    { lat: 11.199, lon: 77.905, rx: 10, ry: 5, label: "Jedarpalayam Barrage", minZoom: 1.6 },
    { lat: 11.053, lon: 78.139, rx: 10, ry: 5, label: "Mohanur Basin", minZoom: 1.6 },
    { lat: 10.962, lon: 78.235, rx: 11, ry: 5, label: "Mayanur Barrage", minZoom: 1.5 },
  ],
  roads: [
    // Major Rivers (100 km Regional Water Topology)
    {
      id: "water-kaveri",
      name: "Kaveri (Cauvery) River",
      kind: "water",
      points: [
        [11.96, 77.76],
        [11.7862, 77.8008],
        [11.61, 77.74],
        [11.448, 77.682],
        [11.35, 77.745],
        [11.236, 77.893],
        [11.1995, 77.9055],
        [11.0785, 77.887],
        [11.033, 77.961],
        [11.101, 78.012],
        [11.053, 78.141],
        [10.996, 78.268],
        [10.935, 78.415],
        [10.85, 78.69],
        [10.81, 78.88],
      ],
    },
    {
      id: "water-bhavani",
      name: "Bhavani River",
      kind: "water",
      points: [
        [11.49, 77.24],
        [11.454, 77.442],
        [11.448, 77.682],
      ],
    },
    {
      id: "water-amaravathi",
      name: "Amaravathi River",
      kind: "water",
      points: [
        [10.56, 77.36],
        [10.738, 77.532],
        [10.84, 77.95],
        [10.9601, 78.082],
        [10.985, 78.22],
      ],
    },
    {
      id: "water-noyyal",
      name: "Noyyal River",
      kind: "water",
      points: [
        [11.1085, 77.3411],
        [11.07, 77.63],
        [11.033, 77.961],
      ],
    },
    // National Highways across 100 km Zone
    {
      id: "nh-44-main",
      name: "NH-44 (Thoppur – Salem – Namakkal – Velur – Karur – Dindigul)",
      kind: "highway",
      points: [
        [11.98, 78.06],
        [11.941, 78.049],
        [11.7416, 78.0468],
        [11.6643, 78.146],
        [11.4631, 78.172],
        [11.2189, 78.164],
        [11.16, 78.086],
        [11.103, 78.0052],
        [10.9601, 78.072],
        [10.5315, 77.9465],
        [10.3673, 77.9803],
      ],
    },
    {
      id: "nh-544",
      name: "NH-544 (Salem – Sankari – Perundurai – Avinashi Corridor)",
      kind: "highway",
      points: [
        [11.6643, 78.146],
        [11.473, 77.873],
        [11.341, 77.69],
        [11.276, 77.587],
        [11.192, 77.268],
      ],
    },
    {
      id: "nh-81",
      name: "NH-81 (Tiruppur – Kangeyam – Karur – Kulithalai – Trichy)",
      kind: "highway",
      points: [
        [11.1085, 77.3411],
        [11.0055, 77.562],
        [10.9601, 78.0766],
        [10.935, 78.415],
        [10.7905, 78.7047],
      ],
    },
    {
      id: "nh-79-attur",
      name: "NH-79 (Erode – Tiruchengode – Rasipuram – Attur)",
      kind: "highway",
      points: [
        [11.341, 77.7172],
        [11.3804, 77.8935],
        [11.4631, 78.1873],
        [11.5945, 78.601],
      ],
    },
    {
      id: "nh-38-perambalur",
      name: "NH-38 (Trichy – Samayapuram – Perambalur)",
      kind: "highway",
      points: [
        [10.7905, 78.7047],
        [10.935, 78.742],
        [11.232, 78.88],
      ],
    },
    {
      id: "nh-83-dharapuram",
      name: "NH-83 (Karur – Aravakurichi – Dharapuram – Oddanchatram)",
      kind: "highway",
      points: [
        [10.9601, 78.072],
        [10.774, 77.9175],
        [10.738, 77.532],
        [10.483, 77.752],
        [10.3673, 77.9803],
      ],
    },
    // Arterials & Regional Links
    {
      id: "salem-mettur-bhavani",
      name: "Omalur – Mettur Dam – Bhavani – Erode Rd",
      kind: "arterial",
      points: [
        [11.7416, 78.0468],
        [11.7862, 77.8008],
        [11.448, 77.682],
        [11.341, 77.7172],
      ],
    },
    {
      id: "salem-yercaud",
      name: "Salem – Yercaud Ghat Road",
      kind: "arterial",
      points: [
        [11.6643, 78.146],
        [11.7753, 78.2093],
      ],
    },
    {
      id: "erode-gobi",
      name: "Erode – Gobichettipalayam Link",
      kind: "arterial",
      points: [
        [11.341, 77.7172],
        [11.454, 77.442],
      ],
    },
    {
      id: "perundurai-tiruppur-dharapuram",
      name: "Perundurai – Kangeyam – Dharapuram Rd",
      kind: "arterial",
      points: [
        [11.276, 77.587],
        [11.0055, 77.562],
        [10.738, 77.532],
      ],
    },
    {
      id: "namakkal-thuraiyur-perambalur",
      name: "Namakkal – Erumapatti – Thuraiyur – Perambalur Rd",
      kind: "arterial",
      points: [
        [11.2189, 78.1677],
        [11.157, 78.299],
        [11.147, 78.594],
        [11.232, 78.88],
      ],
    },
    {
      id: "namakkal-kolli-ghat",
      name: "Namakkal – Sendamangalam – Kolli Hills Ghat",
      kind: "arterial",
      points: [
        [11.2189, 78.1677],
        [11.2775, 78.2295],
        [11.248, 78.338],
      ],
    },
    {
      id: "namakkal-mohanur-musiri-trichy",
      name: "Namakkal – Mohanur – Thottiam – Musiri – Trichy",
      kind: "arterial",
      points: [
        [11.2189, 78.1677],
        [11.0575, 78.1415],
        [10.996, 78.268],
        [10.946, 78.442],
        [10.7905, 78.7047],
      ],
    },
    {
      id: "velur-jedarpalayam-tcode",
      name: "Paramathi Velur – Kabilarmalai – Jedarpalayam – Tiruchengode",
      kind: "arterial",
      points: [
        [11.103, 78.0052],
        [11.151, 77.939],
        [11.1995, 77.9055],
        [11.236, 77.893],
        [11.3804, 77.8935],
      ],
    },
    {
      id: "trichy-manapparai-dindigul",
      name: "Trichy – Manapparai – Dindigul Highway",
      kind: "arterial",
      points: [
        [10.7905, 78.7047],
        [10.6065, 78.4105],
        [10.3673, 77.9803],
      ],
    },
    // Core Namakkal–Velur Orbital Ring
    {
      id: "namakkal-velur-ring",
      name: "Namakkal – Paramathi Velur Core Zone Loop",
      kind: "ring",
      points: [
        [11.245, 78.16],
        [11.195, 78.235],
        [11.105, 78.205],
        [11.0575, 78.1415],
        [11.103, 78.0052],
        [11.151, 77.939],
        [11.245, 78.16],
      ],
    },
  ],
};

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

/** Accurate Haversine distance in kilometers between two GPS coordinates */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function bearingDegrees(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return Math.round((brng + 360) % 360);
}

/** Converts any tapped/GPS coordinate into an easy-to-read local address */
export function nearestOfflinePlace(
  lat: number,
  lon: number,
  mapPack = NAMAKKAL_VELUR_OFFLINE_MAP
): { label: string; distanceKm: number } {
  let best = mapPack.places[1] || mapPack.places[0];
  let bestDist = Infinity;
  for (const p of mapPack.places) {
    const d = haversineKm(lat, lon, p.lat, p.lon);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  const roundedKm = Math.round(bestDist * 10) / 10;
  const label =
    roundedKm <= 2.5
      ? `${best.name} Area`
      : `Near ${best.name} (${roundedKm} km)`;
  return { label, distanceKm: roundedKm };
}

export function isWithinOperatingRadius(
  lat: number,
  lon: number,
  hub = OPERATING_HUB
): { within: boolean; distanceKm: number } {
  const distanceKm = haversineKm(hub.centerLat, hub.centerLon, lat, lon);
  return {
    within: distanceKm <= hub.operatingRadiusKm,
    distanceKm,
  };
}

/** Keeps demo coordinates inside the configured 100 km operating circle */
export function clampToOperatingRadius(
  lat: number,
  lon: number,
  maxRadiusKm = 95
): { lat: number; lon: number } {
  const dist = haversineKm(
    OPERATING_HUB.centerLat,
    OPERATING_HUB.centerLon,
    lat,
    lon
  );
  if (dist <= maxRadiusKm) return { lat, lon };
  const ratio = maxRadiusKm / dist;
  return {
    lat: Number(
      (
        OPERATING_HUB.centerLat +
        (lat - OPERATING_HUB.centerLat) * ratio
      ).toFixed(6)
    ),
    lon: Number(
      (
        OPERATING_HUB.centerLon +
        (lon - OPERATING_HUB.centerLon) * ratio
      ).toFixed(6)
    ),
  };
}
