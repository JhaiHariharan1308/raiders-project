import { handleApiError, ok } from "@/lib/api/http";
import { getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return ok({ user: null, profile: null });
    }
    const service = getAgencyService();
    let profile: unknown = null;
    if (session.role === "CUSTOMER" && session.customerId) {
      profile = await service.getCustomerProfile(session.customerId);
    } else if (session.role === "DRIVER" && session.driverId) {
      const detail = await service.getDriverById(session, session.driverId);
      profile = detail?.driver ?? null;
    }
    return ok({ user: session, profile });
  } catch (error) {
    return handleApiError(error);
  }
}
