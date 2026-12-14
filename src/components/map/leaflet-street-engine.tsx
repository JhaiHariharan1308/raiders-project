"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { FleetUnitLocation } from "@/lib/domain/types";
import {
  OPERATING_HUB,
  QUICK_PIN_TOWNS,
} from "@/lib/domain/offline-map";
import {
  fetchOsrmDrivingRoute,
  GeocodedPlaceResult,
  resolvePlaceLabel,
  searchRealPlaces,
} from "@/lib/domain/google-maps";
import { LocateFixed, Minus, Plus, Search, WifiOff, X } from "lucide-react";

interface LeafletStreetEngineProps {
  units: FleetUnitLocation[];
  selectedDriverId?: string | null;
  onSelectUnit?: (unit: FleetUnitLocation) => void;
  routeOverlay?: {
    pickup?: { lat: number; lon: number; label?: string };
    drop?: { lat: number; lon: number; label?: string };
    driverLat?: number;
    driverLon?: number;
    phase?: "APPROACHING_PICKUP" | "ARRIVED" | "BOARDED_ON_TRIP" | "COMPLETED";
  };
  pinMode?: "PICKUP" | "DROP" | null;
  onMapPin?: (lat: number, lon: number, label: string) => void;
  onRouteMetrics?: (km: number, mins: number) => void;
  focusTarget?: { lat: number; lon: number; zoom?: number } | null;
  heightClass?: string;
  layerMode?: "street" | "satellite";
  showPlaceSearch?: boolean;
  onSwitchOffline?: () => void;
}

function createPinHtml(letter: "A" | "B", bg: string) {
  return `<div style="position:relative;width:30px;height:38px;display:flex;align-items:center;justify-content:center;">
    <svg viewBox="0 0 28 36" width="30" height="38" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.35));">
      <path d="M14 35 C5 23 1 17 1 11 A13 13 0 1 1 27 11 C27 17 23 23 14 35 Z" fill="${bg}" stroke="#ffffff" stroke-width="2.2"/>
      <text x="14" y="15" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800" font-family="system-ui,sans-serif">${letter}</text>
    </svg>
  </div>`;
}

function createDriverHtml(u: FleetUnitLocation, isSelected: boolean) {
  const isOnTrip =
    u.activeBookingStatus === "TRIP_IN_PROGRESS" ||
    u.activeBookingStatus === "TRIP_STARTED" ||
    u.availabilityStatus === "ON_TRIP";
  const isEnRoute =
    u.activeBookingStatus === "DRIVER_EN_ROUTE" ||
    u.activeBookingStatus === "DRIVER_ARRIVED";
  const fill = isOnTrip ? "#059669" : isEnRoute ? "#d97706" : "#1a73e8";
  const initials = u.driverName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const firstName = u.driverName.split(" ")[0];
  const pillBg = isSelected ? "#0f172a" : "#ffffff";
  const pillText = isSelected ? "#ffffff" : "#0f172a";
  const ringStyle = isSelected
    ? `box-shadow:0 0 0 6px ${fill}44, 0 2px 6px rgba(0,0,0,0.35);`
    : `box-shadow:0 2px 5px rgba(0,0,0,0.3);`;

  return `<div style="display:flex;align-items:center;gap:5px;transform:translate(-14px,-14px);white-space:nowrap;cursor:pointer;">
    <div style="width:28px;height:28px;border-radius:999px;background:${fill};border:2.5px solid #fff;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;${ringStyle}">${initials}</div>
    <div style="background:${pillBg};color:${pillText};border:1.5px solid ${isSelected ? fill : "#cbd5e1"};border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;box-shadow:0 2px 5px rgba(0,0,0,0.16);">${firstName}${isSelected ? ` • ${u.speedKmh} km/h` : ""}</div>
  </div>`;
}

export function LeafletStreetEngine({
  units,
  selectedDriverId,
  onSelectUnit,
  routeOverlay,
  pinMode = null,
  onMapPin,
  onRouteMetrics,
  focusTarget = null,
  heightClass = "h-[500px]",
  layerMode = "street",
  showPlaceSearch = true,
  onSwitchOffline,
}: LeafletStreetEngineProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const tileLayerRef = React.useRef<L.TileLayer | null>(null);
  const labelLayerRef = React.useRef<L.TileLayer | null>(null);
  const circleLayerRef = React.useRef<L.Circle | null>(null);
  const pickupMarkerRef = React.useRef<L.Marker | null>(null);
  const dropMarkerRef = React.useRef<L.Marker | null>(null);
  const routeCasingRef = React.useRef<L.Polyline | null>(null);
  const routeLineRef = React.useRef<L.Polyline | null>(null);
  const driverVectorRef = React.useRef<L.Polyline | null>(null);
  const driverMarkersRef = React.useRef<L.Marker[]>([]);

  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<GeocodedPlaceResult[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [tileErrors, setTileErrors] = React.useState(0);

  const pinModeRef = React.useRef(pinMode);
  pinModeRef.current = pinMode;
  const onMapPinRef = React.useRef(onMapPin);
  onMapPinRef.current = onMapPin;
  const onSelectUnitRef = React.useRef(onSelectUnit);
  onSelectUnitRef.current = onSelectUnit;
  const onRouteMetricsRef = React.useRef(onRouteMetrics);
  onRouteMetricsRef.current = onRouteMetrics;

  // Initialize Leaflet Map once
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = routeOverlay?.pickup
      ? [routeOverlay.pickup.lat, routeOverlay.pickup.lon]
      : [OPERATING_HUB.centerLat, OPERATING_HUB.centerLon];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: routeOverlay?.pickup && routeOverlay?.drop ? 11 : 10,
      zoomControl: false,
      attributionControl: true,
    });
    mapRef.current = map;

    // 100 km operating boundary circle
    circleLayerRef.current = L.circle(
      [OPERATING_HUB.centerLat, OPERATING_HUB.centerLon],
      {
        radius: OPERATING_HUB.operatingRadiusKm * 1000,
        color: "#1a73e8",
        weight: 1.5,
        dashArray: "6 6",
        fillColor: "#1a73e8",
        fillOpacity: 0.03,
        interactive: false,
      }
    ).addTo(map);

    map.on("click", async (ev: L.LeafletMouseEvent) => {
      if (!onMapPinRef.current || !pinModeRef.current) return;
      const lat = Number(ev.latlng.lat.toFixed(5));
      const lon = Number(ev.latlng.lng.toFixed(5));
      const label = await resolvePlaceLabel(lat, lon);
      onMapPinRef.current?.(lat, lon, label);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch Street / Satellite Tiles cleanly
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    if (labelLayerRef.current) {
      map.removeLayer(labelLayerRef.current);
      labelLayerRef.current = null;
    }
    setTileErrors(0);

    if (layerMode === "satellite") {
      const sat = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles © Esri, Maxar, Earthstar Geographics",
          maxZoom: 18,
        }
      );
      sat.on("tileerror", () => setTileErrors((c) => c + 1));
      sat.addTo(map);
      tileLayerRef.current = sat;

      const labels = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 18, pane: "overlayPane" }
      );
      labels.addTo(map);
      labelLayerRef.current = labels;
    } else {
      const street = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles © Esri, HERE, Garmin, OpenStreetMap contributors",
          maxZoom: 19,
        }
      );
      street.on("tileerror", () => setTileErrors((c) => c + 1));
      street.addTo(map);
      tileLayerRef.current = street;
    }
  }, [layerMode]);

  // Smooth pan / zoom on focusTarget change
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    const z = focusTarget.zoom ? Math.min(16, Math.max(9, Math.round(focusTarget.zoom * 6.5))) : 13;
    map.flyTo([focusTarget.lat, focusTarget.lon], z, { duration: 0.6 });
  }, [focusTarget]);

  // Sync Pickup (Pin A), Drop (Pin B), and Real OSRM Driving Route
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeOverlay?.pickup) {
      const pLatLng: [number, number] = [
        routeOverlay.pickup.lat,
        routeOverlay.pickup.lon,
      ];
      if (!pickupMarkerRef.current) {
        pickupMarkerRef.current = L.marker(pLatLng, {
          draggable: Boolean(onMapPin),
          icon: L.divIcon({
            className: "",
            html: createPinHtml("A", "#059669"),
            iconSize: [30, 38],
            iconAnchor: [15, 36],
          }),
          zIndexOffset: 500,
        }).addTo(map);
        pickupMarkerRef.current.on("dragend", async () => {
          const pos = pickupMarkerRef.current?.getLatLng();
          if (!pos) return;
          const lat = Number(pos.lat.toFixed(5));
          const lon = Number(pos.lng.toFixed(5));
          const label = await resolvePlaceLabel(lat, lon);
          onMapPinRef.current?.(lat, lon, label);
        });
      } else {
        pickupMarkerRef.current.setLatLng(pLatLng);
      }
    } else if (pickupMarkerRef.current) {
      map.removeLayer(pickupMarkerRef.current);
      pickupMarkerRef.current = null;
    }

    if (routeOverlay?.drop) {
      const dLatLng: [number, number] = [
        routeOverlay.drop.lat,
        routeOverlay.drop.lon,
      ];
      if (!dropMarkerRef.current) {
        dropMarkerRef.current = L.marker(dLatLng, {
          draggable: Boolean(onMapPin),
          icon: L.divIcon({
            className: "",
            html: createPinHtml("B", "#ea4335"),
            iconSize: [30, 38],
            iconAnchor: [15, 36],
          }),
          zIndexOffset: 500,
        }).addTo(map);
        dropMarkerRef.current.on("dragend", async () => {
          const pos = dropMarkerRef.current?.getLatLng();
          if (!pos) return;
          const lat = Number(pos.lat.toFixed(5));
          const lon = Number(pos.lng.toFixed(5));
          const label = await resolvePlaceLabel(lat, lon);
          onMapPinRef.current?.(lat, lon, label);
        });
      } else {
        dropMarkerRef.current.setLatLng(dLatLng);
      }
    } else if (dropMarkerRef.current) {
      map.removeLayer(dropMarkerRef.current);
      dropMarkerRef.current = null;
    }

    if (routeOverlay?.driverLat !== undefined && routeOverlay?.driverLon !== undefined) {
      const target =
        routeOverlay.phase === "APPROACHING_PICKUP"
          ? routeOverlay.pickup
          : routeOverlay.drop || routeOverlay.pickup;
      if (target) {
        const pts: [number, number][] = [
          [routeOverlay.driverLat, routeOverlay.driverLon],
          [target.lat, target.lon],
        ];
        if (!driverVectorRef.current) {
          driverVectorRef.current = L.polyline(pts, {
            color: "#059669",
            weight: 3,
            dashArray: "6 6",
            opacity: 0.9,
          }).addTo(map);
        } else {
          driverVectorRef.current.setLatLngs(pts);
        }
      }
    } else if (driverVectorRef.current) {
      map.removeLayer(driverVectorRef.current);
      driverVectorRef.current = null;
    }

    let cancelled = false;
    if (routeOverlay?.pickup && routeOverlay?.drop) {
      const { lat: pLat, lon: pLon } = routeOverlay.pickup;
      const { lat: dLat, lon: dLon } = routeOverlay.drop;
      fetchOsrmDrivingRoute(pLat, pLon, dLat, dLon).then((res) => {
        if (cancelled || !mapRef.current) return;
        if (routeCasingRef.current) map.removeLayer(routeCasingRef.current);
        if (routeLineRef.current) map.removeLayer(routeLineRef.current);

        routeCasingRef.current = L.polyline(res.coordinates, {
          color: "#185abc",
          weight: 7.5,
          opacity: 0.9,
        }).addTo(map);
        routeLineRef.current = L.polyline(res.coordinates, {
          color: "#4285f4",
          weight: 4.5,
          opacity: 1,
        }).addTo(map);

        onRouteMetricsRef.current?.(res.distanceKm, res.durationMins);
      });
    } else {
      if (routeCasingRef.current) {
        map.removeLayer(routeCasingRef.current);
        routeCasingRef.current = null;
      }
      if (routeLineRef.current) {
        map.removeLayer(routeLineRef.current);
        routeLineRef.current = null;
      }
    }

    return () => {
      cancelled = true;
    };
  }, [
    routeOverlay?.pickup?.lat,
    routeOverlay?.pickup?.lon,
    routeOverlay?.drop?.lat,
    routeOverlay?.drop?.lon,
    routeOverlay?.driverLat,
    routeOverlay?.driverLon,
    routeOverlay?.phase,
    onMapPin,
  ]);

  // Fit bounds neatly when booking/route or multi-driver radar first loads
  const didInitialFitRef = React.useRef(false);
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || didInitialFitRef.current) return;
    if (units.length > 1) {
      didInitialFitRef.current = true;
      map.fitBounds(
        L.latLngBounds(units.map((u) => [u.latitude, u.longitude])),
        { padding: [55, 55], maxZoom: 11 }
      );
    } else if (routeOverlay?.pickup && routeOverlay?.drop) {
      didInitialFitRef.current = true;
      map.fitBounds(
        [
          [routeOverlay.pickup.lat, routeOverlay.pickup.lon],
          [routeOverlay.drop.lat, routeOverlay.drop.lon],
        ],
        { padding: [55, 55], maxZoom: 14 }
      );
    }
  }, [units, routeOverlay?.pickup, routeOverlay?.drop]);

  // Sync Acting Driver Phone GPS markers
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    driverMarkersRef.current.forEach((m) => map.removeLayer(m));
    driverMarkersRef.current = [];

    const ordered = [...units].sort((a, b) =>
      a.driverId === selectedDriverId
        ? 1
        : b.driverId === selectedDriverId
          ? -1
          : 0
    );

    for (const u of ordered) {
      const isSelected = selectedDriverId === u.driverId;
      const m = L.marker([u.latitude, u.longitude], {
        icon: L.divIcon({
          className: "",
          html: createDriverHtml(u, isSelected),
          iconSize: [140, 32],
          iconAnchor: [14, 14],
        }),
        zIndexOffset: isSelected ? 1000 : 100,
      }).addTo(map);
      m.on("click", () => {
        onSelectUnitRef.current?.(u);
      });
      driverMarkersRef.current.push(m);
    }
  }, [units, selectedDriverId]);

  // Live Place Search
  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const localMatches: GeocodedPlaceResult[] = QUICK_PIN_TOWNS.filter((t) =>
      t.name.toLowerCase().includes(q.toLowerCase()) ||
      t.shortName.toLowerCase().includes(q.toLowerCase())
    ).map((t) => ({ label: t.name, lat: t.lat, lon: t.lon }));
    setResults(localMatches);

    if (q.length < 3) return;
    setSearching(true);
    const timer = setTimeout(async () => {
      const remote = await searchRealPlaces(q);
      setResults((prev) => {
        const seen = new Set(prev.map((x) => x.label));
        return [...prev, ...remote.filter((r) => !seen.has(r.label))];
      });
      setSearching(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl bg-slate-100 ${heightClass}`}>
      {/* Real Street Search Input (Floating Google Maps Style) */}
      {showPlaceSearch && (
        <div className="absolute top-3 left-3 z-[400] w-64 sm:w-80">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3.5 py-2 text-xs text-slate-900 shadow-lg backdrop-blur-md">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search street, temple, college, town..."
              className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                }}
                aria-label="Clear search"
                className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {(results.length > 0 || searching) && (
            <div className="mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-white/98 p-1.5 shadow-xl">
              {searching && results.length === 0 && (
                <p className="px-3 py-2 text-[11px] text-slate-500">
                  Searching streets &amp; landmarks...
                </p>
              )}
              {results.map((item) => (
                <button
                  key={`${item.label}-${item.lat}`}
                  type="button"
                  onClick={() => {
                    mapRef.current?.flyTo([item.lat, item.lon], 14, {
                      duration: 0.6,
                    });
                    onMapPin?.(item.lat, item.lon, item.label);
                    setQuery("");
                    setResults([]);
                  }}
                  className="block w-full rounded-xl px-3 py-2 text-left text-xs text-slate-800 hover:bg-emerald-50 hover:text-emerald-900"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Offline Tile Notice if tiles cannot be fetched */}
      {tileErrors >= 4 && onSwitchOffline && (
        <div className="absolute bottom-14 left-3 z-[400] flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-2 text-xs text-amber-950 shadow-lg">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
          <span>Map tiles offline.</span>
          <button
            type="button"
            onClick={onSwitchOffline}
            className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
          >
            Open 100 km Offline Map
          </button>
        </div>
      )}

      {/* Bottom-Right Google Maps Zoom Controls */}
      <div className="absolute right-3 bottom-8 z-[400] flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-md">
        <button
          type="button"
          onClick={() => {
            if (routeOverlay?.pickup && routeOverlay?.drop && mapRef.current) {
              mapRef.current.fitBounds(
                [
                  [routeOverlay.pickup.lat, routeOverlay.pickup.lon],
                  [routeOverlay.drop.lat, routeOverlay.drop.lon],
                ],
                { padding: [50, 50], maxZoom: 14 }
              );
            } else {
              mapRef.current?.flyTo(
                [OPERATING_HUB.centerLat, OPERATING_HUB.centerLon],
                10,
                { duration: 0.5 }
              );
            }
          }}
          aria-label="Recenter map"
          title="Recenter Map"
          className="border-b border-slate-200 p-2 hover:bg-slate-100"
        >
          <LocateFixed className="h-4 w-4 text-[#1a73e8]" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in"
          className="border-b border-slate-200 p-2 hover:bg-slate-100"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Zoom out"
          className="p-2 hover:bg-slate-100"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={containerRef}
        className={`h-full w-full z-0 ${pinMode ? "cursor-crosshair" : ""}`}
      />
    </div>
  );
}
