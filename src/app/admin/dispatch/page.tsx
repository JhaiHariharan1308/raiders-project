"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookingStatusBadge, DriverAvailabilityBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import {
  BookingAssignmentRecord,
  BookingRecord,
  EligibleDriverCandidate,
} from "@/lib/domain/types";
import { formatDateTime, formatTripType } from "@/lib/utils";
import { CheckCircle2, RefreshCw, ShieldAlert, Star, UserPlus } from "lucide-react";

export default function AdminDispatchPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [selectedBooking, setSelectedBooking] =
    React.useState<BookingRecord | null>(null);
  const [candidates, setCandidates] = React.useState<EligibleDriverCandidate[]>(
    []
  );
  const [history, setHistory] = React.useState<BookingAssignmentRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadingCandidates, setLoadingCandidates] = React.useState(false);
  const [assigningDriverId, setAssigningDriverId] = React.useState<
    string | null
  >(null);

  const loadBookings = React.useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, aRes] = await Promise.all([
        fetch("/api/bookings"),
        fetch("/api/assignments"),
      ]);
      const bJson = await bRes.json();
      const aJson = await aRes.json();
      if (bJson?.ok) {
        const list = bJson.data.bookings as BookingRecord[];
        setBookings(list);
        const firstQueued = list.find((b) =>
          [
            "PENDING_ASSIGNMENT",
            "BOOKING_RECEIVED",
            "DRIVER_ASSIGNED",
            "NO_DRIVER_AVAILABLE",
          ].includes(b.status)
        );
        if (firstQueued) {
          setSelectedBooking((prev) => prev || firstQueued);
        }
      }
      if (aJson?.ok) setHistory(aJson.data.assignments);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const loadEligible = React.useCallback(async (bookingId: string) => {
    setLoadingCandidates(true);
    try {
      const res = await fetch(
        `/api/dispatch/eligible?bookingId=${encodeURIComponent(bookingId)}`
      );
      const json = await res.json();
      if (json?.ok) setCandidates(json.data.candidates);
    } finally {
      setLoadingCandidates(false);
    }
  }, []);

  React.useEffect(() => {
    if (selectedBooking) {
      loadEligible(selectedBooking.bookingId);
    }
  }, [selectedBooking, loadEligible]);

  const handleAssign = async (driverId: string, isReassign: boolean) => {
    if (!selectedBooking) return;
    setAssigningDriverId(driverId);
    try {
      const endpoint = isReassign
        ? "/api/dispatch/reassign"
        : "/api/dispatch/assign";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: selectedBooking.bookingId,
          driverId,
          notes: isReassign ? "Reassigned by dispatcher" : "Dispatched by admin",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Assignment failed");
      }
      toast({
        type: "success",
        title: `Driver assigned to ${selectedBooking.bookingNumber}`,
      });
      setSelectedBooking(json.data.booking);
      loadBookings();
      loadEligible(selectedBooking.bookingId);
    } catch (e) {
      toast({
        type: "error",
        title: "Dispatch blocked",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setAssigningDriverId(null);
    }
  };

  const dispatchQueue = bookings.filter((b) =>
    [
      "PENDING_ASSIGNMENT",
      "BOOKING_RECEIVED",
      "DRIVER_ASSIGNED",
      "DRIVER_ACCEPTED",
      "NO_DRIVER_AVAILABLE",
    ].includes(b.status)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Driver Dispatch & Allocation
          </h1>
          <p className="text-sm text-slate-500">
            Match unassigned bookings against approved, eligible, conflict-free
            drivers.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadBookings}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Queue
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Booking Queue */}
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle>Dispatch Queue ({dispatchQueue.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {loading ? (
              <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
            ) : dispatchQueue.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No bookings waiting in dispatch queue.
              </p>
            ) : (
              dispatchQueue.map((b) => {
                const active = selectedBooking?.bookingId === b.bookingId;
                return (
                  <button
                    key={b.bookingId}
                    type="button"
                    onClick={() => setSelectedBooking(b)}
                    className={`w-full min-w-0 overflow-hidden rounded-xl border p-3.5 text-left text-xs transition-colors ${
                      active
                        ? "border-emerald-600 bg-emerald-50/50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        {b.bookingNumber}
                      </span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="mt-1 truncate font-medium text-slate-800">
                      {b.customerName} • {b.vehicleCategory} (
                      {b.transmissionType})
                    </p>
                    <p className="mt-0.5 truncate text-slate-600">
                      {b.pickupAddress} → {b.dropAddress}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-slate-400">
                      {b.pickupDate} {b.pickupTime} •{" "}
                      {formatTripType(b.tripType)}
                      {b.assignedDriverName
                        ? ` • Assigned: ${b.assignedDriverName}`
                        : ""}
                    </p>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recommended Eligible Drivers */}
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader>
            <CardTitle>
              {selectedBooking
                ? `Eligible Drivers for ${selectedBooking.bookingNumber}`
                : "Select a Booking"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!selectedBooking ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Choose a booking from the dispatch queue to inspect matching
                drivers.
              </p>
            ) : loadingCandidates ? (
              <div className="h-44 animate-pulse rounded-lg bg-slate-100" />
            ) : (
              <div className="space-y-3">
                {candidates.map((c) => {
                  const isReassign = Boolean(selectedBooking.assignedDriverId);
                  return (
                    <div
                      key={c.driver.driverId}
                      className={`rounded-xl border p-4 text-xs ${
                        c.eligible
                          ? "border-slate-200 bg-white"
                          : "border-slate-100 bg-slate-50/70 opacity-75"
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {c.driver.fullName}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">
                              {c.driver.driverId}
                            </span>
                            <DriverAvailabilityBadge
                              status={c.driver.availabilityStatus}
                            />
                          </div>
                          <p className="mt-1 text-slate-600">
                            {c.distanceKm} km away • {c.driver.experienceYears}{" "}
                            yrs exp •{" "}
                            <span className="inline-flex items-center gap-0.5 font-medium text-amber-600">
                              <Star className="h-3 w-3 fill-current" />
                              {c.driver.rating || "New"}
                            </span>{" "}
                            • {c.driver.totalTrips} trips •{" "}
                            {c.driver.acceptanceRate}% accept rate
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Skills: {c.driver.vehicleCategories.join(", ")} •{" "}
                            {[
                              c.driver.manualTransmission && "Manual",
                              c.driver.automaticTransmission && "Automatic",
                            ]
                              .filter(Boolean)
                              .join("/")}
                          </p>
                        </div>

                        {c.eligible ? (
                          <Button
                            size="sm"
                            variant={isReassign ? "warning" : "accent"}
                            className="w-full shrink-0 sm:w-auto"
                            loading={assigningDriverId === c.driver.driverId}
                            onClick={() =>
                              handleAssign(c.driver.driverId, isReassign)
                            }
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            {isReassign ? "Reassign" : "Assign Driver"}
                          </Button>
                        ) : (
                          <Badge tone="danger">Ineligible</Badge>
                        )}
                      </div>

                      {!c.eligible && c.ineligibleReasons.length > 0 && (
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-red-700">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          {c.ineligibleReasons.join(" • ")}
                        </p>
                      )}
                      {c.eligible && (
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Verified, active, conflict-free • Match Score:{" "}
                          {c.matchScore}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assignment History */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Assignment History</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 text-xs">
          {history.slice(0, 8).map((a) => (
            <div
              key={a.assignmentId}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5"
            >
              <div>
                <span className="font-mono font-bold text-slate-900">
                  {a.bookingNumber}
                </span>{" "}
                → <span className="font-medium">{a.driverName}</span>
                <p className="text-[11px] text-slate-400">
                  Assigned {formatDateTime(a.assignedAt)}
                  {a.rejectionReason ? ` • Rejected: ${a.rejectionReason}` : ""}
                </p>
              </div>
              <Badge
                tone={
                  a.status === "ACCEPTED"
                    ? "success"
                    : a.status === "PENDING_RESPONSE"
                      ? "warning"
                      : "neutral"
                }
              >
                {a.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
