"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DriverEarningRecord, DriverPayoutRecord } from "@/lib/domain/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export default function DriverEarningsPage() {
  const [earnings, setEarnings] = React.useState<DriverEarningRecord[]>([]);
  const [payouts, setPayouts] = React.useState<DriverPayoutRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    Promise.all([fetch("/api/earnings"), fetch("/api/payouts")])
      .then(async ([eRes, pRes]) => {
        const eJson = await eRes.json();
        const pJson = await pRes.json();
        if (eJson?.ok) setEarnings(eJson.data.earnings);
        if (pJson?.ok) setPayouts(pJson.data.payouts);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalNet = earnings.reduce((s, e) => s + e.netEarning, 0);
  const settled = earnings
    .filter((e) => e.paymentStatus === "SETTLED")
    .reduce((s, e) => s + e.netEarning, 0);
  const pending = earnings
    .filter((e) => e.paymentStatus === "PENDING")
    .reduce((s, e) => s + e.netEarning, 0);

  const columns: ColumnDef<DriverEarningRecord>[] = [
    {
      key: "bookingNumber",
      header: "Booking #",
      render: (e) => (
        <span className="font-mono text-xs font-bold">{e.bookingNumber}</span>
      ),
    },
    {
      key: "gross",
      header: "Gross Fare",
      render: (e) => <span className="text-xs">{formatCurrency(e.grossFare)}</span>,
    },
    {
      key: "commission",
      header: "Agency Commission",
      render: (e) => (
        <span className="text-xs text-slate-500">
          −{formatCurrency(e.agencyCommission)}
        </span>
      ),
    },
    {
      key: "net",
      header: "Net Earning",
      render: (e) => (
        <span className="font-semibold text-emerald-700">
          {formatCurrency(e.netEarning)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Settlement Status",
      render: (e) => (
        <Badge tone={e.paymentStatus === "SETTLED" ? "success" : "warning"}>
          {e.paymentStatus}
        </Badge>
      ),
    },
    {
      key: "date",
      header: "Settlement Date",
      render: (e) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(e.settlementDate || e.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Driver Earnings & Payouts
        </h1>
        <p className="text-sm text-slate-500">
          Transparent breakdown of gross customer fare, agency commission, and
          net chauffeur payout.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500">Total Net Earnings</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatCurrency(totalNet)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500">Pending Settlement</p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {formatCurrency(pending)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500">Settled to Bank</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {formatCurrency(settled)}
            </p>
          </CardContent>
        </Card>
      </div>

      <DataTable
        data={earnings}
        columns={columns}
        getRowKey={(e) => e.earningId}
        loading={loading}
        searchPlaceholder="Search booking #..."
        searchPredicate={(e, q) => e.bookingNumber.toLowerCase().includes(q)}
      />

      {payouts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Payout Settlements ({payouts.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {payouts.map((p) => (
              <Card key={p.payoutId}>
                <CardContent className="flex items-center justify-between p-4 text-xs">
                  <div>
                    <p className="font-mono font-bold text-slate-900">
                      {p.referenceNumber || p.payoutId}
                    </p>
                    <p className="text-slate-500">
                      {p.payoutMethod} • {formatDateTime(p.approvedAt || p.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-700">
                      {formatCurrency(p.totalAmount)}
                    </p>
                    <Badge tone="success">{p.status}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
