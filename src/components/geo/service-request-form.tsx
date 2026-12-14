"use client";

import * as React from "react";
import { MessageCircle, Send } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SuccessCheck } from "@/components/motion/success-check";
import { DISTRICT_BY_ID, TAMIL_NADU_DISTRICTS } from "@/lib/geo/tamil-nadu";
import { brandConfig, toWhatsappHref } from "@/lib/config/brand";

interface Props {
  districtId: string;
  onClose: () => void;
}

/**
 * "Request service in my district" — submits through the existing public
 * contact endpoint (`POST /api/contact`, topic SERVICE_AREA_REQUEST).
 */
export function ServiceRequestForm({ districtId, onClose }: Props) {
  const [district, setDistrict] = React.useState(districtId);
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [town, setTown] = React.useState("");
  const [note, setNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [reference, setReference] = React.useState<string | null>(null);

  const districtName = DISTRICT_BY_ID[district]?.name ?? district;
  const message = `Service request for ${districtName} district${town ? `, ${town}` : ""}. ${note}`.trim();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          topic: "SERVICE_AREA_REQUEST",
          message: message.length >= 10 ? message : `${message} — please contact me.`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message || "Could not send your request");
      setReference(json.data.referenceId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={reference ? "Request received" : `Request drivers in ${districtName}`}
      description={reference ? undefined : "Tell us where you need an acting driver — our dispatch desk will call you back."}
    >
      {reference ? (
        <div className="space-y-4 text-center">
          <SuccessCheck />
          <p className="text-sm text-slate-700">
            Thanks{name ? `, ${name.split(" ")[0]}` : ""}! Your reference is{" "}
            <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono font-bold text-emerald-900">{reference}</span>.
          </p>
          <a
            href={toWhatsappHref(brandConfig.whatsappNumber, `Hello ${brandConfig.name}, ref ${reference}: ${message}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
          >
            <MessageCircle className="h-4 w-4" /> Follow up on WhatsApp
          </a>
          <div>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select id="sr-district" label="District *" value={district} onChange={(e) => setDistrict(e.target.value)}>
              {TAMIL_NADU_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Input id="sr-town" label="City / town" value={town} onChange={(e) => setTown(e.target.value)} placeholder="e.g. Kumbakonam" />
          </div>
          <Input id="sr-name" label="Your name *" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              id="sr-phone" label="Mobile *"
              required
              minLength={8}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
            />
            <Input id="sr-email" label="Email *" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <Textarea
            id="sr-note" label="What do you need?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Daily office driver, airport drops, outstation trips…"
          />
          {error && <p className="animate-slide-down text-xs font-medium text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={submitting}>
              <Send className="h-4 w-4" /> Send request
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
