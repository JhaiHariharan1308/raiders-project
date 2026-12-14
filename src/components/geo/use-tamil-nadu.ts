"use client";

import * as React from "react";
import {
  buildPlaceIndex,
  computeDistrictCoverage,
  loadTamilNaduGeo,
  withLocalPlaces,
  type DistrictCoverage,
  type PlaceIndex,
  type TamilNaduGeoBundle,
  type TnPlace,
} from "@/lib/geo/tamil-nadu";
import { NAMAKKAL_VELUR_OFFLINE_MAP, QUICK_PIN_TOWNS } from "@/lib/domain/offline-map";
import type { ServiceAreaRecord } from "@/lib/domain/types";

export interface TamilNaduData {
  bundle: TamilNaduGeoBundle | null;
  places: TnPlace[];
  index: PlaceIndex | null;
  serviceAreas: ServiceAreaRecord[];
  coverage: Record<string, DistrictCoverage> | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Loads Tamil Nadu boundaries + places (static files) and the agency's real
 * service areas from the backend (`GET /api/service-areas`, public), then
 * derives per-district coverage. Nothing is invented client-side.
 */
export function useTamilNaduData(enabled = true): TamilNaduData {
  const [bundle, setBundle] = React.useState<TamilNaduGeoBundle | null>(null);
  const [serviceAreas, setServiceAreas] = React.useState<ServiceAreaRecord[]>([]);
  const [loading, setLoading] = React.useState(enabled);
  const [error, setError] = React.useState<string | null>(null);
  const [nonce, setNonce] = React.useState(0);

  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      loadTamilNaduGeo(),
      fetch("/api/service-areas", { cache: "no-store" })
        .then((r) => r.json())
        .then((json) => (json?.ok ? (json.data?.areas as ServiceAreaRecord[]) : []))
        .catch(() => [] as ServiceAreaRecord[]),
    ])
      .then(([geo, areas]) => {
        if (cancelled) return;
        setBundle(geo);
        setServiceAreas(areas ?? []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load Tamil Nadu map data");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, nonce]);

  const places = React.useMemo(() => {
    if (!bundle) return [];
    const local = [
      ...NAMAKKAL_VELUR_OFFLINE_MAP.places
        .filter((p) => p.kind !== "hub" || p.name !== "DRIVARZ Hub")
        .map((p) => ({ name: p.name, lat: p.lat, lon: p.lon })),
      ...QUICK_PIN_TOWNS.map((t) => ({ name: t.shortName, lat: t.lat, lon: t.lon })),
    ];
    return withLocalPlaces(bundle.places, local, bundle.districts);
  }, [bundle]);

  const index = React.useMemo(() => (places.length ? buildPlaceIndex(places) : null), [places]);

  const coverage = React.useMemo(
    () => (index ? computeDistrictCoverage(serviceAreas, index) : null),
    [index, serviceAreas]
  );

  return {
    bundle,
    places,
    index,
    serviceAreas,
    coverage,
    loading,
    error,
    reload: () => setNonce((n) => n + 1),
  };
}

export type ViewerRole = "ANON" | "CUSTOMER" | "DRIVER" | "ADMIN";

/** Lightweight session probe; anonymous visitors simply get "ANON". */
export function useViewerRole(): { role: ViewerRole; ready: boolean } {
  const [role, setRole] = React.useState<ViewerRole>("ANON");
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const r = json?.data?.user?.role;
        if (!cancelled && (r === "CUSTOMER" || r === "DRIVER" || r === "ADMIN")) setRole(r);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return { role, ready };
}

/** Mounts children only once the element scrolls near the viewport (lazy map loading). */
export function useNearViewport<T extends HTMLElement>(rootMargin = "400px") {
  const ref = React.useRef<T | null>(null);
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near, rootMargin]);
  return { ref, near };
}
