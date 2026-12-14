import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAgencyService } from "@/lib/services";
import { formatCurrency, formatTripType, formatVehicleCategory } from "@/lib/utils";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const service = getAgencyService();
  const rules = await service.getPricingRules();

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Live Agency Pricing Rules
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Transparent Chauffeur Rates
          </h1>
          <p className="mt-3 text-base text-slate-600">
            All fares are computed on the backend using configurable agency
            pricing rules. You only pay for the driver — never for vehicle
            rental.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rules
            .filter((r) => r.active)
            .map((rule) => (
              <Card key={rule.ruleId} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {formatTripType(rule.tripType)}
                    </span>
                    <span className="text-xs font-medium text-emerald-700">
                      {formatVehicleCategory(rule.vehicleCategory)}
                    </span>
                  </div>
                  <CardTitle className="pt-2">{rule.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-3xl font-bold text-slate-900">
                      {formatCurrency(rule.baseFare)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Base fare (includes {rule.includedHours} hrs /{" "}
                      {rule.includedKm} km)
                    </p>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Extra hour: {formatCurrency(rule.perHourRate)}/hr
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Night surcharge (10 PM–6 AM):{" "}
                      {formatCurrency(rule.nightChargeFlat)}
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Extra stop: {formatCurrency(rule.extraStopCharge)} / stop
                    </li>
                    {rule.tripType === "OUTSTATION" && (
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Driver daily allowance:{" "}
                        {formatCurrency(rule.outstationPerDayAllowance)}/day
                      </li>
                    )}
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Taxes: {rule.taxPercent}% • Convenience:{" "}
                      {formatCurrency(rule.convenienceFee)}
                    </li>
                  </ul>
                  <Link href="/customer/book" className="block pt-2">
                    <Button variant="primary" className="w-full">
                      Book Under This Plan
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
