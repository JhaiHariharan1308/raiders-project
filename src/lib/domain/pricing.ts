import {
  BookingStatus,
  FareBreakdown,
  PricingRuleRecord,
  TripType,
  VehicleCategory,
} from "./types";

export interface FareCalculationInput {
  tripType: TripType;
  vehicleCategory: VehicleCategory;
  estimatedHours: number;
  estimatedDistanceKm: number;
  pickupTime: string; // HH:mm
  extraStopsCount: number;
  waitingMinutes?: number;
  discount?: number;
  rule?: PricingRuleRecord;
}

export const DEFAULT_PRICING_RULES: PricingRuleRecord[] = [
  {
    ruleId: "PRC-ONEWAY-SEDAN",
    name: "City One-Way (Standard / Sedan)",
    tripType: "ONE_WAY",
    vehicleCategory: "SEDAN",
    baseFare: 349,
    perHourRate: 180,
    perKmRate: 14,
    includedHours: 2,
    includedKm: 15,
    nightChargeFlat: 150,
    outstationPerDayAllowance: 400,
    extraStopCharge: 75,
    waitingChargePer15Min: 50,
    taxPercent: 5,
    convenienceFee: 29,
    commissionPercent: 20,
    cancellationFeeBeforeAssign: 0,
    cancellationFeeAfterAssign: 100,
    cancellationFeeEnRoute: 150,
    cancellationFeeArrived: 250,
    active: true,
    updatedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    ruleId: "PRC-ROUNDTRIP-SEDAN",
    name: "Round Trip (City / Airport)",
    tripType: "ROUND_TRIP",
    vehicleCategory: "SEDAN",
    baseFare: 499,
    perHourRate: 165,
    perKmRate: 12,
    includedHours: 4,
    includedKm: 30,
    nightChargeFlat: 150,
    outstationPerDayAllowance: 400,
    extraStopCharge: 75,
    waitingChargePer15Min: 50,
    taxPercent: 5,
    convenienceFee: 29,
    commissionPercent: 20,
    cancellationFeeBeforeAssign: 0,
    cancellationFeeAfterAssign: 100,
    cancellationFeeEnRoute: 175,
    cancellationFeeArrived: 250,
    active: true,
    updatedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    ruleId: "PRC-HOURLY-ANY",
    name: "Hourly Chauffeur Package",
    tripType: "HOURLY",
    vehicleCategory: "HATCHBACK",
    baseFare: 299,
    perHourRate: 170,
    perKmRate: 0,
    includedHours: 2,
    includedKm: 20,
    nightChargeFlat: 150,
    outstationPerDayAllowance: 400,
    extraStopCharge: 60,
    waitingChargePer15Min: 40,
    taxPercent: 5,
    convenienceFee: 25,
    commissionPercent: 20,
    cancellationFeeBeforeAssign: 0,
    cancellationFeeAfterAssign: 75,
    cancellationFeeEnRoute: 150,
    cancellationFeeArrived: 200,
    active: true,
    updatedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    ruleId: "PRC-OUTSTATION-SUV",
    name: "Outstation Multi-Day Driver",
    tripType: "OUTSTATION",
    vehicleCategory: "SUV",
    baseFare: 1199,
    perHourRate: 150,
    perKmRate: 8,
    includedHours: 12,
    includedKm: 150,
    nightChargeFlat: 250,
    outstationPerDayAllowance: 500,
    extraStopCharge: 100,
    waitingChargePer15Min: 60,
    taxPercent: 5,
    convenienceFee: 49,
    commissionPercent: 20,
    cancellationFeeBeforeAssign: 0,
    cancellationFeeAfterAssign: 200,
    cancellationFeeEnRoute: 300,
    cancellationFeeArrived: 400,
    active: true,
    updatedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    ruleId: "PRC-LUXURY-PREMIUM",
    name: "Luxury & Executive Car Specialist",
    tripType: "HOURLY",
    vehicleCategory: "LUXURY",
    baseFare: 699,
    perHourRate: 280,
    perKmRate: 16,
    includedHours: 2,
    includedKm: 20,
    nightChargeFlat: 250,
    outstationPerDayAllowance: 650,
    extraStopCharge: 120,
    waitingChargePer15Min: 90,
    taxPercent: 5,
    convenienceFee: 49,
    commissionPercent: 20,
    cancellationFeeBeforeAssign: 0,
    cancellationFeeAfterAssign: 150,
    cancellationFeeEnRoute: 250,
    cancellationFeeArrived: 350,
    active: true,
    updatedAt: "2026-11-01T00:00:00.000Z",
  },
];

const VEHICLE_MULTIPLIER: Record<VehicleCategory, number> = {
  HATCHBACK: 1.0,
  SEDAN: 1.05,
  MPV: 1.15,
  SUV: 1.2,
  LUXURY: 1.45,
};

export function selectPricingRule(
  rules: PricingRuleRecord[],
  tripType: TripType,
  vehicleCategory: VehicleCategory
): PricingRuleRecord {
  const activeRules = rules.filter((r) => r.active);
  const exact = activeRules.find(
    (r) => r.tripType === tripType && r.vehicleCategory === vehicleCategory
  );
  if (exact) return exact;

  const byTripType = activeRules.find((r) => r.tripType === tripType);
  if (byTripType) return byTripType;

  return activeRules[0] || DEFAULT_PRICING_RULES[0];
}

export function isNightTime(pickupTime: string): boolean {
  const [hourStr] = pickupTime.split(":");
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return false;
  return hour >= 22 || hour < 6;
}

export function calculateBackendFare(input: FareCalculationInput): FareBreakdown {
  const rule =
    input.rule ||
    selectPricingRule(DEFAULT_PRICING_RULES, input.tripType, input.vehicleCategory);

  const multiplier =
    rule.vehicleCategory === input.vehicleCategory
      ? 1
      : VEHICLE_MULTIPLIER[input.vehicleCategory] || 1;

  const hours = Math.max(1, Math.round(input.estimatedHours));
  const distanceKm = Math.max(1, Math.round(input.estimatedDistanceKm));

  const baseFare = Math.round(rule.baseFare * multiplier);
  const extraHours = Math.max(0, hours - rule.includedHours);
  const extraKm = Math.max(0, distanceKm - rule.includedKm);

  const hourlyCharge =
    input.tripType === "HOURLY" || extraHours > 0
      ? Math.round(extraHours * rule.perHourRate * multiplier)
      : 0;

  const distanceCharge =
    rule.perKmRate > 0 ? Math.round(extraKm * rule.perKmRate) : 0;

  const durationCharge =
    input.tripType === "OUTSTATION"
      ? Math.round(Math.max(1, Math.ceil(hours / 24)) * 250)
      : 0;

  const waitingBlocks = Math.floor((input.waitingMinutes || 0) / 15);
  const waitingCharges = waitingBlocks * rule.waitingChargePer15Min;

  const nightCharges = isNightTime(input.pickupTime) ? rule.nightChargeFlat : 0;

  const outstationDays =
    input.tripType === "OUTSTATION" ? Math.max(1, Math.ceil(hours / 24)) : 0;
  const outstationCharges =
    input.tripType === "OUTSTATION" ? outstationDays * 300 : 0;
  const driverAllowance =
    input.tripType === "OUTSTATION"
      ? outstationDays * rule.outstationPerDayAllowance
      : 0;

  const extraStopsCharge =
    Math.max(0, input.extraStopsCount) * rule.extraStopCharge;

  const discount = Math.max(0, Math.round(input.discount || 0));
  const subtotalBeforeFees = Math.max(
    0,
    baseFare +
      distanceCharge +
      durationCharge +
      hourlyCharge +
      waitingCharges +
      nightCharges +
      outstationCharges +
      driverAllowance +
      extraStopsCharge -
      discount
  );

  const taxes = Math.round((subtotalBeforeFees * rule.taxPercent) / 100);
  const convenienceFee = rule.convenienceFee;
  const grossTotal = subtotalBeforeFees + taxes + convenienceFee;

  const commissionBase = Math.max(0, grossTotal - taxes - convenienceFee);
  const commissionRatePercent = rule.commissionPercent;
  const agencyCommission = Math.round(
    (commissionBase * commissionRatePercent) / 100
  );
  const driverEarning = Math.max(0, commissionBase - agencyCommission);

  return {
    baseFare,
    distanceCharge,
    durationCharge,
    hourlyCharge,
    waitingCharges,
    nightCharges,
    outstationCharges,
    driverAllowance,
    extraStopsCharge,
    cancellationFee: 0,
    discount,
    taxes,
    convenienceFee,
    grossTotal,
    commissionRatePercent,
    agencyCommission,
    driverEarning,
    currency: "INR",
  };
}

export function calculateCancellationFee(
  statusAtCancellation: BookingStatus,
  rule: PricingRuleRecord
): number {
  switch (statusAtCancellation) {
    case "DRAFT":
    case "PENDING_VERIFICATION":
    case "BOOKING_RECEIVED":
    case "PENDING_ASSIGNMENT":
    case "NO_DRIVER_AVAILABLE":
      return rule.cancellationFeeBeforeAssign;
    case "DRIVER_ASSIGNED":
    case "DRIVER_ACCEPTED":
      return rule.cancellationFeeAfterAssign;
    case "DRIVER_EN_ROUTE":
      return rule.cancellationFeeEnRoute;
    case "DRIVER_ARRIVED":
      return rule.cancellationFeeArrived;
    default:
      return rule.cancellationFeeAfterAssign;
  }
}
