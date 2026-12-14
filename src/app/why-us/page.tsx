import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { brandConfig, toTelHref } from "@/lib/config/brand";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CarFront,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  IndianRupee,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

const WHY_US_PILLARS = [
  {
    icon: BadgeCheck,
    title: "Verified Drivers",
    desc: "Every chauffeur clears government driving licence validation, residential address checks, and criminal background screening before onboarding.",
  },
  {
    icon: Award,
    title: "Highly Trained Chauffeurs",
    desc: "Drivers undergo defensive driving assessments, city navigation checks, and courteous customer etiquette coaching.",
  },
  {
    icon: SlidersHorizontal,
    title: "Customized Ride Experience",
    desc: "Set your ride preferences — quiet ride, friendly conversation, senior citizen assistance, or request a favorite past driver.",
  },
  {
    icon: CarFront,
    title: "Vehicle & Transmission Matched",
    desc: "Manual, Automatic, SUV, MPV, and Luxury vehicles are matched exclusively with drivers certified for your exact car category.",
  },
  {
    icon: ClipboardCheck,
    title: "Regular Performance Evaluations",
    desc: "Ongoing trip rating reviews, punctuality tracking, and dispatch supervision maintain consistent service standards.",
  },
  {
    icon: HeartHandshake,
    title: "Health & Safety Compliance",
    desc: "Strict fitness, sobriety, fatigue limits, and 4-digit Pickup OTP handover ensure safe, accountable trips every time.",
  },
  {
    icon: ShieldCheck,
    title: `${brandConfig.yearsExperience} Years of Field Experience`,
    desc: "Operations built around real urban traffic, early-morning airport schedules, and multi-day highway itineraries.",
  },
  {
    icon: IndianRupee,
    title: "Transparent Competitive Pricing",
    desc: "Server-computed fares with clear base rates, included hours/km, and zero hidden surge pricing.",
  },
  {
    icon: Clock,
    title: "Punctuality & 24/7 Replacement",
    desc: "Our live dispatch desk monitors arrivals and arranges immediate backup drivers if a schedule changes.",
  },
];

export default function WhyUsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Why Choose {brandConfig.name}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Trusted Acting Drivers Built Around Your Car & Comfort
          </h1>
          <p className="mt-3 text-base text-slate-600">
            From strict background screening and defensive driving training to
            customized ride preferences and 24/7 dispatch oversight, here is why
            car owners rely on {brandConfig.name}.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {WHY_US_PILLARS.map((item) => (
            <Card key={item.title} className="transition-shadow hover:shadow-md">
              <CardContent className="p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
                  <item.icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-14 grid gap-6 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-white lg:grid-cols-12">
          <div className="p-8 sm:p-10 lg:col-span-8">
            <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
              24/7 Customer Care & Live Dispatch
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Need an Acting Driver Right Now or Planning Ahead?
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Book online in under a minute for instant fare calculation and
              OTP-verified dispatch, or call our 24/7 hotline for immediate
              assistance.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/customer/book">
                <Button variant="accent" size="lg">
                  Book a Driver Online
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href={toTelHref(brandConfig.supportPhone)}>
                <Button
                  variant="outlineDark"
                  size="lg"
                >
                  <Phone className="h-4 w-4 text-emerald-400" />
                  Call {brandConfig.supportPhone}
                </Button>
              </a>
            </div>
          </div>
          <div className="flex flex-col justify-center bg-emerald-600 p-8 text-white lg:col-span-4">
            <p className="text-xs font-bold tracking-wider uppercase opacity-90">
              Our Vision
            </p>
            <p className="mt-2 text-lg font-semibold leading-snug">
              To make every journey in your own car effortless, punctual, and
              completely stress-free through verified professional chauffeurs.
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
