"use client";

import * as React from "react";
import { Plus, CheckCircle, Clock, Banknote } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { DriverPayoutRecord } from "@/lib/domain/types";

interface PayoutFormState {
  driverId: string;
  payoutMethod: string;
  referenceNumber: string;
}

export default function AdminPayoutsPage() {
  const { toast } = useToast();
  const [payouts, setPayouts] = React.useState<DriverPayoutRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showForm, setShowForm] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [form, setForm] = React.useState<PayoutFormState>({
    driverId: "",
    payoutMethod: "BANK_TRANSFER",
    referenceNumber: "",
  });

  const loadPayouts = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payouts");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load payouts");
      }
      setPayouts(json.data?.payouts ?? []);
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load payouts",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const submitPayout = async () => {
    if (!form.driverId || !form.referenceNumber) {
      toast({
        type: "info",
        title: "Missing fields",
        description: "Driver ID and reference number are required.",
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to create payout");
      }
      toast({
        type: "success",
        title: "Payout Created",
        description: "Payout record created successfully.",
      });
      setShowForm(false);
      setForm({ driverId: "", payoutMethod: "BANK_TRANSFER", referenceNumber: "" });
      loadPayouts();
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to create payout",
      });
    } finally {
      setSubmitting(false);
    }
  };

  React.useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  const totalPaid = payouts
    .filter((p) => p.status === "PAID" || p.status === "APPROVED")
    .reduce((s, p) => s + p.totalAmount, 0);
  const totalRequested = payouts
    .filter((p) => p.status === "REQUESTED")
    .reduce((s, p) => s + p.totalAmount, 0);

  const columns: ColumnDef<DriverPayoutRecord>[] = [
    {
      key: "payoutId",
      header: "Payout ID",
      render: (row) => <span className="font-mono text-xs text-slate-500">{row.payoutId}</span>,
    },
    {
      key: "driverName",
      header: "Driver",
      render: (row) => <span className="font-medium text-slate-900">{row.driverName}</span>,
    },
    {
      key: "totalAmount",
      header: "Amount",
      render: (row) => <span className="font-semibold">{formatCurrency(row.totalAmount)}</span>,
    },
    {
      key: "payoutMethod",
      header: "Method",
      render: (row) => <Badge tone="neutral">{row.payoutMethod.replace(/_/g, " ")}</Badge>,
    },
    {
      key: "referenceNumber",
      header: "Reference",
      render: (row) => <span className="font-mono text-xs">{row.referenceNumber || "—"}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge
          tone={
            row.status === "PAID" || row.status === "APPROVED"
              ? "success"
              : row.status === "REJECTED"
                ? "danger"
                : "warning"
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: "approvedAt",
      header: "Approved At",
      render: (row) => (
        <span className="text-sm text-slate-500">
          {row.approvedAt ? formatDateTime(row.approvedAt) : "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => (
        <span className="text-sm text-slate-500">{formatDateTime(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payouts</h1>
          <p className="text-sm text-slate-500">Manage driver payout records and approvals.</p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="mr-2 h-4 w-4" /> New Payout
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Total Payouts", value: payouts.length.toString(), icon: Banknote, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Approved / Paid", value: formatCurrency(totalPaid), icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
          { label: "Requested", value: formatCurrency(totalRequested), icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payout History</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={payouts}
            columns={columns}
            loading={loading}
            getRowKey={(r) => r.payoutId}
            emptyTitle="No payouts found"
            searchPlaceholder="Search driver or reference..."
            searchPredicate={(r, q) =>
              r.driverName.toLowerCase().includes(q) ||
              (r.referenceNumber || "").toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>

      <Dialog open={showForm} onClose={() => setShowForm(false)} title="Create New Payout" maxWidthClass="max-w-md">
        <div className="space-y-4">
          <Input
            label="Driver ID *"
            value={form.driverId}
            onChange={(e) => setForm((f) => ({ ...f, driverId: e.target.value }))}
            placeholder="drv-001"
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Payout Method *
            </label>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={form.payoutMethod}
              onChange={(e) => setForm((f) => ({ ...f, payoutMethod: e.target.value }))}
            >
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="CHEQUE">Cheque</option>
            </select>
          </div>
          <Input
            label="Reference Number *"
            value={form.referenceNumber}
            onChange={(e) => setForm((f) => ({ ...f, referenceNumber: e.target.value }))}
            placeholder="UTR / Transaction ID"
          />
          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button className="flex-1" loading={submitting} onClick={submitPayout}>
              Create Payout
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
