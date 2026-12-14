import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { FaqAccordion, FaqItem } from "@/components/support/faq-accordion";
import { Button } from "@/components/ui/button";
import { brandConfig, toTelHref } from "@/lib/config/brand";
import { Phone, ArrowRight } from "lucide-react";

const ALL_FAQS: FaqItem[] = [
  {
    q: "How is an Acting Driver Agency different from Uber or Ola?",
    a: `Taxi apps send a third-party cab. ${brandConfig.name} sends a verified professional chauffeur to drive YOUR own car, keeping your family in your familiar, well-maintained vehicle.`,
  },
  {
    q: "How can I book an acting driver — online, by phone, or WhatsApp?",
    a: `You can book online in under a minute using our Quick Dispatch Request or Customer Portal (/customer/book), call our 24/7 hotline (${brandConfig.supportPhone}), or tap the WhatsApp Book button on any page.`,
  },
  {
    q: "Are your drivers background-checked and trained?",
    a: "Yes. Every driver undergoes government driving licence verification, residential address validation, criminal background screening, defensive driving checks, and customer etiquette training before approval.",
  },
  {
    q: "Can I request a specific driver or set customized ride preferences?",
    a: "Yes. Use our Customized Ride Preferences chips when booking (Quiet Ride, Friendly Conversation, Request Previous Driver, Senior Citizen Care) or mention your preferred driver's name in Special Instructions.",
  },
  {
    q: "Do you provide Monthly / Permanent drivers and replacement coverage?",
    a: "Yes. Our Monthly and Yearly Permanent Driver plans assign a dedicated chauffeur for your daily schedule and guarantee a verified replacement driver whenever your regular driver is on leave.",
  },
  {
    q: "Do you handle Corporate & Automobile Workshop Pickup/Drop staffing?",
    a: "Yes. We provide B2B driver outsourcing for executive fleets, dealership/workshop vehicle pickups, and corporate events with agency-managed payroll, attendance, and consolidated billing.",
  },
  {
    q: "What happens if my assigned driver declines or cancels before pickup?",
    a: "Our booking lifecycle immediately returns the booking to PENDING_ASSIGNMENT in our dispatcher queue and alerts our team to assign another eligible driver.",
  },
  {
    q: "How is pricing calculated? Can a driver overcharge me?",
    a: "No. Every fare is computed strictly on the backend using configurable agency pricing rules (base fare, included hours/km, night charges, outstation allowance, and taxes).",
  },
  {
    q: "How do I verify the driver at my doorstep?",
    a: "You receive the driver's verified name, phone number, and a 4-digit Pickup OTP. The driver cannot start your trip in their portal until they enter your OTP.",
  },
  {
    q: "What are the cancellation fees?",
    a: "Cancelling before driver assignment is free under standard rules. Modest tiered fees apply if you cancel after assignment, while the driver is en route, or after arrival.",
  },
  {
    q: "How do drivers join and receive payouts?",
    a: "Drivers complete online onboarding with restricted document uploads. Once approved by an Admin, drivers can go Online, accept trips, and track 80% net earnings and payouts.",
  },
];

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Everything customers, corporate clients, and drivers need to know
          about {brandConfig.name}.
        </p>

        <div className="mt-8">
          <FaqAccordion items={ALL_FAQS} />
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Still have a question or need urgent dispatch?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Our 24/7 operations desk is ready to help you by phone or inquiry
              form.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a href={toTelHref(brandConfig.supportPhone)}>
              <Button variant="outline">
                <Phone className="h-4 w-4 text-emerald-600" />
                {brandConfig.supportPhone}
              </Button>
            </a>
            <Link href="/contact">
              <Button variant="accent">
                Contact Desk
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
