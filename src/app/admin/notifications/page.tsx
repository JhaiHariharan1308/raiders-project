"use client";

import * as React from "react";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import type { NotificationRecord } from "@/lib/domain/types";

export default function AdminNotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = React.useState<NotificationRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [markingId, setMarkingId] = React.useState<string | null>(null);

  const loadNotifications = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load notifications");
      }
      setNotifications(json.data?.notifications ?? []);
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load notifications",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = async (notificationId: string) => {
    setMarkingId(notificationId);
    try {
      const res = await fetch(`/api/notifications/${notificationId}/read`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to mark notification read");
      }
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === notificationId ? { ...n, read: true } : n))
      );
      toast({ type: "success", title: "Marked as read" });
    } catch (err) {
      toast({
        type: "error",
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update notification",
      });
    } finally {
      setMarkingId(null);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Notifications
          </h1>
          <p className="text-sm text-slate-500">
            Dispatch alerts, driver onboarding updates, and system notifications ({unreadCount} unread).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadNotifications}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-emerald-600" />
            Inbox ({notifications.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No notifications yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <div
                  key={n.notificationId}
                  className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center ${
                    n.read ? "opacity-75" : "-mx-4 rounded-lg bg-emerald-50/30 px-4"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{n.title}</span>
                      <Badge tone={n.read ? "neutral" : "info"}>
                        {n.read ? "Read" : "Unread"}
                      </Badge>
                      <Badge tone="neutral">{n.type.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">{n.message}</p>
                    <p className="text-xs text-slate-400">
                      {formatDateTime(n.createdAt)}
                      {n.bookingId ? ` · Booking ${n.bookingId}` : ""}
                    </p>
                  </div>
                  {!n.read && (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={markingId === n.notificationId}
                      onClick={() => markAsRead(n.notificationId)}
                    >
                      <CheckCheck className="mr-1.5 h-3.5 w-3.5" />
                      Mark read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
