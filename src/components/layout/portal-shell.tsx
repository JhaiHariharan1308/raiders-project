"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  LogOut,
  Menu,
  X,
  User as UserIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { BackendStatusBanner } from "@/components/system/backend-status-banner";
import { Button } from "@/components/ui/button";
import { SessionUser } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface PortalShellProps {
  user: SessionUser;
  portalTitle: string;
  navItems: PortalNavItem[];
  mobileBottomItems?: PortalNavItem[];
  unreadNotifications?: number;
  notificationsHref?: string;
  profileHref?: string;
  children: React.ReactNode;
}

export function PortalShell({
  user,
  portalTitle,
  navItems,
  mobileBottomItems,
  unreadNotifications = 0,
  notificationsHref,
  profileHref,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      // Hard navigation avoids Next Router Cache holding prior portal session state
      window.location.assign("/login");
    }
  };

  const bottomNav = mobileBottomItems || navItems.slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-50">
      <BackendStatusBanner />

      <div className="flex min-h-[calc(100vh-2rem)]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
            <BrandLogo />
          </div>
          <div className="px-4 py-3">
            <p className="px-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {portalTitle}
            </p>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200",
                    active
                      ? "bg-slate-900 text-white shadow-md shadow-slate-900/15 ring-1 ring-emerald-500/30"
                      : "text-slate-600 hover:translate-x-1 hover:bg-slate-100/90 hover:text-slate-900"
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="animate-fade-in absolute top-1/2 -left-3 h-5 w-1 -translate-y-1/2 rounded-r-full bg-emerald-500"
                    />
                  )}
                  <span className="flex items-center gap-2.5 [&>svg]:transition-transform [&>svg]:duration-300 group-hover:[&>svg]:scale-110">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        active
                          ? "bg-emerald-500 text-white"
                          : "bg-emerald-100 text-emerald-800"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-slate-100 p-3">
            <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                {user.fullName.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {user.fullName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {user.role}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={handleLogout}
              loading={loggingOut}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="animate-fade-in fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="animate-slide-in-left relative z-10 flex w-72 flex-col bg-white shadow-2xl">
              <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="rounded-lg p-1.5 text-slate-500 transition-all duration-200 hover:rotate-90 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="stagger-children flex-1 space-y-1 overflow-y-auto p-3">
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-slate-900 text-white"
                          : "text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        {item.icon}
                        {item.label}
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t border-slate-100 p-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={handleLogout}
                  loading={loggingOut}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-sm font-semibold text-slate-900">
                {portalTitle}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {notificationsHref && (
                <Link
                  href={notificationsHref}
                  className="group relative rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                  aria-label="Notifications"
                >
                  <Bell className="animate-wiggle-hover h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <>
                      <span
                        aria-hidden="true"
                        className="animate-ping-soft absolute -top-1 -right-1 h-4 w-4 rounded-full bg-emerald-500"
                      />
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                        {unreadNotifications}
                      </span>
                    </>
                  )}
                </Link>
              )}
              {profileHref ? (
                <Link
                  href={profileHref}
                  className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs transition hover:border-slate-300 hover:bg-white sm:flex"
                >
                  <UserIcon className="h-3.5 w-3.5 text-slate-500" />
                  <span className="font-medium text-slate-800">
                    {user.fullName}
                  </span>
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    {user.role}
                  </span>
                </Link>
              ) : (
                <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs sm:flex">
                  <UserIcon className="h-3.5 w-3.5 text-slate-500" />
                  <span className="font-medium text-slate-800">
                    {user.fullName}
                  </span>
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    {user.role}
                  </span>
                </div>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                aria-label="Sign out"
                title="Sign out"
                onClick={handleLogout}
                loading={loggingOut}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <main className="flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
            <div key={pathname} className="animate-fade-in">
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden">
        {bottomNav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 px-1 py-2 text-[10.5px] leading-tight font-medium transition-colors active:scale-95",
                active ? "text-emerald-700" : "text-slate-500"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-emerald-500 transition-transform duration-300",
                  active ? "scale-x-100" : "scale-x-0"
                )}
              />
              <span
                className={cn(
                  "flex items-center justify-center rounded-full px-3 py-0.5 transition-all duration-300",
                  active ? "-translate-y-0.5 bg-emerald-50" : ""
                )}
              >
                {item.icon}
              </span>
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
