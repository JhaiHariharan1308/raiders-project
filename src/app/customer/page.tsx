"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  KeyRound,
  PlusCircle,
  Clock,
  Phone,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { BookingRecord, NotificationRecord } from "@/lib/domain/types";
import { formatCurrency, formatDateTime, formatTripType } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export default function CustomerDashboardPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = React.useState<BookingRecord[]>([]);
  const [notifications, setNotifications] = React.useState<
    NotificationRecord[]
  >([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, nRes] = await Promise.all([
        fetch("/api/bookings"),
        fetch("/api/notifications"),
      ]);
      const bJson = await bRes.json();
      const nJson = await nRes.json();
      if (bJson?.ok) setBookings(bJson.data.bookings);
      if (nJson?.ok) setNotifications(nJson.data.notifications);
    } catch {
      toast({ type: "error", title: "Failed to load dashboard data" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    const res = await fetch(`/api/notifications/${id}/read`, { method: "POST" });
    if (res.ok) {
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === id ? { ...n, read: true } : n))
      );
      toast({ type: "success", title: "Notification marked as read" });
    } else {
      toast({ type: "error", title: "Could not mark notification read" });
    }
  };

  const upcomingBookings = bookings.filter(
    (b) =>
      ![
        "PAYMENT_COMPLETED",
        "CANCELLED_BY_CUSTOMER",
        "CANCELLED_BY_ADMIN",
        "TRIP_COMPLETED",
      ].includes(b.status)
  );
  const completedTrips = bookings.filter((b) =>
    ["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(
      b.status
    )
  );
  const pendingPayments = bookings.filter(
    (b) => b.paymentStatus === "PENDING" || b.status === "PAYMENT_PENDING"
  );
  const nextBooking = upcomingBookings[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Customer Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Manage driver dispatches for your personal vehicles.
          </p>
        </div>
        <Link
          href="/customer/book"
          className={buttonVariants({ variant: "accent" })}
        >
          <PlusCircle className="h-4 w-4" />
          Book a Driver
        </Link>
      </div>

      {/* Interactive KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/customer/bookings" className="group block rounded-2xl">
          <Card className="transition-all group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Total Bookings</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {loading ? "—" : bookings.length}
                </p>
              </div>
              <CalendarCheck className="h-7 w-7 text-slate-400 transition-colors group-hover:text-emerald-600" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/customer/bookings" className="group block rounded-2xl">
          <Card className="transition-all group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Upcoming Bookings
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {loading ? "—" : upcomingBookings.length}
                </p>
              </div>
              <Clock className="h-7 w-7 text-emerald-600" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/customer/history" className="group block rounded-2xl">
          <Card className="transition-all group-hover:-translate-y-0.5 group-hover:border-emerald-300 group-hover:shadow-md">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Completed Trips
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {loading ? "—" : completedTrips.length}
                </p>
              </div>
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/customer/payments" className="group block rounded-2xl">
          <Card className="transition-all group-hover:-translate-y-0.5 group-hover:border-amber-300 group-hover:shadow-md">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Pending Payments
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {loading ? "—" : pendingPayments.length}
                </p>
              </div>
              <CreditCard className="h-7 w-7 text-amber-600" />
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upcoming Booking Spotlight */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Active / Upcoming Booking</CardTitle>
            <Link
              href="/customer/bookings"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              View All
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-36 animate-pulse rounded-lg bg-slate-100" />
            ) : !nextBooking ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No active or upcoming driver bookings.
                </p>
                <Link
                  href="/customer/book"
                  className={buttonVariants({
                    variant: "accent",
                    size: "sm",
                    className: "mt-3",
                  })}
                >
                  Book Your Next Driver
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {nextBooking.bookingNumber}
                    </span>
                    <p className="text-xs text-slate-500">
                      {formatTripType(nextBooking.tripType)} •{" "}
                      {nextBooking.vehicleCategory} (
                      {nextBooking.transmissionType})
                    </p>
                  </div>
                  <BookingStatusBadge status={nextBooking.status} />
                </div>

                <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-medium text-slate-500">Pickup</p>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {nextBooking.pickupAddress}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {nextBooking.pickupDate} at {nextBooking.pickupTime}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-slate-500">Drop</p>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {nextBooking.dropAddress}
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      Est. Fare:{" "}
                      {formatCurrency(nextBooking.fareBreakdown.grossTotal)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-emerald-700" />
                    <span className="text-slate-700">
                      Pickup Verification OTP:{" "}
                      <strong className="font-mono text-sm text-emerald-900">
                        {nextBooking.pickupOtp}
                      </strong>
                    </span>
                  </div>
                  {nextBooking.assignedDriverName ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      <Phone className="h-3.5 w-3.5 text-emerald-700" />
                      {nextBooking.assignedDriverName} (
                      {nextBooking.assignedDriverMobile})
                    </span>
                  ) : (
                    <span className="text-amber-800">
                      Dispatcher assigning an eligible driver...
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/customer/bookings"
                    className={buttonVariants({ variant: "primary", size: "sm" })}
                  >
                    Track Live Trip &amp; Details
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-emerald-600" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No notifications yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.notificationId}
                    className={`rounded-lg border p-3 text-xs ${
                      n.read
                        ? "border-slate-100 bg-white text-slate-600"
                        : "border-emerald-200 bg-emerald-50/50 text-slate-900"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold">{n.title}</p>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => markRead(n.notificationId)}
                          className="text-[11px] font-medium text-emerald-700 hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-slate-600">{n.message}</p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Booking History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Bookings</CardTitle>
          <Link
            href="/customer/history"
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            Full History
          </Link>
        </CardHeader>
        <CardContent>
          {bookings.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No bookings yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.slice(0, 5).map((b) => (
                <Link
                  key={b.bookingId}
                  href="/customer/bookings"
                  className="-mx-2 flex flex-col justify-between gap-2 rounded-lg px-2 py-3 transition hover:bg-slate-50 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-slate-900">
                      {b.bookingNumber}
                    </p>
                    <p className="text-xs text-slate-600">
                      {b.pickupAddress} → {b.dropAddress}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {b.pickupDate} {b.pickupTime} •{" "}
                      {formatTripType(b.tripType)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCurrency(b.fareBreakdown.grossTotal)}
                    </span>
                    <BookingStatusBadge status={b.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
