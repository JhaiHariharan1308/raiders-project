"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { BookingRecord } from "@/lib/domain/types";
import { formatCurrency, formatTripType } from "@/lib/utils";

export default function CustomerHistoryPage() {
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/bookings")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok) {
          const past = (json.data.bookings as BookingRecord[]).filter((b) =>
            [
              "TRIP_COMPLETED",
              "PAYMENT_PENDING",
              "PAYMENT_COMPLETED",
              "CANCELLED_BY_CUSTOMER",
              "CANCELLED_BY_DRIVER",
              "CANCELLED_BY_ADMIN",
            ].includes(b.status)
          );
          setBookings(past);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const columns: ColumnDef<BookingRecord>[] = [
    {
      key: "bookingNumber",
      header: "Booking #",
      render: (b) => (
        <span className="font-mono text-xs font-bold">{b.bookingNumber}</span>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (b) => (
        <span className="text-xs">
          {b.pickupDate} {b.pickupTime}
        </span>
      ),
    },
    {
      key: "route",
      header: "Route",
      render: (b) => (
        <span className="text-xs">
          {b.pickupAddress} → {b.dropAddress}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (b) => (
        <span className="text-xs">{formatTripType(b.tripType)}</span>
      ),
    },
    {
      key: "driver",
      header: "Driver",
      render: (b) => (
        <span className="text-xs">{b.assignedDriverName || "—"}</span>
      ),
    },
    {
      key: "fare",
      header: "Total",
      render: (b) => (
        <div className="space-y-1">
          <p className="font-semibold">
            {formatCurrency(b.fareBreakdown.grossTotal)}
          </p>
          <PaymentStatusBadge status={b.paymentStatus} />
        </div>
      ),
    },
    {
      key: "status",
      header: "Final Status",
      render: (b) => <BookingStatusBadge status={b.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Booking History
        </h1>
        <p className="text-sm text-slate-500">
          Completed and cancelled acting driver trips.
        </p>
      </div>
      <DataTable
        data={bookings}
        columns={columns}
        getRowKey={(b) => b.bookingId}
        loading={loading}
        searchPlaceholder="Search past trips..."
        searchPredicate={(b, q) =>
          b.bookingNumber.toLowerCase().includes(q) ||
          b.pickupAddress.toLowerCase().includes(q)
        }
        emptyTitle="No completed or cancelled trips yet"
        emptyDescription="Finished trips will appear here with payment receipts."
      />
    </div>
  );
}
