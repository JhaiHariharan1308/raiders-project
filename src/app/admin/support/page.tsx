"use client";

import * as React from "react";
import { MessageSquare, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import type { SupportTicketRecord, SupportTicketStatus } from "@/lib/domain/types";

export default function AdminSupportPage() {
  const { toast } = useToast();
  const [tickets, setTickets] = React.useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<SupportTicketRecord | null>(null);
  const [replyText, setReplyText] = React.useState("");
  const [newStatus, setNewStatus] = React.useState<SupportTicketStatus>("IN_PROGRESS");
  const [resolutionNotes, setResolutionNotes] = React.useState("");
  const [updating, setUpdating] = React.useState(false);

  const loadTickets = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/support");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load tickets");
      }
      setTickets(json.data?.tickets ?? []);
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load tickets",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const openTicket = (ticket: SupportTicketRecord) => {
    setSelected(ticket);
    setNewStatus(ticket.status);
    setResolutionNotes(ticket.resolutionNotes ?? "");
    setReplyText("");
  };

  const submitUpdate = async () => {
    if (!selected) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/support/${selected.ticketId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          message: replyText.trim() || undefined,
          resolutionNotes: resolutionNotes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to update ticket");
      }
      toast({
        type: "success",
        title: "Ticket Updated",
        description: "Support ticket updated successfully.",
      });
      setSelected(null);
      loadTickets();
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update ticket",
      });
    } finally {
      setUpdating(false);
    }
  };

  React.useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const statCounts = {
    OPEN: tickets.filter((t) => t.status === "OPEN").length,
    IN_PROGRESS: tickets.filter((t) => t.status === "IN_PROGRESS").length,
    RESOLVED: tickets.filter((t) => t.status === "RESOLVED").length,
    CLOSED: tickets.filter((t) => t.status === "CLOSED").length,
  };

  const statusTone = (s: SupportTicketStatus): "neutral" | "success" | "warning" | "danger" | "info" => {
    switch (s) {
      case "OPEN":
        return "danger";
      case "IN_PROGRESS":
      case "WAITING_FOR_CUSTOMER":
        return "warning";
      case "RESOLVED":
        return "success";
      default:
        return "neutral";
    }
  };

  const columns: ColumnDef<SupportTicketRecord>[] = [
    {
      key: "ticketNumber",
      header: "Ticket #",
      render: (row) => <span className="font-mono text-xs text-slate-600">{row.ticketNumber}</span>,
    },
    {
      key: "subject",
      header: "Subject",
      render: (row) => (
        <div>
          <p className="line-clamp-1 font-medium text-slate-900">{row.subject}</p>
          <p className="text-xs text-slate-500">
            {row.createdByName} ({row.createdByRole})
          </p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (row) => <Badge tone="neutral">{row.category.replace(/_/g, " ")}</Badge>,
    },
    {
      key: "priority",
      header: "Priority",
      render: (row) => (
        <Badge
          tone={
            row.priority === "HIGH" || row.priority === "URGENT"
              ? "danger"
              : row.priority === "MEDIUM"
                ? "warning"
                : "neutral"
          }
        >
          {row.priority}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <Badge tone={statusTone(row.status)}>{row.status.replace(/_/g, " ")}</Badge>,
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => (
        <span className="text-sm text-slate-500">{formatDateTime(row.createdAt)}</span>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => openTicket(row)}>
          <MessageSquare className="mr-1.5 h-3.5 w-3.5" /> Manage
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Support Tickets</h1>
          <p className="text-sm text-slate-500">
            Manage all customer and driver support requests.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadTickets}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: "Open", count: statCounts.OPEN, color: "text-red-600", bg: "bg-red-50" },
          { label: "In Progress", count: statCounts.IN_PROGRESS, color: "text-amber-600", bg: "bg-amber-50" },
          { label: "Resolved", count: statCounts.RESOLVED, color: "text-emerald-600", bg: "bg-emerald-50" },
          { label: "Closed", count: statCounts.CLOSED, color: "text-slate-500", bg: "bg-slate-100" },
        ].map(({ label, count, color, bg }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className={`${bg} rounded-xl p-3`}>
                <MessageSquare className={`h-5 w-5 ${color}`} />
              </div>
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="text-2xl font-bold text-slate-900">{count}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Tickets</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={tickets}
            columns={columns}
            loading={loading}
            getRowKey={(r) => r.ticketId}
            emptyTitle="No support tickets found"
            searchPlaceholder="Search tickets..."
            searchPredicate={(r, q) =>
              r.subject.toLowerCase().includes(q) ||
              r.ticketNumber.toLowerCase().includes(q) ||
              r.createdByName.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>

      {selected && (
        <Dialog
          open={!!selected}
          onClose={() => setSelected(null)}
          title={`Ticket ${selected.ticketNumber}: ${selected.subject}`}
          maxWidthClass="max-w-2xl"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-slate-500">Category:</span>{" "}
                <Badge tone="neutral">{selected.category}</Badge>
              </div>
              <div>
                <span className="text-slate-500">Priority:</span>{" "}
                <Badge
                  tone={selected.priority === "HIGH" || selected.priority === "URGENT" ? "danger" : "neutral"}
                >
                  {selected.priority}
                </Badge>
              </div>
              <div>
                <span className="text-slate-500">Status:</span>{" "}
                <Badge tone={statusTone(selected.status)}>{selected.status}</Badge>
              </div>
              <div>
                <span className="text-slate-500">Created:</span>{" "}
                <span className="text-slate-700">{formatDateTime(selected.createdAt)}</span>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <p className="mb-1 text-xs font-semibold uppercase text-slate-500">Description</p>
              <p className="text-sm text-slate-700">{selected.description}</p>
            </div>

            {selected.messages.length > 0 && (
              <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border border-slate-100 p-3">
                {selected.messages.map((m) => (
                  <div key={m.messageId} className="rounded bg-slate-50 p-2.5 text-sm">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {m.senderName} ({m.senderRole})
                      </span>
                      <span>{formatDateTime(m.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{m.body}</p>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Update Status</label>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as SupportTicketStatus)}
              >
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="WAITING_FOR_CUSTOMER">Waiting for Customer</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Reply Message
              </label>
              <textarea
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                rows={3}
                placeholder="Type your response..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Resolution Notes (Internal)
              </label>
              <textarea
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                rows={2}
                placeholder="Internal resolution summary..."
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button className="flex-1" loading={updating} onClick={submitUpdate}>
                Update Ticket
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
