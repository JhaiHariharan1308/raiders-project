"use client";

import * as React from "react";
import { FleetUnitLocation } from "@/lib/domain/types";
import { OPERATING_HUB, nearestOfflinePlace } from "@/lib/domain/offline-map";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    google?: any;
    __drivarzGmapsPromise?: Promise<any>;
  }
}

interface GoogleMapsEngineProps {
  apiKey: string;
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
  mapType?: "roadmap" | "hybrid";
  onFallbackOffline?: () => void;
}

function loadGoogleMapsSdk(apiKey: string): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("SSR"));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (window.__drivarzGmapsPromise) return window.__drivarzGmapsPromise;

  window.__drivarzGmapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error("Google Maps SDK unavailable"));
    };
    script.onerror = () => reject(new Error("Failed to load Google Maps script"));
    document.head.appendChild(script);
  });
  return window.__drivarzGmapsPromise;
}

export function GoogleMapsEngine({
  apiKey,
  units,
  selectedDriverId,
  onSelectUnit,
  routeOverlay,
  pinMode = null,
  onMapPin,
  onRouteMetrics,
  focusTarget = null,
  heightClass = "h-[500px]",
  mapType = "roadmap",
  onFallbackOffline,
}: GoogleMapsEngineProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const mapRef = React.useRef<any>(null);
  const gmapsRef = React.useRef<any>(null);
  const pickupMarkerRef = React.useRef<any>(null);
  const dropMarkerRef = React.useRef<any>(null);
  const unitMarkersRef = React.useRef<any[]>([]);
  const directionsRendererRef = React.useRef<any>(null);
  const [sdkReady, setSdkReady] = React.useState(false);

  const pinModeRef = React.useRef(pinMode);
  pinModeRef.current = pinMode;
  const onMapPinRef = React.useRef(onMapPin);
  onMapPinRef.current = onMapPin;
  const onRouteMetricsRef = React.useRef(onRouteMetrics);
  onRouteMetricsRef.current = onRouteMetrics;
  const onSelectUnitRef = React.useRef(onSelectUnit);
  onSelectUnitRef.current = onSelectUnit;

  React.useEffect(() => {
    let active = true;
    loadGoogleMapsSdk(apiKey)
      .then((maps) => {
        if (!active || !containerRef.current) return;
        gmapsRef.current = maps;
        const map = new maps.Map(containerRef.current, {
          center: {
            lat: routeOverlay?.pickup?.lat ?? OPERATING_HUB.centerLat,
            lng: routeOverlay?.pickup?.lon ?? OPERATING_HUB.centerLon,
          },
          zoom: routeOverlay ? 11 : 9,
          mapTypeId: mapType,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        mapRef.current = map;

        const dirRenderer = new maps.DirectionsRenderer({
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: "#1a73e8",
            strokeWeight: 5,
            strokeOpacity: 0.9,
          },
        });
        dirRenderer.setMap(map);
        directionsRendererRef.current = dirRenderer;

        map.addListener("click", (ev: any) => {
          if (!onMapPinRef.current || !pinModeRef.current) return;
          const lat = Number(ev.latLng.lat().toFixed(5));
          const lon = Number(ev.latLng.lng().toFixed(5));
          const geocoder = new maps.Geocoder();
          geocoder.geocode({ location: { lat, lng: lon } }, (results: any, status: string) => {
            const label =
              status === "OK" && results?.[0]?.formatted_address
                ? results[0].formatted_address.split(",").slice(0, 2).join(", ")
                : nearestOfflinePlace(lat, lon).label;
            onMapPinRef.current?.(lat, lon, label);
          });
        });

        if (searchInputRef.current && maps.places?.Autocomplete) {
          const ac = new maps.places.Autocomplete(searchInputRef.current, {
            componentRestrictions: { country: "in" },
            fields: ["geometry", "name", "formatted_address"],
          });
          ac.addListener("place_changed", () => {
            const place = ac.getPlace();
            if (!place?.geometry?.location) return;
            const lat = Number(place.geometry.location.lat().toFixed(5));
            const lon = Number(place.geometry.location.lng().toFixed(5));
            const label = place.name || place.formatted_address || nearestOfflinePlace(lat, lon).label;
            map.panTo({ lat, lng: lon });
            map.setZoom(14);
            onMapPinRef.current?.(lat, lon, label);
          });
        }

        setSdkReady(true);
      })
      .catch(() => {
        if (active) onFallbackOffline?.();
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  // Sync mapTypeId
  React.useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setMapTypeId(mapType);
    }
  }, [mapType]);

  // Sync Focus Target
  React.useEffect(() => {
    if (!sdkReady || !mapRef.current || !focusTarget) return;
    mapRef.current.panTo({ lat: focusTarget.lat, lng: focusTarget.lon });
    if (focusTarget.zoom) {
      mapRef.current.setZoom(Math.round(focusTarget.zoom * 6.5));
    }
  }, [sdkReady, focusTarget]);

  // Sync Route & Pickup/Drop Pins
  React.useEffect(() => {
    const maps = gmapsRef.current;
    const map = mapRef.current;
    if (!sdkReady || !maps || !map) return;

    if (routeOverlay?.pickup) {
      if (!pickupMarkerRef.current) {
        pickupMarkerRef.current = new maps.Marker({
          map,
          draggable: Boolean(onMapPin),
          label: { text: "A", color: "#ffffff", fontWeight: "700" },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 11,
            fillColor: "#059669",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        });
        pickupMarkerRef.current.addListener("dragend", (ev: any) => {
          const lat = Number(ev.latLng.lat().toFixed(5));
          const lon = Number(ev.latLng.lng().toFixed(5));
          onMapPinRef.current?.(lat, lon, nearestOfflinePlace(lat, lon).label);
        });
      }
      pickupMarkerRef.current.setPosition({
        lat: routeOverlay.pickup.lat,
        lng: routeOverlay.pickup.lon,
      });
    } else if (pickupMarkerRef.current) {
      pickupMarkerRef.current.setMap(null);
      pickupMarkerRef.current = null;
    }

    if (routeOverlay?.drop) {
      if (!dropMarkerRef.current) {
        dropMarkerRef.current = new maps.Marker({
          map,
          draggable: Boolean(onMapPin),
          label: { text: "B", color: "#ffffff", fontWeight: "700" },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 11,
            fillColor: "#ea4335",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        });
        dropMarkerRef.current.addListener("dragend", (ev: any) => {
          const lat = Number(ev.latLng.lat().toFixed(5));
          const lon = Number(ev.latLng.lng().toFixed(5));
          onMapPinRef.current?.(lat, lon, nearestOfflinePlace(lat, lon).label);
        });
      }
      dropMarkerRef.current.setPosition({
        lat: routeOverlay.drop.lat,
        lng: routeOverlay.drop.lon,
      });
    } else if (dropMarkerRef.current) {
      dropMarkerRef.current.setMap(null);
      dropMarkerRef.current = null;
    }

    if (routeOverlay?.pickup && routeOverlay?.drop && directionsRendererRef.current) {
      const dirService = new maps.DirectionsService();
      dirService.route(
        {
          origin: { lat: routeOverlay.pickup.lat, lng: routeOverlay.pickup.lon },
          destination: { lat: routeOverlay.drop.lat, lng: routeOverlay.drop.lon },
          travelMode: maps.TravelMode.DRIVING,
        },
        (result: any, status: string) => {
          if (status === "OK" && result) {
            directionsRendererRef.current.setDirections(result);
            const leg = result.routes?.[0]?.legs?.[0];
            if (leg?.distance?.value && leg?.duration?.value) {
              onRouteMetricsRef.current?.(
                Math.max(1, Math.round(leg.distance.value / 1000)),
                Math.max(3, Math.round(leg.duration.value / 60))
              );
            }
          }
        }
      );
    }
  }, [sdkReady, routeOverlay, onMapPin]);

  // Sync Driver Markers
  React.useEffect(() => {
    const maps = gmapsRef.current;
    const map = mapRef.current;
    if (!sdkReady || !maps || !map) return;

    unitMarkersRef.current.forEach((m) => m.setMap(null));
    unitMarkersRef.current = [];

    for (const u of units) {
      const isSelected = selectedDriverId === u.driverId;
      const isOnTrip =
        u.activeBookingStatus === "TRIP_IN_PROGRESS" ||
        u.activeBookingStatus === "TRIP_STARTED" ||
        u.availabilityStatus === "ON_TRIP";
      const isEnRoute =
        u.activeBookingStatus === "DRIVER_EN_ROUTE" ||
        u.activeBookingStatus === "DRIVER_ARRIVED";
      const color = isOnTrip ? "#059669" : isEnRoute ? "#d97706" : "#1a73e8";
      const initials = u.driverName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

      const marker = new maps.Marker({
        map,
        position: { lat: u.latitude, lng: u.longitude },
        title: `${u.driverName} (${u.speedKmh} km/h)`,
        label: {
          text: initials,
          color: "#ffffff",
          fontSize: "11px",
          fontWeight: "700",
        },
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: isSelected ? 15 : 12,
          fillColor: color,
          fillOpacity: 1,
          strokeColor: isSelected ? "#0f172a" : "#ffffff",
          strokeWeight: isSelected ? 3 : 2,
        },
        zIndex: isSelected ? 999 : 10,
      });
      marker.addListener("click", () => {
        onSelectUnitRef.current?.(u);
      });
      unitMarkersRef.current.push(marker);
    }
  }, [sdkReady, units, selectedDriverId]);

  return (
    <div className="relative w-full">
      {onMapPin && (
        <div className="absolute top-3 left-3 z-10 w-64 sm:w-80">
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search Google Places in Namakkal / Velur..."
            className="w-full rounded-full border border-slate-200 bg-white/95 px-4 py-2 text-xs text-slate-900 shadow-md backdrop-blur-md focus:border-emerald-500 focus:outline-none"
          />
        </div>
      )}
      <div ref={containerRef} className={`w-full rounded-2xl ${heightClass}`} />
    </div>
  );
}
