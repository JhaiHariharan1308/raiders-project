"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { OfflineRadiusMap } from "@/components/map/offline-radius-map";
import { GoogleMapsEngine } from "@/components/map/google-maps-engine";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPointUrl,
  getGoogleMapsApiKey,
} from "@/lib/domain/google-maps";
import { NAMAKKAL_VELUR_OFFLINE_MAP, OfflineMapPack } from "@/lib/domain/offline-map";
import { FleetUnitLocation } from "@/lib/domain/types";
import { ExternalLink, Layers, MapPin, Satellite, WifiOff } from "lucide-react";

const LeafletStreetEngine = dynamic(
  () =>
    import("@/components/map/leaflet-street-engine").then(
      (m) => m.LeafletStreetEngine
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] w-full animate-pulse items-center justify-center rounded-2xl bg-slate-200 text-xs font-medium text-slate-600">
        Loading interactive street map...
      </div>
    ),
  }
);

export type MapEngineMode = "google" | "street" | "satellite" | "offline";

interface SmartInteractiveMapProps {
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
  heightClass?: string;
  showDownloadPack?: boolean;
  showSearchBar?: boolean;
  mapPack?: OfflineMapPack;
  pinMode?: "PICKUP" | "DROP" | null;
  onMapPin?: (lat: number, lon: number, suggestedLabel: string) => void;
  onRouteMetrics?: (km: number, mins: number) => void;
  focusTarget?: { lat: number; lon: number; zoom?: number } | null;
}

export function SmartInteractiveMap(props: SmartInteractiveMapProps) {
  const googleApiKey = getGoogleMapsApiKey();
  const [mode, setMode] = React.useState<MapEngineMode>(
    googleApiKey ? "google" : "street"
  );

  // Switch cleanly to offline map automatically only if browser reports offline
  React.useEffect(() => {
    if (typeof window !== "undefined" && !window.navigator.onLine) {
      setMode("offline");
    }
  }, []);

  const externalGoogleUrl =
    props.routeOverlay?.pickup && props.routeOverlay?.drop
      ? buildGoogleMapsDirectionsUrl({
          pickupLat: props.routeOverlay.pickup.lat,
          pickupLon: props.routeOverlay.pickup.lon,
          dropLat: props.routeOverlay.drop.lat,
          dropLon: props.routeOverlay.drop.lon,
        })
      : props.focusTarget
        ? buildGoogleMapsPointUrl(props.focusTarget.lat, props.focusTarget.lon)
        : props.units[0]
          ? buildGoogleMapsPointUrl(props.units[0].latitude, props.units[0].longitude)
          : "https://www.google.com/maps/@11.16,78.086,10z";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Top-Right Engine Switcher + "Open in Google Maps" link */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {googleApiKey && (
            <button
              type="button"
              onClick={() => setMode("google")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                mode === "google"
                  ? "bg-[#1a73e8] text-white shadow-xs"
                  : "text-slate-700 hover:bg-slate-200/60"
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Google Maps SDK
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode("street")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              mode === "street"
                ? "bg-[#1a73e8] text-white shadow-xs"
                : "text-slate-700 hover:bg-slate-200/60"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Street Map
          </button>
          <button
            type="button"
            onClick={() => setMode("satellite")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              mode === "satellite"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:bg-slate-200/60"
            }`}
          >
            <Satellite className="h-3.5 w-3.5" />
            Satellite
          </button>
          <button
            type="button"
            onClick={() => setMode("offline")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              mode === "offline"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-700 hover:bg-slate-200/60"
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            100 km Offline
          </button>
        </div>

        <a
          href={externalGoogleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 shadow-2xs transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900"
        >
          <ExternalLink className="h-3 w-3 text-[#1a73e8]" />
          Open in Google Maps
        </a>
      </div>

      {mode === "google" && googleApiKey ? (
        <GoogleMapsEngine
          apiKey={googleApiKey}
          units={props.units}
          selectedDriverId={props.selectedDriverId}
          onSelectUnit={props.onSelectUnit}
          routeOverlay={props.routeOverlay}
          pinMode={props.pinMode}
          onMapPin={props.onMapPin}
          onRouteMetrics={props.onRouteMetrics}
          focusTarget={props.focusTarget}
          heightClass={props.heightClass}
          onFallbackOffline={() => setMode("street")}
        />
      ) : mode === "offline" ? (
        <OfflineRadiusMap
          units={props.units}
          selectedDriverId={props.selectedDriverId}
          onSelectUnit={props.onSelectUnit}
          routeOverlay={props.routeOverlay}
          heightClass={props.heightClass}
          showDownloadPack={props.showDownloadPack}
          showSearchBar={props.showSearchBar}
          mapPack={props.mapPack || NAMAKKAL_VELUR_OFFLINE_MAP}
          pinMode={props.pinMode}
          onMapPin={props.onMapPin}
          focusTarget={props.focusTarget}
        />
      ) : (
        <LeafletStreetEngine
          units={props.units}
          selectedDriverId={props.selectedDriverId}
          onSelectUnit={props.onSelectUnit}
          routeOverlay={props.routeOverlay}
          pinMode={props.pinMode}
          onMapPin={props.onMapPin}
          onRouteMetrics={props.onRouteMetrics}
          focusTarget={props.focusTarget}
          heightClass={props.heightClass}
          layerMode={mode === "satellite" ? "satellite" : "street"}
          showPlaceSearch={Boolean(props.onMapPin) || Boolean(props.showSearchBar)}
          onSwitchOffline={() => setMode("offline")}
        />
      )}
    </div>
  );
}
