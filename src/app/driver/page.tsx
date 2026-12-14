"use client";

import * as React from "react";
import Link from "next/link";
import {
  BellRing,
  CheckCircle2,
  Clock,
  Navigation,
  Power,
  ShieldAlert,
  Star,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  BookingStatusBadge,
  DriverAvailabilityBadge,
  DriverRegStatusBadge,
} from "@/components/ui/status-badge";
import {
  BookingAssignmentRecord,
  BookingRecord,
  DriverEarningRecord,
  DriverRecord,
} from "@/lib/domain/types";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export default function DriverDashboardPage() {
  const { toast } = useToast();
  const [driver, setDriver] = React.useState<DriverRecord | null>(null);
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [assignments, setAssignments] = React.useState<
    BookingAssignmentRecord[]
  >([]);
  const [earnings, setEarnings] = React.useState<DriverEarningRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [toggling, setToggling] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, bRes, aRes, eRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/bookings"),
        fetch("/api/assignments"),
        fetch("/api/earnings"),
      ]);
      const meJson = await meRes.json();
      const bJson = await bRes.json();
      const aJson = await aRes.json();
      const eJson = await eRes.json();

      if (meJson?.ok && meJson.data.profile) setDriver(meJson.data.profile);
      if (bJson?.ok) setBookings(bJson.data.bookings);
      if (aJson?.ok) setAssignments(aJson.data.assignments);
      if (eJson?.ok) setEarnings(eJson.data.earnings);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const toggleAvailability = async () => {
    if (!driver) return;
    const next =
      driver.availabilityStatus === "AVAILABLE" ? "OFFLINE" : "AVAILABLE";
    setToggling(true);
    try {
      const res = await fetch(`/api/drivers/${driver.driverId}/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: next }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Could not update availability");
      }
      setDriver(json.data.driver);
      toast({
        type: "success",
        title: `You are now ${next}`,
      });
    } catch (e) {
      toast({
        type: "error",
        title: "Availability locked",
        description: e instanceof Error ? e.message : "Not eligible",
      });
    } finally {
      setToggling(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const todaysTrips = bookings.filter((b) => b.pickupDate === today).length;
  const upcomingTrips = bookings.filter((b) =>
    [
      "DRIVER_ASSIGNED",
      "DRIVER_ACCEPTED",
      "DRIVER_EN_ROUTE",
      "DRIVER_ARRIVED",
      "TRIP_STARTED",
      "TRIP_IN_PROGRESS",
    ].includes(b.status)
  );
  const pendingRequests = assignments.filter(
    (a) => a.status === "PENDING_RESPONSE"
  );
  const totalNetEarnings = earnings.reduce((s, e) => s + e.netEarning, 0);

  return (
    <div className="space-y-6">
      {/* Top Mobile-First Availability Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              Driver Console
            </h1>
            {driver && (
              <>
                <DriverRegStatusBadge status={driver.registrationStatus} />
                <DriverAvailabilityBadge status={driver.availabilityStatus} />
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {driver
              ? `${driver.city} • ${driver.experienceYears} yrs experience • ${driver.licenceNumber}`
              : "Loading driver profile..."}
          </p>
        </div>

        {driver && (
          <Button
            variant={
              driver.availabilityStatus === "AVAILABLE" ? "outline" : "accent"
            }
            size="lg"
            loading={toggling}
            onClick={toggleAvailability}
            className="w-full sm:w-auto"
          >
            <Power className="h-4 w-4" />
            {driver.availabilityStatus === "AVAILABLE"
              ? "Go Offline"
              : "Go Online (Available)"}
          </Button>
        )}
      </div>

      {driver && driver.registrationStatus !== "APPROVED" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">
              Account Status: {driver.registrationStatus.replace(/_/g, " ")}
            </p>
            <p className="mt-0.5 text-amber-800">
              You cannot go Online or receive booking assignments until an
              agency Admin verifies your driving licence & KYC documents and
              approves your account.
            </p>
          </div>
        </div>
      )}

      {/* Interactive KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Link href="/driver/active-trip" className="group block rounded-2xl">
          <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Today&apos;s Trips</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {loading ? "—" : todaysTrips}
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/driver/assignments" className="group block rounded-2xl">
          <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Upcoming Trips</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {loading ? "—" : upcomingTrips.length}
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/driver/history" className="group block rounded-2xl">
          <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Completed Trips</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {driver ? driver.totalTrips : "—"}
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/driver/earnings" className="group block rounded-2xl">
          <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Net Earnings</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {loading ? "—" : formatCurrency(totalNetEarnings)}
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link
          href="/driver/profile"
          className="group col-span-2 block rounded-2xl lg:col-span-1"
        >
          <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-amber-300 group-hover:shadow-md">
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-slate-500">Rating</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {driver ? `${driver.rating || "New"}★` : "—"}
                </p>
              </div>
              <Star className="h-6 w-6 text-amber-500" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Action Shortcuts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-amber-600" />
              Pending Booking Requests ({pendingRequests.length})
            </CardTitle>
            <Link
              href="/driver/requests"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Open Queue
            </Link>
          </CardHeader>
          <CardContent>
            {pendingRequests.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No pending dispatch requests right now.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((req) => (
                  <div
                    key={req.assignmentId}
                    className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-slate-900">
                        {req.bookingNumber}
                      </p>
                      <p className="text-slate-600">
                        {req.notes || "Action required: Accept or Reject"}
                      </p>
                    </div>
                    <Link
                      href="/driver/requests"
                      className={buttonVariants({ size: "sm", variant: "accent" })}
                    >
                      Respond
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-emerald-600" />
              Active / Upcoming Assignments
            </CardTitle>
            <Link
              href="/driver/active-trip"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Trip Controls
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingTrips.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No active trip right now.
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingTrips.map((b) => (
                  <div
                    key={b.bookingId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-slate-900">
                        {b.bookingNumber}
                      </p>
                      <p className="text-slate-600">
                        {b.pickupAddress} → {b.dropAddress}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {b.pickupDate} {b.pickupTime} •{" "}
                        {b.vehicleCategory} ({b.transmissionType})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <BookingStatusBadge status={b.status} />
                      <Link
                        href="/driver/active-trip"
                        className={buttonVariants({ size: "sm", variant: "primary" })}
                      >
                        Manage Trip
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
