"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  ClipboardList,
  Hourglass,
  Loader2,
  MapPinned,
  Navigation,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { useTamilNaduData } from "@/components/geo/use-tamil-nadu";
import type { TnMapMarker } from "@/components/map/tamil-nadu-map";
import {
  DISTRICT_BY_ID,
  TAMIL_NADU_DISTRICTS,
  districtsForText,
  locateDistrict,
} from "@/lib/geo/tamil-nadu";
import type {
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  DriverRecord,
  FleetUnitLocation,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const TamilNaduMap = dynamic(
  () => import("@/components/map/tamil-nadu-map").then((m) => m.TamilNaduMap),
  {
    ssr: false,
    loading: () => <div className="h-[520px] animate-pulse rounded-2xl bg-slate-200/70" />,
  }
);

const PENDING: BookingStatus[] = ["DRAFT", "PENDING_VERIFICATION", "BOOKING_RECEIVED", "PENDING_ASSIGNMENT", "NO_DRIVER_AVAILABLE"];
const ACTIVE: BookingStatus[] = ["DRIVER_ASSIGNED", "DRIVER_ACCEPTED", "DRIVER_EN_ROUTE", "DRIVER_ARRIVED", "TRIP_STARTED", "TRIP_IN_PROGRESS"];
const COMPLETED: BookingStatus[] = ["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"];
const CANCELLED: BookingStatus[] = ["CANCELLED_BY_CUSTOMER", "CANCELLED_BY_DRIVER", "CANCELLED_BY_ADMIN"];

interface Row {
  id: string;
  bookings: number;
  pending: number;
  completed: number;
  cancelled: number;
  drivers: number;
  availableDrivers: number;
  customers: number;
}

/**
 * Tamil Nadu operations overview for the admin dashboard. Every number comes
 * from the existing admin APIs (bookings, drivers, customers, live locations,
 * service areas); districts are resolved from GPS pins or address text.
 */
export function AdminTamilNaduOperations() {
  const tn = useTamilNaduData();
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [drivers, setDrivers] = React.useState<DriverRecord[]>([]);
  const [customers, setCustomers] = React.useState<CustomerRecord[]>([]);
  const [fleet, setFleet] = React.useState<FleetUnitLocation[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [showAll, setShowAll] = React.useState(false);
  const [layer, setLayer] = React.useState<"bookings" | "coverage">("bookings");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const get = async <T,>(url: string, key: string): Promise<T[]> => {
      const r = await fetch(url, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok || !j?.ok) throw new Error(j?.error?.message || `Failed to load ${url}`);
      return (j.data?.[key] ?? []) as T[];
    };
    try {
      const [b, d, c, f] = await Promise.all([
        get<BookingRecord>("/api/bookings", "bookings"),
        get<DriverRecord>("/api/drivers", "drivers"),
        get<CustomerRecord>("/api/admin/customers", "customers"),
        get<FleetUnitLocation>("/api/locations", "locations").catch(() => [] as FleetUnitLocation[]),
      ]);
      setBookings(b);
      setDrivers(d);
      setCustomers(c);
      setFleet(f);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load operations data");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const bookingDistrict = React.useCallback(
    (b: BookingRecord): string | null => {
      if (tn.bundle && b.pickupLatitude !== undefined && b.pickupLongitude !== undefined) {
        const id = locateDistrict(b.pickupLatitude, b.pickupLongitude, tn.bundle.districts);
        if (id) return id;
      }
      if (!tn.index) return null;
      return (
        districtsForText(b.pickupAddress, tn.index)[0] ??
        districtsForText(b.serviceCity, tn.index)[0] ??
        null
      );
    },
    [tn.bundle, tn.index]
  );

  const { rows, unmapped } = React.useMemo(() => {
    const map: Record<string, Row> = {};
    const row = (id: string) =>
      (map[id] ??= { id, bookings: 0, pending: 0, completed: 0, cancelled: 0, drivers: 0, availableDrivers: 0, customers: 0 });
    let unmappedCount = 0;
    for (const b of bookings) {
      const id = bookingDistrict(b);
      if (!id) {
        unmappedCount++;
        continue;
      }
      const r = row(id);
      r.bookings++;
      if (PENDING.includes(b.status)) r.pending++;
      if (COMPLETED.includes(b.status)) r.completed++;
      if (CANCELLED.includes(b.status)) r.cancelled++;
    }
    if (tn.index) {
      for (const d of drivers) {
        if (d.registrationStatus !== "APPROVED") continue;
        const ids = new Set<string>();
        for (const a of [...d.serviceAreas, d.city]) for (const id of districtsForText(a, tn.index)) ids.add(id);
        for (const id of ids) {
          const r = row(id);
          r.drivers++;
          if (d.availabilityStatus === "AVAILABLE") r.availableDrivers++;
        }
      }
      for (const c of customers) {
        const id = districtsForText(c.city, tn.index)[0];
        if (id) row(id).customers++;
      }
    }
    return { rows: map, unmapped: unmappedCount };
  }, [bookings, drivers, customers, bookingDistrict, tn.index]);

  const totals = React.useMemo(
    () => ({
      total: bookings.length,
      pending: bookings.filter((b) => PENDING.includes(b.status)).length,
      active: bookings.filter((b) => ACTIVE.includes(b.status)).length,
      completed: bookings.filter((b) => COMPLETED.includes(b.status)).length,
      cancelled: bookings.filter((b) => CANCELLED.includes(b.status)).length,
      drivers: drivers.length,
      approved: drivers.filter((d) => d.registrationStatus === "APPROVED").length,
      available: drivers.filter((d) => d.registrationStatus === "APPROVED" && d.availabilityStatus === "AVAILABLE").length,
      customers: customers.length,
    }),
    [bookings, drivers, customers]
  );

  const metric = React.useMemo(() => {
    if (layer !== "bookings") return null;
    const m: Record<string, number> = {};
    for (const r of Object.values(rows)) m[r.id] = r.bookings;
    return m;
  }, [rows, layer]);

  const markers = React.useMemo<TnMapMarker[]>(() => {
    const out: TnMapMarker[] = [];
    for (const u of fleet) {
      out.push({
        id: `drv-${u.driverId}`,
        kind: u.availabilityStatus === "AVAILABLE" ? "driver-available" : "driver-busy",
        lat: u.latitude,
        lon: u.longitude,
        title: `${u.driverName} (${u.unitCode})`,
        lines: [
          `Status: ${u.availabilityStatus.replace(/_/g, " ").toLowerCase()}`,
          u.driverMobile ? `Mobile: ${u.driverMobile}` : "",
          u.activeBookingNumber ? `Booking ${u.activeBookingNumber} • ${u.activeBookingStatus?.replace(/_/g, " ").toLowerCase()}` : "",
        ].filter(Boolean),
      });
    }
    for (const b of bookings) {
      if (!(PENDING.includes(b.status) || ACTIVE.includes(b.status))) continue;
      if (b.pickupLatitude === undefined || b.pickupLongitude === undefined) continue;
      out.push({
        id: `pk-${b.bookingId}`,
        kind: "pickup",
        lat: b.pickupLatitude,
        lon: b.pickupLongitude,
        title: `Pickup • ${b.bookingNumber}`,
        lines: [b.customerName, b.pickupAddress, `${b.pickupDate} ${b.pickupTime}`, b.status.replace(/_/g, " ").toLowerCase()],
      });
    }
    return out;
  }, [fleet, bookings]);

  const sortedRows = React.useMemo(() => {
    const all = TAMIL_NADU_DISTRICTS.map(
      (d) =>
        rows[d.id] ?? { id: d.id, bookings: 0, pending: 0, completed: 0, cancelled: 0, drivers: 0, availableDrivers: 0, customers: 0 }
    ).sort((a, b) => b.bookings - a.bookings || b.drivers - a.drivers || a.id.localeCompare(b.id));
    return showAll ? all : all.filter((r) => r.bookings || r.drivers || r.customers || tn.coverage?.[r.id]?.status !== "none");
  }, [rows, showAll, tn.coverage]);

  const kpis = [
    { label: "Total bookings", value: totals.total, icon: ClipboardList, tone: "bg-sky-50 text-sky-700", href: "/admin/bookings" },
    { label: "Pending", value: totals.pending, icon: Hourglass, tone: "bg-amber-50 text-amber-700", href: "/admin/dispatch" },
    { label: "Active now", value: totals.active, icon: Navigation, tone: "bg-indigo-50 text-indigo-700", href: "/admin/trips" },
    { label: "Completed", value: totals.completed, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700", href: "/admin/trips" },
    { label: "Cancelled", value: totals.cancelled, icon: Ban, tone: "bg-rose-50 text-rose-700", href: "/admin/bookings" },
    { label: "Registered drivers", value: totals.drivers, sub: `${totals.approved} approved • ${totals.available} available`, icon: UserCheck, tone: "bg-teal-50 text-teal-700", href: "/admin/drivers" },
    { label: "Customers", value: totals.customers, icon: Users, tone: "bg-violet-50 text-violet-700", href: "/admin/customers" },
  ];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-slate-950 to-emerald-950 text-white">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg text-white">
            <MapPinned className="h-5 w-5 text-emerald-400" />
            Tamil Nadu Operations
          </CardTitle>
          <p className="text-xs text-slate-300">
            District-wise bookings, drivers and service coverage across all 38 districts — live from the backend.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Map layer" className="flex rounded-lg bg-white/10 p-0.5 text-xs font-semibold">
            {(["bookings", "coverage"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={layer === k}
                onClick={() => setLayer(k)}
                className={cn("rounded-md px-2.5 py-1 capitalize transition", layer === k ? "bg-white text-slate-900" : "text-slate-200 hover:bg-white/10")}
              >
                {k}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              load();
              tn.reload();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-5">
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="stagger-children grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {kpis.map((k) => (
            <Link
              key={k.label}
              href={k.href}
              className="group rounded-xl border border-slate-200 bg-white p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
            >
              <span className={cn("inline-flex h-8 w-8 items-center justify-center rounded-lg transition-transform group-hover:scale-110", k.tone)}>
                <k.icon className="h-4 w-4" />
              </span>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {loading ? <Loader2 className="h-5 w-5 animate-spin text-slate-300" /> : k.value}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">{k.label}</p>
              {k.sub && !loading && <p className="text-[10px] text-slate-500">{k.sub}</p>}
            </Link>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <div className="xl:col-span-7">
            {tn.bundle ? (
              <TamilNaduMap
                bundle={tn.bundle}
                coverage={tn.coverage}
                metric={metric}
                metricLabel="Bookings"
                selectedDistrictId={selected}
                onSelectDistrict={setSelected}
                markers={markers}
                heightClass="h-[520px]"
              />
            ) : (
              <div className="h-[520px] animate-pulse rounded-2xl bg-slate-200/70" />
            )}
          </div>
          <div className="xl:col-span-5">
            <div className="flex items-center justify-between pb-2">
              <p className="text-xs font-bold tracking-wide text-slate-600 uppercase">District-wise activity</p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="accent-emerald-600" />
                Show all 38
              </label>
            </div>
            <div className="max-h-[470px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-[11px] text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2 font-semibold">District</th>
                    <th className="px-2 py-2 text-right font-semibold">Bookings</th>
                    <th className="px-2 py-2 text-right font-semibold">Pending</th>
                    <th className="px-2 py-2 text-right font-semibold">Done</th>
                    <th className="px-2 py-2 text-right font-semibold">Drivers</th>
                    <th className="px-3 py-2 font-semibold">Service</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRows.map((r) => {
                    const st = tn.coverage?.[r.id]?.status ?? "none";
                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelected(selected === r.id ? null : r.id)}
                        className={cn(
                          "cursor-pointer border-t border-slate-100 transition-colors",
                          selected === r.id ? "bg-amber-50" : "hover:bg-emerald-50/50"
                        )}
                      >
                        <td className="px-3 py-2 font-semibold text-slate-900">
                          <button type="button" className="text-left hover:underline" onClick={(e) => { e.stopPropagation(); setSelected(selected === r.id ? null : r.id); }}>
                            {DISTRICT_BY_ID[r.id]?.name}
                          </button>
                        </td>
                        <td className="px-2 py-2 text-right font-bold text-slate-900">{r.bookings}</td>
                        <td className="px-2 py-2 text-right text-amber-700">{r.pending}</td>
                        <td className="px-2 py-2 text-right text-emerald-700">{r.completed}</td>
                        <td className="px-2 py-2 text-right">
                          {r.drivers}
                          {r.availableDrivers > 0 && <span className="text-emerald-600"> ({r.availableDrivers})</span>}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                              st === "active" ? "bg-emerald-100 text-emerald-800" : st === "paused" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {st === "active" ? "Active" : st === "paused" ? "Paused" : "None"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && sortedRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                        No district activity yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Drivers counted per district from their service areas (available now in brackets).
              {unmapped > 0 && ` ${unmapped} booking(s) have no pin or recognisable Tamil Nadu address.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/admin/service-areas" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Manage service areas
              </Link>
              <Link href="/admin/live-map" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Live driver map
              </Link>
              <Link href="/admin/reports" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Reports
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
