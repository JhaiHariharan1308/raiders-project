import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { recordPaymentSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const actor = assertRole(await getCurrentSession(), ["ADMIN", "CUSTOMER"]);
    const service = getAgencyService();
    const payments = await service.getPayments(actor);
    return ok({ payments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = assertRole(await getCurrentSession(), ["ADMIN", "CUSTOMER"]);
    const body = await req.json();
    const input = recordPaymentSchema.parse(body);
    const service = getAgencyService();
    const result = await service.recordOrUpdatePayment(actor, input);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
