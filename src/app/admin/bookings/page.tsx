"use client";

import * as React from "react";
import Link from "next/link";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { TERMINAL_BOOKING_STATUSES } from "@/lib/domain/booking-lifecycle";
import { BookingRecord } from "@/lib/domain/types";
import { formatCurrency, formatDateTime, formatTripType } from "@/lib/utils";
import { Eye, XCircle, Navigation } from "lucide-react";

export default function AdminBookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [selected, setSelected] = React.useState<BookingRecord | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<BookingRecord | null>(
    null
  );
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelling, setCancelling] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings");
      const json = await res.json();
      if (json?.ok) setBookings(json.data.bookings);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleAdminCancel = async () => {
    if (!cancelTarget || cancelReason.trim().length < 3) {
      toast({ type: "error", title: "Cancellation reason is required" });
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch(
        `/api/bookings/${cancelTarget.bookingId}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: cancelReason.trim() }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      toast({
        type: "success",
        title: `Booking ${cancelTarget.bookingNumber} cancelled by Admin`,
      });
      setCancelTarget(null);
      setCancelReason("");
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Failed to cancel",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setCancelling(false);
    }
  };

  const filtered =
    statusFilter === "ALL"
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  const columns: ColumnDef<BookingRecord>[] = [
    {
      key: "bookingNumber",
      header: "Booking #",
      sortable: true,
      sortValue: (b) => b.bookingNumber,
      render: (b) => (
        <div>
          <p className="font-mono text-xs font-bold text-slate-900">
            {b.bookingNumber}
          </p>
          <p className="text-[11px] text-slate-500">
            {b.pickupDate} {b.pickupTime}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (b) => (
        <div className="text-xs">
          <p className="font-medium text-slate-900">{b.customerName}</p>
          <p className="text-slate-500">{b.customerMobile}</p>
        </div>
      ),
    },
    {
      key: "trip",
      header: "Trip & Car",
      render: (b) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">
            {formatTripType(b.tripType)} • {b.vehicleCategory} (
            {b.transmissionType})
          </p>
          <p className="max-w-xs truncate text-slate-500">
            {b.pickupAddress} → {b.dropAddress}
          </p>
        </div>
      ),
    },
    {
      key: "driver",
      header: "Driver",
      render: (b) => (
        <span className="text-xs">{b.assignedDriverName || "Unassigned"}</span>
      ),
    },
    {
      key: "fare",
      header: "Fare",
      sortable: true,
      sortValue: (b) => b.fareBreakdown.grossTotal,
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
      header: "Status",
      render: (b) => <BookingStatusBadge status={b.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (b) => (
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setSelected(b)}>
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
          {!TERMINAL_BOOKING_STATUSES.includes(b.status) && (
            <Button
              size="sm"
              variant="ghost"
              className="text-red-600 hover:bg-red-50"
              onClick={() => setCancelTarget(b)}
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            All Bookings
          </h1>
          <p className="text-sm text-slate-500">
            Agency-wide booking registry with audit-logged admin overrides.
          </p>
        </div>
        <Link
          href="/admin/dispatch"
          className={buttonVariants({ variant: "accent" })}
        >
          <Navigation className="h-4 w-4" />
          Dispatch Queue
        </Link>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(b) => b.bookingId}
        loading={loading}
        searchPlaceholder="Search booking #, customer, driver..."
        searchPredicate={(b, q) =>
          b.bookingNumber.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          (b.assignedDriverName || "").toLowerCase().includes(q)
        }
        filterSlot={
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING_ASSIGNMENT">Pending Assignment</option>
            <option value="DRIVER_ASSIGNED">Driver Assigned</option>
            <option value="DRIVER_ACCEPTED">Driver Accepted</option>
            <option value="TRIP_STARTED">Trip Started</option>
            <option value="PAYMENT_PENDING">Payment Pending</option>
            <option value="PAYMENT_COMPLETED">Payment Completed</option>
            <option value="CANCELLED_BY_CUSTOMER">Cancelled by Customer</option>
            <option value="CANCELLED_BY_ADMIN">Cancelled by Admin</option>
          </Select>
        }
      />

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Booking ${selected.bookingNumber}` : ""}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between">
              <BookingStatusBadge status={selected.status} />
              <span className="font-mono font-bold">
                OTP: {selected.pickupOtp}
              </span>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 space-y-1">
              <p>
                <strong>Customer:</strong> {selected.customerName} (
                {selected.customerMobile})
              </p>
              <p>
                <strong>Pickup:</strong> {selected.pickupAddress}
              </p>
              <p>
                <strong>Drop:</strong> {selected.dropAddress}
              </p>
              <p>
                <strong>Commission / Driver Net:</strong>{" "}
                {formatCurrency(selected.fareBreakdown.agencyCommission)} /{" "}
                {formatCurrency(selected.fareBreakdown.driverEarning)}
              </p>
            </div>
            <div>
              <p className="mb-1.5 font-semibold">Status History</p>
              <div className="space-y-1.5 border-l-2 border-slate-200 pl-3">
                {selected.statusHistory.map((h, i) => (
                  <p key={i}>
                    <strong>{h.status}</strong> — {formatDateTime(h.changedAt)}{" "}
                    ({h.changedByRole}) {h.note ? `• ${h.note}` : ""}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Admin Cancel — ${cancelTarget?.bookingNumber || ""}`}
        description="A reason is mandatory and writes an entry to Audit_Logs."
      >
        <div className="space-y-4">
          <Textarea
            label="Cancellation Reason *"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Operational reason..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Close
            </Button>
            <Button
              variant="danger"
              loading={cancelling}
              onClick={handleAdminCancel}
            >
              Confirm Admin Cancel
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
