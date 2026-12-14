import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { tripActionSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(req: NextRequest) {
  try {
    const driver = assertRole(await getCurrentSession(), ["DRIVER"]);
    const body = await req.json();
    const input = tripActionSchema.parse(body);
    const service = getAgencyService();
    const result = await service.performTripAction(driver, input);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
