"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { TripRecord } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";

export default function DriverHistoryPage() {
  const [trips, setTrips] = React.useState<TripRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/trips")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok) setTrips(json.data.trips);
      })
      .finally(() => setLoading(false));
  }, []);

  const columns: ColumnDef<TripRecord>[] = [
    {
      key: "bookingNumber",
      header: "Booking #",
      render: (t) => (
        <span className="font-mono text-xs font-bold">{t.bookingNumber}</span>
      ),
    },
    {
      key: "route",
      header: "Start / End",
      render: (t) => (
        <span className="text-xs">
          {t.startLocation || "—"} → {t.endLocation || "—"}
        </span>
      ),
    },
    {
      key: "duration",
      header: "Duration & Distance",
      render: (t) => (
        <span className="text-xs">
          {t.actualDurationMinutes ? `${t.actualDurationMinutes} mins` : "—"} •{" "}
          {t.actualDistanceKm ? `${t.actualDistanceKm} km` : "—"}
        </span>
      ),
    },
    {
      key: "completedAt",
      header: "Completed",
      render: (t) => (
        <span className="text-xs text-slate-600">
          {formatDateTime(t.completedAt || t.startedAt)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (t) => (
        <Badge tone={t.status === "COMPLETED" ? "success" : "info"}>
          {t.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Trip History
        </h1>
        <p className="text-sm text-slate-500">
          Logged trip start times, completion times, and actual mileage.
        </p>
      </div>
      <DataTable
        data={trips}
        columns={columns}
        getRowKey={(t) => t.tripId}
        loading={loading}
        searchPlaceholder="Search booking #..."
        searchPredicate={(t, q) => t.bookingNumber.toLowerCase().includes(q)}
      />
    </div>
  );
}
