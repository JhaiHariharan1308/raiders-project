import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { brandConfig } from "@/lib/config/brand";
import { TripType, VehicleCategory } from "@/lib/domain/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `${brandConfig.currencySymbol}${Number(amount || 0).toLocaleString(
    "en-IN"
  )}`;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTripType(type: TripType): string {
  switch (type) {
    case "ONE_WAY":
      return "One-Way";
    case "ROUND_TRIP":
      return "Round Trip";
    case "HOURLY":
      return "Hourly";
    case "OUTSTATION":
      return "Outstation";
  }
}

export function formatVehicleCategory(cat: VehicleCategory): string {
  switch (cat) {
    case "HATCHBACK":
      return "Hatchback";
    case "SEDAN":
      return "Sedan";
    case "SUV":
      return "SUV";
    case "LUXURY":
      return "Luxury";
    case "MPV":
      return "MPV";
  }
}
