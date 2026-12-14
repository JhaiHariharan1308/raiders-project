import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, CalendarCheck, KeyRound, ShieldCheck, UserCheck, CreditCard } from "lucide-react";

export default function HowItWorksPage() {
  const steps = [
    {
      icon: CalendarCheck,
      title: "1. Book in 60 Seconds",
      desc: "Select One-Way, Round Trip, Hourly, or Outstation. Specify your vehicle category and Manual or Automatic transmission.",
    },
    {
      icon: ShieldCheck,
      title: "2. Backend Fare & Dispatch Queuing",
      desc: "Our server calculates exact transparent pricing and enters your booking into our live dispatch queue.",
    },
    {
      icon: UserCheck,
      title: "3. Eligibility-Checked Driver Assignment",
      desc: "Dispatchers assign an approved, active driver who matches your transmission, car type, and service area.",
    },
    {
      icon: KeyRound,
      title: "4. OTP Verification & Live Trip Tracking",
      desc: "Receive driver details and a 4-digit Pickup OTP. The driver verifies your OTP before starting your car.",
    },
    {
      icon: CreditCard,
      title: "5. Trip Completion & Settlement",
      desc: "Review trip duration, distance, and invoice. Pay via UPI, Online, or Cash with automated driver payout tracking.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            End-to-End Operations
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            How Our Acting Driver Agency Works
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Designed around your personal car: verified chauffeurs, strict
            lifecycle checks, and dedicated agency oversight.
          </p>
        </div>

        <div className="mt-10 space-y-4">
          {steps.map((s) => (
            <Card key={s.title}>
              <CardContent className="flex items-start gap-4 p-6">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {s.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {s.desc}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 flex gap-3">
          <Link href="/customer/book">
            <Button variant="accent" size="lg">
              Book a Driver Now
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/pricing">
            <Button variant="outline" size="lg">
              View Pricing Rules
            </Button>
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
