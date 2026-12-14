"use client";

import * as React from "react";
import { MapPinned } from "lucide-react";
import { TamilNaduExplorer } from "./tamil-nadu-explorer";
import { useNearViewport } from "./use-tamil-nadu";

/** Mounts the (heavier) Tamil Nadu explorer only when the section scrolls near. */
export function HomeTamilNaduMap() {
  const { ref, near } = useNearViewport<HTMLDivElement>("600px");
  return (
    <div ref={ref} data-no-reveal>
      {near ? (
        <TamilNaduExplorer variant="compact" />
      ) : (
        <div className="flex h-[600px] items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-100 to-emerald-50">
          <MapPinned className="animate-float h-10 w-10 text-emerald-600" />
        </div>
      )}
    </div>
  );
}
