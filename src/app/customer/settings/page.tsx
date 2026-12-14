"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export default function CustomerSettingsPage() {
  const { toast } = useToast();
  const [emailAlerts, setEmailAlerts] = React.useState(true);
  const [otpReminder, setOtpReminder] = React.useState(true);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Customer Settings
        </h1>
        <p className="text-sm text-slate-500">
          Notification channels and security preferences.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
          <CardDescription>
            In-app and Email notifications are active when configured. SMS &
            WhatsApp Business API channels are prepared for future activation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
            <span>Email booking & driver arrival alerts</span>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="h-4 w-4"
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
            <span>Show Pickup OTP in dashboard notifications</span>
            <input
              type="checkbox"
              checked={otpReminder}
              onChange={(e) => setOtpReminder(e.target.checked)}
              className="h-4 w-4"
            />
          </label>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            SMS & WhatsApp Business API: Not configured in environment variables
            (architecture ready).
          </div>
          <Button
            variant="primary"
            onClick={() =>
              toast({ type: "success", title: "Preferences updated" })
            }
          >
            Save Preferences
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
