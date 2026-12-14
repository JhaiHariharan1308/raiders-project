"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { PaymentStatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { PaymentRecord } from "@/lib/domain/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export default function CustomerPaymentsPage() {
  const { toast } = useToast();
  const [payments, setPayments] = React.useState<PaymentRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [payingId, setPayingId] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    setLoading(true);
    fetch("/api/payments")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok) setPayments(json.data.payments);
      })
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const settle = async (p: PaymentRecord) => {
    setPayingId(p.paymentId);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: p.bookingId,
          method: "UPI",
          status: "PAID",
          amount: p.amount,
          transactionRef: `UPI-${Date.now().toString().slice(-6)}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      toast({ type: "success", title: "Payment completed" });
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Failed to pay",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setPayingId(null);
    }
  };

  const columns: ColumnDef<PaymentRecord>[] = [
    {
      key: "bookingNumber",
      header: "Booking #",
      render: (p) => (
        <span className="font-mono text-xs font-bold">{p.bookingNumber}</span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      render: (p) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(p.amount)}
        </span>
      ),
    },
    {
      key: "method",
      header: "Method",
      render: (p) => <span className="text-xs">{p.method}</span>,
    },
    {
      key: "ref",
      header: "Reference",
      render: (p) => (
        <span className="font-mono text-xs text-slate-500">
          {p.transactionRef || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => <PaymentStatusBadge status={p.status} />,
    },
    {
      key: "paidAt",
      header: "Date",
      render: (p) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(p.paidAt || p.createdAt)}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (p) =>
        p.status !== "PAID" ? (
          <Button
            size="sm"
            variant="accent"
            loading={payingId === p.paymentId}
            onClick={() => settle(p)}
          >
            Pay via UPI
          </Button>
        ) : (
          <span className="text-xs text-emerald-700 font-medium">Settled</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Payments & Invoices
        </h1>
        <p className="text-sm text-slate-500">
          Review trip charges and settle pending invoices.
        </p>
      </div>
      <DataTable
        data={payments}
        columns={columns}
        getRowKey={(p) => p.paymentId}
        loading={loading}
        searchPlaceholder="Search booking # or reference..."
        searchPredicate={(p, q) =>
          p.bookingNumber.toLowerCase().includes(q) ||
          (p.transactionRef || "").toLowerCase().includes(q)
        }
      />
    </div>
  );
}
