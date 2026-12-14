"use client";

import * as React from "react";
import { Building2, Landmark, Loader2, MapPin, Search, X } from "lucide-react";
import {
  DISTRICT_BY_ID,
  loadTamilNaduGeo,
  locateDistrict,
  searchTamilNadu,
  type DistrictCollection,
  type PlaceSearchResult,
  type TnPlace,
} from "@/lib/geo/tamil-nadu";
import { searchRealPlaces } from "@/lib/domain/google-maps";
import { cn } from "@/lib/utils";

export interface SelectedPlace {
  label: string;
  lat: number;
  lon: number;
  districtId: string | null;
  kind: PlaceSearchResult["kind"] | "address";
}

interface PlaceAutocompleteProps {
  id: string;
  label?: string;
  value: string;
  onChange: (text: string) => void;
  onSelect: (place: SelectedPlace) => void;
  places?: TnPlace[];
  districts?: DistrictCollection | null;
  placeholder?: string;
  error?: string;
  hint?: string;
  inputClassName?: string;
  /** Also query OpenStreetMap Nominatim for street-level addresses. */
  remote?: boolean;
  accent?: "emerald" | "red" | "violet";
  required?: boolean;
}

type Option = SelectedPlace & { sublabel: string };

const KIND_ICON = {
  district: Landmark,
  city: Building2,
  town: Building2,
  local: MapPin,
  address: MapPin,
} as const;

export function PlaceAutocomplete({
  id,
  label,
  value,
  onChange,
  onSelect,
  places: placesProp,
  districts: districtsProp,
  placeholder = "Search district, city, town or street…",
  error,
  hint,
  inputClassName,
  remote = true,
  accent = "emerald",
  required,
}: PlaceAutocompleteProps) {
  const listId = `${id}-listbox`;
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const [typed, setTyped] = React.useState(false);
  const [remoteOpts, setRemoteOpts] = React.useState<Option[]>([]);
  const [loadingRemote, setLoadingRemote] = React.useState(false);
  const [lazy, setLazy] = React.useState<{ places: TnPlace[]; districts: DistrictCollection } | null>(null);
  const blurTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const places = placesProp ?? lazy?.places ?? [];
  const districts = districtsProp ?? lazy?.districts ?? null;

  const ensureData = () => {
    if (placesProp || lazy) return;
    loadTamilNaduGeo()
      .then((b) => setLazy({ places: b.places, districts: b.districts }))
      .catch(() => undefined);
  };

  const localOpts: Option[] = React.useMemo(() => {
    if (!typed) return [];
    return searchTamilNadu(value, places, 6).map((r) => ({
      label: r.kind === "district" ? r.label : `${r.label}, ${DISTRICT_BY_ID[r.districtId]?.name ?? ""}`,
      sublabel: r.sublabel,
      lat: r.lat,
      lon: r.lon,
      districtId: r.districtId,
      kind: r.kind,
    }));
  }, [value, places, typed]);

  React.useEffect(() => {
    if (!remote || !typed || value.trim().length < 3) {
      setRemoteOpts([]);
      return;
    }
    let cancelled = false;
    setLoadingRemote(true);
    const t = setTimeout(async () => {
      const res = await searchRealPlaces(value, 6);
      if (cancelled) return;
      setRemoteOpts(
        res.map((r) => {
          const d = districts ? locateDistrict(r.lat, r.lon, districts) : null;
          return {
            label: r.label,
            sublabel: d ? `Address • ${DISTRICT_BY_ID[d]?.name} district` : "Address • outside Tamil Nadu",
            lat: r.lat,
            lon: r.lon,
            districtId: d,
            kind: "address" as const,
          };
        })
      );
      setLoadingRemote(false);
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(t);
      setLoadingRemote(false);
    };
  }, [value, remote, typed, districts]);

  const options = React.useMemo(() => {
    const seen = new Set(localOpts.map((o) => o.label.toLowerCase()));
    return [...localOpts, ...remoteOpts.filter((o) => !seen.has(o.label.toLowerCase()))].slice(0, 10);
  }, [localOpts, remoteOpts]);

  const showList = open && typed && (options.length > 0 || loadingRemote);

  const choose = (opt: Option) => {
    onChange(opt.label);
    onSelect({ label: opt.label, lat: opt.lat, lon: opt.lon, districtId: opt.districtId, kind: opt.kind });
    setTyped(false);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showList && (e.key === "ArrowDown" || e.key === "ArrowUp") && value.trim().length >= 2) {
      setTyped(true);
      setOpen(true);
      return;
    }
    if (!showList) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0 && options[active]) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  };

  const ring =
    accent === "red"
      ? "focus-within:border-red-500 focus-within:ring-red-500/20"
      : accent === "violet"
        ? "focus-within:border-violet-500 focus-within:ring-violet-500/20"
        : "focus-within:border-emerald-600 focus-within:ring-emerald-600/20";

  return (
    <div className="relative space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-slate-700">
          {label}
        </label>
      )}
      <div
        className={cn(
          "flex items-center gap-2 rounded-lg border bg-white px-3 transition-all duration-200 focus-within:ring-2 hover:border-slate-300",
          error ? "border-red-500" : "border-slate-200",
          ring
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-invalid={Boolean(error) || undefined}
          autoComplete="off"
          required={required}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            ensureData();
            setOpen(true);
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 150);
          }}
          onChange={(e) => {
            ensureData();
            onChange(e.target.value);
            setTyped(true);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "h-10 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none",
            inputClassName
          )}
        />
        {loadingRemote && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" aria-hidden="true" />}
        {value && (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => {
              onChange("");
              setTyped(false);
            }}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="animate-slide-down absolute right-0 left-0 z-[600] mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-2xl backdrop-blur-md"
          onMouseDown={() => clearTimeout(blurTimer.current)}
        >
          {options.map((opt, i) => {
            const Icon = KIND_ICON[opt.kind];
            return (
              <li
                key={`${opt.label}-${opt.lat}-${i}`}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(opt)}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors",
                  i === active ? "bg-emerald-50 text-emerald-900" : "text-slate-800 hover:bg-slate-50"
                )}
              >
                <Icon
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0",
                    opt.kind === "district" ? "text-amber-600" : opt.kind === "address" ? "text-violet-600" : "text-emerald-600"
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{opt.label}</span>
                  <span className="block truncate text-[11px] text-slate-500">{opt.sublabel}</span>
                </span>
              </li>
            );
          })}
          {loadingRemote && options.length === 0 && (
            <li className="px-3 py-2 text-xs text-slate-500">Searching streets &amp; landmarks…</li>
          )}
        </ul>
      )}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="animate-slide-down text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
