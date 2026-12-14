"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { PaymentStatusBadge } from "@/components/ui/status-badge";
import { PaymentRecord } from "@/lib/domain/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export default function AdminPaymentsPage() {
  const { toast } = useToast();
  const [payments, setPayments] = React.useState<PaymentRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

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

  const markPaid = async (p: PaymentRecord) => {
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId: p.bookingId,
        method: p.method || "UPI",
        status: "PAID",
        amount: p.amount,
        transactionRef: p.transactionRef || `ADM-${Date.now().toString().slice(-6)}`,
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: `Marked ${p.bookingNumber} PAID` });
      load();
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
      key: "customer",
      header: "Customer",
      render: (p) => <span className="text-xs">{p.customerName}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      render: (p) => (
        <span className="font-semibold">{formatCurrency(p.amount)}</span>
      ),
    },
    {
      key: "method",
      header: "Method",
      render: (p) => <span className="text-xs">{p.method}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (p) => <PaymentStatusBadge status={p.status} />,
    },
    {
      key: "updated",
      header: "Updated",
      render: (p) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(p.paidAt || p.updatedAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (p) =>
        p.status !== "PAID" ? (
          <Button size="sm" variant="accent" onClick={() => markPaid(p)}>
            Mark Paid
          </Button>
        ) : (
          <span className="text-xs text-emerald-700 font-medium">Verified</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Payments Management
        </h1>
        <p className="text-sm text-slate-500">
          Verify customer payments across Cash, UPI, and Online channels.
        </p>
      </div>
      <DataTable
        data={payments}
        columns={columns}
        getRowKey={(p) => p.paymentId}
        loading={loading}
        searchPlaceholder="Search booking # or customer..."
        searchPredicate={(p, q) =>
          p.bookingNumber.toLowerCase().includes(q) ||
          p.customerName.toLowerCase().includes(q)
        }
      />
    </div>
  );
}
