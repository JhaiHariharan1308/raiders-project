"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TicketStatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { SupportCategory, SupportTicketRecord } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";

export function SupportPortalView({ title }: { title: string }) {
  const { toast } = useToast();
  const [tickets, setTickets] = React.useState<SupportTicketRecord[]>([]);
  const [selected, setSelected] = React.useState<SupportTicketRecord | null>(
    null
  );
  const [subject, setSubject] = React.useState("");
  const [category, setCategory] =
    React.useState<SupportCategory>("BOOKING_ISSUE");
  const [priority, setPriority] = React.useState<
    "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  >("MEDIUM");
  const [bookingId, setBookingId] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [reply, setReply] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/support");
    const json = await res.json();
    if (json?.ok) {
      setTickets(json.data.tickets);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          category,
          priority,
          bookingId: bookingId || undefined,
          description,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      toast({
        type: "success",
        title: `Ticket ${json.data.ticket.ticketNumber} created`,
      });
      setSubject("");
      setDescription("");
      setBookingId("");
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Could not submit ticket",
        description: e instanceof Error ? e.message : "Check fields",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    const res = await fetch(`/api/support/${selected.ticketId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: reply.trim() }),
    });
    const json = await res.json();
    if (json?.ok) {
      setSelected(json.data.ticket);
      setReply("");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="text-sm text-slate-500">
          Raise and track support or safety tickets with our operations team.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Create Support Ticket</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <Select
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
              >
                <option value="BOOKING_ISSUE">Booking Issue</option>
                <option value="DRIVER_ISSUE">Driver Issue</option>
                <option value="PAYMENT_ISSUE">Payment Issue</option>
                <option value="SAFETY_ISSUE">Safety Issue</option>
                <option value="TECHNICAL_ISSUE">Technical Issue</option>
                <option value="OTHER">Other</option>
              </Select>
              <Select
                label="Priority"
                value={priority}
                onChange={(e) =>
                  setPriority(
                    e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT"
                  )
                }
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </Select>
              <Input
                label="Related Booking ID (Optional)"
                placeholder="BKG-..."
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
              />
              <Input
                label="Subject"
                placeholder="Brief summary"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
              <Textarea
                label="Description"
                placeholder="Describe the issue clearly..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
              <Button type="submit" variant="accent" loading={submitting}>
                Submit Ticket
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Your Tickets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {tickets.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No support tickets raised yet.
              </p>
            ) : (
              tickets.map((t) => (
                <div
                  key={t.ticketId}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {t.ticketNumber}
                      </span>
                      <p className="text-sm font-semibold text-slate-900">
                        {t.subject}
                      </p>
                    </div>
                    <TicketStatusBadge status={t.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{t.description}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {t.category.replace("_", " ")} •{" "}
                      {formatDateTime(t.updatedAt)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelected(t)}
                    >
                      View Thread ({t.messages.length})
                    </Button>
                  </div>
                </div>
              ))
            )}

            {selected && (
              <div className="mt-4 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">
                    Thread: {selected.ticketNumber} — {selected.subject}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-48 space-y-2 overflow-y-auto">
                  {selected.messages.map((m) => (
                    <div
                      key={m.messageId}
                      className="rounded-lg border border-slate-100 bg-white p-2.5 text-xs"
                    >
                      <p className="font-semibold text-slate-800">
                        {m.senderName} ({m.senderRole})
                      </p>
                      <p className="mt-0.5 text-slate-600">{m.body}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleReply} className="flex gap-2">
                  <Input
                    placeholder="Write a reply..."
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                  />
                  <Button type="submit" size="sm" variant="primary">
                    Send
                  </Button>
                </form>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
