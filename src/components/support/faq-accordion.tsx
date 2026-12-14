"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FaqItem {
  q: string;
  a: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className={cn(
              "rounded-xl border transition-all duration-300",
              isOpen
                ? "border-emerald-300 bg-white shadow-md shadow-emerald-900/5"
                : "border-slate-200 bg-white/80 hover:-translate-y-px hover:border-emerald-200 hover:shadow-sm"
            )}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span
                className={cn(
                  "text-sm font-semibold transition-colors sm:text-base",
                  isOpen ? "text-emerald-800" : "text-slate-900 group-hover:text-emerald-800"
                )}
              >
                {item.q}
              </span>
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-300",
                  isOpen
                    ? "rotate-180 bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-500 group-hover:bg-emerald-50 group-hover:text-emerald-700"
                )}
              >
                <ChevronDown className="h-4 w-4" />
              </span>
            </button>
            <div className="collapse-grid" data-open={isOpen} aria-hidden={!isOpen}>
              <div>
                <div className="border-t border-slate-100 px-5 pt-3 pb-4 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
