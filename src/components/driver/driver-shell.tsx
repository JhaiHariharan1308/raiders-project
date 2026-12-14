"use client";

import * as React from "react";
import {
  BellRing,
  ClipboardCheck,
  FileText,
  History,
  LayoutDashboard,
  LifeBuoy,
  Navigation,
  Power,
  UserCircle,
  Wallet,
} from "lucide-react";
import { PortalShell, PortalNavItem } from "@/components/layout/portal-shell";
import { SessionUser } from "@/lib/domain/types";

export function DriverShell({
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
      href: "/driver",
      label: "Dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      href: "/driver/requests",
      label: "Booking Requests",
      icon: <BellRing className="h-4 w-4" />,
    },
    {
      href: "/driver/assignments",
      label: "My Assignments",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      href: "/driver/active-trip",
      label: "Active Trip",
      icon: <Navigation className="h-4 w-4" />,
    },
    {
      href: "/driver/history",
      label: "Trip History",
      icon: <History className="h-4 w-4" />,
    },
    {
      href: "/driver/earnings",
      label: "Earnings",
      icon: <Wallet className="h-4 w-4" />,
    },
    {
      href: "/driver/availability",
      label: "Availability",
      icon: <Power className="h-4 w-4" />,
    },
    {
      href: "/driver/profile",
      label: "Profile",
      icon: <UserCircle className="h-4 w-4" />,
    },
    {
      href: "/driver/documents",
      label: "Documents",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      href: "/driver/support",
      label: "Support",
      icon: <LifeBuoy className="h-4 w-4" />,
    },
  ];

  const mobileBottom = [navItems[0], navItems[1], navItems[3], navItems[5]];

  return (
    <PortalShell
      user={user}
      portalTitle="Driver Portal"
      navItems={navItems}
      mobileBottomItems={mobileBottom}
      unreadNotifications={unreadNotifications}
      notificationsHref="/driver/requests"
      profileHref="/driver/profile"
    >
      {children}
    </PortalShell>
  );
}
