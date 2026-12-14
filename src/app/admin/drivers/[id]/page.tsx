"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DriverAvailabilityBadge,
  DriverRegStatusBadge,
} from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import {
  BookingAssignmentRecord,
  DriverDocumentRecord,
  DriverEarningRecord,
  DriverRecord,
  TripRecord,
} from "@/lib/domain/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { ArrowLeft, Check, FileLock2, X } from "lucide-react";

export default function AdminDriverDetailPage() {
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const [detail, setDetail] = React.useState<{
    driver: DriverRecord;
    documents: DriverDocumentRecord[];
    assignments: BookingAssignmentRecord[];
    trips: TripRecord[];
    earnings: DriverEarningRecord[];
  } | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/drivers/${params.id}`);
      const json = await res.json();
      if (json?.ok) setDetail(json.data);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  React.useEffect(() => {
    load();
  }, [load]);

  const reviewDoc = async (
    docId: string,
    verificationStatus: "VERIFIED" | "REJECTED"
  ) => {
    const res = await fetch(`/api/drivers/documents/${docId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verificationStatus,
        rejectionReason:
          verificationStatus === "REJECTED" ? "Document unclear" : undefined,
      }),
    });
    const json = await res.json();
    if (json?.ok) {
      toast({ type: "success", title: `Document ${verificationStatus}` });
      load();
    }
  };

  const approveDriver = async () => {
    if (!detail) return;
    const res = await fetch(`/api/drivers/${detail.driver.driverId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "APPROVED", notes: "Verified via profile" }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Driver Approved" });
      load();
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-200/70" />;
  }
  if (!detail) {
    return <p className="text-sm text-red-600">Driver not found.</p>;
  }

  const { driver, documents, trips, earnings } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/drivers">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {driver.fullName}
            </h1>
            <p className="font-mono text-xs text-slate-500">
              {driver.driverId} • {driver.mobile} • {driver.email}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DriverRegStatusBadge status={driver.registrationStatus} />
          <DriverAvailabilityBadge status={driver.availabilityStatus} />
          {driver.registrationStatus !== "APPROVED" && (
            <Button variant="accent" size="sm" onClick={approveDriver}>
              Approve Driver
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal, Licence & Skill Information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-xs sm:grid-cols-2">
            <p>
              <strong>DOB:</strong> {driver.dateOfBirth}
            </p>
            <p>
              <strong>City:</strong> {driver.city}
            </p>
            <p className="sm:col-span-2">
              <strong>Address:</strong> {driver.address}
            </p>
            <p>
              <strong>Licence #:</strong> {driver.licenceNumber}
            </p>
            <p>
              <strong>Expiry:</strong> {driver.licenceExpiryDate}
            </p>
            <p>
              <strong>Experience:</strong> {driver.experienceYears} years
            </p>
            <p>
              <strong>Rating / Trips:</strong> {driver.rating}★ ({driver.totalTrips})
            </p>
            <p className="sm:col-span-2">
              <strong>Emergency Contact:</strong> {driver.emergencyContactName}{" "}
              ({driver.emergencyContactPhone})
            </p>
            <p className="sm:col-span-2">
              <strong>Skills:</strong> {driver.vehicleCategories.join(", ")} •{" "}
              {[
                driver.manualTransmission && "Manual",
                driver.automaticTransmission && "Automatic",
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="sm:col-span-2">
              <strong>Languages:</strong> {driver.languages.join(", ")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Restricted KYC Documents ({documents.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {documents.map((doc) => (
              <div
                key={doc.documentId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3"
              >
                <div>
                  <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <FileLock2 className="h-3.5 w-3.5 text-emerald-600" />
                    {doc.documentType.replace(/_/g, " ")} — {doc.fileName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Drive Ref: {doc.driveFileId}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge
                    tone={
                      doc.verificationStatus === "VERIFIED"
                        ? "success"
                        : doc.verificationStatus === "REJECTED"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {doc.verificationStatus}
                  </Badge>
                  {doc.verificationStatus !== "VERIFIED" && (
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => reviewDoc(doc.documentId, "VERIFIED")}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {doc.verificationStatus !== "REJECTED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => reviewDoc(doc.documentId, "REJECTED")}
                    >
                      <X className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Trip History ({trips.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {trips.length === 0 ? (
              <p className="text-slate-500">No trips recorded.</p>
            ) : (
              trips.map((t) => (
                <div
                  key={t.tripId}
                  className="flex justify-between border-b border-slate-100 pb-2"
                >
                  <span>
                    <strong className="font-mono">{t.bookingNumber}</strong> •{" "}
                    {t.startLocation} → {t.endLocation}
                  </span>
                  <Badge tone="success">{t.status}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Earnings Ledger ({earnings.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {earnings.length === 0 ? (
              <p className="text-slate-500">No earnings recorded yet.</p>
            ) : (
              earnings.map((e) => (
                <div
                  key={e.earningId}
                  className="flex justify-between border-b border-slate-100 pb-2"
                >
                  <span>
                    <strong className="font-mono">{e.bookingNumber}</strong> •{" "}
                    {formatDateTime(e.createdAt)}
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {formatCurrency(e.netEarning)} ({e.paymentStatus})
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
