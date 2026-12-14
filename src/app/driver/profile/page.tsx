"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DriverRecord } from "@/lib/domain/types";
import { useToast } from "@/components/ui/toast";

export default function DriverProfilePage() {
  const { toast } = useToast();
  const [driver, setDriver] = React.useState<DriverRecord | null>(null);
  const [address, setAddress] = React.useState("");
  const [city, setCity] = React.useState("");
  const [emergencyContactName, setEmergencyContactName] = React.useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok && json.data.profile) {
          const d = json.data.profile as DriverRecord;
          setDriver(d);
          setAddress(d.address);
          setCity(d.city);
          setEmergencyContactName(d.emergencyContactName);
          setEmergencyContactPhone(d.emergencyContactPhone);
        }
      });
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address,
          city,
          emergencyContactName,
          emergencyContactPhone,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      setDriver(json.data.profile);
      toast({ type: "success", title: "Driver profile updated" });
    } catch (e) {
      toast({
        type: "error",
        title: "Save failed",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Driver Profile & Skills
        </h1>
        <p className="text-sm text-slate-500">
          Verified licence details and certified vehicle capabilities.
        </p>
      </div>

      {driver && (
        <Card>
          <CardHeader>
            <CardTitle>{driver.fullName}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <p>
                <strong>Driver ID:</strong> {driver.driverId}
              </p>
              <p>
                <strong>Licence:</strong> {driver.licenceNumber} (Exp:{" "}
                {driver.licenceExpiryDate})
              </p>
              <p>
                <strong>Transmissions:</strong>{" "}
                {[
                  driver.manualTransmission && "Manual",
                  driver.automaticTransmission && "Automatic",
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p>
                <strong>Languages:</strong> {driver.languages.join(", ")}
              </p>
              <div className="sm:col-span-2 flex flex-wrap gap-1.5 pt-1">
                {driver.vehicleCategories.map((cat) => (
                  <Badge key={cat} tone="info">
                    {cat}
                  </Badge>
                ))}
              </div>
            </div>

            <form onSubmit={save} className="space-y-4">
              <Input
                label="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Textarea
                label="Residential Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Emergency Contact Name"
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                />
                <Input
                  label="Emergency Contact Phone"
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                />
              </div>
              <Button type="submit" variant="accent" loading={saving}>
                Update Contact Details
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
