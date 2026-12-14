import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const service = getAgencyService();
    const logs = await service.getAuditLogs(admin);
    return ok({ logs });
  } catch (error) {
    return handleApiError(error);
  }
}
