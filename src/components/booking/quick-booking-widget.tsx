"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calculator,
  LocateFixed,
  MapPin,
  Navigation,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlaceAutocomplete } from "@/components/geo/place-autocomplete";
import {
  haversineKm,
  nearestOfflinePlace,
  QUICK_PIN_TOWNS,
} from "@/lib/domain/offline-map";
import { formatCurrency } from "@/lib/utils";
import { FareBreakdown, TransmissionType, VehicleCategory } from "@/lib/domain/types";

export function QuickBookingWidget() {
  const router = useRouter();

  const [pickupAddress, setPickupAddress] = React.useState(
    "Namakkal Bus Stand, Trichy Main Rd"
  );
  const [pickupLat, setPickupLat] = React.useState<number>(11.2189);
  const [pickupLon, setPickupLon] = React.useState<number>(78.1677);

  const [dropAddress, setDropAddress] = React.useState(
    "Paramathi Velur NH-44 Bypass"
  );
  const [dropLat, setDropLat] = React.useState<number>(11.103);
  const [dropLon, setDropLon] = React.useState<number>(78.0052);

  const [vehicleCategory, setVehicleCategory] =
    React.useState<VehicleCategory>("SEDAN");
  const [transmissionType, setTransmissionType] =
    React.useState<TransmissionType>("AUTOMATIC");
  const [locating, setLocating] = React.useState(false);
  const [estimatedFare, setEstimatedFare] = React.useState<FareBreakdown | null>(
    null
  );
  const [estimating, setEstimating] = React.useState(false);

  const straightKm = haversineKm(pickupLat, pickupLon, dropLat, dropLon);
  const routeKm = Math.max(4, Math.round(straightKm * 1.25));
  const estHours = Math.max(2, Math.min(24, Math.ceil(routeKm / 26)));

  const fetchEstimate = React.useCallback(async () => {
    setEstimating(true);
    try {
      const res = await fetch("/api/pricing/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripType: routeKm >= 60 ? "OUTSTATION" : "ONE_WAY",
          vehicleCategory,
          estimatedHours: estHours,
          estimatedDistanceKm: routeKm,
          extraStopsCount: 0,
        }),
      });
      const json = await res.json();
      if (json?.ok) setEstimatedFare(json.data.fare || json.data.breakdown);
    } finally {
      setEstimating(false);
    }
  }, [vehicleCategory, estHours, routeKm]);

  React.useEffect(() => {
    const t = setTimeout(fetchEstimate, 200);
    return () => clearTimeout(t);
  }, [fetchEstimate]);

  const handleGpsPickup = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setPickupAddress("Namakkal Town Central (GPS Hub)");
      setPickupLat(11.2189);
      setPickupLon(78.1677);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const near = nearestOfflinePlace(
          pos.coords.latitude,
          pos.coords.longitude
        );
        setPickupAddress(`${near.label} (My GPS)`);
        setPickupLat(Number(pos.coords.latitude.toFixed(5)));
        setPickupLon(Number(pos.coords.longitude.toFixed(5)));
        setLocating(false);
      },
      () => {
        setPickupAddress("Namakkal Town Central (GPS Hub)");
        setPickupLat(11.2189);
        setPickupLon(78.1677);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      pickupAddress,
      dropAddress,
      pickupLat: String(pickupLat),
      pickupLon: String(pickupLon),
      dropLat: String(dropLat),
      dropLon: String(dropLon),
      tripType: routeKm >= 60 ? "OUTSTATION" : "ONE_WAY",
      vehicleCategory,
      transmissionType,
    });
    router.push(`/customer/book?${qs.toString()}`);
  };

  return (
    <form
      onSubmit={handleContinue}
      className="glass rounded-2xl p-5 shadow-2xl ring-1 ring-slate-900/10 sm:p-7"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Quick Acting Driver Booking — Anywhere in Tamil Nadu
          </h3>
          <p className="text-xs text-slate-500">
            Use mobile GPS or tap your destination — book for anyone in seconds
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="md"
          loading={locating}
          onClick={handleGpsPickup}
          className="border-emerald-300 bg-emerald-50 font-semibold text-emerald-800 hover:bg-emerald-100"
        >
          <LocateFixed className="h-4 w-4 text-emerald-600" />
          Use My Mobile GPS
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <PlaceAutocomplete
            id="quick-pickup"
            label="Pickup Spot (Green Pin A)"
            inputClassName="h-12 text-base"
            placeholder="Where should the driver come?"
            value={pickupAddress}
            onChange={setPickupAddress}
            onSelect={(p) => {
              setPickupAddress(p.label);
              setPickupLat(p.lat);
              setPickupLon(p.lon);
            }}
            required
          />
        </div>

        <div className="space-y-2">
          <PlaceAutocomplete
            id="quick-drop"
            label="Drop Destination (Red Pin B)"
            inputClassName="h-12 text-base"
            placeholder="Where are you travelling?"
            value={dropAddress}
            onChange={setDropAddress}
            onSelect={(p) => {
              setDropAddress(p.label);
              setDropLat(p.lat);
              setDropLon(p.lon);
            }}
            accent="red"
            required
          />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PIN_TOWNS.slice(0, 6).map((t) => (
              <button
                key={t.shortName}
                type="button"
                onClick={() => {
                  setDropAddress(t.name);
                  setDropLat(t.lat);
                  setDropLon(t.lon);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
              >
                → {t.shortName}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Simple 1-Tap Car Category & Gear Selector */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["HATCHBACK", "SEDAN", "SUV", "LUXURY"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setVehicleCategory(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                vehicleCategory === cat
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {cat === "HATCHBACK"
                ? "Hatchback"
                : cat === "SEDAN"
                  ? "Sedan"
                  : cat === "SUV"
                    ? "SUV / Innova"
                    : "Luxury"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {(["AUTOMATIC", "MANUAL"] as const).map((tr) => (
            <button
              key={tr}
              type="button"
              onClick={() => setTransmissionType(tr)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                transmissionType === tr
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tr === "AUTOMATIC" ? "Automatic" : "Manual Gear"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 sm:flex-row sm:items-center">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <Calculator className="h-3.5 w-3.5" />
            Estimated Fare (~{routeKm} km trip)
          </p>
          <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
            {estimating || !estimatedFare
              ? "Calculating..."
              : formatCurrency(estimatedFare.grossTotal)}
          </p>
        </div>
        <Button
          type="submit"
          variant="accent"
          size="lg"
          className="h-12 w-full text-base font-bold sm:w-auto"
        >
          <Navigation className="h-4 w-4" />
          Pin on Map &amp; Book Driver
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
