import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const session = assertRole(await getCurrentSession(), ["ADMIN", "DRIVER"]);
    const service = getAgencyService();
    const drivers = await service.getDrivers(session);
    return ok({ drivers });
  } catch (error) {
    return handleApiError(error);
  }
}
