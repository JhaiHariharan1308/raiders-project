import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { ServiceError } from "@/lib/services/agency-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const { id } = await context.params;
    const service = getAgencyService();
    const booking = await service.getBookingById(session, id);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }
    return ok({ booking });
  } catch (error) {
    return handleApiError(error);
  }
}
