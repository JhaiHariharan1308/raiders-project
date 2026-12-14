"use client";

import * as React from "react";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { CustomerRecord } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = React.useState<CustomerRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/admin/customers")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok) setCustomers(json.data.customers);
      })
      .finally(() => setLoading(false));
  }, []);

  const columns: ColumnDef<CustomerRecord>[] = [
    {
      key: "customerId",
      header: "Customer ID",
      render: (c) => (
        <span className="font-mono text-xs font-bold">{c.customerId}</span>
      ),
    },
    {
      key: "name",
      header: "Name",
      render: (c) => <span className="text-xs font-semibold">{c.fullName}</span>,
    },
    {
      key: "contact",
      header: "Contact",
      render: (c) => (
        <div className="text-xs">
          <p>{c.mobile}</p>
          <p className="text-slate-500">{c.email}</p>
        </div>
      ),
    },
    {
      key: "city",
      header: "City",
      render: (c) => <span className="text-xs">{c.city}</span>,
    },
    {
      key: "bookings",
      header: "Total Bookings",
      render: (c) => <span className="text-xs font-semibold">{c.totalBookings}</span>,
    },
    {
      key: "createdAt",
      header: "Joined",
      render: (c) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(c.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Customers
        </h1>
        <p className="text-sm text-slate-500">
          Registered car owners using {`DRIVARZ`} chauffeur services.
        </p>
      </div>
      <DataTable
        data={customers}
        columns={columns}
        getRowKey={(c) => c.customerId}
        loading={loading}
        searchPlaceholder="Search name, email, city..."
        searchPredicate={(c, q) =>
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
        }
      />
    </div>
  );
}
