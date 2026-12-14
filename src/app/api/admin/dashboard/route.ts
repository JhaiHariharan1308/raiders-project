import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const service = getAgencyService();
    const dashboard = await service.getAdminDashboard(admin);
    return ok(dashboard);
  } catch (error) {
    return handleApiError(error);
  }
}
