"use client";

import * as React from "react";
import {
  NAMAKKAL_VELUR_OFFLINE_MAP,
  nearestOfflinePlace,
  OfflineMapPack,
} from "@/lib/domain/offline-map";
import { FleetUnitLocation } from "@/lib/domain/types";
import {
  Compass,
  Download,
  Layers,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
  WifiOff,
  X,
} from "lucide-react";

interface RouteOverlay {
  pickup?: { lat: number; lon: number; label?: string };
  drop?: { lat: number; lon: number; label?: string };
  driverLat?: number;
  driverLon?: number;
  phase?: "APPROACHING_PICKUP" | "ARRIVED" | "BOARDED_ON_TRIP" | "COMPLETED";
}

interface OfflineRadiusMapProps {
  units: FleetUnitLocation[];
  selectedDriverId?: string | null;
  onSelectUnit?: (unit: FleetUnitLocation) => void;
  routeOverlay?: RouteOverlay;
  heightClass?: string;
  showDownloadPack?: boolean;
  showSearchBar?: boolean;
  mapPack?: OfflineMapPack;
  pinMode?: "PICKUP" | "DROP" | null;
  onMapPin?: (lat: number, lon: number, suggestedLabel: string) => void;
  focusTarget?: { lat: number; lon: number; zoom?: number } | null;
}

const VIEW_W = 860;
const VIEW_H = 600;
const KM_PER_DEG_LAT = 111.32;

function getStatusColor(unit: FleetUnitLocation): {
  fill: string;
  ring: string;
  label: string;
} {
  if (
    unit.activeBookingStatus === "TRIP_IN_PROGRESS" ||
    unit.activeBookingStatus === "TRIP_STARTED" ||
    unit.availabilityStatus === "ON_TRIP"
  ) {
    return { fill: "#059669", ring: "#10b981", label: "On Trip" };
  }
  if (
    unit.activeBookingStatus === "DRIVER_EN_ROUTE" ||
    unit.activeBookingStatus === "DRIVER_ARRIVED" ||
    unit.availabilityStatus === "RESERVED" ||
    unit.availabilityStatus === "ASSIGNED"
  ) {
    return { fill: "#d97706", ring: "#f59e0b", label: "En Route" };
  }
  if (unit.availabilityStatus === "AVAILABLE") {
    return { fill: "#1a73e8", ring: "#4285f4", label: "Available" };
  }
  return { fill: "#64748b", ring: "#94a3b8", label: "Offline" };
}

export function OfflineRadiusMap({
  units,
  selectedDriverId,
  onSelectUnit,
  routeOverlay,
  heightClass = "h-[500px]",
  showDownloadPack = true,
  showSearchBar = false,
  mapPack = NAMAKKAL_VELUR_OFFLINE_MAP,
  pinMode = null,
  onMapPin,
  focusTarget = null,
}: OfflineRadiusMapProps) {
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const [mapStyle, setMapStyle] = React.useState<"google" | "radar">("google");
  const [zoom, setZoom] = React.useState(routeOverlay ? 1.45 : 1);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [offlineCached, setOfflineCached] = React.useState(false);

  React.useEffect(() => {
    try {
      const key = `drivarz_offline_map_${mapPack.id}`;
      window.localStorage.setItem(key, JSON.stringify(mapPack));
      setOfflineCached(true);
    } catch {
      // ignore storage quota restrictions
    }
  }, [mapPack]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "AVAILABLE" | "ON_TRIP" | "ASSIGNED"
  >("ALL");

  const dragRef = React.useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ dragging: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const kmPerDegLon =
    KM_PER_DEG_LAT * Math.cos((mapPack.centerLat * Math.PI) / 180);

  const basePxPerKm = showSearchBar
    ? (VIEW_H * 0.3) / mapPack.operatingRadiusKm
    : (VIEW_H * 0.37) / mapPack.operatingRadiusKm;
  const originY = showSearchBar ? VIEW_H * 0.6 : VIEW_H * 0.52;

  const project = React.useCallback(
    (lat: number, lon: number): { x: number; y: number } => {
      const dxKm = (lon - mapPack.centerLon) * kmPerDegLon;
      const dyKm = (lat - mapPack.centerLat) * KM_PER_DEG_LAT;
      const pxPerKm = basePxPerKm * zoom;
      return {
        x: VIEW_W / 2 + pan.x + dxKm * pxPerKm,
        y: originY + pan.y - dyKm * pxPerKm,
      };
    },
    [mapPack.centerLat, mapPack.centerLon, kmPerDegLon, basePxPerKm, zoom, pan, originY]
  );

  const visibleUnits = React.useMemo(() => {
    return units.filter((u) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesText =
        !q ||
        u.driverName.toLowerCase().includes(q) ||
        u.unitCode.toLowerCase().includes(q) ||
        (u.activeBookingNumber || "").toLowerCase().includes(q) ||
        (u.pickupAddress || "").toLowerCase().includes(q);
      if (!matchesText) return false;
      if (statusFilter === "ALL") return true;
      if (statusFilter === "ON_TRIP") {
        return (
          u.availabilityStatus === "ON_TRIP" ||
          u.activeBookingStatus === "TRIP_IN_PROGRESS" ||
          u.activeBookingStatus === "TRIP_STARTED"
        );
      }
      if (statusFilter === "ASSIGNED") {
        return (
          u.availabilityStatus === "ASSIGNED" ||
          u.availabilityStatus === "RESERVED" ||
          u.activeBookingStatus === "DRIVER_EN_ROUTE" ||
          u.activeBookingStatus === "DRIVER_ARRIVED"
        );
      }
      return u.availabilityStatus === "AVAILABLE";
    });
  }, [units, searchQuery, statusFilter]);

  const centerPt = project(mapPack.centerLat, mapPack.centerLon);
  const outerKm = mapPack.operatingRadiusKm;
  const midKm = Math.round(outerKm * 0.5);
  const innerKm = Math.max(5, Math.round(outerKm * 0.2));
  const radiusOuterPx = outerKm * basePxPerKm * zoom;
  const radiusMidPx = midKm * basePxPerKm * zoom;
  const radiusInnerPx = innerKm * basePxPerKm * zoom;
  const scaleKm = zoom >= 2.2 ? 5 : outerKm >= 60 ? 25 : outerKm >= 25 ? 10 : 2;
  const scaleBarPx = scaleKm * basePxPerKm * zoom;
  const parkZones = mapPack.parks ?? [];
  const waterBodies = mapPack.lakes ?? [];

  React.useEffect(() => {
    if (!focusTarget) return;
    const targetZoom = focusTarget.zoom ?? 2.0;
    const dxKm = (focusTarget.lon - mapPack.centerLon) * kmPerDegLon;
    const dyKm = (focusTarget.lat - mapPack.centerLat) * KM_PER_DEG_LAT;
    const pxPerKm = basePxPerKm * targetZoom;
    setZoom(targetZoom);
    setPan({
      x: -(dxKm * pxPerKm),
      y: dyKm * pxPerKm,
    });
  }, [focusTarget, mapPack.centerLat, mapPack.centerLon, kmPerDegLon, basePxPerKm]);

  const isLight = mapStyle === "google";

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.dragging) return;
    setPan({
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const moved = Math.hypot(
      e.clientX - dragRef.current.startX,
      e.clientY - dragRef.current.startY
    );
    const wasDragging = dragRef.current.dragging;
    dragRef.current.dragging = false;

    if (wasDragging && moved < 6 && onMapPin && pinMode && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
      const renderedW = VIEW_W * scale;
      const renderedH = VIEW_H * scale;
      const offsetX = rect.left + (rect.width - renderedW) / 2;
      const offsetY = rect.top + (rect.height - renderedH) / 2;
      const svgX = (e.clientX - offsetX) / scale;
      const svgY = (e.clientY - offsetY) / scale;
      const pxPerKm = basePxPerKm * zoom;
      const dxKm = (svgX - VIEW_W / 2 - pan.x) / pxPerKm;
      const dyKm = -(svgY - originY - pan.y) / pxPerKm;
      const lon = Number((mapPack.centerLon + dxKm / kmPerDegLon).toFixed(5));
      const lat = Number((mapPack.centerLat + dyKm / KM_PER_DEG_LAT).toFixed(5));
      const suggested = nearestOfflinePlace(lat, lon, mapPack);
      onMapPin(lat, lon, suggested.label);
    }
  };

  const handlePointerCancel = () => {
    dragRef.current.dragging = false;
  };

  const focusTripOrReset = () => {
    setZoom(routeOverlay ? 1.45 : 1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border shadow-lg ${
        isLight
          ? "border-slate-200 bg-[#eaeff3] text-slate-900"
          : "border-slate-800 bg-[#0b1322] text-white"
      }`}
    >
      {/* Google Maps–Style Top Floating Search & Status Chrome */}
      <div className="pointer-events-none absolute top-2.5 right-3 left-3 z-10 flex flex-wrap items-start justify-between gap-2">
        {showSearchBar ? (
          <div className="pointer-events-auto flex w-full max-w-sm flex-col gap-1.5">
            <div className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3.5 py-2 text-xs text-slate-900 shadow-md backdrop-blur-md">
              <Search className="h-4 w-4 shrink-0 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search driver name, location, or trip..."
                className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear map search"
                  className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "ALL", label: `All (${units.length})` },
                  { id: "AVAILABLE", label: "Available" },
                  { id: "ON_TRIP", label: "On Trip" },
                  { id: "ASSIGNED", label: "En Route" },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm transition ${
                    statusFilter === chip.id
                      ? "bg-[#1a73e8] text-white"
                      : "border border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ) : pinMode ? (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-md">
            <MapPin className="h-3.5 w-3.5 text-amber-300" />
            <span>
              Tap map to set{" "}
              {pinMode === "PICKUP" ? "Pickup Pin (A)" : "Drop Pin (B)"}
            </span>
          </div>
        ) : (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-800 shadow-md backdrop-blur-md">
            <WifiOff className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              Offline {mapPack.city} Map • {mapPack.operatingRadiusKm} km Zone
            </span>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          {showSearchBar && (
            <div className="hidden items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-md xl:inline-flex">
              <WifiOff className="h-3.5 w-3.5 text-emerald-600" />
              <span>
                Offline {mapPack.operatingRadiusKm} km Map
                {offlineCached ? " • Cached" : ""}
              </span>
            </div>
          )}
          {showDownloadPack && (
            <a
              href="/offline-map/namakkal-velur-100km.json"
              download="namakkal-velur-100km-offline-map.json"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5 text-[#1a73e8]" />
              <span className="hidden sm:inline">Offline 100 km Pack</span>
            </a>
          )}
        </div>
      </div>

      {/* Interactive Google Maps–Style SVG Canvas */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className={`w-full select-none ${
          pinMode ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"
        } ${heightClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerCancel}
      >
        <defs>
          <radialGradient id="googleZoneFill" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={isLight ? "#1a73e8" : "#10b981"}
              stopOpacity={isLight ? "0.06" : "0.14"}
            />
            <stop
              offset="85%"
              stopColor={isLight ? "#1a73e8" : "#0f172a"}
              stopOpacity={isLight ? "0.03" : "0.05"}
            />
            <stop
              offset="100%"
              stopColor={isLight ? "#1a73e8" : "#10b981"}
              stopOpacity="0.01"
            />
          </radialGradient>
          <filter id="pinShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* Base Cartographic Surface */}
        <rect
          x="0"
          y="0"
          width={VIEW_W}
          height={VIEW_H}
          fill={isLight ? "#eef1f4" : "#09111f"}
        />

        {/* Subtle Urban Block Grid */}
        <g
          stroke={isLight ? "#e2e7ec" : "#132034"}
          strokeWidth="1"
          opacity={isLight ? 0.9 : 0.7}
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <line
              key={`vx-${i}`}
              x1={(VIEW_W / 20) * i}
              y1={0}
              x2={(VIEW_W / 20) * i}
              y2={VIEW_H}
            />
          ))}
          {Array.from({ length: 14 }).map((_, i) => (
            <line
              key={`hy-${i}`}
              x1={0}
              y1={(VIEW_H / 14) * i}
              x2={VIEW_W}
              y2={(VIEW_H / 14) * i}
            />
          ))}
        </g>

        {/* Green Hills / Forest Reserves (like Google Maps) */}
        {parkZones.map((park) => {
          if (park.minZoom && zoom < park.minZoom) return null;
          const p = project(park.lat, park.lon);
          return (
            <g key={park.label} transform={`translate(${p.x}, ${p.y})`}>
              <ellipse
                rx={park.rx * Math.max(0.85, Math.sqrt(zoom))}
                ry={park.ry * Math.max(0.85, Math.sqrt(zoom))}
                fill={isLight ? "#cfead2" : "#0f2e24"}
                stroke={isLight ? "#b7dfc0" : "#14532d"}
                strokeWidth="1"
              />
              <text
                textAnchor="middle"
                dy="3"
                fill={isLight ? "#2e6f40" : "#6ee7b7"}
                fontSize="8"
                fontWeight="600"
              >
                {park.label}
              </text>
            </g>
          );
        })}

        {/* Reservoirs / Lakes / Water Bodies */}
        {waterBodies.map((lake) => {
          if (lake.minZoom && zoom < lake.minZoom) return null;
          const p = project(lake.lat, lake.lon);
          return (
            <g key={lake.label} transform={`translate(${p.x}, ${p.y})`}>
              <ellipse
                rx={lake.rx * Math.max(0.85, Math.sqrt(zoom))}
                ry={lake.ry * Math.max(0.85, Math.sqrt(zoom))}
                fill={isLight ? "#aad3df" : "#0c3547"}
                stroke={isLight ? "#8dc1d2" : "#0e7490"}
                strokeWidth="1"
              />
              <text
                textAnchor="middle"
                dy="3"
                fill={isLight ? "#27647b" : "#7dd3fc"}
                fontSize="7.5"
                fontWeight="600"
              >
                {lake.label}
              </text>
            </g>
          );
        })}

        {/* Operating Geofence Boundary + Inner Range Rings */}
        <circle
          cx={centerPt.x}
          cy={centerPt.y}
          r={radiusOuterPx}
          fill="url(#googleZoneFill)"
          stroke={isLight ? "#1a73e8" : "#10b981"}
          strokeWidth="2"
          strokeDasharray="8 6"
          strokeOpacity="0.65"
        />
        <circle
          cx={centerPt.x}
          cy={centerPt.y}
          r={radiusMidPx}
          fill="none"
          stroke={isLight ? "#94a3b8" : "#334155"}
          strokeWidth="1"
          strokeDasharray="4 4"
          strokeOpacity="0.6"
        />
        <circle
          cx={centerPt.x}
          cy={centerPt.y}
          r={radiusInnerPx}
          fill="none"
          stroke={isLight ? "#cbd5e1" : "#1e293b"}
          strokeWidth="1"
          strokeOpacity="0.5"
        />
        <text
          x={centerPt.x}
          y={centerPt.y - radiusOuterPx - 6}
          textAnchor="middle"
          fill={isLight ? "#1a73e8" : "#34d399"}
          fontSize="10"
          fontWeight="700"
        >
          {outerKm} km Operating Radius ({mapPack.city})
        </text>
        {zoom <= 2.2 && (
          <text
            x={centerPt.x}
            y={centerPt.y - radiusMidPx - 4}
            textAnchor="middle"
            fill={isLight ? "#64748b" : "#94a3b8"}
            fontSize="8.5"
            fontWeight="600"
          >
            {midKm} km Ring
          </text>
        )}

        {/* Dual-Pass Cased Roads (Google Maps Signature Road Styling) */}
        {mapPack.roads.map((road) => {
          const pts = road.points
            .map(([lat, lon]) => {
              const p = project(lat, lon);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ");

          if (road.kind === "water") {
            return (
              <polyline
                key={road.id}
                points={pts}
                fill="none"
                stroke={isLight ? "#9bd0e2" : "#0e7490"}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          }

          const outerColor = isLight
            ? road.kind === "highway"
              ? "#e09f2d"
              : "#cbd5e1"
            : road.kind === "highway"
              ? "#334155"
              : "#1e293b";
          const innerColor = isLight
            ? road.kind === "highway"
              ? "#fde293"
              : "#ffffff"
            : road.kind === "highway"
              ? "#475569"
              : "#2d3b52";
          const outerW =
            road.kind === "highway" ? 7.5 : road.kind === "ring" ? 5 : 4.5;
          const innerW =
            road.kind === "highway" ? 4.8 : road.kind === "ring" ? 3 : 2.6;

          return (
            <g key={road.id}>
              <polyline
                points={pts}
                fill="none"
                stroke={outerColor}
                strokeWidth={outerW}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={pts}
                fill="none"
                stroke={innerColor}
                strokeWidth={innerW}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}

        {/* Signature Highway Shields & Kaveri River Label */}
        {(() => {
          const riverPt = project(11.068, 77.955);
          const nh44Pt = project(11.335, 78.171);
          const nh81Pt = project(10.952, 78.195);
          return (
            <g className="pointer-events-none select-none">
              <text
                x={riverPt.x}
                y={riverPt.y - 6}
                textAnchor="middle"
                fill={isLight ? "#0369a1" : "#38bdf8"}
                stroke={isLight ? "#eef1f4" : "#09111f"}
                strokeWidth="2.5"
                paintOrder="stroke"
                fontSize="8.5"
                fontStyle="italic"
                fontWeight="700"
              >
                Kaveri River
              </text>
              <g transform={`translate(${nh44Pt.x}, ${nh44Pt.y})`}>
                <rect
                  x="-18"
                  y="-7"
                  width="36"
                  height="14"
                  rx="3"
                  fill="#fef3c7"
                  stroke="#d97706"
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  dy="3"
                  fill="#92400e"
                  fontSize="7.5"
                  fontWeight="800"
                >
                  NH-44
                </text>
              </g>
              <g transform={`translate(${nh81Pt.x}, ${nh81Pt.y})`}>
                <rect
                  x="-18"
                  y="-7"
                  width="36"
                  height="14"
                  rx="3"
                  fill="#fef3c7"
                  stroke="#d97706"
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  dy="3"
                  fill="#92400e"
                  fontSize="7.5"
                  fontWeight="800"
                >
                  NH-81
                </text>
              </g>
            </g>
          );
        })()}

        {/* Road & Place Labels (Zoom-tiered so 100 km view stays clean) */}
        {mapPack.places.map((place) => {
          if (place.minZoom && zoom < place.minZoom) return null;
          const p = project(place.lat, place.lon);
          const isAirport = place.kind === "airport";
          const isHub = place.kind === "hub";
          return (
            <g key={place.name} transform={`translate(${p.x}, ${p.y})`}>
              <circle
                r={isAirport || isHub ? 3.5 : 2.2}
                fill={
                  isAirport
                    ? "#0284c7"
                    : isHub
                      ? "#d97706"
                      : isLight
                        ? "#64748b"
                        : "#94a3b8"
                }
              />
              <text
                x="6"
                y="3"
                fill={
                  isAirport
                    ? isLight
                      ? "#0369a1"
                      : "#7dd3fc"
                    : isLight
                      ? "#334155"
                      : "#cbd5e1"
                }
                stroke={isLight ? "#eef1f4" : "#09111f"}
                strokeWidth="2.8"
                paintOrder="stroke"
                fontSize={isHub || isAirport ? "10" : "9"}
                fontWeight={isHub || isAirport ? "700" : "600"}
              >
                {place.name}
              </text>
            </g>
          );
        })}

        {/* Active Google Maps–Style Directions Polyline & Pins */}
        {(routeOverlay?.pickup || routeOverlay?.drop) && (
          <g className="pointer-events-none">
            {(() => {
              const p1 = routeOverlay.pickup
                ? project(routeOverlay.pickup.lat, routeOverlay.pickup.lon)
                : null;
              const p2 = routeOverlay.drop
                ? project(routeOverlay.drop.lat, routeOverlay.drop.lon)
                : null;
              const drv =
                routeOverlay.driverLat !== undefined &&
                routeOverlay.driverLon !== undefined
                  ? project(routeOverlay.driverLat, routeOverlay.driverLon)
                  : null;

              const midX = p1 && p2 ? (p1.x + p2.x) / 2 + 18 : 0;
              const midY = p1 && p2 ? (p1.y + p2.y) / 2 - 14 : 0;
              const pathD =
                p1 && p2
                  ? `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
                  : "";

              return (
                <>
                  {p1 && p2 && (
                    <>
                      {/* Google Directions Casing + Bright Inner Path */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#185abc"
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#4285f4"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        strokeDasharray="4 10"
                        strokeLinecap="round"
                        strokeOpacity="0.85"
                      />
                    </>
                  )}

                  {/* Live Vector from Driver Phone GPS to Active Destination */}
                  {drv && (p1 || p2) && (
                    <line
                      x1={drv.x}
                      y1={drv.y}
                      x2={
                        routeOverlay.phase === "APPROACHING_PICKUP" && p1
                          ? p1.x
                          : p2
                            ? p2.x
                            : p1!.x
                      }
                      y2={
                        routeOverlay.phase === "APPROACHING_PICKUP" && p1
                          ? p1.y
                          : p2
                            ? p2.y
                            : p1!.y
                      }
                      stroke="#059669"
                      strokeWidth="2.5"
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Google Maps Teardrop Pin A (Pickup) */}
                  {p1 && (
                    <g transform={`translate(${p1.x}, ${p1.y})`} filter="url(#pinShadow)">
                      <path
                        d="M0,0 C-7,-9 -11,-15 -11,-21 A11,11 0 1,1 11,-21 C11,-15 7,-9 0,0 Z"
                        fill="#059669"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        y="-17"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9.5"
                        fontWeight="800"
                      >
                        A
                      </text>
                    </g>
                  )}

                  {/* Google Maps Teardrop Pin B (Drop) */}
                  {p2 && (
                    <g transform={`translate(${p2.x}, ${p2.y})`} filter="url(#pinShadow)">
                      <path
                        d="M0,0 C-7,-9 -11,-15 -11,-21 A11,11 0 1,1 11,-21 C11,-15 7,-9 0,0 Z"
                        fill="#ea4335"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        y="-17"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9.5"
                        fontWeight="800"
                      >
                        B
                      </text>
                    </g>
                  )}
                </>
              );
            })()}
          </g>
        )}

        {/* Live GPS Vehicle / Driver Navigation Pucks (Selected drawn last on top; halos non-blocking) */}
        {[...visibleUnits]
          .sort((a, b) =>
            a.driverId === selectedDriverId
              ? 1
              : b.driverId === selectedDriverId
                ? -1
                : 0
          )
          .map((unit) => {
            const p = project(unit.latitude, unit.longitude);
            const color = getStatusColor(unit);
            const isSelected = selectedDriverId === unit.driverId;

            return (
              <g
                key={unit.driverId}
                transform={`translate(${p.x}, ${p.y})`}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectUnit?.(unit);
                }}
              >
                {/* Google Blue / Emerald Accuracy Halo */}
                <circle
                  r={isSelected ? 24 : 17}
                  fill={color.ring}
                  fillOpacity="0.22"
                  pointerEvents="none"
                />
                {isSelected && (
                  <circle
                    r="26"
                    fill="none"
                    stroke={color.fill}
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    pointerEvents="none"
                  />
                )}

              {/* Directional Heading Cone */}
              <g transform={`rotate(${unit.heading || 0})`}>
                <polygon
                  points="0,-18 6,-7 -6,-7"
                  fill={color.fill}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              </g>

              {/* Driver Initials Navigation Puck */}
              <circle
                r="11.5"
                fill={color.fill}
                stroke="#ffffff"
                strokeWidth="2.5"
                filter="url(#pinShadow)"
              />
              <text
                textAnchor="middle"
                dy="3.5"
                fill="#ffffff"
                fontSize="8.5"
                fontWeight="800"
              >
                {unit.driverName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </text>

              {/* Crisp Driver Name Pill */}
              {(() => {
                const firstName = unit.driverName.split(" ")[0];
                const showStatus = isSelected || zoom >= 1.65;
                const labelText = showStatus
                  ? `${firstName} • ${color.label}`
                  : firstName;
                const pillWidth = Math.max(46, labelText.length * 5.8 + 14);
                return (
                  <g transform="translate(14, -9)" filter="url(#pinShadow)">
                    <rect
                      x="0"
                      y="-9"
                      width={pillWidth}
                      height="18"
                      rx="9"
                      fill={isSelected ? "#0f172a" : "#ffffff"}
                      stroke={isSelected ? color.fill : "#cbd5e1"}
                      strokeWidth="1.2"
                    />
                    <text
                      x={pillWidth / 2}
                      y="3.5"
                      textAnchor="middle"
                      fill={isSelected ? "#ffffff" : "#0f172a"}
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })()}
            </g>
          );
        })}
      </svg>

      {/* Bottom-Left Google Maps Layer Switcher (Map | Radar) */}
      <div className="absolute bottom-12 left-3 z-10 flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 text-[11px] font-semibold text-slate-700 shadow-md">
        <button
          type="button"
          onClick={() => setMapStyle("google")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
            mapStyle === "google"
              ? "bg-[#1a73e8] text-white"
              : "hover:bg-slate-100"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Map
        </button>
        <button
          type="button"
          onClick={() => setMapStyle("radar")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
            mapStyle === "radar"
              ? "bg-slate-900 text-emerald-400"
              : "hover:bg-slate-100"
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          Radar
        </button>
      </div>

      {/* Bottom-Right Google Maps Vertical Control Stack (+ / - / Recenter) */}
      <div className="absolute right-3 bottom-12 z-10 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-md">
        <button
          type="button"
          onClick={focusTripOrReset}
          aria-label="Recenter map"
          title={`Recenter ${outerKm} km Hub`}
          className="border-b border-slate-200 p-2 hover:bg-slate-100"
        >
          <LocateFixed className="h-4 w-4 text-[#1a73e8]" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(4.5, Number((z + 0.35).toFixed(2))))}
          aria-label="Zoom in"
          className="border-b border-slate-200 p-2 hover:bg-slate-100"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
          aria-label="Zoom out"
          className="p-2 hover:bg-slate-100"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom Legend & Dynamic Kilometre Scale Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2 text-[11px] ${
          isLight
            ? "border-slate-200 bg-white text-slate-700"
            : "border-slate-800 bg-slate-900/95 text-slate-300"
        }`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            On Trip
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" />
            En Route
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1a73e8]" />
            Available
          </span>
          <span className="font-mono text-slate-500">
            Showing {visibleUnits.length}/{units.length} Drivers
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span>{scaleKm} km</span>
          <span
            className={`inline-block h-1.5 border-x border-b ${
              isLight ? "border-slate-700" : "border-slate-300"
            }`}
            style={{ width: `${Math.max(24, Math.min(96, scaleBarPx))}px` }}
          />
          <span>
            {mapPack.centerLat.toFixed(3)}, {mapPack.centerLon.toFixed(3)}
          </span>
        </div>
      </div>
    </div>
  );
}
