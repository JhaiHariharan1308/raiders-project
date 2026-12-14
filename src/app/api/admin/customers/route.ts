import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const service = getAgencyService();
    const customers = await service.getCustomers(admin);
    return ok({ customers });
  } catch (error) {
    return handleApiError(error);
  }
}
