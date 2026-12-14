"use client";

import * as React from "react";
import { Save, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import type { PricingRuleRecord } from "@/lib/domain/types";

export default function AdminPricingPage() {
  const { toast } = useToast();
  const [rules, setRules] = React.useState<PricingRuleRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [savingId, setSavingId] = React.useState<string | null>(null);

  const loadRules = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pricing/rules");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load pricing rules");
      }
      setRules(json.data?.rules ?? []);
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load pricing rules",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const saveRule = async (rule: PricingRuleRecord) => {
    setSavingId(rule.ruleId);
    try {
      const res = await fetch("/api/pricing/rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rule),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to update pricing rule");
      }
      toast({
        type: "success",
        title: "Rule Saved",
        description: `${rule.name} updated successfully.`,
      });
      loadRules();
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to save pricing rule",
      });
    } finally {
      setSavingId(null);
    }
  };

  const updateField = (ruleId: string, field: keyof PricingRuleRecord, value: number | boolean) => {
    setRules((prev) =>
      prev.map((r) => (r.ruleId === ruleId ? { ...r, [field]: value } : r))
    );
  };

  React.useEffect(() => {
    loadRules();
  }, [loadRules]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Pricing Rules</h1>
          <p className="text-sm text-slate-500">
            Configure backend fare rates for trip types and vehicle categories.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadRules}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : rules.length === 0 ? (
        <div className="py-16 text-center text-slate-400">
          <p className="text-lg font-medium">No pricing rules configured</p>
        </div>
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => (
            <Card
              key={rule.ruleId}
              className={`border-2 ${rule.active ? "border-emerald-200" : "border-slate-200 opacity-75"}`}
            >
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base">{rule.name}</CardTitle>
                    <Badge tone={rule.active ? "success" : "neutral"}>
                      {rule.active ? "Active" : "Inactive"}
                    </Badge>
                    <Badge tone="neutral">{rule.tripType}</Badge>
                    <Badge tone="neutral">{rule.vehicleCategory}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateField(rule.ruleId, "active", !rule.active)}
                    >
                      {rule.active ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="sm"
                      loading={savingId === rule.ruleId}
                      onClick={() => saveRule(rule)}
                    >
                      <Save className="mr-1.5 h-3.5 w-3.5" /> Save Rule
                    </Button>
                  </div>
                </div>
                <CardDescription>
                  Base: {formatCurrency(rule.baseFare)} · Included: {rule.includedHours}h /{" "}
                  {rule.includedKm}km · Commission: {rule.commissionPercent}%
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {[
                    { label: "Base Fare (₹)", key: "baseFare" as const },
                    { label: "Per Hour (₹)", key: "perHourRate" as const },
                    { label: "Per Km (₹)", key: "perKmRate" as const },
                    { label: "Night Charge (₹)", key: "nightChargeFlat" as const },
                    { label: "Tax (%)", key: "taxPercent" as const },
                    { label: "Convenience Fee (₹)", key: "convenienceFee" as const },
                    { label: "Commission (%)", key: "commissionPercent" as const },
                    { label: "Extra Stop (₹)", key: "extraStopCharge" as const },
                  ].map(({ label, key }) => (
                    <div key={key}>
                      <label className="mb-1 block text-xs text-slate-500">{label}</label>
                      <input
                        type="number"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        value={rule[key]}
                        onChange={(e) => updateField(rule.ruleId, key, Number(e.target.value))}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
