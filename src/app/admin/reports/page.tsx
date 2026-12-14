"use client";

import * as React from "react";
import { BarChart3, Download, Star, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BookingsRevenueChart,
  TripTypeVisualBars,
} from "@/components/admin/dashboard-charts";
import { formatCurrency } from "@/lib/utils";
import type { AdminDashboardData } from "@/lib/services/agency-service";

export default function AdminReportsPage() {
  const [data, setData] = React.useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadReports = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (json?.ok) setData(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadReports();
  }, [loadReports]);

  const exportCsv = () => {
    if (!data) return;
    const rows: string[] = [
      ["Date", "Bookings", "Revenue_INR"].join(","),
      ...data.bookingsOverTime.map((d) =>
        [d.date, d.bookings, d.revenue].join(",")
      ),
      "",
      ["Driver_ID", "Driver_Name", "Trips", "Rating", "Acceptance_Rate"].join(","),
      ...data.driverPerformance.map((dp) =>
        [
          dp.driverId,
          `"${dp.name.replace(/"/g, '""')}"`,
          dp.trips,
          dp.rating,
          dp.acceptanceRate,
        ].join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `drivarz-operations-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <p className="text-sm text-red-600">Unable to load operational reports.</p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Operations &amp; Financial Reports
          </h1>
          <p className="text-sm text-slate-500">
            Revenue trends, trip type mix, and driver performance metrics.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="mr-1.5 h-4 w-4 text-emerald-600" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={loadReports}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      {/* Revenue & Booking Trends */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-emerald-600" />
              Daily Bookings &amp; Revenue ({formatCurrency(data.kpis.totalRevenue)} Settled)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BookingsRevenueChart data={data.bookingsOverTime} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Trip Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <TripTypeVisualBars data={data.tripTypeBreakdown} />
          </CardContent>
        </Card>
      </div>

      {/* Driver Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Driver Performance Leaderboard</CardTitle>
        </CardHeader>
        <CardContent>
          {data.driverPerformance.length === 0 ? (
            <p className="text-sm text-slate-500">No driver performance data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Driver</th>
                    <th className="py-2.5 pr-4">Completed Trips</th>
                    <th className="py-2.5 pr-4">Rating</th>
                    <th className="py-2.5">Acceptance Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.driverPerformance.map((driver) => (
                    <tr key={driver.driverId}>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {driver.name}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{driver.trips}</td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {driver.rating ? driver.rating.toFixed(1) : "—"}
                        </span>
                      </td>
                      <td className="py-3 text-slate-600">
                        {driver.acceptanceRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
