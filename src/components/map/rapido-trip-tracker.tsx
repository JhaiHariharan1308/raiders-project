"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SmartInteractiveMap } from "@/components/map/smart-interactive-map";
import { haversineKm, OPERATING_HUB } from "@/lib/domain/offline-map";
import { BookingRecord, FleetUnitLocation } from "@/lib/domain/types";
import {
  CarFront,
  CheckCircle2,
  Clock,
  Gauge,
  KeyRound,
  LocateFixed,
  Navigation,
  Phone,
  Radio,
} from "lucide-react";

interface RapidoTripTrackerProps {
  booking: BookingRecord;
  viewerRole: "CUSTOMER" | "DRIVER";
}

const STEPS = [
  { key: "ASSIGNED", label: "Assigned" },
  { key: "EN_ROUTE", label: "En Route" },
  { key: "ARRIVED", label: "Arrived" },
  { key: "BOARDED", label: "Boarded Car" },
  { key: "COMPLETED", label: "Drop" },
];

function getStepIndex(status: BookingRecord["status"]): number {
  switch (status) {
    case "DRIVER_ASSIGNED":
    case "DRIVER_ACCEPTED":
      return 0;
    case "DRIVER_EN_ROUTE":
      return 1;
    case "DRIVER_ARRIVED":
      return 2;
    case "TRIP_STARTED":
    case "TRIP_IN_PROGRESS":
      return 3;
    default:
      return 4;
  }
}

export function RapidoTripTracker({
  booking,
  viewerRole,
}: RapidoTripTrackerProps) {
  const [unit, setUnit] = React.useState<FleetUnitLocation | null>(null);
  const [autoSimulate, setAutoSimulate] = React.useState(true);
  const [browserGpsActive, setBrowserGpsActive] = React.useState(
    viewerRole === "DRIVER"
  );

  const pickupLat = booking.pickupLatitude ?? 11.2189;
  const pickupLon = booking.pickupLongitude ?? 78.1677;
  const dropLat = booking.dropLatitude ?? 11.103;
  const dropLon = booking.dropLongitude ?? 78.0052;

  const isBoarded =
    booking.status === "TRIP_STARTED" || booking.status === "TRIP_IN_PROGRESS";
  const isApproaching =
    booking.status === "DRIVER_EN_ROUTE" ||
    booking.status === "DRIVER_ACCEPTED" ||
    booking.status === "DRIVER_ASSIGNED";

  const fetchLocation = React.useCallback(async () => {
    try {
      const simulateParam =
        autoSimulate && !browserGpsActive ? "&simulate=1" : "";
      const res = await fetch(
        `/api/locations?bookingId=${encodeURIComponent(booking.bookingId)}${simulateParam}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json?.ok && Array.isArray(json.data.locations)) {
        const matched =
          json.data.locations.find(
            (l: FleetUnitLocation) => l.driverId === booking.assignedDriverId
          ) || json.data.locations[0];
        if (matched) setUnit(matched);
      }
    } catch {
      // ignore transient network glitches
    }
  }, [booking.bookingId, booking.assignedDriverId, autoSimulate, browserGpsActive]);

  React.useEffect(() => {
    fetchLocation();
    const timer = setInterval(fetchLocation, 2500);
    return () => clearInterval(timer);
  }, [fetchLocation]);

  // Real Driver Browser GPS Broadcasting when Driver enables Live Device GPS
  React.useEffect(() => {
    if (viewerRole !== "DRIVER" || !browserGpsActive) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const speedKmh =
          pos.coords.speed && pos.coords.speed > 0
            ? Math.round(pos.coords.speed * 3.6)
            : 25;
        await fetch("/api/locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId: booking.bookingId,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speedKmh,
            heading: pos.coords.heading ? Math.round(pos.coords.heading) : 0,
          }),
        }).catch(() => {});
        fetchLocation();
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [viewerRole, browserGpsActive, booking.bookingId, fetchLocation]);

  const activeUnit: FleetUnitLocation = unit || {
    locationId: "TMP",
    driverId: booking.assignedDriverId || "DRV",
    unitCode: "LIVE",
    bookingId: booking.bookingId,
    latitude: isBoarded ? (pickupLat + dropLat) / 2 : pickupLat,
    longitude: isBoarded ? (pickupLon + dropLon) / 2 : pickupLon,
    speedKmh: isBoarded ? 34 : 22,
    heading: 90,
    recordedAt: new Date().toISOString(),
    driverName: booking.assignedDriverName || "Assigned Driver",
    driverMobile: booking.assignedDriverMobile || "",
    availabilityStatus: isBoarded ? "ON_TRIP" : "ASSIGNED",
    vehicleLabel: `${booking.vehicleCategory} (${booking.transmissionType})`,
    distanceFromHubKm: 3.2,
    withinOperatingRadius: true,
    activeBookingNumber: booking.bookingNumber,
    activeBookingStatus: booking.status,
  };

  const targetLat = isBoarded ? dropLat : pickupLat;
  const targetLon = isBoarded ? dropLon : pickupLon;
  const remainingKm = Math.max(
    0.2,
    Number(
      haversineKm(
        activeUnit.latitude,
        activeUnit.longitude,
        targetLat,
        targetLon
      ).toFixed(1)
    )
  );
  const speed = Math.max(15, activeUnit.speedKmh || 28);
  const etaMinutes = Math.max(1, Math.round((remainingKm / speed) * 60));
  const stepIndex = getStepIndex(booking.status);

  const headline = isBoarded
    ? "Driver Boarded Your Car • Live Phone GPS to Drop"
    : booking.status === "DRIVER_ARRIVED"
      ? "Driver Arrived at Pickup • Share OTP"
      : booking.status === "DRIVER_EN_ROUTE"
        ? "Driver En Route via Phone GPS"
        : "Driver Confirmed • Preparing Dispatch";

  return (
    <Card className="overflow-hidden border-emerald-200 bg-white shadow-md">
      <CardHeader className="border-b border-slate-100 bg-slate-950 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="animate-radar-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
            <div>
              <CardTitle className="text-base text-white">{headline}</CardTitle>
              <p className="text-xs text-slate-300">
                {booking.bookingNumber} •{" "}
                {isBoarded
                  ? `${etaMinutes} mins to drop (${remainingKm} km left)`
                  : booking.status === "DRIVER_ARRIVED"
                    ? "Waiting at pickup location"
                    : `Arriving in ~${etaMinutes} mins (${remainingKm} km away)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone={isBoarded ? "success" : "warning"}>
              {isBoarded ? "ON TRIP • LIVE" : booking.status.replace(/_/g, " ")}
            </Badge>
            {viewerRole === "DRIVER" && (
              <Button
                type="button"
                size="sm"
                variant={browserGpsActive ? "accent" : "outline"}
                className={
                  browserGpsActive
                    ? ""
                    : "border-slate-700 bg-slate-900 text-white hover:bg-slate-800"
                }
                onClick={() => setBrowserGpsActive((v) => !v)}
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {browserGpsActive ? "Driver Phone GPS: ON" : "Start Phone GPS"}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
              onClick={() => setAutoSimulate((v) => !v)}
            >
              <Radio className="h-3.5 w-3.5 text-emerald-400" />
              {autoSimulate ? "Live Motion" : "Static"}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-4">
        {/* Google Maps–Style Route & Live Navigation Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-sky-950">
            <Navigation className="h-4 w-4 text-[#1a73e8]" />
            <span>
              {etaMinutes} min ({remainingKm} km) •{" "}
              {isBoarded
                ? `Heading to ${booking.dropAddress}`
                : `Heading to ${booking.pickupAddress}`}
            </span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-sky-800">
            Pin A → Pin B • {activeUnit.speedKmh} km/h
          </span>
        </div>

        {/* Live Interactive Street / Google / Offline Route Tracker */}
        <SmartInteractiveMap
          units={[activeUnit]}
          selectedDriverId={activeUnit.driverId}
          showDownloadPack={false}
          heightClass="h-[340px]"
          routeOverlay={{
            pickup: { lat: pickupLat, lon: pickupLon },
            drop: { lat: dropLat, lon: dropLon },
            driverLat: activeUnit.latitude,
            driverLon: activeUnit.longitude,
            phase: isBoarded
              ? "BOARDED_ON_TRIP"
              : isApproaching
                ? "APPROACHING_PICKUP"
                : "ARRIVED",
          }}
        />

        {/* Milestone Progress Pills */}
        <div className="grid grid-cols-5 gap-1.5">
          {STEPS.map((step, idx) => {
            const done = idx <= stepIndex;
            return (
              <div
                key={step.key}
                className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold transition-colors ${
                  done
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {step.label}
              </div>
            );
          })}
        </div>

        {/* Live Telemetry & Boarding Card */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <Clock className="h-4 w-4 text-emerald-600" />
            <div>
              <p className="text-[11px] text-slate-500">Live ETA</p>
              <p className="text-sm font-bold text-slate-900">
                {etaMinutes} min • {remainingKm} km
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <Gauge className="h-4 w-4 text-emerald-600" />
            <div>
              <p className="text-[11px] text-slate-500">Current Speed</p>
              <p className="text-sm font-bold text-slate-900">
                {activeUnit.speedKmh} km/h
              </p>
            </div>
          </div>

          {viewerRole === "CUSTOMER" ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="flex items-center gap-2">
                {isBoarded ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                ) : (
                  <KeyRound className="h-4 w-4 text-emerald-700" />
                )}
                <div>
                  <p className="text-[11px] text-emerald-800">
                    {isBoarded ? "Boarding Verified" : "Boarding OTP"}
                  </p>
                  <p className="font-mono text-sm font-bold text-emerald-950">
                    {isBoarded ? "OTP Checked ✓" : booking.pickupOtp}
                  </p>
                </div>
              </div>
              {booking.assignedDriverMobile && (
                <a
                  href={`tel:${booking.assignedDriverMobile.replace(/[^\d+]/g, "")}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                  aria-label="Call assigned driver"
                >
                  <Phone className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                <CarFront className="h-4 w-4 text-emerald-600" />
                <div>
                  <p className="text-[11px] text-slate-500">Customer Car</p>
                  <p className="text-xs font-bold text-slate-900">
                    {booking.vehicleCategory} ({booking.transmissionType})
                  </p>
                </div>
              </div>
              <Navigation className="h-4 w-4 text-emerald-600" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
