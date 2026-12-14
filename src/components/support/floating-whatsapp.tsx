"use client";

import * as React from "react";
import { MessageCircle } from "lucide-react";
import { brandConfig, toWhatsappHref } from "@/lib/config/brand";

export function FloatingWhatsAppButton() {
  const href = toWhatsappHref(
    brandConfig.whatsappNumber,
    `Hello ${brandConfig.name}, I would like to book an acting driver.`
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${brandConfig.name} on WhatsApp`}
      className="group animate-pop-in fixed right-4 bottom-4 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-3 text-sm font-semibold text-white shadow-lg shadow-emerald-700/30 ring-2 ring-white transition-all duration-300 hover:-translate-y-0.5 hover:scale-105 hover:bg-emerald-700 hover:shadow-xl xl:px-4"
    >
      <span
        aria-hidden="true"
        className="animate-ping-soft pointer-events-none absolute inset-0 rounded-full bg-emerald-500"
      />
      <MessageCircle className="relative h-5 w-5 fill-current transition-transform duration-300 group-hover:rotate-12" />
      <span className="relative hidden xl:inline">WhatsApp Book</span>
    </a>
  );
}
