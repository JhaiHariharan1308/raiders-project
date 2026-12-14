"use client";

import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export const RIDE_PREFERENCE_TAGS = [
  "Quiet Ride",
  "Friendly Conversation",
  "Request Previous Driver",
  "Senior Citizen Care",
  "Highway Specialist",
] as const;

export function toggleRidePreference(
  currentInstructions: string,
  tag: string
): string {
  const parts = currentInstructions
    .split("•")
    .map((p) => p.trim())
    .filter(Boolean);

  const exists = parts.some((p) => p.toLowerCase() === tag.toLowerCase());
  const next = exists
    ? parts.filter((p) => p.toLowerCase() !== tag.toLowerCase())
    : [...parts, tag];
  return next.join(" • ");
}

export function RidePreferencePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextValue: string) => void;
}) {
  const activeLower = value.toLowerCase();

  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600" />
        Customized Ride Preferences (Optional)
      </p>
      <div className="flex flex-wrap gap-1.5">
        {RIDE_PREFERENCE_TAGS.map((tag) => {
          const selected = activeLower.includes(tag.toLowerCase());
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onChange(toggleRidePreference(value, tag))}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                selected
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
              )}
            >
              {selected ? `✓ ${tag}` : `+ ${tag}`}
            </button>
          );
        })}
      </div>
    </div>
  );
}
