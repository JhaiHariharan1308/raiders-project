import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET(req: NextRequest) {
  try {
    const actor = assertRole(await getCurrentSession(), ["ADMIN", "DRIVER"]);
    const driverId = req.nextUrl.searchParams.get("driverId") || undefined;
    const service = getAgencyService();
    const earnings = await service.getDriverEarnings(actor, driverId);
    return ok({ earnings });
  } catch (error) {
    return handleApiError(error);
  }
}
