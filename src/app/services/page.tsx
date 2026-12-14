import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Briefcase,
  Building2,
  CalendarCheck2,
  CarFront,
  CheckCircle2,
  Clock,
  Compass,
  Plane,
  RefreshCw,
  Route,
  Sparkles,
  Wrench,
  ArrowRight,
} from "lucide-react";

const SERVICE_CATALOG = [
  {
    icon: CarFront,
    title: "City Driving",
    badge: "One-Way / Commute",
    desc: "Daily office commutes, school drops, and evening social visits in your personal vehicle without traffic fatigue.",
    href: "/customer/book?tripType=ONE_WAY",
    cta: "Book City Driver",
  },
  {
    icon: Plane,
    title: "Airport Transfers",
    badge: "24/7 Punctual",
    desc: "Doorstep airport drop-offs and terminal pickups in your car — avoid airport parking fees and surge cab fares.",
    href: "/customer/book?tripType=ONE_WAY",
    cta: "Book Airport Transfer",
  },
  {
    icon: Compass,
    title: "Outstation Driving",
    badge: "Intercity / Multi-Day",
    desc: "Seasoned highway chauffeurs for family vacations, weekend retreats, and business tours across states.",
    href: "/customer/book?tripType=OUTSTATION",
    cta: "Book Outstation Driver",
  },
  {
    icon: Clock,
    title: "Hourly Driver",
    badge: "2–12 Hour Packages",
    desc: "Keep a standby chauffeur on call as you move between errands, clinics, banks, and meetings.",
    href: "/customer/book?tripType=HOURLY",
    cta: "Book Hourly Driver",
  },
  {
    icon: Route,
    title: "Round-Trip Driver",
    badge: "Wait & Return",
    desc: "Ideal for dinners, medical visits, and late-night events where you want your own car driven safely both ways.",
    href: "/customer/book?tripType=ROUND_TRIP",
    cta: "Book Round-Trip Driver",
  },
  {
    icon: Sparkles,
    title: "Event Drivers",
    badge: "Weddings & Galas",
    desc: "Coordinated, uniformed acting drivers and valet specialists for large private gatherings and VIP guest arrivals.",
    href: "/customer/book?tripType=HOURLY",
    cta: "Book Event Drivers",
  },
  {
    icon: CalendarCheck2,
    title: "Monthly / Permanent Driver",
    badge: "Retainer & Replacement",
    desc: "Dedicated full-time or part-time personal driver on monthly or yearly contracts with guaranteed backup replacement when your driver is on leave.",
    href: "/contact?topic=PERMANENT_DRIVER",
    cta: "Request Monthly Driver",
  },
  {
    icon: Briefcase,
    title: "Corporate Driver Services",
    badge: "Enterprise SLA",
    desc: "Managed B2B driver staffing with agency-handled payroll, attendance, statutory compliance, consolidated invoicing, and workshop pickup & drop.",
    href: "/contact?topic=CORPORATE_PLAN",
    cta: "Request Corporate Plan",
  },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Customer-Owned Vehicle Chauffeurs
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Professional Acting Driver Services
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Every service puts a background-verified chauffeur behind the wheel
            of your personal or corporate car — from 2-hour errands to full-time
            monthly retainers and enterprise staffing.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATALOG.map((svc) => (
            <Card key={svc.title} className="flex flex-col justify-between">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
                    <svc.icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                    {svc.badge}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  {svc.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {svc.desc}
                </p>
              </CardContent>
              <div className="border-t border-slate-100 px-6 py-3">
                <Link
                  href={svc.href}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  {svc.cta} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <RefreshCw className="h-3.5 w-3.5" />
                Monthly & Yearly Contracts
              </div>
              <h2 className="mt-4 text-2xl font-bold text-slate-900">
                Monthly / Permanent Driver Plans
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Need the same trusted chauffeur every day for office commutes,
                school runs, or senior family members? Our permanent driver plan
                removes hiring headaches and leave-day disruptions.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                {[
                  "Guaranteed instant replacement driver if your assigned driver takes leave",
                  "Flexible 8-hour, 10-hour, or 12-hour daily shift schedules",
                  "Substantial cost savings compared to daily ad-hoc bookings",
                  "Full police verification, licence check, and agency supervision",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link href="/contact?topic=PERMANENT_DRIVER">
                  <Button variant="accent">
                    Enquire for Monthly Driver
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-slate-900 text-white">
            <CardContent className="p-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Building2 className="h-3.5 w-3.5" />
                B2B Fleet & Dealership Support
              </div>
              <h2 className="mt-4 text-2xl font-bold">
                Corporate & Workshop Driver Outsourcing
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Outsource executive chauffeurs, service-center vehicle pickups,
                and corporate event transport to a single SLA-backed agency.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-200">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Agency-managed payroll, attendance, driver advances, and statutory compliance
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Dedicated automobile workshop Pickup & Drop driver outsourcing
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Consolidated GST-ready monthly billing and executive event logistics
                  </span>
                </li>
              </ul>
              <div className="mt-6">
                <Link href="/contact?topic=CORPORATE_PLAN">
                  <Button variant="accent">
                    Request Corporate Proposal
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
