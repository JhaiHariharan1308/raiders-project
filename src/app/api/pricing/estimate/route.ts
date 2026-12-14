import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { calculateBackendFare, selectPricingRule } from "@/lib/domain/pricing";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const estimateSchema = z.object({
  tripType: z.enum(["ONE_WAY", "ROUND_TRIP", "HOURLY", "OUTSTATION"]),
  vehicleCategory: z.enum(["HATCHBACK", "SEDAN", "SUV", "LUXURY", "MPV"]),
  estimatedHours: z.coerce.number().min(1).max(240),
  estimatedDistanceKm: z.coerce.number().min(1).max(3000),
  pickupTime: z.string().default("10:00"),
  extraStopsCount: z.coerce.number().int().min(0).max(5).default(0),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = estimateSchema.parse(body);
    const service = getAgencyService();
    const rules = await service.getPricingRules();
    const rule = selectPricingRule(
      rules,
      input.tripType,
      input.vehicleCategory
    );
    const fare = calculateBackendFare({
      ...input,
      rule,
    });
    return ok({
      fare,
      breakdown: fare,
      ruleName: rule.name,
      rule: { ruleId: rule.ruleId, name: rule.name },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
