"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, Phone, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { BackendStatusBanner } from "@/components/system/backend-status-banner";
import { Button, buttonVariants } from "@/components/ui/button";
import { brandConfig, toTelHref } from "@/lib/config/brand";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/coverage", label: "TN Coverage" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/services", label: "Services" },
  { href: "/why-us", label: "Why Us" },
  { href: "/pricing", label: "Pricing" },
  { href: "/safety", label: "Safety" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <header
      data-public-nav
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-xl backdrop-saturate-150 transition-all duration-300",
        scrolled
          ? "border-white/60 bg-white/75 shadow-lg shadow-slate-900/10"
          : "border-slate-200/70 bg-white/85"
      )}
    >
      <BackendStatusBanner />
      <div className="border-b border-slate-800 bg-slate-950 text-xs text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Drivers
            </span>
            <span className="hidden text-slate-600 sm:inline">|</span>
            <span className="hidden sm:inline">24/7 Customer Care</span>
            <span className="hidden text-slate-600 md:inline">|</span>
            <span className="hidden md:inline">
              {brandConfig.yearsExperience} Years Experience
            </span>
          </div>
          <a
            href={toTelHref(brandConfig.supportPhone)}
            className="inline-flex items-center gap-1.5 font-semibold text-white transition-colors hover:text-emerald-300"
          >
            <Phone className="h-3 w-3 text-emerald-400" />
            <span>24/7 Hotline: {brandConfig.supportPhone}</span>
          </a>
        </div>
      </div>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLogo className="shrink-0" />

        <nav className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                pathname === item.href
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-2.5 -bottom-px h-0.5 origin-center rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-transform duration-300",
                  pathname === item.href
                    ? "scale-x-100"
                    : "scale-x-0 group-hover:scale-x-100"
                )}
              />
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/driver/register"
            className={buttonVariants({ variant: "ghost", size: "sm", className: "hidden 2xl:inline-flex" })}
          >
            Become a Driver
          </Link>
          <Link
            href="/login"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Sign In
          </Link>
          <Link
            href="/customer/book"
            className={buttonVariants({ variant: "accent", size: "sm" })}
          >
            Book a Driver
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 transition-colors hover:bg-slate-100 xl:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            <MenuIcon open={mobileOpen} />
          </button>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 transition-colors hover:bg-slate-100 lg:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          <MenuIcon open={mobileOpen} />
        </button>
      </div>

      {mobileOpen && (
        <div className="animate-slide-down max-h-[calc(100vh-7rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 shadow-xl xl:hidden">
          <div className="stagger-children grid grid-cols-1 gap-1 sm:grid-cols-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                  pathname === item.href
                    ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                    : "text-slate-700 hover:translate-x-1 hover:bg-slate-50"
                )}
              >
                {item.label}
                <ArrowRight className="h-3.5 w-3.5 opacity-40" />
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            <a
              href={toTelHref(brandConfig.supportPhone)}
              onClick={() => setMobileOpen(false)}
              className={buttonVariants({ variant: "outline", className: "w-full" })}
            >
              <Phone className="h-4 w-4 text-emerald-600" />
              Call {brandConfig.supportPhone}
            </a>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className={buttonVariants({ variant: "outline", className: "w-full" })}
            >
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className={buttonVariants({ variant: "primary", className: "w-full" })}
            >
              Create Customer Account
            </Link>
            <Link
              href="/driver/register"
              onClick={() => setMobileOpen(false)}
              className={buttonVariants({ variant: "accent", className: "w-full" })}
            >
              Become a Driver
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <span className="relative block h-5 w-5">
      <Menu
        className={cn(
          "absolute inset-0 h-5 w-5 transition-all duration-300",
          open ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"
        )}
      />
      <X
        className={cn(
          "absolute inset-0 h-5 w-5 transition-all duration-300",
          open ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0"
        )}
      />
    </span>
  );
}
