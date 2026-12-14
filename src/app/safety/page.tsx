import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { FileLock2, KeyRound, ShieldCheck, UserCheck, AlertTriangle } from "lucide-react";

export default function SafetyPage() {
  const pillars = [
    {
      icon: UserCheck,
      title: "Multi-Stage Driver Verification",
      desc: "Drivers must pass commercial driving licence validation, residential address verification, and emergency contact checks before dispatch approval.",
    },
    {
      icon: FileLock2,
      title: "Restricted Google Drive Document Vault",
      desc: "Driver identity and licence documents are stored with private, agency-only access — never exposed via public URLs.",
    },
    {
      icon: KeyRound,
      title: "4-Digit Pickup OTP Handover",
      desc: "Trips cannot be started in the backend unless the driver submits the exact Pickup OTP issued to the customer.",
    },
    {
      icon: ShieldCheck,
      title: "Automated Eligibility Enforcement",
      desc: "Suspended drivers, expired licences, or drivers lacking Automatic/Luxury certification are blocked at the API level.",
    },
    {
      icon: AlertTriangle,
      title: "24/7 Incident & Safety Escalation",
      desc: "Dedicated Safety Issue tickets and audit logs track every dispatch, cancellation, and trip milestone.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Trust & Governance
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Safety & Driver Verification Standards
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Handing over your personal vehicle keys requires absolute trust.
            Here is how we enforce safety both operationally and in software.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {pillars.map((p) => (
            <Card key={p.title}>
              <CardContent className="p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
                  <p.icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">
                  {p.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {p.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
