"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  BookingStatusBadge,
  DriverAvailabilityBadge,
} from "@/components/ui/status-badge";
import {
  BookingsRevenueChart,
  StatusDonutChart,
  TripTypeVisualBars,
} from "@/components/admin/dashboard-charts";
import { AdminDashboardData } from "@/lib/services/agency-service";
import { AdminTamilNaduOperations } from "@/components/admin/tamil-nadu-operations";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import {
  Activity,
  ArrowRight,
  BadgeIndianRupee,
  CalendarCheck,
  CarFront,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPinned,
  PieChart,
  RefreshCw,
  Star,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [data, setData] = React.useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);

  const loadDashboard = React.useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      try {
        const r = await fetch("/api/admin/dashboard", { cache: "no-store" });
        const json = await r.json();
        if (json?.ok) {
          setData(json.data);
          if (isManual) {
            toast({ type: "success", title: "Dashboard metrics refreshed" });
          }
        }
      } catch {
        toast({ type: "error", title: "Unable to refresh metrics" });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  React.useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl bg-slate-200/70"
            />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl bg-slate-200/70" />
          <div className="h-72 animate-pulse rounded-xl bg-slate-200/70" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <p className="text-sm text-red-600">
        Unable to load admin dashboard metrics.
      </p>
    );
  }

  const totalDrivers = data.driverPerformance.length;
  const totalBookings = data.statusBreakdown.reduce((s, x) => s + x.count, 0);
  const completionPct =
    totalBookings > 0
      ? Math.round((data.kpis.completedTrips / totalBookings) * 100)
      : 0;
  const standbyPct =
    totalDrivers > 0
      ? Math.round((data.kpis.availableDrivers / totalDrivers) * 100)
      : 0;
  const commissionPct =
    data.kpis.totalRevenue > 0
      ? Math.round((data.kpis.agencyCommission / data.kpis.totalRevenue) * 100)
      : 20;
  const maxDriverTrips = Math.max(
    1,
    ...data.driverPerformance.map((d) => d.trips)
  );

  const kpiCards = [
    {
      label: "Today's Bookings",
      href: "/admin/bookings",
      value: String(data.kpis.todaysBookings),
      sub: `${totalBookings} total recorded`,
      icon: CalendarCheck,
      iconBg: "bg-sky-50 text-sky-600",
      barPct: Math.min(100, Math.max(20, data.kpis.todaysBookings * 25)),
      barColor: "bg-sky-500",
    },
    {
      label: "Active Trips",
      href: "/admin/live-map",
      value: String(data.kpis.activeTrips),
      sub: "Live GPS monitored",
      icon: Activity,
      iconBg: "bg-emerald-50 text-emerald-600",
      valueClass: "text-emerald-700",
      barPct: Math.min(100, Math.max(15, data.kpis.activeTrips * 30)),
      barColor: "bg-emerald-500",
    },
    {
      label: "Pending Assignments",
      href: "/admin/dispatch",
      value: String(data.kpis.pendingAssignments),
      sub: "Awaiting driver dispatch",
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600",
      valueClass: "text-amber-700",
      barPct: Math.min(100, Math.max(15, data.kpis.pendingAssignments * 35)),
      barColor: "bg-amber-500",
    },
    {
      label: "Available Drivers",
      href: "/admin/drivers",
      value: `${data.kpis.availableDrivers} / ${totalDrivers}`,
      sub: `${standbyPct}% fleet standby`,
      icon: Users,
      iconBg: "bg-indigo-50 text-indigo-600",
      valueClass: "text-indigo-700",
      barPct: standbyPct,
      barColor: "bg-indigo-500",
    },
    {
      label: "Completed Trips",
      href: "/admin/trips",
      value: String(data.kpis.completedTrips),
      sub: `${completionPct}% completion rate`,
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600",
      barPct: completionPct,
      barColor: "bg-emerald-600",
    },
    {
      label: "Total Revenue",
      href: "/admin/payments",
      value: formatCurrency(data.kpis.totalRevenue),
      sub: "Settled gross fares",
      icon: IndianRupee,
      iconBg: "bg-slate-100 text-slate-800",
      barPct: 82,
      barColor: "bg-slate-900",
    },
    {
      label: "Agency Commission",
      href: "/admin/earnings",
      value: formatCurrency(data.kpis.agencyCommission),
      sub: `~${commissionPct}% net agency share`,
      icon: BadgeIndianRupee,
      iconBg: "bg-emerald-50 text-emerald-700",
      valueClass: "text-emerald-700",
      barPct: commissionPct * 3,
      barColor: "bg-emerald-500",
    },
    {
      label: "Pending Payouts",
      href: "/admin/payouts",
      value: formatCurrency(data.kpis.pendingPayouts),
      sub: "Due to drivers",
      icon: Wallet,
      iconBg: "bg-amber-50 text-amber-700",
      valueClass: "text-amber-700",
      barPct: 48,
      barColor: "bg-amber-500",
    },
  ];

  const sortedDrivers = [...data.driverPerformance].sort(
    (a, b) => b.trips - a.trips
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Agency Operations Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Visualized dispatch KPIs, revenue trends, fleet capacity, and live
            driver metrics.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            onClick={() => loadDashboard(true)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Link
            href="/admin/live-map"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <MapPinned className="h-3.5 w-3.5 text-emerald-600" />
            Live Driver GPS Map
          </Link>
          <Link
            href="/admin/dispatch"
            className={buttonVariants({ variant: "accent", size: "sm" })}
          >
            Open Dispatch Queue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 8 Interactive Executive KPI Cards linking directly to their Portal Views */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Card className="h-full overflow-hidden transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500 group-hover:text-slate-700">
                      {kpi.label}
                    </p>
                    <p
                      className={`mt-1 text-2xl font-extrabold tracking-tight ${kpi.valueClass || "text-slate-900"}`}
                    >
                      {kpi.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${kpi.iconBg}`}
                  >
                    <kpi.icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${kpi.barColor}`}
                      style={{ width: `${Math.min(100, kpi.barPct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                    <span>{kpi.sub}</span>
                    <span className="text-emerald-700 opacity-0 transition-opacity group-hover:opacity-100">
                      Open →
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Tamil Nadu district-wise operations (map + table) */}
      <AdminTamilNaduOperations />

      {/* Visual Charts Row: Combo Bar/Line + Status Donut */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              Bookings &amp; Revenue Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BookingsRevenueChart data={data.bookingsOverTime} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <PieChart className="h-4 w-4 text-emerald-600" />
              Booking Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <StatusDonutChart data={data.statusBreakdown} />
          </CardContent>
        </Card>
      </div>

      {/* Second Visual Row: Trip Type Mix + Fleet Capacity + Driver Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                <CarFront className="h-4 w-4 text-emerald-600" />
                Trip Type Volume &amp; Fleet Readiness
              </span>
              <Link
                href="/admin/live-map"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Live Map →
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <TripTypeVisualBars data={data.tripTypeBreakdown} />

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  Fleet Capacity Snapshot ({totalDrivers} Registered)
                </span>
                <span className="font-mono font-bold text-emerald-700">
                  {data.kpis.availableDrivers} Ready
                </span>
              </div>
              <div className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="bg-emerald-500"
                  style={{ width: `${standbyPct}%` }}
                  title={`Available: ${data.kpis.availableDrivers}`}
                />
                <div
                  className="bg-sky-500"
                  style={{
                    width: `${
                      totalDrivers > 0
                        ? Math.round((data.kpis.activeTrips / totalDrivers) * 100)
                        : 0
                    }%`,
                  }}
                  title={`On Trip: ${data.kpis.activeTrips}`}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Available ({data.kpis.availableDrivers})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                  Active Trip ({data.kpis.activeTrips})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-300" />
                  Assigned / Review (
                  {Math.max(
                    0,
                    totalDrivers -
                      data.kpis.availableDrivers -
                      data.kpis.activeTrips
                  )}
                  )
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">
              Driver Performance Leaderboard ({sortedDrivers.length})
            </CardTitle>
            <Link
              href="/admin/drivers"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Manage Drivers
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {sortedDrivers.slice(0, 6).map((dp, idx) => {
              const tripPct = Math.round((dp.trips / maxDriverTrips) * 100);
              return (
                <Link
                  key={dp.driverId}
                  href={`/admin/drivers/${dp.driverId}`}
                  className="block space-y-1.5 rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-xs transition hover:border-emerald-200 hover:bg-emerald-50/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {dp.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="font-bold text-slate-900">
                        {dp.trips} trips
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                        <Star className="h-3 w-3 fill-current" />
                        {dp.rating || "—"}
                      </span>
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                        {dp.acceptanceRate}% accept
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${Math.max(4, tripPct)}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Recent Bookings + Available Drivers */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Bookings</CardTitle>
            <Link
              href="/admin/bookings"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              View All
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {data.recentBookings.map((b) => (
              <Link
                key={b.bookingId}
                href="/admin/bookings"
                className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-3 text-xs transition hover:bg-slate-50"
              >
                <div>
                  <p className="font-mono font-bold text-slate-900">
                    {b.bookingNumber}
                  </p>
                  <p className="text-slate-600">
                    {b.customerName} • {b.pickupDate} {b.pickupTime}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(b.fareBreakdown.grossTotal)}
                  </span>
                  <BookingStatusBadge status={b.status} />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              Available Drivers ({data.availableDrivers.length})
            </CardTitle>
            <Link
              href="/admin/drivers"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
            {data.availableDrivers.length === 0 ? (
              <p className="text-xs text-slate-500">
                No drivers currently online.
              </p>
            ) : (
              data.availableDrivers.map((d) => (
                <Link
                  key={d.driverId}
                  href={`/admin/drivers/${d.driverId}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs transition hover:border-emerald-200 hover:bg-emerald-50/30"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{d.fullName}</p>
                    <p className="text-[11px] text-slate-500">
                      {d.city} • {d.experienceYears} yrs • {d.totalTrips} trips
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 font-medium text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {d.rating}
                    </span>
                    <DriverAvailabilityBadge status={d.availabilityStatus} />
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
