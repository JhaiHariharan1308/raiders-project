import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";
import { brandConfig, toTelHref, toWhatsappHref } from "@/lib/config/brand";
import { FloatingWhatsAppButton } from "@/components/support/floating-whatsapp";
import { ShieldCheck, Phone, Mail, MapPin, MessageCircle } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <FloatingWhatsAppButton />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo inverted />
            <p className="text-sm leading-relaxed text-slate-400">
              {brandConfig.shortDescription} We never own or rent vehicles — you
              stay in the comfort of your own car while our verified chauffeurs
              handle the road.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-emerald-400 ring-1 ring-slate-800">
              <ShieldCheck className="h-4 w-4" />
              100% Background-Verified Acting Drivers
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/how-it-works" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/services" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/coverage" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Tamil Nadu Coverage Map
                </Link>
              </li>
              <li>
                <Link href="/why-us" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Why Choose Us
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Transparent Pricing
                </Link>
              </li>
              <li>
                <Link href="/contact?topic=PERMANENT_DRIVER" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Monthly / Permanent Driver
                </Link>
              </li>
              <li>
                <Link href="/contact?topic=CORPORATE_PLAN" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Corporate Staffing
                </Link>
              </li>
              <li>
                <Link href="/safety" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Safety & Verification
                </Link>
              </li>
              <li>
                <Link href="/faq" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Portals</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/login" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Customer Portal Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Customer Registration
                </Link>
              </li>
              <li>
                <Link href="/driver/register" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Driver Onboarding
                </Link>
              </li>
              <li>
                <Link href="/driver" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Driver Dispatch Portal
                </Link>
              </li>
              <li>
                <Link href="/admin" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Agency Admin Console
                </Link>
              </li>
              <li>
                <Link href="/admin/live-map" className="link-underline inline-block transition-all duration-200 hover:translate-x-1 hover:text-white">
                  Live Driver GPS Map (100 km)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Dispatch Desk</h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li>
                <a
                  href={toTelHref(brandConfig.supportPhone)}
                  className="group flex items-center gap-2 transition-colors hover:text-white"
                >
                  <Phone className="h-4 w-4 text-emerald-400 transition-transform duration-300 group-hover:scale-125" />
                  <span>{brandConfig.supportPhone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${brandConfig.supportEmail}`}
                  className="group flex items-center gap-2 transition-colors hover:text-white"
                >
                  <Mail className="h-4 w-4 text-emerald-400 transition-transform duration-300 group-hover:scale-125" />
                  <span>{brandConfig.supportEmail}</span>
                </a>
              </li>
              <li>
                <a
                  href={toWhatsappHref(
                    brandConfig.whatsappNumber,
                    `Hello ${brandConfig.name}, I would like to book an acting driver.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2 transition-colors hover:text-white"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-400 transition-transform duration-300 group-hover:scale-125" />
                  <span>Book via WhatsApp (24/7)</span>
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-400 transition-transform duration-300 group-hover:scale-125" />
                <span>{brandConfig.headquarters}</span>
              </li>
              <li className="text-xs font-semibold tracking-wide text-amber-300">
                DRIVARZ.COM • DRIVARZ.IN
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 pb-16 text-xs text-slate-400 sm:flex-row lg:pr-44 xl:pb-14">
          <p>
            © {new Date().getFullYear()} {brandConfig.name} Mobility Services (drivarz.com / drivarz.in).
            All rights reserved.
          </p>
          <p>
            Acting Driver Agency Platform • Customer-Owned Vehicles Only
          </p>
        </div>
      </div>
    </footer>
  );
}
