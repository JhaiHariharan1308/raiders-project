import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { pricingRuleUpdateSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const service = getAgencyService();
    const rules = await service.getPricingRules();
    return ok({ rules });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const body = await req.json();
    const input = pricingRuleUpdateSchema.parse(body);
    const service = getAgencyService();
    const existing = (await service.getPricingRules()).find(
      (r) => r.ruleId === input.ruleId
    );
    if (!existing) {
      return handleApiError(new Error("Pricing rule not found"));
    }
    const updated = await service.updatePricingRule(admin, {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    });
    return ok({ rule: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
