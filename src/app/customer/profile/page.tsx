"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { CustomerRecord, TransmissionType, VehicleCategory } from "@/lib/domain/types";

export default function CustomerProfilePage() {
  const { toast } = useToast();
  const [fullName, setFullName] = React.useState("");
  const [mobile, setMobile] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [city, setCity] = React.useState("Namakkal");
  const [defaultVehicleCategory, setDefaultVehicleCategory] =
    React.useState<VehicleCategory>("SEDAN");
  const [defaultTransmission, setDefaultTransmission] =
    React.useState<TransmissionType>("AUTOMATIC");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok && json.data.profile) {
          const p = json.data.profile as CustomerRecord;
          setFullName(p.fullName);
          setMobile(p.mobile);
          setEmail(p.email);
          setCity(p.city);
          if (p.defaultVehicleCategory)
            setDefaultVehicleCategory(p.defaultVehicleCategory);
          if (p.defaultTransmission)
            setDefaultTransmission(p.defaultTransmission);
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
          fullName,
          mobile,
          city,
          defaultVehicleCategory,
          defaultTransmission,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      toast({ type: "success", title: "Customer profile saved" });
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
          Customer Profile
        </h1>
        <p className="text-sm text-slate-500">
          Update your contact details and default car preferences.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal & Default Vehicle Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-4">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Mobile Number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
              />
              <Input label="Email" value={email} disabled />
            </div>
            <Input
              label="Primary City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Default Car Category"
                value={defaultVehicleCategory}
                onChange={(e) =>
                  setDefaultVehicleCategory(e.target.value as VehicleCategory)
                }
              >
                <option value="HATCHBACK">Hatchback</option>
                <option value="SEDAN">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="MPV">MPV</option>
                <option value="LUXURY">Luxury</option>
              </Select>
              <Select
                label="Default Transmission"
                value={defaultTransmission}
                onChange={(e) =>
                  setDefaultTransmission(e.target.value as TransmissionType)
                }
              >
                <option value="AUTOMATIC">Automatic</option>
                <option value="MANUAL">Manual</option>
              </Select>
            </div>
            <Button type="submit" variant="accent" loading={saving}>
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
