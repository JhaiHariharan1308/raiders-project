"use client";

import * as React from "react";
import {
  CalendarCheck,
  CreditCard,
  History,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  PlusCircle,
  Settings,
  UserCircle,
} from "lucide-react";
import { PortalShell, PortalNavItem } from "@/components/layout/portal-shell";
import { SessionUser } from "@/lib/domain/types";

export function CustomerShell({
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
      href: "/customer",
      label: "Dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      href: "/customer/book",
      label: "Book a Driver",
      icon: <PlusCircle className="h-4 w-4" />,
    },
    {
      href: "/customer/bookings",
      label: "My Bookings",
      icon: <CalendarCheck className="h-4 w-4" />,
    },
    {
      href: "/customer/history",
      label: "Booking History",
      icon: <History className="h-4 w-4" />,
    },
    {
      href: "/customer/payments",
      label: "Payments",
      icon: <CreditCard className="h-4 w-4" />,
    },
    {
      href: "/customer/locations",
      label: "Saved Locations",
      icon: <MapPin className="h-4 w-4" />,
    },
    {
      href: "/customer/support",
      label: "Support",
      icon: <LifeBuoy className="h-4 w-4" />,
    },
    {
      href: "/customer/profile",
      label: "Profile",
      icon: <UserCircle className="h-4 w-4" />,
    },
    {
      href: "/customer/settings",
      label: "Settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  const mobileBottomItems: PortalNavItem[] = [
    navItems[0],
    { ...navItems[1], label: "Book" },
    { ...navItems[2], label: "Bookings" },
    { ...navItems[3], label: "History" },
  ];

  return (
    <PortalShell
      user={user}
      portalTitle="Customer Portal"
      navItems={navItems}
      mobileBottomItems={mobileBottomItems}
      unreadNotifications={unreadNotifications}
      notificationsHref="/customer/bookings"
      profileHref="/customer/profile"
    >
      {children}
    </PortalShell>
  );
}
