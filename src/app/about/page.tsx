import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { brandConfig } from "@/lib/config/brand";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, Users, CarFront } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            About {brandConfig.name}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Redefining Personal Car Mobility Without Owning a Single Fleet Vehicle
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            {brandConfig.name} is an operations-first Acting Driver Agency. Car
            owners love driving their own well-maintained vehicles, yet daily
            gridlock, airport schedules, medical visits, and long outstation
            drives often call for a dependable professional behind the wheel.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Card>
            <CardContent className="p-6">
              <CarFront className="h-6 w-6 text-emerald-600" />
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                100% Customer Vehicles
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                We focus exclusively on driver excellence, vehicle familiarity
                (Manual, Automatic, SUV, Luxury), and customer care.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Strict Agency Accountability
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Every driver undergoes document verification, skill tagging, and
                live dispatch supervision before taking a trip.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Users className="h-6 w-6 text-emerald-600" />
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Fair Driver Economics
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Drivers keep transparent net earnings (typically 80% of trip
                fare) with structured payout settlements and zero hidden cuts.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
