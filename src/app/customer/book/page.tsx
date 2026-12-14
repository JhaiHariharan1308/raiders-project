"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Calculator,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { SmartInteractiveMap } from "@/components/map/smart-interactive-map";
import { RidePreferencePicker } from "@/components/booking/ride-preferences";
import { useToast } from "@/components/ui/toast";
import { createBookingSchema } from "@/lib/domain/validation";
import { PlaceAutocomplete } from "@/components/geo/place-autocomplete";
import { useTamilNaduData } from "@/components/geo/use-tamil-nadu";
import { SuccessCheck } from "@/components/motion/success-check";
import {
  DISTRICT_BY_ID,
  TN_MAJOR_CITIES,
  locateDistrict,
} from "@/lib/geo/tamil-nadu";
import {
  haversineKm,
  nearestOfflinePlace,
  QUICK_PIN_TOWNS,
} from "@/lib/domain/offline-map";
import { BookingRecord, CustomerRecord, FareBreakdown } from "@/lib/domain/types";
import { formatCurrency } from "@/lib/utils";
import { z } from "zod";

type BookingFormValues = z.input<typeof createBookingSchema>;

const CAR_OPTIONS = [
  { id: "HATCHBACK", label: "Hatchback", sub: "Swift, i20, Baleno" },
  { id: "SEDAN", label: "Sedan", sub: "City, Dzire, Verna" },
  { id: "SUV", label: "SUV / MPV", sub: "Innova, XUV, Creta" },
  { id: "LUXURY", label: "Luxury", sub: "BMW, Benz, Audi" },
] as const;

export default function CustomerBookPage() {
  const { toast } = useToast();
  const [profile, setProfile] = React.useState<CustomerRecord | null>(null);
  const [fare, setFare] = React.useState<FareBreakdown | null>(null);
  const [ruleName, setRuleName] = React.useState("");
  const [confirmed, setConfirmed] = React.useState<BookingRecord | null>(null);
  const [extraStopInput, setExtraStopInput] = React.useState("");
  const [pinTarget, setPinTarget] = React.useState<"PICKUP" | "DROP">("PICKUP");
  const [rideWhen, setRideWhen] = React.useState<"NOW" | "SCHEDULE">("NOW");
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [locatingGps, setLocatingGps] = React.useState(false);
  const [routeInfo, setRouteInfo] = React.useState<{ km: number; mins: number } | null>(null);
  const tn = useTamilNaduData();
  const [focusTarget, setFocusTarget] = React.useState<{
    lat: number;
    lon: number;
    zoom?: number;
  } | null>(null);

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const plus30 = new Date(now.getTime() + 30 * 60000);
  const defaultTime = `${String(plus30.getHours()).padStart(2, "0")}:${String(plus30.getMinutes()).padStart(2, "0")}`;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: {
      pickupAddress: "Namakkal Bus Stand, Trichy Main Rd",
      pickupLatitude: 11.2189,
      pickupLongitude: 78.1677,
      dropAddress: "Paramathi Velur NH-44 Bypass",
      dropLatitude: 11.103,
      dropLongitude: 78.0052,
      pickupDate: today,
      pickupTime: defaultTime,
      tripType: "ONE_WAY",
      vehicleCategory: "SEDAN",
      transmissionType: "AUTOMATIC",
      estimatedHours: 2,
      estimatedDistanceKm: 26,
      passengers: 2,
      extraStops: [],
      serviceCity: "Namakkal",
    },
  });

  // Address fields are driven by the autocomplete component (custom register)
  React.useEffect(() => {
    register("pickupAddress");
    register("dropAddress");
  }, [register]);

  const pickupLat = watch("pickupLatitude");
  const pickupLon = watch("pickupLongitude");
  const dropLat = watch("dropLatitude");
  const dropLon = watch("dropLongitude");
  const tripType = watch("tripType");
  const vehicleCategory = watch("vehicleCategory");
  const transmissionType = watch("transmissionType");
  const estimatedHours = watch("estimatedHours");
  const estimatedDistanceKm = watch("estimatedDistanceKm");
  const pickupTime = watch("pickupTime");
  const extraStops = watch("extraStops") || [];
  const pickupAddress = watch("pickupAddress") || "";
  const dropAddress = watch("dropAddress") || "";

  const districtOf = (lat?: number, lon?: number) =>
    tn.bundle && lat !== undefined && lon !== undefined
      ? locateDistrict(lat, lon, tn.bundle.districts)
      : null;
  const pickupDistrictId = districtOf(pickupLat, pickupLon);
  const dropDistrictId = districtOf(dropLat, dropLon);
  const pickupCoverage = pickupDistrictId ? tn.coverage?.[pickupDistrictId]?.status ?? "none" : null;

  React.useEffect(() => {
    setRouteInfo(null);
  }, [pickupLat, pickupLon, dropLat, dropLon]);

  const syncDistanceFromPins = React.useCallback(
    (pLat?: number, pLon?: number, dLat?: number, dLon?: number) => {
      if (
        pLat !== undefined &&
        pLon !== undefined &&
        dLat !== undefined &&
        dLon !== undefined
      ) {
        const straight = haversineKm(pLat, pLon, dLat, dLon);
        const roadKm = Math.max(2, Math.round(straight * 1.25));
        const hrs = Math.max(2, Math.min(24, Math.ceil(roadKm / 26)));
        setValue("estimatedDistanceKm", roadKm, { shouldDirty: true });
        setValue("estimatedHours", hrs, { shouldDirty: true });
        if (roadKm >= 60) {
          setValue("tripType", "OUTSTATION", { shouldDirty: true });
        }
      }
    },
    [setValue]
  );

  // Load query params & logged-in customer profile
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const strFields = [
      "pickupAddress",
      "dropAddress",
      "pickupDate",
      "pickupTime",
      "tripType",
      "vehicleCategory",
      "transmissionType",
      "specialInstructions",
    ] as const;
    for (const f of strFields) {
      const val = params.get(f);
      if (val) setValue(f, val as never);
    }
    const pLat = Number(params.get("pickupLat"));
    const pLon = Number(params.get("pickupLon"));
    const dLat = Number(params.get("dropLat"));
    const dLon = Number(params.get("dropLon"));
    if (pLat && pLon) {
      setValue("pickupLatitude", pLat);
      setValue("pickupLongitude", pLon);
    }
    if (dLat && dLon) {
      setValue("dropLatitude", dLat);
      setValue("dropLongitude", dLon);
    }
    if (pLat && pLon && dLat && dLon) {
      syncDistanceFromPins(pLat, pLon, dLat, dLon);
    }
    const pCount = params.get("passengers");
    if (pCount) setValue("passengers", Number(pCount) || 2);

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((res) => {
        if (res?.ok && res.data.user) {
          setValue("customerName", res.data.user.fullName || "Valued Customer");
          setValue(
            "customerMobile",
            res.data.user.mobile || "+91 98450 11101"
          );
          setValue(
            "customerEmail",
            res.data.user.email || "customer@drivarz.demo"
          );
        }
        if (res?.ok && res.data.profile) {
          const prof = res.data.profile as CustomerRecord;
          setProfile(prof);
          setValue("serviceCity", prof.city || "Namakkal");
          if (!params.get("vehicleCategory") && prof.defaultVehicleCategory) {
            setValue("vehicleCategory", prof.defaultVehicleCategory);
          }
          if (!params.get("transmissionType") && prof.defaultTransmission) {
            setValue("transmissionType", prof.defaultTransmission);
          }
        }
      });
  }, [setValue, syncDistanceFromPins]);

  // Live Server Pricing Estimate
  React.useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/pricing/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tripType: tripType || "ONE_WAY",
            vehicleCategory: vehicleCategory || "SEDAN",
            estimatedHours: Number(estimatedHours) || 2,
            estimatedDistanceKm: Number(estimatedDistanceKm) || 20,
            extraStopsCount: extraStops.length,
            pickupTime: pickupTime || "10:00",
          }),
        });
        const json = await res.json();
        if (json?.ok) {
          setFare(json.data.fare || json.data.breakdown);
          setRuleName(json.data.ruleName || json.data.rule?.name || "");
        }
      } catch {
        // ignore transient error
      }
    }, 200);
    return () => clearTimeout(t);
  }, [tripType, vehicleCategory, estimatedHours, estimatedDistanceKm, extraStops.length, pickupTime]);

  const handleUseMyGps = () => {
    setPinTarget("PICKUP");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setValue("pickupAddress", "Namakkal Bus Stand, Trichy Main Rd", {
        shouldValidate: true,
      });
      setValue("pickupLatitude", 11.2189);
      setValue("pickupLongitude", 78.1677);
      setFocusTarget({ lat: 11.2189, lon: 78.1677, zoom: 1.8 });
      toast({
        type: "info",
        title: "Pinned Namakkal Hub as Pickup",
        description: "Tap anywhere on the map or a town chip to fine-tune.",
      });
      return;
    }

    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const near = nearestOfflinePlace(latitude, longitude);
        setValue("pickupAddress", `${near.label} (GPS Pinned)`, {
          shouldValidate: true,
        });
        setValue("pickupLatitude", Number(latitude.toFixed(5)));
        setValue("pickupLongitude", Number(longitude.toFixed(5)));
        setFocusTarget({ lat: latitude, lon: longitude, zoom: 2.0 });
        syncDistanceFromPins(latitude, longitude, dropLat, dropLon);
        setPinTarget("DROP");
        toast({
          type: "success",
          title: `Pickup pinned via GPS: ${near.label}`,
          description: "Now tap your destination on the map or choose a town.",
        });
        setLocatingGps(false);
      },
      () => {
        // Clean fallback for desktop browsers without GPS sensor / denied prompt
        const fallbackLat = 11.2189;
        const fallbackLon = 78.1677;
        setValue("pickupAddress", "Namakkal Town Central (GPS Hub)", {
          shouldValidate: true,
        });
        setValue("pickupLatitude", fallbackLat);
        setValue("pickupLongitude", fallbackLon);
        setFocusTarget({ lat: fallbackLat, lon: fallbackLon, zoom: 1.75 });
        syncDistanceFromPins(fallbackLat, fallbackLon, dropLat, dropLon);
        setPinTarget("DROP");
        toast({
          type: "info",
          title: "GPS location permission unavailable — pinned Namakkal Hub",
          description: "Tap anywhere on the 100 km offline map to adjust Pickup A or Drop B.",
        });
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleMapPin = (lat: number, lon: number, suggestedLabel: string) => {
    if (pinTarget === "PICKUP") {
      setValue("pickupAddress", suggestedLabel, { shouldValidate: true });
      setValue("pickupLatitude", lat);
      setValue("pickupLongitude", lon);
      syncDistanceFromPins(lat, lon, dropLat, dropLon);
      setPinTarget("DROP");
      toast({
        type: "success",
        title: `Pickup Pin A set: ${suggestedLabel}`,
        description: "Now tap anywhere on the map for Drop Pin B.",
      });
    } else {
      setValue("dropAddress", suggestedLabel, { shouldValidate: true });
      setValue("dropLatitude", lat);
      setValue("dropLongitude", lon);
      syncDistanceFromPins(pickupLat, pickupLon, lat, lon);
      toast({
        type: "success",
        title: `Drop Pin B set: ${suggestedLabel}`,
      });
    }
  };

  const applyTownChip = (town: { name: string; shortName: string; lat: number; lon: number }) => {
    if (pinTarget === "PICKUP") {
      setValue("pickupAddress", town.name, { shouldValidate: true });
      setValue("pickupLatitude", town.lat);
      setValue("pickupLongitude", town.lon);
      setValue("serviceCity", town.shortName);
      syncDistanceFromPins(town.lat, town.lon, dropLat, dropLon);
      setPinTarget("DROP");
    } else {
      setValue("dropAddress", town.name, { shouldValidate: true });
      setValue("dropLatitude", town.lat);
      setValue("dropLongitude", town.lon);
      syncDistanceFromPins(pickupLat, pickupLon, town.lat, town.lon);
    }
  };

  const addStop = () => {
    const val = extraStopInput.trim();
    if (!val || extraStops.length >= 5) return;
    setValue("extraStops", [...extraStops, val]);
    setExtraStopInput("");
  };

  const removeStop = (idx: number) => {
    setValue(
      "extraStops",
      extraStops.filter((_, i) => i !== idx)
    );
  };

  const onSubmit = async (values: BookingFormValues) => {
    try {
      const payload = {
        ...values,
        pickupDate: rideWhen === "NOW" ? new Date().toISOString().slice(0, 10) : values.pickupDate,
        customerName: values.customerName?.trim() || "Valued Car Owner",
        customerMobile: values.customerMobile?.trim() || "+91 98450 11101",
        customerEmail: values.customerEmail?.trim() || "customer@drivarz.demo",
      };
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Booking failed");
      }
      setConfirmed(json.data.booking);
      toast({
        type: "success",
        title: `Driver Requested! (${json.data.booking.bookingNumber})`,
        description: "Our dispatch desk is assigning your nearest acting driver.",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Could not complete booking",
        description: err instanceof Error ? err.message : "Check inputs",
      });
    }
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="animate-pop-in border-emerald-200 bg-white shadow-2xl shadow-emerald-900/10">
          <CardContent className="space-y-5 p-8 text-center">
            <SuccessCheck />
            <div>
              <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                Acting Driver Request Confirmed
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Booking #{confirmed.bookingNumber}
              </h1>
              <div className="mt-2 flex justify-center">
                <BookingStatusBadge status={confirmed.status} />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm space-y-2">
              <p>
                <strong>Pickup (A):</strong> {confirmed.pickupAddress}
              </p>
              <p>
                <strong>Drop (B):</strong> {confirmed.dropAddress}
              </p>
              <p>
                <strong>Pickup Time:</strong> {confirmed.pickupDate} at{" "}
                {confirmed.pickupTime}
              </p>
              <p>
                <strong>Your 4-Digit Start OTP:</strong>{" "}
                <span className="rounded bg-emerald-100 px-2.5 py-0.5 font-mono text-base font-bold text-emerald-900">
                  {confirmed.pickupOtp}
                </span>
              </p>
              <p>
                <strong>Confirmed Fare:</strong>{" "}
                <span className="font-bold text-slate-900">
                  {formatCurrency(confirmed.fareBreakdown.grossTotal)}
                </span>
              </p>
            </div>

            <BookingProgress status={confirmed.status} />

            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/customer/bookings"
                className={buttonVariants({ variant: "accent", size: "lg" })}
              >
                Track Driver Live on Map
              </Link>
              <Button variant="outline" size="lg" onClick={() => setConfirmed(null)}>
                Book Another Ride
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Book a Driver in 3 Easy Taps
          </h1>
          <p className="text-sm text-slate-600">
            Search any address in Tamil Nadu, pin Pickup &amp; Drop on the map,
            or tap your current mobile GPS.
          </p>
        </div>
        <a
          href="tel:+919876543210"
          className={buttonVariants({ variant: "outline", size: "md" })}
        >
          <Phone className="h-4 w-4 text-emerald-600" />
          Call to Book Instead
        </a>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-6 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-8">
          {/* Interactive Rapido/Uber-Style Offline Map Pinning Card */}
          <Card className="overflow-hidden border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPinTarget("PICKUP")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    pinTarget === "PICKUP"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  1. Tap to Pin Pickup (A)
                </button>
                <button
                  type="button"
                  onClick={() => setPinTarget("DROP")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    pinTarget === "DROP"
                      ? "bg-red-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Navigation className="h-3.5 w-3.5" />
                  2. Tap to Pin Drop (B)
                </button>
              </div>

              <Button
                type="button"
                variant="accent"
                size="md"
                loading={locatingGps}
                onClick={handleUseMyGps}
              >
                <LocateFixed className="h-4 w-4" />
                Use My Mobile GPS
              </Button>
            </div>

            <SmartInteractiveMap
              units={[]}
              showDownloadPack={false}
              heightClass="h-[380px]"
              pinMode={pinTarget}
              onMapPin={handleMapPin}
              onRouteMetrics={(km, mins) => {
                setRouteInfo({ km, mins });
                setValue("estimatedDistanceKm", km, { shouldDirty: true });
                setValue(
                  "estimatedHours",
                  Math.max(2, Math.min(24, Math.ceil(mins / 60))),
                  { shouldDirty: true }
                );
                if (km >= 60) {
                  setValue("tripType", "OUTSTATION", { shouldDirty: true });
                }
              }}
              focusTarget={focusTarget}
              routeOverlay={{
                pickup:
                  pickupLat !== undefined && pickupLon !== undefined
                    ? { lat: pickupLat, lon: pickupLon }
                    : undefined,
                drop:
                  dropLat !== undefined && dropLon !== undefined
                    ? { lat: dropLat, lon: dropLon }
                    : undefined,
              }}
            />
          </Card>

          {/* Step 1: Large Clear Pickup & Drop Inputs + 1-Tap Towns */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">
                1. Where should the driver meet you?
              </CardTitle>
              <CardDescription>
                Click any town below to set{" "}
                <strong className="text-slate-900">
                  {pinTarget === "PICKUP" ? "Pickup (A)" : "Drop (B)"}
                </strong>
                , or type any street address.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <PlaceAutocomplete
                    id="pickupAddress"
                    label="Pickup Location (Green Pin A) *"
                    inputClassName="h-12 text-base font-medium"
                    placeholder="Where is your car parked?"
                    value={pickupAddress}
                    onChange={(v) => setValue("pickupAddress", v, { shouldValidate: true })}
                    onSelect={(p) => {
                      setValue("pickupAddress", p.label, { shouldValidate: true });
                      setValue("pickupLatitude", p.lat);
                      setValue("pickupLongitude", p.lon);
                      setFocusTarget({ lat: p.lat, lon: p.lon, zoom: 2 });
                      syncDistanceFromPins(p.lat, p.lon, dropLat, dropLon);
                      setPinTarget("DROP");
                    }}
                    places={tn.places}
                    districts={tn.bundle?.districts ?? null}
                    error={errors.pickupAddress?.message}
                  />
                  <DistrictHint districtId={pickupDistrictId} status={pickupCoverage} kind="pickup" />
                </div>
                <div className="space-y-1.5">
                  <PlaceAutocomplete
                    id="dropAddress"
                    label="Drop Destination (Red Pin B) *"
                    inputClassName="h-12 text-base font-medium"
                    placeholder="Where are you heading?"
                    value={dropAddress}
                    onChange={(v) => setValue("dropAddress", v, { shouldValidate: true })}
                    onSelect={(p) => {
                      setValue("dropAddress", p.label, { shouldValidate: true });
                      setValue("dropLatitude", p.lat);
                      setValue("dropLongitude", p.lon);
                      setFocusTarget({ lat: p.lat, lon: p.lon, zoom: 2 });
                      syncDistanceFromPins(pickupLat, pickupLon, p.lat, p.lon);
                    }}
                    places={tn.places}
                    districts={tn.bundle?.districts ?? null}
                    error={errors.dropAddress?.message}
                    accent="red"
                  />
                  <DistrictHint districtId={dropDistrictId} status={null} kind="drop" />
                </div>
              </div>

              {/* 1-Tap Major Towns inside 100 km */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">
                  1-Tap Quick Towns (for{" "}
                  {pinTarget === "PICKUP" ? "Pickup A" : "Drop B"}):
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PIN_TOWNS.map((t) => (
                    <button
                      key={t.shortName}
                      type="button"
                      onClick={() => applyTownChip(t)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900"
                    >
                      {t.shortName}
                    </button>
                  ))}
                </div>
                <p className="pt-1 text-xs font-semibold text-slate-600">
                  Major Tamil Nadu cities:
                </p>
                <div className="flex flex-wrap gap-2">
                  {TN_MAJOR_CITIES.map((t) => (
                    <button
                      key={t.shortName}
                      type="button"
                      onClick={() => applyTownChip(t)}
                      className="rounded-xl border border-violet-200 bg-violet-50/60 px-3 py-1.5 text-xs font-semibold text-violet-900 transition hover:-translate-y-0.5 hover:border-violet-400 hover:bg-violet-100"
                    >
                      {t.shortName}
                    </button>
                  ))}
                </div>
              </div>

              {profile && profile.savedLocations.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <span className="text-xs font-semibold text-slate-500">
                    Saved:
                  </span>
                  {profile.savedLocations.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setValue("pickupAddress", loc.address, {
                          shouldValidate: true,
                        });
                        if (loc.latitude && loc.longitude) {
                          setValue("pickupLatitude", loc.latitude);
                          setValue("pickupLongitude", loc.longitude);
                          syncDistanceFromPins(
                            loc.latitude,
                            loc.longitude,
                            dropLat,
                            dropLon
                          );
                        }
                        setPinTarget("DROP");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      {loc.label}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 2: Visual Car Type & Gear & Timing */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">
                2. Select Your Car &amp; Gear Type
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {CAR_OPTIONS.map((car) => {
                  const active = vehicleCategory === car.id;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => setValue("vehicleCategory", car.id)}
                      className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? "border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/30"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <CarFront
                        className={`h-6 w-6 ${
                          active ? "text-emerald-700" : "text-slate-500"
                        }`}
                      />
                      <span className="mt-2 text-sm font-bold text-slate-900">
                        {car.label}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {car.sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Car Gear Transmission
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(["AUTOMATIC", "MANUAL"] as const).map((tr) => (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => setValue("transmissionType", tr)}
                        className={`h-11 rounded-xl border text-sm font-bold transition ${
                          transmissionType === tr
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {tr === "AUTOMATIC" ? "Automatic" : "Manual Gear"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    When Do You Need the Driver?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRideWhen("NOW")}
                      className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition ${
                        rideWhen === "NOW"
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Clock className="h-4 w-4" />
                      Ride Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setRideWhen("SCHEDULE")}
                      className={`h-11 rounded-xl border text-sm font-bold transition ${
                        rideWhen === "SCHEDULE"
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Schedule Later
                    </button>
                  </div>
                </div>
              </div>

              {rideWhen === "SCHEDULE" && (
                <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  <Input
                    label="Pickup Date *"
                    type="date"
                    min={today}
                    error={errors.pickupDate?.message}
                    {...register("pickupDate")}
                  />
                  <Input
                    label="Pickup Time *"
                    type="time"
                    error={errors.pickupTime?.message}
                    {...register("pickupTime")}
                  />
                </div>
              )}

              {/* Optional Collapsible Advanced Section */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  {showAdvanced ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                  {showAdvanced
                    ? "Hide Extra Trip Options & Rider Contact"
                    : "Optional: Change Trip Type, Round Trip, Contact Phone, or Driver Preferences"}
                </button>

                {showAdvanced && (
                  <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        label="Your Name *"
                        error={errors.customerName?.message}
                        {...register("customerName")}
                      />
                      <Input
                        label="Mobile Number *"
                        error={errors.customerMobile?.message}
                        {...register("customerMobile")}
                      />
                      <Input
                        label="Email *"
                        type="email"
                        error={errors.customerEmail?.message}
                        {...register("customerEmail")}
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <Select
                        label="Trip Type"
                        error={errors.tripType?.message}
                        {...register("tripType")}
                      >
                        <option value="ONE_WAY">One-Way Drop</option>
                        <option value="ROUND_TRIP">Round Trip (Return)</option>
                        <option value="HOURLY">Hourly Package</option>
                        <option value="OUTSTATION">Outstation</option>
                      </Select>
                      <Input
                        label="Est. Hours"
                        type="number"
                        min={1}
                        max={240}
                        error={errors.estimatedHours?.message}
                        {...register("estimatedHours")}
                      />
                      <Input
                        label="Est. Distance (km)"
                        type="number"
                        min={1}
                        max={3000}
                        error={errors.estimatedDistanceKm?.message}
                        {...register("estimatedDistanceKm")}
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-700">
                        Extra Stops (Optional)
                      </label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add stop address..."
                          value={extraStopInput}
                          onChange={(e) => setExtraStopInput(e.target.value)}
                        />
                        <Button type="button" variant="outline" onClick={addStop}>
                          <Plus className="h-4 w-4" />
                          Add
                        </Button>
                      </div>
                      {extraStops.length > 0 && (
                        <ul className="mt-2 space-y-1.5">
                          {extraStops.map((stop, idx) => (
                            <li
                              key={idx}
                              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                            >
                              <span>
                                Stop {idx + 1}: {stop}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeStop(idx)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <RidePreferencePicker
                      value={watch("specialInstructions") || ""}
                      onChange={(next) =>
                        setValue("specialInstructions", next, { shouldDirty: true })
                      }
                    />

                    <Textarea
                      label="Notes for Your Driver (Optional)"
                      placeholder="Car model, parking gate details, preferred language..."
                      {...register("specialInstructions")}
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Step 3: Simple Sticky Fare Card & Big Accessible Confirm Button */}
        <div className="lg:col-span-4">
          <Card className="sticky top-20 border-emerald-200 shadow-md">
            <CardHeader className="border-b border-slate-100 bg-slate-950 text-white rounded-t-2xl">
              <CardTitle className="flex items-center gap-2 text-lg text-white">
                <Calculator className="h-5 w-5 text-emerald-400" />
                3. Fare &amp; Confirm
              </CardTitle>
              <CardDescription className="text-slate-300">
                {ruleName || "Instant verified acting-driver tariff"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Route Distance</span>
                  <strong className="text-slate-900">
                    ~{Number(estimatedDistanceKm) || 26} km ({Number(estimatedHours) || 2} hrs)
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Road Drive Time</span>
                  <strong className="text-slate-900">
                    {routeInfo
                      ? routeInfo.mins >= 60
                        ? `${Math.floor(routeInfo.mins / 60)} h ${routeInfo.mins % 60} min`
                        : `${routeInfo.mins} min`
                      : "Calculating route…"}
                  </strong>
                </div>
                {pickupDistrictId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pickup District</span>
                    <strong className={pickupCoverage === "active" ? "text-emerald-700" : "text-amber-700"}>
                      {DISTRICT_BY_ID[pickupDistrictId]?.name}
                    </strong>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Your Car</span>
                  <strong className="text-slate-900">
                    {vehicleCategory} • {transmissionType}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Schedule</span>
                  <strong className="text-emerald-700">
                    {rideWhen === "NOW"
                      ? "Immediate Dispatch (~30 mins)"
                      : `${watch("pickupDate")} • ${pickupTime}`}
                  </strong>
                </div>
              </div>

              {!fare ? (
                <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
              ) : (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Base Acting Driver Fare</span>
                    <span className="font-medium">
                      {formatCurrency(fare.baseFare)}
                    </span>
                  </div>
                  {(fare.hourlyCharge + fare.distanceCharge > 0) && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Distance &amp; Time</span>
                      <span className="font-medium">
                        {formatCurrency(fare.hourlyCharge + fare.distanceCharge)}
                      </span>
                    </div>
                  )}
                  {(fare.nightCharges + fare.outstationCharges + fare.driverAllowance > 0) && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Night / Outstation Allowance</span>
                      <span className="font-medium">
                        {formatCurrency(
                          fare.nightCharges +
                            fare.outstationCharges +
                            fare.durationCharge +
                            fare.driverAllowance
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">Taxes &amp; Fee</span>
                    <span className="font-medium">
                      {formatCurrency(fare.taxes + fare.convenienceFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                    <span className="text-sm font-bold text-slate-900">
                      Total Estimated Fare
                    </span>
                    <span className="text-2xl font-extrabold text-emerald-700">
                      {formatCurrency(fare.grossTotal)}
                    </span>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="h-14 w-full text-base font-bold shadow-md"
                loading={isSubmitting}
              >
                Confirm &amp; Request Driver
                {fare ? ` — ${formatCurrency(fare.grossTotal)}` : ""}
              </Button>
              <p className="text-center text-[11px] text-slate-500">
                Pay via UPI, Online, or Cash only after trip finishes cleanly.
              </p>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}

const PROGRESS_STEPS: Array<{ label: string; statuses: BookingRecord["status"][] }> = [
  { label: "Request received", statuses: ["DRAFT", "PENDING_VERIFICATION", "BOOKING_RECEIVED", "PENDING_ASSIGNMENT", "NO_DRIVER_AVAILABLE"] },
  { label: "Driver assigned", statuses: ["DRIVER_ASSIGNED", "DRIVER_ACCEPTED"] },
  { label: "Driver on the way", statuses: ["DRIVER_EN_ROUTE", "DRIVER_ARRIVED"] },
  { label: "Trip in progress", statuses: ["TRIP_STARTED", "TRIP_IN_PROGRESS"] },
  { label: "Completed", statuses: ["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"] },
];

function BookingProgress({ status }: { status: BookingRecord["status"] }) {
  const current = Math.max(
    0,
    PROGRESS_STEPS.findIndex((s) => s.statuses.includes(status))
  );
  return (
    <ol className="grid grid-cols-5 gap-1 text-left" aria-label="Booking progress">
      {PROGRESS_STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step.label} className="flex flex-col gap-1.5">
            <span className="relative h-1.5 overflow-hidden rounded-full bg-slate-200">
              {done && (
                <span
                  className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                  style={{ animation: `progressFill 0.6s ${0.4 + i * 0.25}s ease-out both` }}
                />
              )}
            </span>
            <span
              className={`text-[10px] leading-tight font-semibold sm:text-[11px] ${
                i === current ? "text-emerald-700" : done ? "text-slate-700" : "text-slate-400"
              }`}
              aria-current={i === current ? "step" : undefined}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function DistrictHint({
  districtId,
  status,
  kind,
}: {
  districtId: string | null;
  status: "active" | "paused" | "none" | null;
  kind: "pickup" | "drop";
}) {
  if (!districtId) return null;
  const name = DISTRICT_BY_ID[districtId]?.name ?? districtId;
  if (kind === "drop" || status === null) {
    return (
      <p className="animate-fade-in flex items-center gap-1.5 text-[11px] text-slate-500">
        <MapPin className="h-3 w-3 text-red-500" /> {name} district
      </p>
    );
  }
  return (
    <p
      className={`animate-fade-in flex items-center gap-1.5 text-[11px] font-medium ${
        status === "active" ? "text-emerald-700" : "text-amber-700"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${status === "active" ? "animate-pulse bg-emerald-500" : "bg-amber-500"}`}
      />
      {name} district •{" "}
      {status === "active"
        ? "service active"
        : status === "paused"
          ? "service paused — our desk will confirm"
          : "not yet a regular service area — our desk will confirm availability"}
    </p>
  );
}
