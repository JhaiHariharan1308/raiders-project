"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { BookingAssignmentRecord } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";

export default function DriverAssignmentsPage() {
  const [assignments, setAssignments] = React.useState<
    BookingAssignmentRecord[]
  >([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/assignments")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok) setAssignments(json.data.assignments);
      })
      .finally(() => setLoading(false));
  }, []);

  const columns: ColumnDef<BookingAssignmentRecord>[] = [
    {
      key: "bookingNumber",
      header: "Booking #",
      render: (a) => (
        <span className="font-mono text-xs font-bold">{a.bookingNumber}</span>
      ),
    },
    {
      key: "status",
      header: "Response",
      render: (a) => (
        <Badge
          tone={
            a.status === "ACCEPTED"
              ? "success"
              : a.status === "PENDING_RESPONSE"
                ? "warning"
                : "danger"
          }
        >
          {a.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "assignedAt",
      header: "Assigned At",
      render: (a) => (
        <span className="text-xs text-slate-600">
          {formatDateTime(a.assignedAt)}
        </span>
      ),
    },
    {
      key: "respondedAt",
      header: "Responded At",
      render: (a) => (
        <span className="text-xs text-slate-600">
          {formatDateTime(a.respondedAt)}
        </span>
      ),
    },
    {
      key: "notes",
      header: "Notes / Reason",
      render: (a) => (
        <span className="text-xs text-slate-500">
          {a.rejectionReason || a.notes || "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Assignments
        </h1>
        <p className="text-sm text-slate-500">
          Complete history of booking assignments dispatched to you.
        </p>
      </div>
      <DataTable
        data={assignments}
        columns={columns}
        getRowKey={(a) => a.assignmentId}
        loading={loading}
        searchPlaceholder="Search booking #..."
        searchPredicate={(a, q) =>
          a.bookingNumber.toLowerCase().includes(q)
        }
      />
    </div>
  );
}
