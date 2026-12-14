"use client";

import * as React from "react";
import { Database, ShieldAlert, CheckCircle2 } from "lucide-react";

interface BackendStatus {
  mode: "demo" | "live";
  appsScriptConfigured: boolean;
  authSecretConfigured: boolean;
  emailConfigured: boolean;
  smsConfigured: boolean;
  whatsappConfigured: boolean;
  databaseName: string;
}

export function BackendStatusBanner() {
  const [status, setStatus] = React.useState<BackendStatus | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/system/status")
      .then((r) => r.json())
      .then((res) => {
        if (active && res?.ok) setStatus(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!status) return null;

  if (status.mode === "live") {
    return (
      <div className="border-b border-emerald-200 bg-emerald-50/80 px-4 py-1.5 text-xs text-emerald-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            LIVE BACKEND MODE — Connected to Google Apps Script &{" "}
            <code className="font-mono">{status.databaseName}</code>
          </span>
          <span className="text-emerald-700">
            Email: {status.emailConfigured ? "Enabled" : "Off"} • SMS/WhatsApp:{" "}
            {status.smsConfigured || status.whatsappConfigured
              ? "Active"
              : "Ready for Integration"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-1.5 text-xs text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
          DEMO MODE — Google Apps Script / Sheets not configured. Data resets on
          server restart and is NOT saved to Google Sheets.
        </span>
        <span className="inline-flex items-center gap-1 text-amber-800">
          <Database className="h-3.5 w-3.5" />
          Set <code className="font-mono">BACKEND_MODE=live</code> to connect
        </span>
      </div>
    </div>
  );
}
