"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DriverAvailabilityBadge, DriverRegStatusBadge } from "@/components/ui/status-badge";
import { DriverRecord } from "@/lib/domain/types";
import { useToast } from "@/components/ui/toast";
import { Power, CheckCircle2 } from "lucide-react";

export default function DriverAvailabilityPage() {
  const { toast } = useToast();
  const [driver, setDriver] = React.useState<DriverRecord | null>(null);
  const [updating, setUpdating] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok && json.data.profile) setDriver(json.data.profile);
      });
  }, []);

  const setStatus = async (availability: "AVAILABLE" | "OFFLINE") => {
    if (!driver) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/drivers/${driver.driverId}/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      setDriver(json.data.driver);
      toast({ type: "success", title: `Availability set to ${availability}` });
    } catch (e) {
      toast({
        type: "error",
        title: "Cannot change availability",
        description: e instanceof Error ? e.message : "Not eligible",
      });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Availability Controls
        </h1>
        <p className="text-sm text-slate-500">
          Toggle whether dispatchers can assign new customer-car bookings to
          you.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Live Dispatch Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {driver && (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <DriverRegStatusBadge status={driver.registrationStatus} />
                <DriverAvailabilityBadge status={driver.availabilityStatus} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant={
                    driver.availabilityStatus === "AVAILABLE"
                      ? "accent"
                      : "outline"
                  }
                  size="lg"
                  loading={updating}
                  onClick={() => setStatus("AVAILABLE")}
                >
                  <Power className="h-4 w-4" />
                  Online (Available)
                </Button>
                <Button
                  variant={
                    driver.availabilityStatus === "OFFLINE"
                      ? "primary"
                      : "outline"
                  }
                  size="lg"
                  loading={updating}
                  onClick={() => setStatus("OFFLINE")}
                >
                  Offline
                </Button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                <p className="font-semibold text-slate-800">
                  Dispatch Eligibility Checklist
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      driver.registrationStatus === "APPROVED"
                        ? "text-emerald-600"
                        : "text-slate-300"
                    }`}
                  />
                  Admin Approval ({driver.registrationStatus})
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      driver.documentsValid
                        ? "text-emerald-600"
                        : "text-slate-300"
                    }`}
                  />
                  KYC & Licence Documents Verified
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
