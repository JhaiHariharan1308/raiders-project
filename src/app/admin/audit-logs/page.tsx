"use client";

import * as React from "react";
import { ShieldAlert, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import type { AuditLogRecord } from "@/lib/domain/types";

export default function AdminAuditLogsPage() {
  const { toast } = useToast();
  const [logs, setLogs] = React.useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/audit-logs");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load audit logs");
      }
      setLogs(json.data?.logs ?? []);
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load audit logs",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns: ColumnDef<AuditLogRecord>[] = [
    {
      key: "createdAt",
      header: "Timestamp",
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (row) => <Badge tone="info">{row.action}</Badge>,
    },
    {
      key: "entityType",
      header: "Entity",
      render: (row) => (
        <div>
          <span className="font-medium text-slate-900">{row.entityType}</span>
          <p className="font-mono text-xs text-slate-500">{row.entityId}</p>
        </div>
      ),
    },
    {
      key: "actorUserId",
      header: "Actor",
      render: (row) => (
        <div>
          <Badge tone="neutral">{row.actorRole}</Badge>
          <p className="mt-0.5 font-mono text-xs text-slate-500">{row.actorUserId}</p>
        </div>
      ),
    },
    {
      key: "afterSummary",
      header: "Changes",
      render: (row) => (
        <div className="max-w-xs space-y-0.5 text-xs text-slate-600">
          {row.beforeSummary && (
            <p className="truncate text-slate-400">From: {row.beforeSummary}</p>
          )}
          {row.afterSummary && (
            <p className="truncate font-medium text-slate-700">To: {row.afterSummary}</p>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Audit Logs</h1>
          <p className="text-sm text-slate-500">
            Immutable trail of administrative, dispatch, trip, and financial actions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadLogs}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-4 w-4 text-slate-700" />
            Activity Trail ({logs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={logs}
            columns={columns}
            loading={loading}
            getRowKey={(r) => r.auditId}
            emptyTitle="No audit log entries recorded yet"
            searchPlaceholder="Search by action, entity type, entity ID, or actor..."
            searchPredicate={(r, q) =>
              r.action.toLowerCase().includes(q) ||
              r.entityType.toLowerCase().includes(q) ||
              r.entityId.toLowerCase().includes(q) ||
              r.actorUserId.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
