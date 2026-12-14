"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { BookingAssignmentRecord, BookingRecord } from "@/lib/domain/types";
import { formatCurrency, formatTripType } from "@/lib/utils";
import { Check, X, MapPin, Clock, CarFront } from "lucide-react";

export default function DriverRequestsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [requests, setRequests] = React.useState<
    Array<{ assignment: BookingAssignmentRecord; booking?: BookingRecord }>
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [processingId, setProcessingId] = React.useState<string | null>(null);

  const [rejectTarget, setRejectTarget] =
    React.useState<BookingAssignmentRecord | null>(null);
  const [rejectReason, setRejectReason] = React.useState("NOT_AVAILABLE");
  const [rejectNotes, setRejectNotes] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, bRes] = await Promise.all([
        fetch("/api/assignments"),
        fetch("/api/bookings"),
      ]);
      const aJson = await aRes.json();
      const bJson = await bRes.json();
      const assignments: BookingAssignmentRecord[] = aJson?.ok
        ? aJson.data.assignments
        : [];
      const bookings: BookingRecord[] = bJson?.ok ? bJson.data.bookings : [];

      const pending = assignments
        .filter((a) => a.status === "PENDING_RESPONSE")
        .map((assignment) => ({
          assignment,
          booking: bookings.find((b) => b.bookingId === assignment.bookingId),
        }));
      setRequests(pending);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (assignmentId: string) => {
    setProcessingId(assignmentId);
    try {
      const res = await fetch(`/api/assignments/${assignmentId}/accept`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to accept");
      }
      toast({
        type: "success",
        title: "Assignment Accepted",
        description: "Proceed to Active Trip when ready to head to pickup.",
      });
      router.push("/driver/active-trip");
    } catch (e) {
      toast({
        type: "error",
        title: "Could not accept",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setProcessingId(rejectTarget.assignmentId);
    try {
      const res = await fetch(
        `/api/assignments/${rejectTarget.assignmentId}/reject`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: rejectReason,
            notes: rejectNotes,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to reject");
      }
      toast({
        type: "info",
        title: "Request Declined",
        description: "Booking returned to agency dispatch queue.",
      });
      setRejectTarget(null);
      setRejectNotes("");
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Error",
        description: e instanceof Error ? e.message : "Failed",
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Booking Requests
        </h1>
        <p className="text-sm text-slate-500">
          Review dispatched customer-car requests and accept or reject with a
          reason.
        </p>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-slate-500">
            No pending booking requests at the moment. Make sure your
            availability is Online.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {requests.map(({ assignment, booking }) => (
            <Card key={assignment.assignmentId} className="border-amber-200">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {assignment.bookingNumber}
                  </span>
                  {booking && (
                    <p className="text-xs text-slate-500">
                      Customer: {booking.customerName}
                    </p>
                  )}
                </div>
                <Badge tone="warning">Action Required</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                {booking && (
                  <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
                    <div className="space-y-1">
                      <p className="flex items-center gap-1 font-medium text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        Route
                      </p>
                      <p className="font-semibold text-slate-900">
                        {booking.pickupAddress}
                      </p>
                      <p className="text-slate-600">→ {booking.dropAddress}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="flex items-center gap-1 font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-emerald-600" />
                        Schedule & Duration
                      </p>
                      <p className="font-semibold text-slate-900">
                        {booking.pickupDate} at {booking.pickupTime}
                      </p>
                      <p className="text-slate-600">
                        {formatTripType(booking.tripType)} • ~
                        {booking.estimatedHours} hrs
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="flex items-center gap-1 font-medium text-slate-500">
                        <CarFront className="h-3.5 w-3.5 text-emerald-600" />
                        Vehicle & Your Earning
                      </p>
                      <p className="font-semibold text-slate-900">
                        {booking.vehicleCategory} ({booking.transmissionType})
                      </p>
                      <p className="font-bold text-emerald-700">
                        Est. Net Earning:{" "}
                        {formatCurrency(booking.fareBreakdown.driverEarning)}
                      </p>
                    </div>
                  </div>
                )}

                {booking?.specialInstructions && (
                  <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                    <strong>Instructions:</strong>{" "}
                    {booking.specialInstructions}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => setRejectTarget(assignment)}
                    disabled={processingId === assignment.assignmentId}
                  >
                    <X className="h-4 w-4 text-red-600" />
                    Reject
                  </Button>
                  <Button
                    variant="accent"
                    size="lg"
                    loading={processingId === assignment.assignmentId}
                    onClick={() => handleAccept(assignment.assignmentId)}
                  >
                    <Check className="h-4 w-4" />
                    Accept Booking
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.bookingNumber || ""}`}
        description="Rejected bookings return immediately to the dispatcher queue."
      >
        <div className="space-y-4">
          <Select
            label="Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          >
            <option value="NOT_AVAILABLE">Not available</option>
            <option value="TOO_FAR">Too far from current location</option>
            <option value="PERSONAL_REASON">Personal reason</option>
            <option value="SCHEDULE_CONFLICT">Schedule conflict</option>
            <option value="OTHER">Other</option>
          </Select>
          <Textarea
            label="Additional Notes (Optional)"
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Back
            </Button>
            <Button variant="danger" onClick={handleReject}>
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
