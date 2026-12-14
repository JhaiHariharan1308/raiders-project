import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPinned, Phone, Route, Search, ShieldCheck } from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { TamilNaduExplorer } from "@/components/geo/tamil-nadu-explorer";
import { FaqAccordion } from "@/components/support/faq-accordion";
import { buttonVariants } from "@/components/ui/button";
import { brandConfig, toTelHref } from "@/lib/config/brand";

export const metadata: Metadata = {
  title: "Tamil Nadu Coverage Map — Acting Drivers in All 38 Districts",
  description:
    "Interactive Tamil Nadu map with all 38 districts. Search your district, city or town, check acting-driver service availability, preview routes and request a driver.",
  alternates: { canonical: "/coverage" },
};

const COVERAGE_FAQ = [
  {
    q: "How do I know if you serve my area?",
    a: "Search your district, city or town above or click it on the map. Districts shaded green have an active service area configured by our dispatch desk; the zones inside them are shown as teal markers.",
  },
  {
    q: "My district says “Not yet served”. Can I still book?",
    a: "Yes for outstation trips that start in a served district — the driver can drop you anywhere in Tamil Nadu. For pickups in a new district, send a service request and our team will call you back.",
  },
  {
    q: "Where does the map data come from?",
    a: "District boundaries are the official 38-district LGD set (including Chengalpattu, Kallakurichi, Ranipet, Tenkasi, Tirupathur and Mayiladuthurai). Streets, towns and routing come from OpenStreetMap.",
  },
  {
    q: "Why can't I see individual drivers on the map?",
    a: "For driver safety and privacy, live positions are only visible to our dispatch team. Once your booking is assigned you can track your own driver from your bookings page.",
  },
];

export default function CoveragePage() {
  return (
    <div className="page-immersive-bg min-h-screen">
      <PublicNavbar />

      <section className="hero-immersive relative overflow-hidden text-white">
        <div className="hero-grid-overlay pointer-events-none absolute inset-0 opacity-50" />
        <div className="animate-blob pointer-events-none absolute -top-20 right-1/4 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="animate-fade-up max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-md">
              <MapPinned className="h-3.5 w-3.5" />
              Tamil Nadu • 38 districts • Live service areas
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              Find an acting driver <span className="text-highlight-immersive">anywhere in Tamil Nadu</span>
            </h1>
            <p className="max-w-2xl text-base text-slate-200 sm:text-lg">
              Explore every district from Chennai to Kanniyakumari. Check where our verified drivers operate today,
              preview your route with real road distances, and request service in your town.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5"><Search className="h-3.5 w-3.5 text-emerald-300" /> District, city &amp; street search</span>
              <span className="inline-flex items-center gap-1.5"><Route className="h-3.5 w-3.5 text-emerald-300" /> Route distance &amp; time</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> Real service-area data</span>
            </div>
          </div>
        </div>
      </section>

      <section data-no-reveal className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 pb-16 sm:px-6 lg:px-8" aria-label="Tamil Nadu coverage explorer">
        <TamilNaduExplorer variant="full" />
      </section>

      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">Coverage questions</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">How our Tamil Nadu coverage works</h2>
            <p className="mt-3 text-sm text-slate-600">
              Coverage on this page is read live from the same service-area settings our dispatch desk uses — when a
              new district goes live, it turns green here automatically.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/customer/book" className={buttonVariants({ variant: "accent" })}>
                Book a driver <ArrowRight className="h-4 w-4" />
              </Link>
              <a href={toTelHref(brandConfig.supportPhone)} className={buttonVariants({ variant: "outline" })}>
                <Phone className="h-4 w-4 text-emerald-600" /> {brandConfig.supportPhone}
              </a>
            </div>
          </div>
          <FaqAccordion items={COVERAGE_FAQ} />
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
