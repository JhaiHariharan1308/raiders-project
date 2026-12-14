"use client";

import * as React from "react";
import { DollarSign, Clock, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { DriverEarningRecord } from "@/lib/domain/types";

interface DriverEarningSummary {
  driverId: string;
  driverName: string;
  totalEarnings: number;
  pendingAmount: number;
  settledAmount: number;
  tripCount: number;
}

export default function AdminEarningsPage() {
  const { toast } = useToast();
  const [earnings, setEarnings] = React.useState<DriverEarningRecord[]>([]);
  const [summaries, setSummaries] = React.useState<DriverEarningSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [payoutLoading, setPayoutLoading] = React.useState<string | null>(null);
  const [view, setView] = React.useState<"summary" | "detail">("summary");

  const loadEarnings = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/earnings");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load earnings");
      }
      const records: DriverEarningRecord[] = json.data?.earnings ?? [];
      setEarnings(records);

      const map = new Map<string, DriverEarningSummary>();
      for (const e of records) {
        const existing = map.get(e.driverId) ?? {
          driverId: e.driverId,
          driverName: e.driverName || e.driverId,
          totalEarnings: 0,
          pendingAmount: 0,
          settledAmount: 0,
          tripCount: 0,
        };
        existing.totalEarnings += e.netEarning;
        if (e.paymentStatus === "PENDING" || e.paymentStatus === "PROCESSING") {
          existing.pendingAmount += e.netEarning;
        }
        if (e.paymentStatus === "SETTLED") {
          existing.settledAmount += e.netEarning;
        }
        existing.tripCount += 1;
        map.set(e.driverId, existing);
      }
      setSummaries(Array.from(map.values()));
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load earnings",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const triggerPayout = async (driverId: string) => {
    setPayoutLoading(driverId);
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driverId,
          payoutMethod: "BANK_TRANSFER",
          referenceNumber: `PAY-${Date.now()}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to trigger payout");
      }
      toast({
        type: "success",
        title: "Payout Initiated",
        description: "Payout triggered for driver.",
      });
      loadEarnings();
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to trigger payout",
      });
    } finally {
      setPayoutLoading(null);
    }
  };

  React.useEffect(() => {
    loadEarnings();
  }, [loadEarnings]);

  const totalPending = summaries.reduce((s, d) => s + d.pendingAmount, 0);
  const totalSettled = summaries.reduce((s, d) => s + d.settledAmount, 0);
  const totalEarnings = summaries.reduce((s, d) => s + d.totalEarnings, 0);

  const summaryColumns: ColumnDef<DriverEarningSummary>[] = [
    {
      key: "driverName",
      header: "Driver",
      render: (row) => <span className="font-medium text-slate-900">{row.driverName}</span>,
    },
    {
      key: "tripCount",
      header: "Trips",
      render: (row) => <span className="text-slate-600">{row.tripCount}</span>,
    },
    {
      key: "totalEarnings",
      header: "Total Earned",
      render: (row) => <span className="font-semibold">{formatCurrency(row.totalEarnings)}</span>,
    },
    {
      key: "pendingAmount",
      header: "Pending",
      render: (row) => (
        <Badge tone={row.pendingAmount > 0 ? "warning" : "neutral"}>
          {formatCurrency(row.pendingAmount)}
        </Badge>
      ),
    },
    {
      key: "settledAmount",
      header: "Settled",
      render: (row) => <Badge tone="success">{formatCurrency(row.settledAmount)}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) =>
        row.pendingAmount > 0 ? (
          <Button
            size="sm"
            variant="outline"
            loading={payoutLoading === row.driverId}
            onClick={() => triggerPayout(row.driverId)}
          >
            Initiate Payout
          </Button>
        ) : (
          <span className="text-sm text-slate-400">—</span>
        ),
    },
  ];

  const detailColumns: ColumnDef<DriverEarningRecord>[] = [
    {
      key: "earningId",
      header: "ID",
      render: (row) => <span className="font-mono text-xs text-slate-500">{row.earningId}</span>,
    },
    {
      key: "driverName",
      header: "Driver",
      render: (row) => <span className="font-medium">{row.driverName}</span>,
    },
    {
      key: "bookingNumber",
      header: "Booking",
      render: (row) => <span className="font-mono text-xs">{row.bookingNumber}</span>,
    },
    {
      key: "grossFare",
      header: "Gross",
      render: (row) => formatCurrency(row.grossFare),
    },
    {
      key: "agencyCommission",
      header: "Commission",
      render: (row) => <span className="text-red-500">-{formatCurrency(row.agencyCommission)}</span>,
    },
    {
      key: "netEarning",
      header: "Net",
      render: (row) => (
        <span className="font-semibold text-emerald-600">{formatCurrency(row.netEarning)}</span>
      ),
    },
    {
      key: "paymentStatus",
      header: "Status",
      render: (row) => (
        <Badge tone={row.paymentStatus === "SETTLED" ? "success" : "warning"}>
          {row.paymentStatus}
        </Badge>
      ),
    },
    {
      key: "createdAt",
      header: "Date",
      render: (row) => (
        <span className="text-sm text-slate-500">{formatDateTime(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Driver Earnings</h1>
          <p className="text-sm text-slate-500">
            Track earnings and trigger payouts for all drivers.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={view === "summary" ? "primary" : "outline"}
            onClick={() => setView("summary")}
          >
            Summary
          </Button>
          <Button
            size="sm"
            variant={view === "detail" ? "primary" : "outline"}
            onClick={() => setView("detail")}
          >
            Detailed
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Total Earnings", value: formatCurrency(totalEarnings), icon: DollarSign, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Pending Payouts", value: formatCurrency(totalPending), icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
          { label: "Settled", value: formatCurrency(totalSettled), icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className={`${bg} rounded-xl p-3`}>
                <Icon className={`h-5 w-5 ${color}`} />
              </div>
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="text-xl font-bold text-slate-900">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {view === "summary" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Per-Driver Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={summaries}
              columns={summaryColumns}
              loading={loading}
              getRowKey={(r) => r.driverId}
              emptyTitle="No earnings found"
              searchPlaceholder="Search driver..."
              searchPredicate={(r, q) => r.driverName.toLowerCase().includes(q)}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Earning Records</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={earnings}
              columns={detailColumns}
              loading={loading}
              getRowKey={(r) => r.earningId}
              emptyTitle="No earning records found"
              searchPlaceholder="Search driver or booking..."
              searchPredicate={(r, q) =>
                r.driverName.toLowerCase().includes(q) ||
                r.bookingNumber.toLowerCase().includes(q)
              }
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
