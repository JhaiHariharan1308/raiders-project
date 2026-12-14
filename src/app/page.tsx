import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarCheck2,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  FileCheck2,
  Headphones,
  KeyRound,
  Lock,
  MapPin,
  Phone,
  Plane,
  Route,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { QuickBookingWidget } from "@/components/booking/quick-booking-widget";
import { HeroVisual } from "@/components/brand/hero-visual";
import { HeroRoadScene } from "@/components/brand/hero-road-scene";
import { HomeTamilNaduMap } from "@/components/geo/home-map-section";
import { AnimatedCounter } from "@/components/brand/animated-counter";
import { FaqAccordion } from "@/components/support/faq-accordion";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { brandConfig, toTelHref } from "@/lib/config/brand";

const SERVICES = [
  {
    icon: CarFront,
    title: "City Driving",
    description:
      "Navigate daily commutes, shopping runs, and traffic stress-free in your own car with a punctual city chauffeur.",
  },
  {
    icon: Plane,
    title: "Airport Transfers",
    description:
      "Early-morning or late-night airport drops and pickups without leaving your car parked at expensive airport lots.",
  },
  {
    icon: Compass,
    title: "Outstation Driving",
    description:
      "Experienced highway drivers for weekend getaways, family pilgrimages, and multi-day intercity road trips.",
  },
  {
    icon: Clock,
    title: "Hourly Driver",
    description:
      "Flexible 2 to 12-hour driver packages for multiple errands, doctor appointments, or business meetings.",
  },
  {
    icon: Route,
    title: "Round-Trip Driver",
    description:
      "Dedicated driver who waits while you attend meetings or dinners and drives your family safely back home.",
  },
  {
    icon: Sparkles,
    title: "Event Drivers",
    description:
      "Trained valet and chauffeur teams for weddings, private receptions, and VIP guest arrivals.",
  },
  {
    icon: CalendarCheck2,
    title: "Monthly / Permanent Driver",
    description:
      "Dedicated daily personal drivers on monthly or yearly contracts with guaranteed leave-replacement backup.",
  },
  {
    icon: Briefcase,
    title: "Corporate Driver Services",
    description:
      "Dedicated executive drivers, payroll & statutory compliance, and automobile workshop pickup & drop outsourcing.",
  },
];

const FAQS = [
  {
    q: "Does DRIVARZ provide a car, or do you only send a driver?",
    a: "We are strictly an Acting Driver Agency — we do not own or rent vehicles. You book a verified professional driver to safely drive your own car.",
  },
  {
    q: "Can your drivers handle both Manual and Automatic luxury vehicles?",
    a: "Yes. Every booking specifies your transmission type (Manual or Automatic) and vehicle category (Hatchback, Sedan, SUV, MPV, or Luxury). Our dispatch engine only assigns drivers certified for that exact setup.",
  },
  {
    q: "How are drivers verified and trained before they enter my car?",
    a: "Every driver completes Aadhaar/address verification, commercial driving licence validation, criminal background screening, defensive driving & customer etiquette training, and an in-person assessment before approval.",
  },
  {
    q: "Can I request a specific preferred driver or book by phone / WhatsApp?",
    a: "Yes. You can note a preferred driver or ride style in Customized Ride Preferences when booking online, or call our 24/7 hotline or WhatsApp widget for instant dispatch assistance.",
  },
  {
    q: "Do you offer Monthly / Permanent drivers with replacement guarantee?",
    a: "Yes. We provide monthly and yearly permanent driver retainers with guaranteed backup replacement whenever your regular driver is unavailable.",
  },
  {
    q: "How is trip start verified for security?",
    a: "Every confirmed booking generates a unique 4-digit Pickup OTP. Your driver must enter your OTP in their Driver Portal before the trip can begin, after which you can track your ride live.",
  },
];

export default function HomePage() {
  return (
    <div className="page-immersive-bg min-h-screen">
      <PublicNavbar />

      {/* 1. IMMERSIVE AUTOMOTIVE HERO STAGE */}
      <section className="hero-immersive relative overflow-hidden border-b border-slate-800/80 text-white">
        {/* Atmospheric Highway Chauffeur Photograph Layer */}
        <img
          src="/images/legacy/18-1.webp"
          alt="Acting driver navigating open highway"
          className="animate-slow-zoom pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="hero-grid-overlay pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050a14]/95 via-[#050a14]/80 to-[#061523]/55" />
        <div className="pointer-events-none animate-blob absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none animate-blob absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" style={{ animationDelay: "-9s" }} />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-4 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pt-16 lg:pb-6">
          <div className="animate-fade-up space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 shadow-sm backdrop-blur-md transition-colors hover:border-amber-300/60 hover:bg-amber-400/15">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping-soft absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              DRIVARZ.COM • Acting Drivers Across Tamil Nadu • 38-District Map
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.1]">
              Your Car.{" "}
              <span className="text-highlight-immersive">
                Our Professional Driver.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Search any district, city or street in Tamil Nadu, pin Pickup &amp;
              Drop and see the real road route before you book. Once our
              verified driver boards your car, their phone streams live GPS
              right up to drop.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/customer/book"
                className={buttonVariants({ variant: "accent", size: "lg" })}
              >
                Book a Driver
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/driver/register"
                className={buttonVariants({
                  variant: "outlineDark",
                  size: "lg",
                })}
              >
                Become a Driver
              </Link>
              <Link
                href="/login"
                className={buttonVariants({
                  variant: "outlineDark",
                  size: "lg",
                  className: "border-amber-400/40 text-amber-200 hover:text-white",
                })}
              >
                Driver / Owner Login
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md transition-all duration-300 hover:border-emerald-400/30 hover:bg-white/[0.09] [&>div]:transition-transform [&>div]:duration-300 [&>div:hover]:-translate-y-0.5">
              <div>
                <p className="text-xl font-bold text-white">100%</p>
                <p className="text-xs text-slate-300">DL &amp; Police Verified</p>
              </div>
              <div className="border-x border-white/10 px-3">
                <p className="text-xl font-bold text-amber-300">24/7</p>
                <p className="text-xs text-slate-300">Live Dispatch Desk</p>
              </div>
              <div className="pl-1">
                <p className="text-xl font-bold text-emerald-300">4.9★</p>
                <p className="text-xs text-slate-300">Chauffeur Rating</p>
              </div>
            </div>
          </div>

          <div className="animate-fade-up lg:col-span-6" style={{ animationDelay: "120ms" }}>
            <HeroVisual />
          </div>
        </div>
        <div className="relative pb-10">
          <HeroRoadScene />
        </div>
      </section>

      {/* 2. QUICK BOOKING FORM */}
      <section className="relative z-10 mx-auto -mt-12 max-w-5xl px-4 sm:px-6 lg:px-8">
        <QuickBookingWidget />
      </section>

      {/* 2B. TRUST METRICS STRIP (Animated Count-Up like Legacy Site) */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="spotlight group border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5">
            <CardContent className="flex items-center gap-3.5 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-emerald-600 group-hover:text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  <AnimatedCounter target={100} suffix="%" />
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Verified &amp; Trained Drivers
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="spotlight group border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5">
            <CardContent className="flex items-center gap-3.5 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-emerald-600 group-hover:text-white">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  <AnimatedCounter target={38} />
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Tamil Nadu Districts on Our Map
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="spotlight group border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5">
            <CardContent className="flex items-center gap-3.5 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-emerald-600 group-hover:text-white">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  <AnimatedCounter target={5000} suffix="+" />
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Happy Car Owners
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="spotlight group border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5">
            <CardContent className="flex items-center gap-3.5 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-emerald-600 group-hover:text-white">
                <Headphones className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  24/7
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Customer Care &amp; Dispatch
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 2C. INTERACTIVE TAMIL NADU MAP */}
      <section id="tamil-nadu-map" className="mx-auto max-w-7xl scroll-mt-28 px-4 pt-20 sm:px-6 lg:px-8" aria-labelledby="tn-map-heading">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
              Interactive Tamil Nadu Coverage
            </p>
            <h2 id="tn-map-heading" className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Every district. <span className="text-highlight-gradient">One live map.</span>
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Explore all 38 districts, search your city or town, and see exactly
              where our dispatch desk runs active service areas today.
            </p>
          </div>
          <Link href="/coverage" className={buttonVariants({ variant: "outline" })}>
            Open Full-Screen Coverage Map
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <HomeTamilNaduMap />
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Simple Dispatch Workflow
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            How {brandConfig.name} Works
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            From booking request to safe return of your keys, every step is
            tracked and verified by our dispatch center.
          </p>
        </div>

        <div className="relative mt-12 grid gap-6 md:grid-cols-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[4.5rem] right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-emerald-200 via-emerald-400 to-amber-300 md:block"
          />
          {[
            {
              step: "01",
              icon: CalendarClock,
              title: "Submit Trip Details",
              desc: "Enter pickup, drop, car category, and Manual/Automatic transmission.",
            },
            {
              step: "02",
              icon: UserCheck,
              title: "Skill-Matched Dispatch",
              desc: "Our agency assigns an approved, available driver certified for your vehicle.",
            },
            {
              step: "03",
              icon: KeyRound,
              title: "OTP Handover & Live GPS",
              desc: "Verify your driver with a 4-digit Pickup OTP and track the ride live.",
            },
            {
              step: "04",
              icon: CreditCard,
              title: "Transparent Settlement",
              desc: "Track trip completion, pay via UPI/Online/Cash, and download receipts.",
            },
          ].map((item) => (
            <Card key={item.step} className="spotlight group relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-900/5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 -right-1 text-7xl font-black text-slate-100 transition-colors duration-300 group-hover:text-emerald-50"
              >
                {item.step}
              </span>
              <CardContent className="relative pt-6">
                <span className="text-xs font-bold tracking-wider text-emerald-700">
                  STEP {item.step}
                </span>
                <div className="mt-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-emerald-600 group-hover:text-white">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. SERVICES (Featuring Legacy 3-Card Photo Showcase + Full Grid) */}
      <section className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                Tailored Chauffeur Services
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Acting Drivers for Every Journey
              </h2>
            </div>
            <Link
              href="/services"
              className={buttonVariants({ variant: "outline" })}
            >
              Explore All Services
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                img: "/images/legacy/10-1.webp",
                title: "On-Demand Acting Driver",
                desc: "Book verified chauffeurs for city commutes, airport drops, hourly errands, and outstation drives in your own car.",
                href: "/customer/book",
                cta: "Book Acting Driver",
              },
              {
                img: "/images/legacy/22-1.webp",
                title: "Monthly / Permanent Driver",
                desc: "Dedicated daily drivers on monthly or yearly retainers with guaranteed backup replacement whenever your driver is away.",
                href: "/contact?topic=PERMANENT_DRIVER",
                cta: "Enquire Monthly Plan",
              },
              {
                img: "/images/legacy/9.webp",
                title: "Corporate & Executive Drivers",
                desc: "Managed B2B driver staffing with agency-handled payroll, attendance, compliance, and workshop pickup & drop.",
                href: "/contact?topic=CORPORATE_PLAN",
                cta: "Explore Corporate SLA",
              },
            ].map((card) => (
              <Card
                key={card.title}
                className="group overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-slate-900/10"
              >
                <div className="relative h-48 overflow-hidden bg-slate-200">
                  <img
                    src={card.img}
                    alt={card.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                </div>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {card.desc}
                  </p>
                  <Link
                    href={card.href}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <span className="link-underline">{card.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((svc) => (
              <Card
                key={svc.title}
                className="spotlight group transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5"
              >
                <CardContent className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-all duration-300 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white group-hover:shadow-md group-hover:shadow-emerald-600/30">
                    <svc.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {svc.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {svc.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE US & 6. SAFETY AND VERIFICATION */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
              Why Choose {brandConfig.name}
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Built Specifically for Car Owners Who Value Reliability
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Unlike ride-hailing apps where unfamiliar cars arrive, you travel
              in the safety, hygiene, and familiarity of your own vehicle while
              our agency manages driver vetting, dispatch, and accountability.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                <img
                  src="/images/legacy/13-1.webp"
                  alt="Customer handing car keys to verified acting driver"
                  className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <p className="px-3 py-2 text-xs font-medium text-slate-700">
                  OTP-Verified Key Handover
                </p>
              </div>
              <div className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                <img
                  src="/images/legacy/21-1.webp"
                  alt="Smooth highway and city ride in your own car"
                  className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <p className="px-3 py-2 text-xs font-medium text-slate-700">
                  Safe, Punctual Chauffeur Rides
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: CheckCircle2,
                  title: "Zero Surge Surprises",
                  desc: "Backend-computed pricing rules with clear breakdown before booking.",
                },
                {
                  icon: Headphones,
                  title: "Managed Dispatch Desk",
                  desc: "Instant replacement driver dispatch if a driver cancels or is delayed.",
                },
                {
                  icon: CarFront,
                  title: "Transmission Matched",
                  desc: "Manual, Automatic, SUV, and Luxury car specialists verified separately.",
                },
                {
                  icon: FileCheck2,
                  title: "Complete Audit Trail",
                  desc: "Every booking status change and payment is logged for dispute protection.",
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="spotlight group rounded-xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                >
                  <feat.icon className="h-5 w-5 text-emerald-600 transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6" />
                  <h3 className="mt-2.5 text-sm font-semibold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-900 p-8 text-white">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Lock className="h-3.5 w-3.5" />
              5-Point Driver Verification Protocol
            </div>
            <h3 className="mt-4 text-2xl font-bold">
              Safety Is Enforced in Software &amp; Operations
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              Our backend blocks unverified, expired-licence, or suspended
              drivers from ever receiving a dispatch assignment.
            </p>
            <ul className="mt-6 space-y-3.5 text-sm">
              {[
                "Government Driving Licence expiry & class verification",
                "Restricted-access encrypted document vault (never publicly shared)",
                "Address & emergency contact validation on every driver profile",
                "Customer 4-digit Pickup OTP required to start every trip",
                "Driver phone acts as live GPS tracker once boarded up to drop location",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors duration-200 hover:bg-white/5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span className="text-slate-200">{point}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/safety"
                className={buttonVariants({ variant: "accent" })}
              >
                Read Safety Standards
              </Link>
              <Link
                href="/why-us"
                className={buttonVariants({
                  variant: "outlineDark",
                })}
              >
                Why Choose Us
              </Link>
            </div>
          </div>
        </div>

        {/* 5B. TRANSPARENT TARIFFS & HOME-BASE COVERAGE SHOWCASE */}
        <div className="mt-14 grid gap-6 lg:grid-cols-12">
          <Card className="border-slate-200 bg-white lg:col-span-5">
            <CardContent className="space-y-4 p-6">
              <div>
                <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                  Transparent Tariff Snapshots
                </p>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  Clear Acting Driver Rates
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Zero vehicle rent — you only pay for a verified professional
                  driver to drive your car.
                </p>
              </div>
              <div className="space-y-2.5 text-sm">
                {[
                  { label: "Local / Hourly Drive (2+ hrs)", price: "From ₹499" },
                  { label: "One-Way City / Airport Drop", price: "From ₹899" },
                  { label: "Outstation Full Day Package", price: "From ₹1,400/day" },
                  { label: "Monthly / Permanent Retainer", price: "Custom SLA" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 transition-all duration-200 hover:translate-x-1 hover:border-emerald-200 hover:bg-emerald-50/50"
                  >
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="font-bold text-emerald-700">{row.price}</span>
                  </div>
                ))}
              </div>
              <Link
                href="/pricing"
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full",
                })}
              >
                View Full Rate Card
              </Link>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white lg:col-span-7">
            <CardContent className="flex h-full flex-col justify-between space-y-5 p-6">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  Home Base • Driver Phone Live GPS
                </span>
                <h3 className="text-xl font-bold text-slate-900">
                  Namakkal, Paramathi Velur &amp; the Kongu Highway Network
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Our acting drivers carry the DRIVARZ Driver App. Once your
                  driver verifies the 4-digit OTP and boards your car, their phone
                  streams live GPS continuously along NH-44, NH-544, NH-81 &amp;
                  SH-79 all the way to your drop point.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  "Namakkal",
                  "Paramathi Velur",
                  "Karur",
                  "Rasipuram",
                  "Tiruchengode",
                  "Kolli Hills",
                  "Salem",
                  "Erode",
                  "Tiruppur",
                  "Trichy",
                  "Mettur Dam",
                  "Dindigul",
                ].map((town) => (
                  <span
                    key={town}
                    className="cursor-default rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 hover:shadow-sm"
                  >
                    {town}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/customer/book"
                  className={buttonVariants({ variant: "accent" })}
                >
                  <MapPin className="h-4 w-4" />
                  Pin Ride on the Map
                </Link>
                <Link
                  href="/coverage"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Tamil Nadu Coverage
                </Link>
                <Link
                  href="/admin/live-map"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Admin Driver GPS Radar
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 24/7 HELPLINE & VISION BANNER */}
        <div className="mt-14 grid overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-white lg:grid-cols-12">
          <div className="flex flex-col justify-center space-y-3 p-8 sm:p-10 lg:col-span-8">
            <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
              24/7 Helpline &amp; Instant Dispatch
            </p>
            <h3 className="text-2xl font-bold sm:text-3xl">
              Need an Acting Driver Immediately? Call {brandConfig.supportPhone}
            </h3>
            <p className="max-w-2xl text-sm text-slate-300">
              Whether it is a 4 AM airport drop, a monthly permanent chauffeur
              plan, or corporate workshop pickup &amp; drop, our operations desk
              is ready around the clock.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/customer/book"
                className={buttonVariants({ variant: "accent" })}
              >
                Book Online Now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={toTelHref(brandConfig.supportPhone)}
                className={buttonVariants({
                  variant: "outlineDark",
                })}
              >
                <Phone className="h-4 w-4 text-emerald-400" />
                Call Dispatch Desk
              </a>
            </div>
          </div>
          <div className="flex flex-col justify-center bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-600 bg-[length:200%_200%] p-8 sm:p-10 lg:col-span-4" style={{ animation: "gradientShift 8s ease-in-out infinite" }}>
            <p className="text-xs font-bold tracking-wider uppercase text-emerald-100">
              Our Vision
            </p>
            <p className="mt-2 text-lg font-semibold leading-snug text-white">
              Delivering safe, punctual, and courteous acting drivers so every
              ride in your own car feels effortless.
            </p>
          </div>
        </div>
      </section>

      {/* 7. TESTIMONIALS */}
      <section className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
              Trusted by Car Owners
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Customer Testimonials
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Ananya S.",
                car: "Honda City ZX Automatic",
                quote:
                  "Booked a driver for a 5 AM airport drop in my own car. Rajesh arrived 10 minutes early, verified the OTP, and drove smoothly.",
              },
              {
                name: "Vikram M.",
                car: "Mercedes E-Class",
                quote:
                  "Knowing the driver is specifically certified for luxury automatics gives me complete peace of mind during back-to-back client meetings.",
              },
              {
                name: "Meenakshi R.",
                car: "Toyota Innova Hycross",
                quote:
                  "We hired an outstation acting driver for our family trip. Transparent daily allowance and courteous driving throughout.",
              },
            ].map((t) => (
              <Card key={t.name} className="spotlight group transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-200 hover:shadow-xl hover:shadow-amber-900/5">
                <CardContent className="p-6">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-4 w-4 fill-current transition-transform duration-300 group-hover:scale-125"
                        style={{ transitionDelay: `${idx * 50}ms` }}
                      />
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-700">
                    “{t.quote}”
                  </p>
                  <div className="mt-5 border-t border-slate-100 pt-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {t.name}
                    </p>
                    <p className="text-xs text-slate-500">{t.car}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 8. DRIVER REGISTRATION CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="group relative overflow-hidden rounded-2xl bg-slate-900 p-8 text-white sm:p-12">
          <img
            src="/images/legacy/9.webp"
            alt="Professional chauffeur opening car door"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 transition-all duration-[1200ms] group-hover:scale-105 group-hover:opacity-30"
          />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                Drive With Dignity • Keep 80% Earnings
              </span>
              <h2 className="text-2xl font-bold sm:text-3xl">
                Are You an Experienced Professional Driver?
              </h2>
              <p className="text-sm text-slate-200">
                No vehicle investment required. Drive premium customer cars,
                control your Online/Offline availability, and receive transparent
                bank payouts from our agency.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/driver/register"
                className={buttonVariants({ variant: "accent", size: "lg" })}
              >
                Apply as a Driver
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className={buttonVariants({
                  variant: "outlineDark",
                  size: "lg",
                })}
              >
                Driver Login
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section className="border-t border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Clear answers about how our Acting Driver Agency operates.
            </p>
          </div>

          <div className="mt-10">
            <FaqAccordion items={FAQS} />
          </div>
          <div className="mt-8 text-center">
            <Link href="/faq" className={buttonVariants({ variant: "outline" })}>
              View All FAQs
            </Link>
          </div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <PublicFooter />
    </div>
  );
}
