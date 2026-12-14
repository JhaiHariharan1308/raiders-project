"use client";

import * as React from "react";
import { Server, ShieldCheck, Database, KeyRound } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getGoogleMapsApiKey } from "@/lib/domain/google-maps";
import { brandConfig } from "@/lib/config/brand";
import type { ServerBackendStatus } from "@/lib/config/env";

export default function AdminSettingsPage() {
  const [status, setStatus] = React.useState<ServerBackendStatus | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/system/status")
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok) setStatus(json.data);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          System Settings
        </h1>
        <p className="text-sm text-slate-500">
          Runtime configuration, backend connectivity, and brand settings for {brandConfig.name}.
        </p>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Server className="h-4 w-4 text-emerald-600" />
                Backend Mode
              </CardTitle>
              <CardDescription>
                Active persistence provider configured via environment variables.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Current Mode</span>
                <Badge tone={status?.mode === "live" ? "success" : "warning"}>
                  {status?.mode === "live" ? "LIVE (Google Apps Script)" : "DEMO (In-Memory)"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Apps Script Endpoint</span>
                <Badge tone={status?.appsScriptConfigured ? "success" : "neutral"}>
                  {status?.appsScriptConfigured ? "Configured" : "Not Set"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Session Signing Secret</span>
                <Badge tone={status?.authSecretConfigured ? "success" : "warning"}>
                  {status?.authSecretConfigured ? "Configured" : "Using Dev Fallback"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Database Target</span>
                <span className="font-mono text-xs text-slate-700">
                  {status?.databaseName || "DRIVARZ_AGENCY_DATABASE"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Google Maps SDK Key</span>
                <Badge tone={getGoogleMapsApiKey() ? "success" : "neutral"}>
                  {getGoogleMapsApiKey()
                    ? "Google Maps Active"
                    : "Street Tiles + Offline Fallback"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-slate-700" />
                Agency Brand Identity
              </CardTitle>
              <CardDescription>
                Configurable in <code>src/lib/config/brand.ts</code> or via environment variables.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Company Name</span>
                <span className="font-semibold text-slate-900">{brandConfig.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Tagline</span>
                <span className="text-slate-700">{brandConfig.tagline}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Support Email</span>
                <span className="text-slate-700">{brandConfig.supportEmail}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="h-4 w-4 text-emerald-600" />
            Switching to Live Google Sheets + Apps Script Mode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-600">
          <p>
            To connect the frontend to your Google Sheets database via Google Apps Script:
          </p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Deploy the scripts in <code>gas-backend/</code> as a Google Apps Script Web App.</li>
            <li>Set Script Properties: <code>SPREADSHEET_ID</code>, <code>API_SECRET</code>, and <code>RESTRICTED_DOCS_FOLDER_ID</code>.</li>
            <li>
              Set <code>BACKEND_MODE=live</code>, <code>APPS_SCRIPT_WEB_APP_URL</code>,{" "}
              <code>APPS_SCRIPT_API_SECRET</code>, and <code>AUTH_SESSION_SECRET</code> in{" "}
              <code>.env.local</code> (or Vercel project settings).
            </li>
          </ol>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <KeyRound className="h-4 w-4 shrink-0 text-slate-500" />
            <span>
              Driver documents are never stored in public folders; live mode saves files in restricted Google Drive folders accessible only to authorized dispatchers.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
