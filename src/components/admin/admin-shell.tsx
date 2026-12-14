"use client";

import * as React from "react";
import {
  Activity,
  BadgeIndianRupee,
  BarChart3,
  Bell,
  CalendarCheck,
  CarFront,
  CreditCard,
  FileSearch,
  LayoutDashboard,
  LifeBuoy,
  MapPinned,
  Navigation,
  Receipt,
  Settings,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import { PortalShell, PortalNavItem } from "@/components/layout/portal-shell";
import { SessionUser } from "@/lib/domain/types";

export function AdminShell({
  user,
  unreadNotifications = 0,
  children,
}: {
  user: SessionUser;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const navItems: PortalNavItem[] = [
    {
      href: "/admin",
      label: "Dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      href: "/admin/live-map",
      label: "Live Driver GPS (9)",
      icon: <MapPinned className="h-4 w-4" />,
    },
    {
      href: "/admin/bookings",
      label: "Bookings",
      icon: <CalendarCheck className="h-4 w-4" />,
    },
    {
      href: "/admin/dispatch",
      label: "Dispatch",
      icon: <Navigation className="h-4 w-4" />,
    },
    {
      href: "/admin/drivers",
      label: "Drivers",
      icon: <CarFront className="h-4 w-4" />,
    },
    {
      href: "/admin/customers",
      label: "Customers",
      icon: <Users className="h-4 w-4" />,
    },
    {
      href: "/admin/trips",
      label: "Trips",
      icon: <Activity className="h-4 w-4" />,
    },
    {
      href: "/admin/payments",
      label: "Payments",
      icon: <CreditCard className="h-4 w-4" />,
    },
    {
      href: "/admin/earnings",
      label: "Driver Earnings",
      icon: <BadgeIndianRupee className="h-4 w-4" />,
    },
    {
      href: "/admin/payouts",
      label: "Payouts",
      icon: <Wallet className="h-4 w-4" />,
    },
    {
      href: "/admin/pricing",
      label: "Pricing",
      icon: <SlidersHorizontal className="h-4 w-4" />,
    },
    {
      href: "/admin/service-areas",
      label: "Service Areas",
      icon: <MapPinned className="h-4 w-4" />,
    },
    {
      href: "/admin/support",
      label: "Support",
      icon: <LifeBuoy className="h-4 w-4" />,
    },
    {
      href: "/admin/reports",
      label: "Reports",
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      href: "/admin/notifications",
      label: "Notifications",
      icon: <Bell className="h-4 w-4" />,
    },
    {
      href: "/admin/audit-logs",
      label: "Audit Logs",
      icon: <FileSearch className="h-4 w-4" />,
    },
    {
      href: "/admin/settings",
      label: "Settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  const mobileBottom = [navItems[0], navItems[2], navItems[3], navItems[6]];

  return (
    <PortalShell
      user={user}
      portalTitle="Admin & Dispatch Console"
      navItems={navItems}
      mobileBottomItems={mobileBottom}
      unreadNotifications={unreadNotifications}
      notificationsHref="/admin/notifications"
      profileHref="/admin/settings"
    >
      {children}
    </PortalShell>
  );
}
