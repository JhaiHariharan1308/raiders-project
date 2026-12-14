"use client";

import * as React from "react";
import { MapPin, ToggleLeft, ToggleRight, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { ServiceAreaRecord } from "@/lib/domain/types";

export default function AdminServiceAreasPage() {
  const { toast } = useToast();
  const [areas, setAreas] = React.useState<ServiceAreaRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  const loadAreas = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/service-areas");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load service areas");
      }
      setAreas(json.data?.areas ?? []);
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load service areas",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const toggleArea = async (area: ServiceAreaRecord) => {
    setTogglingId(area.areaId);
    try {
      const res = await fetch("/api/service-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaId: area.areaId, active: !area.active }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to update area");
      }
      toast({
        type: "success",
        title: "Updated",
        description: `${area.city} is now ${!area.active ? "active" : "inactive"}.`,
      });
      loadAreas();
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update area",
      });
    } finally {
      setTogglingId(null);
    }
  };

  React.useEffect(() => {
    loadAreas();
  }, [loadAreas]);

  const activeCount = areas.filter((a) => a.active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Service Areas</h1>
          <p className="text-sm text-slate-500">
            Manage the cities and zones where your agency dispatches drivers.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAreas}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-xl bg-blue-50 p-3">
              <MapPin className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Cities</p>
              <p className="text-xl font-bold text-slate-900">{areas.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-xl bg-emerald-50 p-3">
              <ToggleRight className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Active</p>
              <p className="text-xl font-bold text-emerald-700">{activeCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-xl bg-slate-100 p-3">
              <ToggleLeft className="h-5 w-5 text-slate-500" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Inactive</p>
              <p className="text-xl font-bold text-slate-500">{areas.length - activeCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : areas.length === 0 ? (
        <div className="py-16 text-center text-slate-400">
          <MapPin className="mx-auto mb-3 h-10 w-10 text-slate-200" />
          <p className="text-lg font-medium">No service areas configured</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {areas.map((area) => (
            <Card
              key={area.areaId}
              className={`border-2 transition-colors ${
                area.active ? "border-emerald-100" : "border-slate-100 opacity-75"
              }`}
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${area.active ? "bg-emerald-50" : "bg-slate-100"}`}>
                      <MapPin
                        className={`h-4 w-4 ${area.active ? "text-emerald-600" : "text-slate-400"}`}
                      />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{area.city}</p>
                      <p className="text-xs text-slate-500">
                        Night surcharge: {area.nightSurchargeStartHour}:00 – {area.nightSurchargeEndHour}:00
                      </p>
                    </div>
                  </div>
                  <Badge tone={area.active ? "success" : "neutral"}>
                    {area.active ? "Active" : "Inactive"}
                  </Badge>
                </div>

                {area.zones.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {area.zones.slice(0, 5).map((zone) => (
                      <span
                        key={zone}
                        className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                      >
                        {zone}
                      </span>
                    ))}
                    {area.zones.length > 5 && (
                      <span className="text-xs text-slate-400">
                        +{area.zones.length - 5} more
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    loading={togglingId === area.areaId}
                    onClick={() => toggleArea(area)}
                  >
                    {area.active ? (
                      <>
                        <ToggleLeft className="mr-2 h-4 w-4" /> Deactivate
                      </>
                    ) : (
                      <>
                        <ToggleRight className="mr-2 h-4 w-4" /> Activate
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
