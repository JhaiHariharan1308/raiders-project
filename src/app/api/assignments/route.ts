import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET(req: NextRequest) {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "ADMIN",
      "DRIVER",
      "CUSTOMER",
    ]);
    const bookingId = req.nextUrl.searchParams.get("bookingId") || undefined;
    const service = getAgencyService();
    const assignments = await service.getAssignmentHistory(actor, bookingId);
    return ok({ assignments });
  } catch (error) {
    return handleApiError(error);
  }
}
