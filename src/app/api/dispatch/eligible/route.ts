import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { ServiceError } from "@/lib/services/agency-service";

export async function GET(req: NextRequest) {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const bookingId = req.nextUrl.searchParams.get("bookingId");
    if (!bookingId) {
      throw new ServiceError("bookingId query param is required", 400);
    }
    const service = getAgencyService();
    const candidates = await service.getEligibleDrivers(admin, bookingId);
    return ok({ candidates });
  } catch (error) {
    return handleApiError(error);
  }
}
