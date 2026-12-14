"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SmartInteractiveMap } from "@/components/map/smart-interactive-map";
import { FleetUnitLocation } from "@/lib/domain/types";
import { OPERATING_HUB } from "@/lib/domain/offline-map";
import {
  Activity,
  Compass,
  Eye,
  LocateFixed,
  Navigation,
  Phone,
  Play,
  Pause,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
  WifiOff,
} from "lucide-react";

export default function AdminLiveFleetMapPage() {
  const [units, setUnits] = React.useState<FleetUnitLocation[]>([]);
  const [selectedDriverId, setSelectedDriverId] = React.useState<string | null>(
    null
  );
  const [onlySelectedOnMap, setOnlySelectedOnMap] = React.useState(false);
  const [focusTarget, setFocusTarget] = React.useState<{
    lat: number;
    lon: number;
    zoom?: number;
  } | null>(null);
  const [livePolling, setLivePolling] = React.useState(true);
  const [simulateMotion, setSimulateMotion] = React.useState(true);
  const [loading, setLoading] = React.useState(true);
  const [lastUpdated, setLastUpdated] = React.useState<string>("");

  const fetchLocations = React.useCallback(async (stepDemo: boolean) => {
    try {
      const url = stepDemo
        ? "/api/locations?simulate=1"
        : "/api/locations";
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      if (json?.ok) {
        const list = (json.data.locations || []) as FleetUnitLocation[];
        setUnits(list);
        setSelectedDriverId((prev) => {
          if (prev) return prev;
          const boarded = list.find(
            (u) =>
              u.activeBookingStatus === "TRIP_IN_PROGRESS" ||
              u.activeBookingStatus === "TRIP_STARTED" ||
              u.availabilityStatus === "ON_TRIP"
          );
          return boarded?.driverId || list[0]?.driverId || null;
        });
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchLocations(false);
  }, [fetchLocations]);

  React.useEffect(() => {
    if (!livePolling) return;
    const timer = setInterval(() => {
      fetchLocations(simulateMotion);
    }, 2500);
    return () => clearInterval(timer);
  }, [livePolling, simulateMotion, fetchLocations]);

  const selectedUnit =
    units.find((u) => u.driverId === selectedDriverId) || units[0] || null;
  const displayedMapUnits =
    onlySelectedOnMap && selectedUnit ? [selectedUnit] : units;

  const selectDriverAndFocus = (u: FleetUnitLocation) => {
    setSelectedDriverId(u.driverId);
    setFocusTarget({
      lat: u.latitude,
      lon: u.longitude,
      zoom: u.activeBookingNumber ? 1.85 : 1.75,
    });
  };

  const availableCount = units.filter(
    (u) => u.availabilityStatus === "AVAILABLE"
  ).length;
  const onTripCount = units.filter(
    (u) =>
      u.availabilityStatus === "ON_TRIP" ||
      u.activeBookingStatus === "TRIP_IN_PROGRESS" ||
      u.activeBookingStatus === "TRIP_STARTED"
  ).length;
  const insideRadiusCount = units.filter((u) => u.withinOperatingRadius).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Live Driver Phone GPS Monitor ({OPERATING_HUB.operatingRadiusKm} km Zone)
            </h1>
            <Badge tone="success">Admin Radar</Badge>
          </div>
          <p className="text-sm text-slate-500">
            Not a fleet — each acting driver&apos;s phone streams live GPS when
            en route or boarded inside a customer&apos;s car up to drop, on our
            offline {OPERATING_HUB.operatingRadiusKm} km {OPERATING_HUB.city} map.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
          <Button
            variant={simulateMotion ? "accent" : "outline"}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setSimulateMotion((v) => !v)}
          >
            {simulateMotion ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Demo GPS Motion: ON
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Demo GPS Motion: OFF
              </>
            )}
          </Button>
          <Button
            variant={livePolling ? "primary" : "outline"}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setLivePolling((v) => !v)}
          >
            <Activity className="h-3.5 w-3.5" />
            {livePolling ? "Live Feed (2.5s)" : "Feed Paused"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="whitespace-nowrap"
            onClick={() => fetchLocations(simulateMotion)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-slate-500">Active Driver Phones</p>
              <p className="text-2xl font-bold text-slate-900">{units.length}</p>
            </div>
            <Smartphone className="h-6 w-6 text-emerald-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-slate-500">Standby Ready</p>
              <p className="text-2xl font-bold text-sky-600">{availableCount}</p>
            </div>
            <Users className="h-6 w-6 text-sky-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-slate-500">Boarded Client Car</p>
              <p className="text-2xl font-bold text-emerald-600">
                {onTripCount}
              </p>
            </div>
            <Navigation className="h-6 w-6 text-emerald-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-slate-500">
                Within {OPERATING_HUB.operatingRadiusKm} km Zone
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {insideRadiusCount} / {units.length}
              </p>
            </div>
            <WifiOff className="h-6 w-6 text-slate-700" />
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOnlySelectedOnMap(false);
                    setFocusTarget({
                      lat: OPERATING_HUB.centerLat,
                      lon: OPERATING_HUB.centerLon,
                      zoom: 1,
                    });
                  }}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    !onlySelectedOnMap
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  All Drivers ({units.length})
                </button>
                <button
                  type="button"
                  disabled={!selectedUnit}
                  onClick={() => {
                    setOnlySelectedOnMap(true);
                    if (selectedUnit) selectDriverAndFocus(selectedUnit);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                    onlySelectedOnMap
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Follow Selected Driver Only
                </button>
              </div>
              {selectedUnit && (
                <button
                  type="button"
                  onClick={() => selectDriverAndFocus(selectedUnit)}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                  Center on {selectedUnit.driverName.split(" ")[0]}
                </button>
              )}
            </div>

            <SmartInteractiveMap
              units={displayedMapUnits}
              selectedDriverId={selectedUnit?.driverId}
              onSelectUnit={selectDriverAndFocus}
              focusTarget={focusTarget}
              showSearchBar={true}
              routeOverlay={
                selectedUnit?.pickupLatitude &&
                selectedUnit?.pickupLongitude &&
                selectedUnit?.dropLatitude &&
                selectedUnit?.dropLongitude
                  ? {
                      pickup: {
                        lat: selectedUnit.pickupLatitude,
                        lon: selectedUnit.pickupLongitude,
                      },
                      drop: {
                        lat: selectedUnit.dropLatitude,
                        lon: selectedUnit.dropLongitude,
                      },
                      driverLat: selectedUnit.latitude,
                      driverLon: selectedUnit.longitude,
                      phase:
                        selectedUnit.activeBookingStatus === "DRIVER_EN_ROUTE"
                          ? "APPROACHING_PICKUP"
                          : "BOARDED_ON_TRIP",
                    }
                  : undefined
              }
              heightClass="h-[520px]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Protected by Boss / Admin authentication (`ADMIN` session). Last
                sync: <strong>{lastUpdated || "Just now"}</strong>
              </span>
              <span>
                Driver phones &amp; GPS trackers stream live coordinates to{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">
                  POST /api/locations
                </code>
              </span>
            </div>
          </div>

          {/* Right Roster & Selected Unit Telemetry */}
          <div className="space-y-4 lg:col-span-4">
            {selectedUnit && (
              <Card className="border-emerald-200 bg-white">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {selectedUnit.driverName}
                    </CardTitle>
                    <Badge
                      tone={
                        selectedUnit.withinOperatingRadius ? "success" : "danger"
                      }
                    >
                      {selectedUnit.withinOperatingRadius
                        ? `${selectedUnit.distanceFromHubKm} km from hub`
                        : `Outside ${OPERATING_HUB.operatingRadiusKm} km`}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-medium text-emerald-700">
                    {selectedUnit.activeBookingNumber
                      ? "Driver Phone GPS Streaming Live to Drop"
                      : `Driver App GPS Standby (${selectedUnit.unitCode})`}
                  </p>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2.5">
                    <div>
                      <p className="text-slate-500">Speed / Heading</p>
                      <p className="font-semibold text-slate-900">
                        {selectedUnit.speedKmh} km/h • {selectedUnit.heading}°
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">GPS Coordinates</p>
                      <p className="font-mono font-semibold text-slate-900">
                        {selectedUnit.latitude.toFixed(4)},{" "}
                        {selectedUnit.longitude.toFixed(4)}
                      </p>
                    </div>
                  </div>
                  <p className="text-slate-600">
                    <strong>Skills:</strong> {selectedUnit.vehicleLabel}
                  </p>
                  {selectedUnit.activeBookingNumber && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-emerald-900">
                      <p className="font-semibold">
                        Active Trip: {selectedUnit.activeBookingNumber} (
                        {selectedUnit.activeBookingStatus?.replace(/_/g, " ")})
                      </p>
                      {selectedUnit.pickupAddress && (
                        <p className="mt-1 truncate text-[11px]">
                          From: {selectedUnit.pickupAddress}
                        </p>
                      )}
                      {selectedUnit.dropAddress && (
                        <p className="truncate text-[11px]">
                          To: {selectedUnit.dropAddress}
                        </p>
                      )}
                    </div>
                  )}
                  {selectedUnit.driverMobile && (
                    <a
                      href={`tel:${selectedUnit.driverMobile.replace(/[^\d+]/g, "")}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call Driver ({selectedUnit.driverMobile})
                    </a>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  Select Any Acting Driver ({units.length} Online)
                </CardTitle>
              </CardHeader>
              <CardContent className="max-h-[340px] space-y-1.5 overflow-y-auto pr-1">
                {units.map((u) => {
                  const active = selectedUnit?.driverId === u.driverId;
                  return (
                    <button
                      key={u.driverId}
                      type="button"
                      onClick={() => selectDriverAndFocus(u)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                        active
                          ? "border-emerald-500 bg-emerald-50/80"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {u.driverName}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {u.activeBookingNumber
                            ? `${u.activeBookingNumber} • ${u.activeBookingStatus?.replace(/_/g, " ")}`
                            : `${u.availabilityStatus} • ${u.distanceFromHubKm} km`}
                        </p>
                      </div>
                      <span className="ml-2 shrink-0 font-mono text-[11px] font-semibold text-slate-700">
                        {u.speedKmh} km/h
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
