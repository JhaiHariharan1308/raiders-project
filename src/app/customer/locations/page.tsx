"use client";

import * as React from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { CustomerRecord, SavedLocation } from "@/lib/domain/types";

export default function CustomerLocationsPage() {
  const { toast } = useToast();
  const [locations, setLocations] = React.useState<SavedLocation[]>([]);
  const [label, setLabel] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [landmark, setLandmark] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok && json.data.profile) {
          setLocations((json.data.profile as CustomerRecord).savedLocations || []);
        }
      });
  }, []);

  const persist = async (next: SavedLocation[]) => {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ savedLocations: next }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      setLocations(next);
      toast({ type: "success", title: "Saved locations updated" });
    } catch (e) {
      toast({
        type: "error",
        title: "Update failed",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || address.trim().length < 4) return;
    const next = [
      ...locations,
      {
        id: `LOC-${Date.now().toString(36).toUpperCase()}`,
        label: label.trim(),
        address: address.trim(),
        landmark: landmark.trim() || undefined,
      },
    ];
    persist(next);
    setLabel("");
    setAddress("");
    setLandmark("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Saved Locations
        </h1>
        <p className="text-sm text-slate-500">
          Quick-fill pickup addresses when booking an acting driver.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Add Location</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-3">
              <Input
                label="Label"
                placeholder="Home / Office / Parents House"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
              <Input
                label="Full Address"
                placeholder="Street, Apartment, City"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
              <Input
                label="Landmark (Optional)"
                placeholder="Near Gate 2"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
              />
              <Button type="submit" variant="accent" loading={saving}>
                <Plus className="h-4 w-4" />
                Save Location
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Your Saved Addresses</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {locations.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No saved locations yet.
              </p>
            ) : (
              locations.map((loc) => (
                <div
                  key={loc.id}
                  className="flex items-start justify-between rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-emerald-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {loc.label}
                      </p>
                      <p className="text-xs text-slate-600">{loc.address}</p>
                      {loc.landmark && (
                        <p className="text-[11px] text-slate-400">
                          Landmark: {loc.landmark}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      persist(locations.filter((l) => l.id !== loc.id))
                    }
                    aria-label="Remove location"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
