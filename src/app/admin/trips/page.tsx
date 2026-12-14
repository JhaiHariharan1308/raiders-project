"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { TripRecord } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";

export default function AdminTripsPage() {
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
      key: "tripId",
      header: "Trip ID",
      render: (t) => (
        <div>
          <p className="font-mono text-xs font-bold">{t.tripId}</p>
          <p className="font-mono text-[11px] text-slate-500">
            {t.bookingNumber}
          </p>
        </div>
      ),
    },
    {
      key: "driverId",
      header: "Driver",
      render: (t) => <span className="font-mono text-xs">{t.driverId}</span>,
    },
    {
      key: "locations",
      header: "Start → End",
      render: (t) => (
        <span className="text-xs">
          {t.startLocation || "—"} → {t.endLocation || "—"}
        </span>
      ),
    },
    {
      key: "timing",
      header: "Started / Completed",
      render: (t) => (
        <div className="text-[11px] text-slate-600">
          <p>Start: {formatDateTime(t.startedAt)}</p>
          <p>End: {formatDateTime(t.completedAt)}</p>
        </div>
      ),
    },
    {
      key: "metrics",
      header: "Metrics",
      render: (t) => (
        <span className="text-xs">
          {t.actualDurationMinutes ?? "—"} min • {t.actualDistanceKm ?? "—"} km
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
          Trips Monitor
        </h1>
        <p className="text-sm text-slate-500">
          Live and completed trip logs across all drivers.
        </p>
      </div>
      <DataTable
        data={trips}
        columns={columns}
        getRowKey={(t) => t.tripId}
        loading={loading}
        searchPlaceholder="Search booking # or driver ID..."
        searchPredicate={(t, q) =>
          t.bookingNumber.toLowerCase().includes(q) ||
          t.driverId.toLowerCase().includes(q)
        }
      />
    </div>
  );
}
