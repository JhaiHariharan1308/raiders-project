"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Expand,
  Layers,
  LocateFixed,
  Minimize,
  Minus,
  Plus,
} from "lucide-react";
import {
  DISTRICT_BY_ID,
  TAMIL_NADU_BOUNDS,
  type DistrictCoverage,
  type DistrictFeature,
  type TamilNaduGeoBundle,
} from "@/lib/geo/tamil-nadu";
import { fetchOsrmDrivingRoute } from "@/lib/domain/google-maps";
import { cn } from "@/lib/utils";

export type TnMarkerKind =
  | "driver-available"
  | "driver-busy"
  | "service"
  | "pickup"
  | "drop"
  | "search";

export interface TnMapMarker {
  id: string;
  kind: TnMarkerKind;
  lat: number;
  lon: number;
  title: string;
  lines?: string[];
}

export interface TamilNaduMapProps {
  bundle: TamilNaduGeoBundle;
  coverage: Record<string, DistrictCoverage> | null;
  /** Optional per-district numbers for a choropleth (e.g. admin bookings). */
  metric?: Record<string, number> | null;
  metricLabel?: string;
  selectedDistrictId: string | null;
  onSelectDistrict?: (id: string | null) => void;
  markers?: TnMapMarker[];
  route?: {
    pickup: { lat: number; lon: number; label?: string };
    drop: { lat: number; lon: number; label?: string };
  } | null;
  onRouteMetrics?: (m: { km: number; mins: number; viaRoads: boolean }) => void;
  focus?: { lat: number; lon: number; zoom?: number; key: number } | null;
  heightClass?: string;
  className?: string;
}

const BASE_LAYERS = {
  streets: {
    label: "Streets",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  clean: {
    label: "Clean",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
  },
  satellite: {
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
  },
} as const;
type BaseKey = keyof typeof BASE_LAYERS;

const MARKER_STYLE: Record<TnMarkerKind, { bg: string; pulse?: string; text: string; size: number }> = {
  "driver-available": { bg: "#059669", pulse: "rgba(16,185,129,0.55)", text: "D", size: 26 },
  "driver-busy": { bg: "#2563eb", pulse: "rgba(37,99,235,0.45)", text: "D", size: 26 },
  service: { bg: "#0d9488", text: "", size: 18 },
  pickup: { bg: "#d97706", pulse: "rgba(217,119,6,0.5)", text: "A", size: 26 },
  drop: { bg: "#dc2626", text: "B", size: 26 },
  search: { bg: "#7c3aed", pulse: "rgba(124,58,237,0.5)", text: "", size: 22 },
};

const STATUS_FILL: Record<DistrictCoverage["status"], string> = {
  active: "#10b981",
  paused: "#f59e0b",
  none: "#94a3b8",
};

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;"
  );
}

function metricColor(value: number, max: number): string {
  if (!value || max <= 0) return "#e2e8f0";
  const t = Math.min(1, value / max);
  // light emerald -> deep emerald
  const stops = [
    [209, 250, 229],
    [110, 231, 183],
    [16, 185, 129],
    [4, 120, 87],
    [6, 78, 59],
  ];
  const pos = t * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(pos));
  const f = pos - i;
  const c = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function markerIcon(kind: TnMarkerKind): L.DivIcon {
  const s = MARKER_STYLE[kind];
  const pulse = s.pulse
    ? `<span class="tn-marker-pulse" style="background:${s.pulse}"></span>`
    : "";
  return L.divIcon({
    className: "",
    html: `<div class="tn-marker">${pulse}<span class="tn-marker-dot" style="background:${s.bg}">${s.text}</span></div>`,
    iconSize: [s.size + 6, s.size + 6],
    iconAnchor: [(s.size + 6) / 2, (s.size + 6) / 2],
    popupAnchor: [0, -(s.size / 2)],
  });
}

export function TamilNaduMap({
  bundle,
  coverage,
  metric = null,
  metricLabel = "Bookings",
  selectedDistrictId,
  onSelectDistrict,
  markers = [],
  route = null,
  onRouteMetrics,
  focus = null,
  heightClass = "h-[560px]",
  className,
}: TamilNaduMapProps) {
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const baseLayerRef = React.useRef<L.TileLayer | null>(null);
  const districtLayerRef = React.useRef<L.GeoJSON | null>(null);
  const labelLayerRef = React.useRef<L.LayerGroup | null>(null);
  const labelMarkersRef = React.useRef<Map<string, L.Marker>>(new Map());
  const markerLayerRef = React.useRef<L.LayerGroup | null>(null);
  const routeLayerRef = React.useRef<L.LayerGroup | null>(null);
  const hoverIdRef = React.useRef<string | null>(null);

  const [base, setBase] = React.useState<BaseKey>("clean");
  const [fullscreen, setFullscreen] = React.useState(false);
  const [tileErrors, setTileErrors] = React.useState(0);

  // Latest props for Leaflet callbacks
  const stateRef = React.useRef({ coverage, metric, selectedDistrictId, onSelectDistrict, metricLabel });
  stateRef.current = { coverage, metric, selectedDistrictId, onSelectDistrict, metricLabel };
  const onRouteMetricsRef = React.useRef(onRouteMetrics);
  onRouteMetricsRef.current = onRouteMetrics;

  const maxMetric = React.useMemo(
    () => (metric ? Math.max(0, ...Object.values(metric)) : 0),
    [metric]
  );

  const styleFor = React.useCallback(
    (id: string): L.PathOptions => {
      const { coverage: cov, metric: met, selectedDistrictId: sel } = stateRef.current;
      const status = cov?.[id]?.status ?? "none";
      const isSel = sel === id;
      const isHover = hoverIdRef.current === id;
      const fillColor = met ? metricColor(met[id] || 0, maxMetric) : STATUS_FILL[status];
      const baseOpacity = met ? 0.62 : status === "active" ? 0.32 : status === "paused" ? 0.26 : 0.1;
      return {
        color: isSel ? "#b45309" : isHover ? "#047857" : "#334155",
        weight: isSel ? 3.5 : isHover ? 2.5 : 1,
        opacity: isSel || isHover ? 1 : 0.75,
        fillColor,
        fillOpacity: Math.min(0.85, baseOpacity + (isHover ? 0.15 : 0) + (isSel ? 0.12 : 0)),
        dashArray: undefined,
      };
    },
    [maxMetric]
  );

  /* ---------- init map once ---------- */
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const b = TAMIL_NADU_BOUNDS;
    const bounds = L.latLngBounds([b.south, b.west], [b.north, b.east]);
    const map = L.map(containerRef.current, {
      zoomControl: false,
      minZoom: 6,
      maxZoom: 18,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
      maxBounds: bounds.pad(0.6),
      maxBoundsViscosity: 0.8,
      keyboard: true,
      attributionControl: true,
    });
    map.fitBounds(bounds, { padding: [16, 16] });
    map.attributionControl.addAttribution(
      'Boundaries: LGD 2022 via <a href="https://github.com/datta07/INDIAN-SHAPEFILES">INDIAN-SHAPEFILES</a> (MIT)'
    );
    mapRef.current = map;
    containerRef.current.setAttribute(
      "aria-label",
      "Interactive map of Tamil Nadu with all 38 districts. Use arrow keys to pan and plus or minus to zoom."
    );

    map.createPane("tn-districts").style.zIndex = "410";
    map.createPane("tn-outline").style.zIndex = "420";
    map.createPane("tn-route").style.zIndex = "430";
    map.createPane("tn-labels").style.zIndex = "440";
    map.getPane("tn-labels")!.style.pointerEvents = "none";

    // Districts
    const districtLayer = L.geoJSON(bundle.districts as unknown as GeoJSON.FeatureCollection, {
      pane: "tn-districts",
      style: (f) => styleFor((f as unknown as DistrictFeature).properties.id),
      onEachFeature: (feature, layer) => {
        const id = (feature as unknown as DistrictFeature).properties.id;
        const name = (feature as unknown as DistrictFeature).properties.name;
        layer.bindTooltip(() => {
          const { coverage: cov, metric: met, metricLabel: ml } = stateRef.current;
          const status = cov?.[id]?.status ?? "none";
          const statusText =
            status === "active" ? "Service active" : status === "paused" ? "Service paused" : "Not yet served";
          const metricText = met ? `<br/><span style="opacity:.8">${escapeHtml(ml)}: <b>${met[id] || 0}</b></span>` : "";
          return `<b>${escapeHtml(name)}</b><br/><span style="opacity:.8">${statusText}</span>${metricText}`;
        }, { sticky: true, className: "tn-tooltip", direction: "top", offset: [0, -8] });
        layer.on({
          mouseover: () => {
            hoverIdRef.current = id;
            (layer as L.Path).setStyle(styleFor(id));
            (layer as L.Path).bringToFront();
          },
          mouseout: () => {
            hoverIdRef.current = null;
            (layer as L.Path).setStyle(styleFor(id));
          },
          click: () => {
            const { selectedDistrictId: sel, onSelectDistrict: cb } = stateRef.current;
            cb?.(sel === id ? null : id);
          },
        });
      },
    }).addTo(map);
    districtLayerRef.current = districtLayer;

    // State outline (glow + crisp line)
    const outlineGeo = bundle.outline as unknown as GeoJSON.Feature;
    L.geoJSON(outlineGeo, {
      pane: "tn-outline",
      interactive: false,
      style: { color: "#10b981", weight: 9, opacity: 0.18 },
    }).addTo(map);
    L.geoJSON(outlineGeo, {
      pane: "tn-outline",
      interactive: false,
      style: { color: "#047857", weight: 2.6, opacity: 0.95 },
    }).addTo(map);

    // District labels
    const labels = L.layerGroup().addTo(map);
    for (const f of bundle.districts.features) {
      const m = L.marker([f.properties.labelLat, f.properties.labelLon], {
        pane: "tn-labels",
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: "",
          html: `<div class="tn-district-label">${escapeHtml(f.properties.name)}</div>`,
          iconSize: [0, 0],
        }),
      });
      m.addTo(labels);
      labelMarkersRef.current.set(f.properties.id, m);
    }
    labelLayerRef.current = labels;

    markerLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);

    const applyZoomClass = () => {
      const z = map.getZoom();
      const el = containerRef.current;
      if (!el) return;
      el.classList.toggle("tn-zoom-xs", z < 6.5);
      el.classList.toggle("tn-zoom-lo", z >= 6.5 && z < 7.5);
      el.classList.toggle("tn-zoom-hi", z >= 8.5);
    };
    applyZoomClass();
    map.on("zoomend", applyZoomClass);

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      labelMarkersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle]);

  /* ---------- base tiles ---------- */
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    const cfg = BASE_LAYERS[base];
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      subdomains: "abcd",
      detectRetina: false,
      crossOrigin: true,
    });
    setTileErrors(0);
    layer.on("tileerror", () => setTileErrors((n) => n + 1));
    layer.addTo(map);
    layer.bringToBack();
    baseLayerRef.current = layer;
  }, [base]);

  /* ---------- restyle on data / selection change ---------- */
  React.useEffect(() => {
    const layer = districtLayerRef.current;
    if (!layer) return;
    layer.eachLayer((l) => {
      const f = (l as L.GeoJSON).feature as unknown as DistrictFeature | undefined;
      if (f) (l as L.Path).setStyle(styleFor(f.properties.id));
    });
    labelMarkersRef.current.forEach((m, id) => {
      const el = m.getElement()?.querySelector(".tn-district-label");
      el?.classList.toggle("is-selected", id === selectedDistrictId);
    });
  }, [coverage, metric, selectedDistrictId, styleFor]);

  /* ---------- fly to selected district ---------- */
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedDistrictId) return;
    const d = DISTRICT_BY_ID[selectedDistrictId];
    if (!d) return;
    const [w, s, e, n] = d.bbox;
    map.flyToBounds(
      [
        [s, w],
        [n, e],
      ],
      { padding: [40, 40], duration: 0.8, maxZoom: 10 }
    );
  }, [selectedDistrictId]);

  /* ---------- explicit focus (search results) ---------- */
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.flyTo([focus.lat, focus.lon], focus.zoom ?? 12, { duration: 0.8 });
  }, [focus]);

  /* ---------- markers ---------- */
  React.useEffect(() => {
    const group = markerLayerRef.current;
    if (!group) return;
    group.clearLayers();
    for (const mk of markers) {
      const marker = L.marker([mk.lat, mk.lon], {
        icon: markerIcon(mk.kind),
        title: mk.title,
        alt: mk.title,
        keyboard: true,
        riseOnHover: true,
        zIndexOffset: mk.kind.startsWith("driver") ? 400 : mk.kind === "search" ? 600 : 200,
      });
      const content = document.createElement("div");
      const title = document.createElement("p");
      title.style.fontWeight = "700";
      title.style.color = "#0f172a";
      title.textContent = mk.title;
      content.appendChild(title);
      for (const line of mk.lines ?? []) {
        const p = document.createElement("p");
        p.style.color = "#475569";
        p.textContent = line;
        content.appendChild(p);
      }
      marker.bindPopup(content, { closeButton: true, maxWidth: 260 });
      marker.addTo(group);
    }
  }, [markers]);

  /* ---------- route (OSRM) ---------- */
  const routeKey = route
    ? `${route.pickup.lat},${route.pickup.lon}|${route.drop.lat},${route.drop.lon}`
    : "";
  React.useEffect(() => {
    const map = mapRef.current;
    const group = routeLayerRef.current;
    if (!map || !group) return;
    group.clearLayers();
    if (!route) return;
    let cancelled = false;
    const { pickup, drop } = route;

    const a = L.marker([pickup.lat, pickup.lon], { icon: markerIcon("pickup"), title: pickup.label || "Pickup", zIndexOffset: 700 });
    const b = L.marker([drop.lat, drop.lon], { icon: markerIcon("drop"), title: drop.label || "Destination", zIndexOffset: 700 });
    if (pickup.label) a.bindTooltip(escapeHtml(pickup.label), { className: "tn-tooltip", direction: "top" });
    if (drop.label) b.bindTooltip(escapeHtml(drop.label), { className: "tn-tooltip", direction: "top" });
    a.addTo(group);
    b.addTo(group);
    map.flyToBounds(
      L.latLngBounds([pickup.lat, pickup.lon], [drop.lat, drop.lon]),
      { padding: [70, 70], maxZoom: 13, duration: 0.9 }
    );

    fetchOsrmDrivingRoute(pickup.lat, pickup.lon, drop.lat, drop.lon).then((res) => {
      if (cancelled || !routeLayerRef.current) return;
      const viaRoads = res.coordinates.length > 2;
      L.polyline(res.coordinates, { pane: "tn-route", color: "#0f172a", weight: 8, opacity: 0.35 }).addTo(group);
      L.polyline(res.coordinates, { pane: "tn-route", color: "#10b981", weight: 5, opacity: 0.95 }).addTo(group);
      L.polyline(res.coordinates, {
        pane: "tn-route",
        color: "#ffffff",
        weight: 2.5,
        opacity: 0.95,
        className: "tn-route-flow",
        dashArray: viaRoads ? undefined : "6 8",
      }).addTo(group);
      onRouteMetricsRef.current?.({ km: res.distanceKm, mins: res.durationMins, viaRoads });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  /* ---------- fullscreen ---------- */
  React.useEffect(() => {
    const onChange = () => {
      const isFs = document.fullscreenElement === wrapperRef.current;
      setFullscreen(isFs);
      setTimeout(() => mapRef.current?.invalidateSize(), 120);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  React.useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        setFullscreen((v) => !v); // CSS fallback (iOS Safari)
      }
    } catch {
      setFullscreen((v) => !v);
    }
    setTimeout(() => mapRef.current?.invalidateSize(), 150);
  };

  const resetView = () => {
    const b = TAMIL_NADU_BOUNDS;
    mapRef.current?.flyToBounds(
      [
        [b.south, b.west],
        [b.north, b.east],
      ],
      { padding: [16, 16], duration: 0.8 }
    );
    stateRef.current.onSelectDistrict?.(null);
  };

  const ctrlBtn =
    "flex h-10 w-10 items-center justify-center text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700 focus-visible:bg-emerald-50 focus-visible:outline-none";
  const nativeFullscreen =
    typeof document !== "undefined" && document.fullscreenElement === wrapperRef.current && fullscreen;

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "tn-map relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xl shadow-slate-900/5",
        fullscreen && !nativeFullscreen
          ? "fixed inset-0 z-[70] h-screen rounded-none"
          : fullscreen
            ? "h-screen rounded-none"
            : heightClass,
        className
      )}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Controls */}
      <div className="absolute top-3 right-3 z-[500] flex flex-col overflow-hidden rounded-xl border border-white/60 bg-white/90 shadow-lg backdrop-blur-md">
        <button type="button" className={ctrlBtn} onClick={() => mapRef.current?.zoomIn()} aria-label="Zoom in" title="Zoom in">
          <Plus className="h-4 w-4" />
        </button>
        <button type="button" className={cn(ctrlBtn, "border-t border-slate-200")} onClick={() => mapRef.current?.zoomOut()} aria-label="Zoom out" title="Zoom out">
          <Minus className="h-4 w-4" />
        </button>
        <button type="button" className={cn(ctrlBtn, "border-t border-slate-200")} onClick={resetView} aria-label="Show all of Tamil Nadu" title="Show all of Tamil Nadu">
          <LocateFixed className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={cn(ctrlBtn, "border-t border-slate-200")}
          onClick={toggleFullscreen}
          aria-label={fullscreen ? "Exit full screen" : "Full screen map"}
          aria-pressed={fullscreen}
          title={fullscreen ? "Exit full screen" : "Full screen"}
        >
          {fullscreen ? <Minimize className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
        </button>
      </div>

      {/* Base layer switch */}
      <div
        role="radiogroup"
        aria-label="Map style"
        className="absolute top-3 left-3 z-[500] flex items-center gap-0.5 rounded-xl border border-white/60 bg-white/90 p-1 text-xs font-semibold shadow-lg backdrop-blur-md"
      >
        <Layers className="mx-1 h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        {(Object.keys(BASE_LAYERS) as BaseKey[]).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={base === k}
            onClick={() => setBase(k)}
            className={cn(
              "rounded-lg px-2.5 py-1.5 transition-all",
              base === k ? "bg-slate-900 text-white shadow" : "text-slate-700 hover:bg-slate-100"
            )}
          >
            {BASE_LAYERS[k].label}
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="pointer-events-none absolute bottom-7 left-3 z-[500] max-w-[70%] rounded-xl border border-white/60 bg-white/90 px-3 py-2 text-[11px] text-slate-700 shadow-lg backdrop-blur-md">
        {metric ? (
          <div className="flex items-center gap-2">
            <span className="font-semibold">{metricLabel}</span>
            <span className="h-2 w-20 rounded-full bg-gradient-to-r from-emerald-100 via-emerald-500 to-emerald-900" />
            <span>0 – {maxMetric}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />Service active</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />Paused</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />Not yet served</span>
          </div>
        )}
        {markers.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200 pt-1">
            {markers.some((m) => m.kind === "service") && (
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teal-600" />Service zone</span>
            )}
            {markers.some((m) => m.kind === "driver-available") && (
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />Driver available</span>
            )}
            {markers.some((m) => m.kind === "driver-busy") && (
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" />Driver on duty</span>
            )}
            {markers.some((m) => m.kind === "pickup") && (
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-600" />Pickup</span>
            )}
          </div>
        )}
      </div>

      {tileErrors > 6 && (
        <div className="absolute right-3 bottom-7 z-[500] max-w-xs rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-2 text-xs text-amber-900 shadow-lg">
          Some map tiles could not load. District boundaries still work offline — try another map style.
        </div>
      )}
    </div>
  );
}
