"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { RapidoTripTracker } from "@/components/map/rapido-trip-tracker";
import { useToast } from "@/components/ui/toast";
import { BookingRecord } from "@/lib/domain/types";
import { formatCurrency } from "@/lib/utils";
import {
  CheckCircle2,
  KeyRound,
  MapPin,
  Navigation,
  Phone,
  XCircle,
} from "lucide-react";

export default function DriverActiveTripPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [otpInput, setOtpInput] = React.useState("");
  const [actualKm, setActualKm] = React.useState("");
  const [tripNotes, setTripNotes] = React.useState("");
  const [acting, setActing] = React.useState(false);

  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");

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

  const activeBooking = bookings.find((b) =>
    [
      "DRIVER_ACCEPTED",
      "DRIVER_EN_ROUTE",
      "DRIVER_ARRIVED",
      "TRIP_STARTED",
      "TRIP_IN_PROGRESS",
    ].includes(b.status)
  );

  const latestCompleted = bookings.find((b) =>
    ["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(
      b.status
    )
  );

  const runTripAction = async (
    action:
      | "EN_ROUTE"
      | "ARRIVED"
      | "START_TRIP"
      | "IN_PROGRESS"
      | "COMPLETE_TRIP"
  ) => {
    if (!activeBooking) return;
    setActing(true);
    try {
      const res = await fetch("/api/trips/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: activeBooking.bookingId,
          action,
          otp: action === "START_TRIP" ? otpInput.trim() : undefined,
          actualDistanceKm:
            action === "COMPLETE_TRIP" && actualKm
              ? Number(actualKm)
              : undefined,
          notes: tripNotes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Trip action failed");
      }
      toast({
        type: "success",
        title: `Trip updated: ${json.data.booking.status.replace(/_/g, " ")}`,
      });
      setOtpInput("");
      setTripNotes("");
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Action blocked",
        description: e instanceof Error ? e.message : "Invalid transition",
      });
    } finally {
      setActing(false);
    }
  };

  const handleDriverCancel = async () => {
    if (!activeBooking || cancelReason.trim().length < 3) {
      toast({ type: "error", title: "Reason required" });
      return;
    }
    setActing(true);
    try {
      const res = await fetch(
        `/api/bookings/${activeBooking.bookingId}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: cancelReason.trim() }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      toast({
        type: "info",
        title: "Booking cancelled & returned to dispatch queue",
      });
      setCancelOpen(false);
      setCancelReason("");
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Cancel failed",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Active Trip &amp; Phone GPS
        </h1>
        <p className="text-sm text-slate-500">
          After boarding the customer&apos;s car via OTP, your phone automatically
          acts as the live GPS tracker up to the drop location.
        </p>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl bg-slate-200/70" />
      ) : !activeBooking ? (
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <Navigation className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-700">
              No active accepted trip right now.
            </p>
            {latestCompleted && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-left text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900">
                    Last Trip: {latestCompleted.bookingNumber}
                  </span>
                  <PaymentStatusBadge status={latestCompleted.paymentStatus} />
                </div>
                <p className="mt-1 text-slate-700">
                  Your Net Earning:{" "}
                  <strong className="text-emerald-700">
                    {formatCurrency(latestCompleted.fareBreakdown.driverEarning)}
                  </strong>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          <RapidoTripTracker booking={activeBooking} viewerRole="DRIVER" />
          <Card className="border-emerald-200">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <span className="font-mono text-base font-bold text-slate-900">
                {activeBooking.bookingNumber}
              </span>
              <p className="text-xs text-slate-500">
                {activeBooking.vehicleCategory} ({activeBooking.transmissionType})
              </p>
            </div>
            <BookingStatusBadge status={activeBooking.status} />
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-xl bg-slate-50 p-4 text-xs space-y-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">
                    Pickup: {activeBooking.pickupAddress}
                  </p>
                  <p className="text-slate-600">
                    Drop: {activeBooking.dropAddress}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  {activeBooking.customerName} ({activeBooking.customerMobile})
                </span>
                <span className="font-bold text-emerald-700">
                  Net: {formatCurrency(activeBooking.fareBreakdown.driverEarning)}
                </span>
              </div>
            </div>

            {/* Step-gated Touch Controls */}
            {activeBooking.status === "DRIVER_ACCEPTED" && (
              <Button
                variant="accent"
                size="lg"
                className="w-full h-12 text-base"
                loading={acting}
                onClick={() => runTripAction("EN_ROUTE")}
              >
                <Navigation className="h-5 w-5" />
                Mark En Route to Customer
              </Button>
            )}

            {activeBooking.status === "DRIVER_EN_ROUTE" && (
              <Button
                variant="accent"
                size="lg"
                className="w-full h-12 text-base"
                loading={acting}
                onClick={() => runTripAction("ARRIVED")}
              >
                <CheckCircle2 className="h-5 w-5" />
                Mark Arrived at Pickup
              </Button>
            )}

            {activeBooking.status === "DRIVER_ARRIVED" && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                  <KeyRound className="h-4 w-4" />
                  Ask customer for their 4-digit Pickup OTP to start trip
                </p>
                <Input
                  label="Customer Pickup OTP"
                  placeholder="Enter 4-digit OTP"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                />
                <Button
                  variant="accent"
                  size="lg"
                  className="w-full h-12 text-base"
                  loading={acting}
                  onClick={() => runTripAction("START_TRIP")}
                >
                  Verify OTP & Start Trip
                </Button>
              </div>
            )}

            {(activeBooking.status === "TRIP_STARTED" ||
              activeBooking.status === "TRIP_IN_PROGRESS") && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                {activeBooking.status === "TRIP_STARTED" && (
                  <Button
                    variant="outline"
                    size="md"
                    className="w-full"
                    loading={acting}
                    onClick={() => runTripAction("IN_PROGRESS")}
                  >
                    Update Status: Trip In Progress
                  </Button>
                )}
                <Input
                  label="Actual Distance Driven (km)"
                  type="number"
                  placeholder={String(activeBooking.estimatedDistanceKm)}
                  value={actualKm}
                  onChange={(e) => setActualKm(e.target.value)}
                />
                <Textarea
                  label="Trip Completion Notes (Optional)"
                  placeholder="Parked safely at destination..."
                  value={tripNotes}
                  onChange={(e) => setTripNotes(e.target.value)}
                />
                <Button
                  variant="accent"
                  size="lg"
                  className="w-full h-12 text-base"
                  loading={acting}
                  onClick={() => runTripAction("COMPLETE_TRIP")}
                >
                  <CheckCircle2 className="h-5 w-5" />
                  Complete Trip & Generate Settlement
                </Button>
              </div>
            )}

            {["DRIVER_ACCEPTED", "DRIVER_EN_ROUTE", "DRIVER_ARRIVED"].includes(
              activeBooking.status
            ) && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-red-600 hover:bg-red-50"
                onClick={() => setCancelOpen(true)}
              >
                <XCircle className="h-4 w-4" />
                Emergency Cancel Assignment
              </Button>
            )}
          </CardContent>
        </Card>
        </div>
      )}

      <Dialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel Assignment"
        description="A reason is required. The booking will immediately return to the dispatch queue."
      >
        <div className="space-y-4">
          <Textarea
            label="Reason *"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Vehicle breakdown / medical emergency..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Back
            </Button>
            <Button
              variant="danger"
              loading={acting}
              onClick={handleDriverCancel}
            >
              Confirm Cancellation
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
