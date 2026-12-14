import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "ADMIN",
      "DRIVER",
      "CUSTOMER",
    ]);
    const service = getAgencyService();
    const trips = await service.getTrips(actor);
    return ok({ trips });
  } catch (error) {
    return handleApiError(error);
  }
}
