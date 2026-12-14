"use client";

import * as React from "react";
import Link from "next/link";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { RapidoTripTracker } from "@/components/map/rapido-trip-tracker";
import { useToast } from "@/components/ui/toast";
import { CANCELLABLE_BY_CUSTOMER_STATUSES } from "@/lib/domain/booking-lifecycle";
import { BookingRecord, PaymentMethod } from "@/lib/domain/types";
import { formatCurrency, formatDateTime, formatTripType } from "@/lib/utils";
import { brandConfig } from "@/lib/config/brand";
import {
  Eye,
  XCircle,
  CreditCard,
  PlusCircle,
  Star,
  Receipt,
  Printer,
} from "lucide-react";

export default function CustomerBookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const [selected, setSelected] = React.useState<BookingRecord | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<BookingRecord | null>(
    null
  );
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelling, setCancelling] = React.useState(false);

  const [payTarget, setPayTarget] = React.useState<BookingRecord | null>(null);
  const [payMethod, setPayMethod] = React.useState<PaymentMethod>("UPI");
  const [paying, setPaying] = React.useState(false);

  const [rateTarget, setRateTarget] = React.useState<BookingRecord | null>(null);
  const [rateScore, setRateScore] = React.useState(5);
  const [rateFeedback, setRateFeedback] = React.useState("");
  const [ratingSubmitting, setRatingSubmitting] = React.useState(false);

  const [receiptTarget, setReceiptTarget] = React.useState<BookingRecord | null>(
    null
  );

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings");
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message || "Failed");
      setBookings(json.data.bookings);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    if (!cancelTarget || cancelReason.trim().length < 3) {
      toast({ type: "error", title: "Please provide a cancellation reason" });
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
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Cancellation failed");
      }
      toast({
        type: "success",
        title: `Booking ${cancelTarget.bookingNumber} cancelled`,
      });
      setCancelTarget(null);
      setCancelReason("");
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Could not cancel",
        description: e instanceof Error ? e.message : "Try again",
      });
    } finally {
      setCancelling(false);
    }
  };

  const handlePay = async () => {
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: payTarget.bookingId,
          method: payMethod,
          status: "PAID",
          amount: payTarget.fareBreakdown.grossTotal,
          transactionRef: `${payMethod}-${Date.now().toString().slice(-6)}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Payment failed");
      }
      const resStatus = json.data?.payment?.status;
      toast({
        type: "success",
        title:
          resStatus === "PENDING"
            ? "Cash payment selected (awaiting confirmation)"
            : "Payment recorded",
        description: `${formatCurrency(payTarget.fareBreakdown.grossTotal)} via ${payMethod}`,
      });
      setPayTarget(null);
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Payment failed",
        description: e instanceof Error ? e.message : "Try again",
      });
    } finally {
      setPaying(false);
    }
  };

  const handleRate = async () => {
    if (!rateTarget) return;
    setRatingSubmitting(true);
    try {
      const res = await fetch(`/api/bookings/${rateTarget.bookingId}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score: rateScore,
          feedback: rateFeedback.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to save rating");
      }
      toast({
        type: "success",
        title: `Rated ${rateScore}★ for ${rateTarget.assignedDriverName || "driver"}`,
      });
      setRateTarget(null);
      setRateFeedback("");
      setRateScore(5);
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Rating failed",
        description: e instanceof Error ? e.message : "Try again",
      });
    } finally {
      setRatingSubmitting(false);
    }
  };

  const filteredBookings =
    statusFilter === "ALL"
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  const liveTrackableBooking = bookings.find((b) =>
    [
      "DRIVER_ASSIGNED",
      "DRIVER_ACCEPTED",
      "DRIVER_EN_ROUTE",
      "DRIVER_ARRIVED",
      "TRIP_STARTED",
      "TRIP_IN_PROGRESS",
    ].includes(b.status)
  );

  const columns: ColumnDef<BookingRecord>[] = [
    {
      key: "bookingNumber",
      header: "Booking",
      sortable: true,
      sortValue: (b) => b.bookingNumber,
      render: (b) => (
        <div>
          <p className="font-mono text-xs font-bold text-slate-900">
            {b.bookingNumber}
          </p>
          <p className="text-[11px] text-slate-500">
            {b.pickupDate} • {b.pickupTime}
          </p>
        </div>
      ),
    },
    {
      key: "route",
      header: "Route & Car",
      render: (b) => (
        <div className="max-w-xs">
          <p className="truncate text-xs font-medium text-slate-900">
            {b.pickupAddress} → {b.dropAddress}
          </p>
          <p className="text-[11px] text-slate-500">
            {formatTripType(b.tripType)} • {b.vehicleCategory} (
            {b.transmissionType})
          </p>
        </div>
      ),
    },
    {
      key: "driver",
      header: "Driver & OTP",
      render: (b) => (
        <div className="text-xs">
          <p className="font-medium text-slate-900">
            {b.assignedDriverName || "Pending Assignment"}
          </p>
          <p className="font-mono text-[11px] text-emerald-700">
            OTP: {b.pickupOtp}
          </p>
        </div>
      ),
    },
    {
      key: "fare",
      header: "Fare",
      sortable: true,
      sortValue: (b) => b.fareBreakdown.grossTotal,
      render: (b) => (
        <div className="space-y-1">
          <p className="font-semibold text-slate-900">
            {formatCurrency(b.fareBreakdown.grossTotal)}
          </p>
          <PaymentStatusBadge status={b.paymentStatus} />
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (b) => b.status,
      render: (b) => <BookingStatusBadge status={b.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (b) => (
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelected(b)}
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </Button>
          {(b.status === "PAYMENT_COMPLETED" || b.status === "TRIP_COMPLETED") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReceiptTarget(b)}
            >
              <Receipt className="h-3.5 w-3.5 text-emerald-600" />
              Receipt
            </Button>
          )}
          {["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(
            b.status
          ) &&
            (b.customerRating ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                <Star className="h-3 w-3 fill-current" />
                {b.customerRating}/5
              </span>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setRateScore(5);
                  setRateFeedback("");
                  setRateTarget(b);
                }}
              >
                <Star className="h-3.5 w-3.5 text-amber-500" />
                Rate
              </Button>
            ))}
          {(b.status === "PAYMENT_PENDING" ||
            (b.status === "TRIP_COMPLETED" && b.paymentStatus !== "PAID")) && (
            <Button
              variant="accent"
              size="sm"
              onClick={() => setPayTarget(b)}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Pay
            </Button>
          )}
          {CANCELLABLE_BY_CUSTOMER_STATUSES.includes(b.status) && (
            <Button
              variant="ghost"
              size="sm"
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            My Bookings
          </h1>
          <p className="text-sm text-slate-500">
            Track assigned drivers, pickup OTPs, and live trip progress.
          </p>
        </div>
        <Link
          href="/customer/book"
          className={buttonVariants({ variant: "accent" })}
        >
          <PlusCircle className="h-4 w-4" />
          New Booking
        </Link>
      </div>

      {liveTrackableBooking && (
        <RapidoTripTracker
          booking={liveTrackableBooking}
          viewerRole="CUSTOMER"
        />
      )}

      <DataTable
        data={filteredBookings}
        columns={columns}
        getRowKey={(b) => b.bookingId}
        loading={loading}
        error={error}
        onRetry={load}
        searchPlaceholder="Search booking number, pickup, driver..."
        searchPredicate={(b, q) =>
          b.bookingNumber.toLowerCase().includes(q) ||
          b.pickupAddress.toLowerCase().includes(q) ||
          b.dropAddress.toLowerCase().includes(q) ||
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
            <option value="TRIP_IN_PROGRESS">Trip In Progress</option>
            <option value="PAYMENT_PENDING">Payment Pending</option>
            <option value="PAYMENT_COMPLETED">Payment Completed</option>
            <option value="CANCELLED_BY_CUSTOMER">Cancelled</option>
          </Select>
        }
      />

      {/* Detail Dialog */}
      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Booking ${selected.bookingNumber}` : ""}
        description="Complete route, fare breakdown, and status audit trail"
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <BookingStatusBadge status={selected.status} />
              <span className="font-mono font-bold text-emerald-700">
                Pickup OTP: {selected.pickupOtp}
              </span>
            </div>

            <div className="rounded-lg bg-slate-50 p-3 space-y-1.5">
              <p>
                <strong>Pickup:</strong> {selected.pickupAddress} (
                {selected.pickupDate} {selected.pickupTime})
              </p>
              <p>
                <strong>Drop:</strong> {selected.dropAddress}
              </p>
              <p>
                <strong>Driver:</strong>{" "}
                {selected.assignedDriverName
                  ? `${selected.assignedDriverName} (${selected.assignedDriverMobile})`
                  : "Awaiting dispatcher allocation"}
              </p>
              <p>
                <strong>Total Fare:</strong>{" "}
                {formatCurrency(selected.fareBreakdown.grossTotal)}
                {selected.fareBreakdown.cancellationFee > 0 &&
                  ` (Cancellation fee: ${formatCurrency(
                    selected.fareBreakdown.cancellationFee
                  )})`}
              </p>
            </div>

            <div>
              <p className="mb-2 font-semibold text-slate-800">
                Status History
              </p>
              <div className="space-y-2 border-l-2 border-slate-200 pl-3">
                {selected.statusHistory.map((h, i) => (
                  <div key={i}>
                    <p className="font-semibold text-slate-900">
                      {h.status.replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatDateTime(h.changedAt)} • {h.changedByRole}
                      {h.note ? ` — ${h.note}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel ${cancelTarget?.bookingNumber || ""}`}
        description="Cancellation fees depend on whether a driver is already assigned or en route."
      >
        <div className="space-y-4">
          <Textarea
            label="Reason for cancellation *"
            placeholder="Change of schedule, delayed flight..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
            >
              Keep Booking
            </Button>
            <Button
              variant="danger"
              onClick={handleCancel}
              loading={cancelling}
            >
              Confirm Cancellation
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Pay Dialog */}
      <Dialog
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Settle Payment — ${payTarget?.bookingNumber || ""}`}
      >
        {payTarget && (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              Amount Due:{" "}
              <strong className="text-slate-900">
                {formatCurrency(payTarget.fareBreakdown.grossTotal)}
              </strong>
            </div>
            <Select
              label="Payment Method"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
            >
              <option value="UPI">UPI</option>
              <option value="ONLINE">Online Payment (Card / NetBanking)</option>
              <option value="CASH">Cash to Driver</option>
              <option value="OTHER">Other</option>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPayTarget(null)}>
                Cancel
              </Button>
              <Button variant="accent" onClick={handlePay} loading={paying}>
                Confirm Payment
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Rate Driver Dialog */}
      <Dialog
        open={Boolean(rateTarget)}
        onClose={() => setRateTarget(null)}
        title={`Rate Driver — ${rateTarget?.bookingNumber || ""}`}
        description={`Share feedback for ${rateTarget?.assignedDriverName || "your chauffeur"}`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-2 py-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRateScore(star)}
                aria-label={`Rate ${star} stars`}
                className="rounded-lg p-1.5 transition hover:scale-110"
              >
                <Star
                  className={`h-7 w-7 ${
                    star <= rateScore
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300"
                  }`}
                />
              </button>
            ))}
          </div>
          <Textarea
            label="Feedback (Optional)"
            placeholder="Smooth driving, punctual arrival, polite conduct..."
            value={rateFeedback}
            onChange={(e) => setRateFeedback(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRateTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={handleRate}
              loading={ratingSubmitting}
            >
              Submit {rateScore}★ Rating
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Printable Trip Receipt Dialog */}
      <Dialog
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title={`Trip Receipt — ${receiptTarget?.bookingNumber || ""}`}
        description={`${brandConfig.name} Official Chauffeur Dispatch Invoice`}
      >
        {receiptTarget && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-900">
                  {brandConfig.name} Acting Driver Agency
                </span>
                <span className="font-mono font-semibold text-emerald-700">
                  {receiptTarget.paymentStatus}
                </span>
              </div>
              <p>
                <strong>Customer:</strong> {receiptTarget.customerName}
              </p>
              <p>
                <strong>Chauffeur:</strong>{" "}
                {receiptTarget.assignedDriverName || "Agency Assigned"}
              </p>
              <p>
                <strong>Route:</strong> {receiptTarget.pickupAddress} →{" "}
                {receiptTarget.dropAddress}
              </p>
              <p>
                <strong>Trip:</strong>{" "}
                {formatTripType(receiptTarget.tripType)} •{" "}
                {receiptTarget.vehicleCategory} ({receiptTarget.transmissionType})
              </p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-200 p-4">
              <div className="flex justify-between">
                <span className="text-slate-600">Base Fare</span>
                <span>{formatCurrency(receiptTarget.fareBreakdown.baseFare)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Hourly &amp; Distance Charges</span>
                <span>
                  {formatCurrency(
                    receiptTarget.fareBreakdown.hourlyCharge +
                      receiptTarget.fareBreakdown.distanceCharge
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  Night / Outstation / Extra Stops
                </span>
                <span>
                  {formatCurrency(
                    receiptTarget.fareBreakdown.nightCharges +
                      receiptTarget.fareBreakdown.outstationCharges +
                      receiptTarget.fareBreakdown.driverAllowance +
                      receiptTarget.fareBreakdown.extraStopsCharge
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Taxes &amp; Convenience Fee</span>
                <span>
                  {formatCurrency(
                    receiptTarget.fareBreakdown.taxes +
                      receiptTarget.fareBreakdown.convenienceFee
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Total Fare ({receiptTarget.paymentMethod || "UPI"})</span>
                <span>{formatCurrency(receiptTarget.fareBreakdown.grossTotal)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReceiptTarget(null)}>
                Close
              </Button>
              <Button variant="primary" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
