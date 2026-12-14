import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const service = getAgencyService();
    const notifications = await service.getNotifications(actor);
    return ok({ notifications });
  } catch (error) {
    return handleApiError(error);
  }
}
