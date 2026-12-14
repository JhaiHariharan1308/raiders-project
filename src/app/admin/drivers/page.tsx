"use client";

import * as React from "react";
import Link from "next/link";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/dialog";
import {
  DriverAvailabilityBadge,
  DriverRegStatusBadge,
} from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { DriverRecord, DriverRegistrationStatus } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";
import { Check, Eye, ShieldBan, Star, UserCheck, X } from "lucide-react";

export default function AdminDriversPage() {
  const { toast } = useToast();
  const [drivers, setDrivers] = React.useState<DriverRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [actionTarget, setActionTarget] = React.useState<{
    driver: DriverRecord;
    nextStatus: DriverRegistrationStatus;
  } | null>(null);
  const [acting, setActing] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/drivers");
      const json = await res.json();
      if (json?.ok) setDrivers(json.data.drivers);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const executeStatusChange = async () => {
    if (!actionTarget) return;
    setActing(true);
    try {
      const res = await fetch(
        `/api/drivers/${actionTarget.driver.driverId}/status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: actionTarget.nextStatus,
            notes: `Updated to ${actionTarget.nextStatus} via Admin Driver Management`,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message);
      toast({
        type: "success",
        title: `${actionTarget.driver.fullName} → ${actionTarget.nextStatus}`,
      });
      setActionTarget(null);
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Action failed",
        description: e instanceof Error ? e.message : "Error",
      });
    } finally {
      setActing(false);
    }
  };

  const filtered =
    statusFilter === "ALL"
      ? drivers
      : drivers.filter((d) => d.registrationStatus === statusFilter);

  const columns: ColumnDef<DriverRecord>[] = [
    {
      key: "driverId",
      header: "Driver ID",
      sortable: true,
      sortValue: (d) => d.driverId,
      render: (d) => (
        <span className="font-mono text-xs font-bold text-slate-900">
          {d.driverId}
        </span>
      ),
    },
    {
      key: "name",
      header: "Name",
      sortable: true,
      sortValue: (d) => d.fullName,
      render: (d) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{d.fullName}</p>
          <p className="text-slate-500">{d.city}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      render: (d) => <span className="text-xs">{d.mobile}</span>,
    },
    {
      key: "verification",
      header: "Verification",
      render: (d) => <DriverRegStatusBadge status={d.registrationStatus} />,
    },
    {
      key: "availability",
      header: "Availability",
      render: (d) => <DriverAvailabilityBadge status={d.availabilityStatus} />,
    },
    {
      key: "rating",
      header: "Rating",
      sortable: true,
      sortValue: (d) => d.rating,
      render: (d) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
          {d.rating || "New"}
        </span>
      ),
    },
    {
      key: "trips",
      header: "Total Trips",
      sortable: true,
      sortValue: (d) => d.totalTrips,
      render: (d) => <span className="text-xs font-medium">{d.totalTrips}</span>,
    },
    {
      key: "joined",
      header: "Joined Date",
      render: (d) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(d.joinedAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (d) => (
        <div className="flex flex-nowrap items-center gap-1.5">
          <Link
            href={`/admin/drivers/${d.driverId}`}
            className={buttonVariants({ size: "sm", variant: "outline" })}
          >
            <Eye className="h-3.5 w-3.5" />
            Profile
          </Link>
          {d.registrationStatus !== "APPROVED" && (
            <Button
              size="sm"
              variant="accent"
              onClick={() =>
                setActionTarget({ driver: d, nextStatus: "APPROVED" })
              }
            >
              <Check className="h-3.5 w-3.5" />
              Approve
            </Button>
          )}
          {d.registrationStatus === "UNDER_REVIEW" && (
            <Button
              size="sm"
              variant="danger"
              onClick={() =>
                setActionTarget({ driver: d, nextStatus: "REJECTED" })
              }
            >
              <X className="h-3.5 w-3.5" />
              Reject
            </Button>
          )}
          {d.registrationStatus === "APPROVED" && (
            <Button
              size="sm"
              variant="warning"
              onClick={() =>
                setActionTarget({ driver: d, nextStatus: "SUSPENDED" })
              }
            >
              <ShieldBan className="h-3.5 w-3.5" />
              Suspend
            </Button>
          )}
          {d.registrationStatus === "SUSPENDED" && (
            <Button
              size="sm"
              variant="accent"
              onClick={() =>
                setActionTarget({ driver: d, nextStatus: "APPROVED" })
              }
            >
              <UserCheck className="h-3.5 w-3.5" />
              Reactivate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Driver Management & Verification
        </h1>
        <p className="text-sm text-slate-500">
          Approve driver applications, inspect restricted documents, or suspend
          accounts.
        </p>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(d) => d.driverId}
        loading={loading}
        searchPlaceholder="Search driver name, ID, phone..."
        searchPredicate={(d, q) =>
          d.fullName.toLowerCase().includes(q) ||
          d.driverId.toLowerCase().includes(q) ||
          d.mobile.toLowerCase().includes(q)
        }
        filterSlot={
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 text-xs"
          >
            <option value="ALL">All Verification Statuses</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </Select>
        }
      />

      <ConfirmDialog
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        onConfirm={executeStatusChange}
        loading={acting}
        variant={
          actionTarget?.nextStatus === "APPROVED"
            ? "primary"
            : actionTarget?.nextStatus === "SUSPENDED"
              ? "warning"
              : "danger"
        }
        title={`${actionTarget?.nextStatus || ""} Driver`}
        description={`Confirm changing ${actionTarget?.driver.fullName}'s registration status to ${actionTarget?.nextStatus}. This action is recorded in Audit Logs.`}
        confirmLabel={`Confirm ${actionTarget?.nextStatus || ""}`}
      />
    </div>
  );
}
