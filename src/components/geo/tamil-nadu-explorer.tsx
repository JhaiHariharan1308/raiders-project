"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  Clock,
  Landmark,
  Loader2,
  MapPin,
  MapPinned,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AGENCY_SERVICE_TYPES,
  DISTRICT_BY_ID,
  TAMIL_NADU_DISTRICTS,
  districtsForText,
  locateDistrict,
  type DistrictCoverage,
} from "@/lib/geo/tamil-nadu";
import type {
  BookingRecord,
  DriverRecord,
  FleetUnitLocation,
} from "@/lib/domain/types";
import { useTamilNaduData, useViewerRole } from "./use-tamil-nadu";
import { PlaceAutocomplete, type SelectedPlace } from "./place-autocomplete";
import { ServiceRequestForm } from "./service-request-form";
import type { TnMapMarker } from "@/components/map/tamil-nadu-map";

const TamilNaduMap = dynamic(
  () => import("@/components/map/tamil-nadu-map").then((m) => m.TamilNaduMap),
  { ssr: false, loading: () => <MapSkeleton /> }
);

function MapSkeleton({ heightClass = "h-[560px]" }: { heightClass?: string }) {
  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-100 to-emerald-50",
        heightClass
      )}
    >
      <div className="absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_50%_45%,rgba(16,185,129,0.15),transparent_60%)]" />
      <div className="relative flex flex-col items-center gap-3 text-sm font-medium text-slate-600">
        <MapPinned className="animate-float h-10 w-10 text-emerald-600" />
        Loading the Tamil Nadu map…
      </div>
    </div>
  );
}

const ACTIVE_STATUSES: BookingRecord["status"][] = [
  "BOOKING_RECEIVED",
  "PENDING_ASSIGNMENT",
  "DRIVER_ASSIGNED",
  "DRIVER_ACCEPTED",
  "DRIVER_EN_ROUTE",
  "DRIVER_ARRIVED",
  "TRIP_STARTED",
  "TRIP_IN_PROGRESS",
];

type Filter = "all" | "active" | "none";

interface ExplorerProps {
  variant?: "full" | "compact";
}

export function TamilNaduExplorer({ variant = "full" }: ExplorerProps) {
  const full = variant === "full";
  const data = useTamilNaduData();
  const { role } = useViewerRole();

  const [selected, setSelected] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [listQuery, setListQuery] = React.useState("");
  const [searchText, setSearchText] = React.useState("");
  const [searchMarker, setSearchMarker] = React.useState<TnMapMarker | null>(null);
  const [focus, setFocus] = React.useState<{ lat: number; lon: number; zoom?: number; key: number } | null>(null);
  const [showZones, setShowZones] = React.useState(true);
  const [requestFor, setRequestFor] = React.useState<string | null>(null);

  // Route planner
  const [pickupText, setPickupText] = React.useState("");
  const [dropText, setDropText] = React.useState("");
  const [pickup, setPickup] = React.useState<SelectedPlace | null>(null);
  const [drop, setDrop] = React.useState<SelectedPlace | null>(null);
  const [routeMetrics, setRouteMetrics] = React.useState<{ km: number; mins: number; viaRoads: boolean } | null>(null);

  // Authorised data (real backend, permission-checked by the API)
  const [fleet, setFleet] = React.useState<FleetUnitLocation[]>([]);
  const [drivers, setDrivers] = React.useState<DriverRecord[]>([]);
  const [myBookings, setMyBookings] = React.useState<BookingRecord[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    const get = async <T,>(url: string, pick: (d: Record<string, unknown>) => T): Promise<T | null> => {
      try {
        const r = await fetch(url, { cache: "no-store" });
        const j = await r.json();
        return r.ok && j?.ok ? pick(j.data) : null;
      } catch {
        return null;
      }
    };
    if (role === "ADMIN") {
      get("/api/locations", (d) => d.locations as FleetUnitLocation[]).then((v) => !cancelled && v && setFleet(v));
      get("/api/drivers", (d) => d.drivers as DriverRecord[]).then((v) => !cancelled && v && setDrivers(v));
    } else if (role === "CUSTOMER") {
      get("/api/bookings", (d) => d.bookings as BookingRecord[]).then((v) => !cancelled && v && setMyBookings(v));
    }
    return () => {
      cancelled = true;
    };
  }, [role]);

  const coverage = data.coverage;
  const index = data.index;

  const driverStats = React.useMemo(() => {
    const stats: Record<string, { serving: number; available: number }> = {};
    if (!index || drivers.length === 0) return stats;
    for (const d of drivers) {
      if (d.registrationStatus !== "APPROVED") continue;
      const ids = new Set<string>();
      for (const area of [...d.serviceAreas, d.city]) {
        for (const id of districtsForText(area, index)) ids.add(id);
      }
      for (const id of ids) {
        stats[id] ??= { serving: 0, available: 0 };
        stats[id].serving++;
        if (d.availabilityStatus === "AVAILABLE") stats[id].available++;
      }
    }
    return stats;
  }, [drivers, index]);

  const markers = React.useMemo<TnMapMarker[]>(() => {
    const out: TnMapMarker[] = [];
    if (coverage && showZones) {
      for (const cov of Object.values(coverage)) {
        for (const z of cov.zones) {
          out.push({
            id: `zone-${cov.districtId}-${z.areaId}-${z.zone}`,
            kind: "service",
            lat: z.lat,
            lon: z.lon,
            title: z.zone,
            lines: [
              `${DISTRICT_BY_ID[cov.districtId]?.name} district`,
              `Service area: ${cov.areas.find((a) => a.areaId === z.areaId)?.city ?? ""}`,
              z.active ? "Status: active" : "Status: paused",
            ],
          });
        }
      }
    }
    for (const u of fleet) {
      const available = u.availabilityStatus === "AVAILABLE";
      out.push({
        id: `drv-${u.driverId}`,
        kind: available ? "driver-available" : "driver-busy",
        lat: u.latitude,
        lon: u.longitude,
        title: `${u.driverName} (${u.unitCode})`,
        lines: [
          `Status: ${u.availabilityStatus.replace(/_/g, " ").toLowerCase()}`,
          u.vehicleLabel ? `Vehicle: ${u.vehicleLabel}` : "",
          u.activeBookingNumber ? `Booking: ${u.activeBookingNumber}` : "",
          `GPS ${new Date(u.recordedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} • ${u.speedKmh} km/h`,
        ].filter(Boolean),
      });
    }
    for (const b of myBookings) {
      if (!ACTIVE_STATUSES.includes(b.status) || b.pickupLatitude === undefined || b.pickupLongitude === undefined) continue;
      out.push({
        id: `bk-${b.bookingId}`,
        kind: "pickup",
        lat: b.pickupLatitude,
        lon: b.pickupLongitude,
        title: `Your pickup • ${b.bookingNumber}`,
        lines: [b.pickupAddress, `Status: ${b.status.replace(/_/g, " ").toLowerCase()}`],
      });
    }
    if (searchMarker) out.push(searchMarker);
    return out;
  }, [coverage, showZones, fleet, myBookings, searchMarker]);

  const counts = React.useMemo(() => {
    const vals = coverage ? Object.values(coverage) : [];
    return {
      active: vals.filter((c) => c.status === "active").length,
      paused: vals.filter((c) => c.status === "paused").length,
      zones: vals.reduce((s, c) => s + c.zones.length, 0),
    };
  }, [coverage]);

  const visibleDistricts = React.useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    return TAMIL_NADU_DISTRICTS.filter((d) => {
      const st = coverage?.[d.id]?.status ?? "none";
      if (filter === "active" && st !== "active") return false;
      if (filter === "none" && st === "active") return false;
      return !q || d.name.toLowerCase().includes(q) || d.headquarters.toLowerCase().includes(q);
    });
  }, [coverage, filter, listQuery]);

  const handleSearchSelect = (p: SelectedPlace) => {
    if (p.districtId) setSelected(p.districtId);
    if (p.kind !== "district") {
      setSearchMarker({
        id: "search",
        kind: "search",
        lat: p.lat,
        lon: p.lon,
        title: p.label,
        lines: [p.districtId ? `${DISTRICT_BY_ID[p.districtId]?.name} district` : "Outside Tamil Nadu"],
      });
      setTimeout(() => setFocus({ lat: p.lat, lon: p.lon, zoom: 12, key: Date.now() }), 900);
    } else {
      setSearchMarker(null);
    }
  };

  const route =
    pickup && drop
      ? { pickup: { lat: pickup.lat, lon: pickup.lon, label: pickup.label }, drop: { lat: drop.lat, lon: drop.lon, label: drop.label } }
      : null;

  const bookRouteHref = route
    ? `/customer/book?${new URLSearchParams({
        pickupAddress: pickup!.label,
        dropAddress: drop!.label,
        pickupLat: String(pickup!.lat),
        pickupLon: String(pickup!.lon),
        dropLat: String(drop!.lat),
        dropLon: String(drop!.lon),
        ...(routeMetrics && routeMetrics.km >= 60 ? { tripType: "OUTSTATION" } : {}),
      }).toString()}`
    : "/customer/book";

  const sel = selected ? DISTRICT_BY_ID[selected] : null;
  const selCov: DistrictCoverage | null = selected && coverage ? coverage[selected] : null;
  const mapHeight = full ? "h-[560px] lg:h-[720px]" : "h-[480px] lg:h-[600px]";

  if (data.error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {data.error}{" "}
        <button type="button" onClick={data.reload} className="ml-2 font-semibold underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stats strip */}
      <div className="stagger-children grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile icon={Landmark} label="Districts mapped" value="38" sub="All of Tamil Nadu" tone="slate" />
        <StatTile
          icon={ShieldCheck}
          label="Districts with active service"
          value={data.loading ? "…" : String(counts.active)}
          sub={counts.paused ? `${counts.paused} paused` : "From live service areas"}
          tone="emerald"
        />
        <StatTile
          icon={MapPin}
          label="Service zones on map"
          value={data.loading ? "…" : String(counts.zones)}
          sub="Configured by our dispatch desk"
          tone="teal"
        />
        {role === "ADMIN" ? (
          <StatTile
            icon={Users}
            label="Drivers available now"
            value={String(drivers.filter((d) => d.availabilityStatus === "AVAILABLE" && d.registrationStatus === "APPROVED").length)}
            sub={`${drivers.filter((d) => d.registrationStatus === "APPROVED").length} approved drivers`}
            tone="amber"
          />
        ) : (
          <StatTile
            icon={Navigation}
            label="Towns & cities indexed"
            value={data.loading ? "…" : String(data.places.length)}
            sub="Searchable across the state"
            tone="amber"
          />
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <div className="glass rounded-2xl p-4">
            <PlaceAutocomplete
              id={`${variant}-tn-search`}
              label="Search any district, city or town in Tamil Nadu"
              value={searchText}
              onChange={setSearchText}
              onSelect={handleSearchSelect}
              places={data.places}
              districts={data.bundle?.districts ?? null}
              placeholder="e.g. Madurai, Hosur, Kumbakonam, Ooty…"
              accent="violet"
            />
            <div className="mt-3 flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Filter districts">
              {(
                [
                  ["all", "All 38"],
                  ["active", "Service active"],
                  ["none", "Not yet served"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={filter === k}
                  onClick={() => setFilter(k)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                    filter === k
                      ? "bg-slate-900 text-white shadow"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                  )}
                >
                  {l}
                </button>
              ))}
              <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={showZones}
                  onChange={(e) => setShowZones(e.target.checked)}
                  className="h-3.5 w-3.5 accent-emerald-600"
                />
                Zones
              </label>
            </div>
          </div>

          <div className="glass overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-2.5">
              <p className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                Districts ({visibleDistricts.length})
              </p>
              <input
                type="search"
                value={listQuery}
                onChange={(e) => setListQuery(e.target.value)}
                placeholder="Filter list…"
                aria-label="Filter district list"
                className="w-32 rounded-lg border border-slate-200 bg-white/80 px-2 py-1 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <ul
              className={cn("overflow-y-auto p-2", full ? "max-h-[520px]" : "max-h-[380px]")}
              aria-label="Tamil Nadu districts"
            >
              {data.loading && !coverage
                ? Array.from({ length: 8 }).map((_, i) => (
                    <li key={i} className="mb-1.5 h-11 animate-pulse rounded-xl bg-slate-200/60" />
                  ))
                : visibleDistricts.map((d) => {
                    const st = coverage?.[d.id]?.status ?? "none";
                    const isSel = selected === d.id;
                    return (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(isSel ? null : d.id)}
                          aria-pressed={isSel}
                          className={cn(
                            "group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-all duration-200",
                            isSel
                              ? "bg-slate-900 text-white shadow-lg"
                              : "text-slate-800 hover:translate-x-1 hover:bg-white"
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn(
                                "h-2.5 w-2.5 shrink-0 rounded-full",
                                st === "active" ? "bg-emerald-500" : st === "paused" ? "bg-amber-500" : "bg-slate-300"
                              )}
                              aria-hidden="true"
                            />
                            <span className="truncate font-semibold">{d.name}</span>
                          </span>
                          <span className={cn("shrink-0 text-[11px]", isSel ? "text-emerald-300" : "text-slate-500")}>
                            {st === "active"
                              ? `${coverage?.[d.id]?.zones.length ?? 0} zones`
                              : st === "paused"
                                ? "Paused"
                                : "Request"}
                            {role === "ADMIN" && driverStats[d.id] ? ` • ${driverStats[d.id].serving} drv` : ""}
                          </span>
                        </button>
                      </li>
                    );
                  })}
              {!data.loading && visibleDistricts.length === 0 && (
                <li className="px-3 py-6 text-center text-xs text-slate-500">No districts match this filter.</li>
              )}
            </ul>
          </div>
        </div>

        {/* Map + details */}
        <div className="space-y-4 lg:col-span-8">
          {data.bundle ? (
            <TamilNaduMap
              bundle={data.bundle}
              coverage={coverage}
              selectedDistrictId={selected}
              onSelectDistrict={setSelected}
              markers={markers}
              route={route}
              onRouteMetrics={setRouteMetrics}
              focus={focus}
              heightClass={mapHeight}
            />
          ) : (
            <MapSkeleton heightClass={mapHeight} />
          )}

          {/* Selected district details */}
          {sel && (
            <div key={sel.id} className="glass animate-pop-in rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                    District • LGD {sel.lgd}
                  </p>
                  <h3 className="mt-0.5 text-2xl font-bold text-slate-900">{sel.name}</h3>
                  <p className="text-xs text-slate-500">
                    Headquarters {sel.headquarters} • {sel.areaKm2.toLocaleString("en-IN")} km²
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <CoverageBadge status={selCov?.status ?? "none"} />
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close district details"
                    className="rounded-lg p-1.5 text-slate-400 transition-all hover:rotate-90 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {selCov?.status === "active" ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-slate-600 uppercase">Available services</p>
                    <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {AGENCY_SERVICE_TYPES.map((s) => (
                        <li key={s} className="flex items-center gap-1.5 text-xs text-slate-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold tracking-wide text-slate-600 uppercase">Service areas & zones</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selCov.areas.map((a) => (
                        <span
                          key={a.areaId}
                          className={cn(
                            "rounded-lg px-2 py-1 text-[11px] font-semibold",
                            a.active ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                          )}
                        >
                          {a.city}
                        </span>
                      ))}
                      {selCov.zones.slice(0, 10).map((z) => (
                        <button
                          key={`${z.areaId}-${z.zone}`}
                          type="button"
                          onClick={() => setFocus({ lat: z.lat, lon: z.lon, zoom: 13, key: Date.now() })}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-teal-300 hover:text-teal-800"
                        >
                          {z.zone}
                        </button>
                      ))}
                    </div>
                    {role === "ADMIN" && (
                      <p className="mt-3 text-xs text-slate-600">
                        <strong>{driverStats[sel.id]?.serving ?? 0}</strong> approved drivers serve this district •{" "}
                        <strong className="text-emerald-700">{driverStats[sel.id]?.available ?? 0}</strong> available now
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/60 p-3 text-sm text-slate-600">
                  {selCov?.status === "paused"
                    ? "Service in this district is temporarily paused by our dispatch desk."
                    : "We don't have an active service area here yet."}{" "}
                  Outstation trips that start in a served district can still drop you anywhere in {sel.name}. Tell us
                  you need drivers here and our team will get back to you.
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {selCov?.status === "active" ? (
                  <Link
                    href={`/customer/book?${new URLSearchParams({
                      pickupAddress: `${sel.headquarters}, ${sel.name}`,
                    }).toString()}`}
                    className={buttonVariants({ variant: "accent", size: "sm" })}
                  >
                    Book a driver in {sel.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRequestFor(sel.id)}
                    className={buttonVariants({ variant: "accent", size: "sm" })}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Request service in {sel.name}
                  </button>
                )}
                {!full && (
                  <Link href="/coverage" className={buttonVariants({ variant: "outline", size: "sm" })}>
                    Open full coverage map
                  </Link>
                )}
              </div>
            </div>
          )}

          {role === "ANON" && (
            <p className="text-xs text-slate-500">
              <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
              Live driver positions are shown only to our dispatch team; customers see their assigned driver while a
              trip is active. Availability is confirmed the moment you book.
            </p>
          )}
        </div>
      </div>

      {/* Route planner (full page) */}
      {full && (
        <div className="glass rounded-2xl p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">Route preview</p>
              <h3 className="text-lg font-bold text-slate-900">Plan a drive anywhere in Tamil Nadu</h3>
              <p className="text-xs text-slate-500">
                Road distance and travel time come from the OSRM routing engine on OpenStreetMap roads.
              </p>
            </div>
            {route && (
              <button
                type="button"
                onClick={() => {
                  setPickup(null);
                  setDrop(null);
                  setPickupText("");
                  setDropText("");
                  setRouteMetrics(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Clear route
              </button>
            )}
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <PlaceAutocomplete
              id="route-pickup"
              label="Pickup (A)"
              value={pickupText}
              onChange={(v) => {
                setPickupText(v);
                if (pickup && v !== pickup.label) setPickup(null);
              }}
              onSelect={(p) => {
                setPickup(p);
                setRouteMetrics(null);
              }}
              places={data.places}
              districts={data.bundle?.districts ?? null}
              placeholder="Where is your car?"
            />
            <PlaceAutocomplete
              id="route-drop"
              label="Destination (B)"
              value={dropText}
              onChange={(v) => {
                setDropText(v);
                if (drop && v !== drop.label) setDrop(null);
              }}
              onSelect={(p) => {
                setDrop(p);
                setRouteMetrics(null);
              }}
              places={data.places}
              districts={data.bundle?.districts ?? null}
              placeholder="Where are you going?"
              accent="red"
            />
            <Link
              href={bookRouteHref}
              aria-disabled={!route}
              className={buttonVariants({
                variant: "accent",
                className: cn("h-10", !route && "pointer-events-none opacity-50"),
              })}
            >
              <CarFront className="h-4 w-4" />
              Book this route
            </Link>
          </div>
          {route && (
            <div className="animate-pop-in mt-4 grid gap-3 sm:grid-cols-3">
              <RouteStat icon={RouteIcon} label="Road distance" value={routeMetrics ? `${routeMetrics.km} km` : null} />
              <RouteStat
                icon={Clock}
                label="Est. drive time"
                value={
                  routeMetrics
                    ? routeMetrics.mins >= 60
                      ? `${Math.floor(routeMetrics.mins / 60)} h ${routeMetrics.mins % 60} min`
                      : `${routeMetrics.mins} min`
                    : null
                }
              />
              <RouteStat
                icon={MapPin}
                label="Pickup district"
                value={(() => {
                  if (!pickup) return null;
                  const id =
                    pickup.districtId ??
                    (data.bundle ? locateDistrict(pickup.lat, pickup.lon, data.bundle.districts) : null);
                  if (!id) return "Outside Tamil Nadu";
                  return `${DISTRICT_BY_ID[id]?.name} • ${
                    coverage?.[id]?.status === "active" ? "served" : "not yet served"
                  }`;
                })()}
              />
              {routeMetrics && !routeMetrics.viaRoads && (
                <p className="text-xs text-amber-700 sm:col-span-3">
                  Routing service unreachable — showing a straight-line estimate instead.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {requestFor && (
        <ServiceRequestForm
          districtId={requestFor}
          onClose={() => setRequestFor(null)}
        />
      )}
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  tone: "slate" | "emerald" | "teal" | "amber";
}) {
  const tones = {
    slate: "bg-slate-900 text-emerald-300",
    emerald: "bg-emerald-600 text-white",
    teal: "bg-teal-600 text-white",
    amber: "bg-amber-500 text-white",
  };
  return (
    <div className="glass spotlight group rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6",
            tones[tone]
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-2xl leading-none font-extrabold tracking-tight text-slate-900">{value}</p>
          <p className="mt-1 truncate text-xs font-semibold text-slate-700">{label}</p>
        </div>
      </div>
      <p className="mt-2 truncate text-[11px] text-slate-500">{sub}</p>
    </div>
  );
}

function CoverageBadge({ status }: { status: DistrictCoverage["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
        status === "active"
          ? "bg-emerald-100 text-emerald-800"
          : status === "paused"
            ? "bg-amber-100 text-amber-800"
            : "bg-slate-100 text-slate-700"
      )}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          status === "active" ? "animate-pulse bg-emerald-500" : status === "paused" ? "bg-amber-500" : "bg-slate-400"
        )}
      />
      {status === "active" ? "Service active" : status === "paused" ? "Paused" : "Not yet served"}
    </span>
  );
}

function RouteStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white/80 p-3">
      <Icon className="h-5 w-5 text-emerald-600" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
        <p className="truncate text-sm font-bold text-slate-900">
          {value ?? (
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> calculating…
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
