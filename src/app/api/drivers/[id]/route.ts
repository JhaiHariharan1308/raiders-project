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
    const session = assertRole(await getCurrentSession(), ["ADMIN", "DRIVER"]);
    const { id } = await context.params;
    const service = getAgencyService();
    const detail = await service.getDriverById(session, id);
    if (!detail) {
      throw new ServiceError("Driver not found", 404, "NOT_FOUND");
    }
    return ok(detail);
  } catch (error) {
    return handleApiError(error);
  }
}
