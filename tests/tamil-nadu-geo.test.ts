import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import {
  TAMIL_NADU_DISTRICTS,
  buildPlaceIndex,
  computeDistrictCoverage,
  districtsForText,
  locateDistrict,
  placesFromRaw,
  pointInDistrict,
  searchTamilNadu,
  withLocalPlaces,
  type DistrictCollection,
  type RawPlace,
} from "@/lib/geo/tamil-nadu";
import { NAMAKKAL_VELUR_OFFLINE_MAP } from "@/lib/domain/offline-map";
import { createInitialDemoState } from "@/lib/services/demo-store-seed";

const publicDir = path.resolve(__dirname, "../public/maps");
const districts = JSON.parse(
  fs.readFileSync(path.join(publicDir, "tamil-nadu-districts.geojson"), "utf8")
) as DistrictCollection;
const rawPlaces = JSON.parse(
  fs.readFileSync(path.join(publicDir, "tamil-nadu-places.json"), "utf8")
).places as RawPlace[];
const places = withLocalPlaces(
  placesFromRaw(rawPlaces),
  NAMAKKAL_VELUR_OFFLINE_MAP.places.map((p) => ({ name: p.name, lat: p.lat, lon: p.lon })),
  districts
);
const index = buildPlaceIndex(places);

const OFFICIAL_38 = [
  "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri",
  "Dindigul", "Erode", "Kallakurichi", "Kancheepuram", "Kanniyakumari", "Karur",
  "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris",
  "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga",
  "Tenkasi", "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
  "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore",
  "Viluppuram", "Virudhunagar",
];

describe("Tamil Nadu district boundaries", () => {
  it("contains exactly the 38 official districts", () => {
    const names = districts.features.map((f) => f.properties.name).sort();
    expect(names).toHaveLength(38);
    expect(names).toEqual([...OFFICIAL_38].sort());
    expect(TAMIL_NADU_DISTRICTS.map((d) => d.name).sort()).toEqual([...OFFICIAL_38].sort());
    expect(new Set(districts.features.map((f) => f.properties.lgd)).size).toBe(38);
  });

  it.each(OFFICIAL_38)("%s has valid, closed polygon rings and an inside label point", (name) => {
    const f = districts.features.find((x) => x.properties.name === name)!;
    expect(f).toBeDefined();
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    expect(polys.length).toBeGreaterThan(0);
    for (const poly of polys) {
      for (const ring of poly) {
        expect(ring.length).toBeGreaterThanOrEqual(4);
        expect(ring[0]).toEqual(ring[ring.length - 1]);
        for (const [lon, lat] of ring) {
          expect(lon).toBeGreaterThan(76);
          expect(lon).toBeLessThan(80.6);
          expect(lat).toBeGreaterThan(7.9);
          expect(lat).toBeLessThan(13.7);
        }
      }
    }
    const { labelLat, labelLon, id } = f.properties;
    expect(pointInDistrict(labelLat, labelLon, f)).toBe(true);
    expect(locateDistrict(labelLat, labelLon, districts)).toBe(id);
  });

  it.each([
    ["Chennai Central", 13.0827, 80.2707, "chennai"],
    ["Madurai Meenakshi Temple", 9.9195, 78.1193, "madurai"],
    ["Coimbatore Gandhipuram", 11.0168, 76.9558, "coimbatore"],
    ["Ooty", 11.4102, 76.695, "nilgiris"],
    ["Kanyakumari town", 8.0883, 77.5385, "kanniyakumari"],
    ["Hosur", 12.7409, 77.8253, "krishnagiri"],
    ["Rameswaram", 9.2876, 79.3129, "ramanathapuram"],
    ["Namakkal Bus Stand", 11.2189, 78.1677, "namakkal"],
    ["Paramathi Velur", 11.103, 78.0052, "namakkal"],
    ["Tiruchirappalli", 10.7905, 78.7047, "tiruchirappalli"],
    ["Tirunelveli", 8.7139, 77.7567, "tirunelveli"],
    ["Mayiladuthurai", 11.1018, 79.6521, "mayiladuthurai"],
  ])("locates %s in the right district", (_label, lat, lon, expected) => {
    expect(locateDistrict(lat, lon, districts)).toBe(expected);
  });

  it.each([
    ["Bengaluru", 12.9716, 77.5946],
    ["Puducherry", 11.9416, 79.8083],
    ["Thiruvananthapuram", 8.5241, 76.9366],
    ["Bay of Bengal", 11.5, 81.5],
  ])("treats %s as outside Tamil Nadu", (_label, lat, lon) => {
    expect(locateDistrict(lat, lon, districts)).toBeNull();
  });

  it("assigns every OSM town to a valid district, almost always inside that boundary", () => {
    const ids = new Set(TAMIL_NADU_DISTRICTS.map((d) => d.id));
    expect(rawPlaces.length).toBeGreaterThan(300);
    let consistent = 0;
    for (const p of rawPlaces) {
      expect(ids.has(p.d)).toBe(true);
      if (locateDistrict(p.la, p.lo, districts) === p.d) consistent++;
    }
    // boundaries are simplified for the web, so allow a tiny edge tolerance
    expect(consistent / rawPlaces.length).toBeGreaterThan(0.97);
  });
});

describe("text matching & coverage", () => {
  it("matches districts, aliases and towns in free text", () => {
    expect(districtsForText("Trichy Chatram / Central", index)).toContain("tiruchirappalli");
    expect(districtsForText("Tiruchengode & Erode Ring", index)).toContain("erode");
    expect(districtsForText("Karur & Cauvery Belt", index)).toEqual(["karur"]);
    expect(districtsForText("Paramathi Velur NH-44 Bypass", index)).toEqual(["namakkal"]);
    expect(districtsForText("Tuticorin port", index)).toEqual(["thoothukudi"]);
    expect(districtsForText("Some random street", index)).toEqual([]);
  });

  it("derives coverage only from configured service areas", () => {
    const { serviceAreas } = createInitialDemoState();
    const coverage = computeDistrictCoverage(serviceAreas, index);
    expect(Object.keys(coverage)).toHaveLength(38);
    expect(coverage.namakkal.status).toBe("active");
    expect(coverage.karur.status).toBe("active");
    expect(coverage.erode.status).toBe("active");
    expect(coverage.chennai.status).toBe("none");
    expect(coverage.namakkal.zones.length).toBeGreaterThan(0);

    // Karur is reached by two areas (Karur belt + Pugalur zone of Paramathi Velur)
    expect(coverage.karur.areas.map((a) => a.areaId).sort()).toEqual(["AREA-KRR", "AREA-VLR"]);
    const allPaused = serviceAreas.map((a) => ({ ...a, active: false }));
    const pausedCoverage = computeDistrictCoverage(allPaused, index);
    expect(pausedCoverage.karur.status).toBe("paused");
    expect(pausedCoverage.chennai.status).toBe("none");
  });

  it("searches districts, aliases and towns", () => {
    expect(searchTamilNadu("trichy", places)[0].districtId).toBe("tiruchirappalli");
    expect(searchTamilNadu("ooty", places)[0].districtId).toBe("nilgiris");
    expect(searchTamilNadu("madu", places)[0].label).toBe("Madurai District");
    expect(searchTamilNadu("hosur", places)[0].districtId).toBe("krishnagiri");
    expect(searchTamilNadu("x", places)).toEqual([]);
  });
});
