import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const { id } = await context.params;
    const service = getAgencyService();
    const notification = await service.markNotificationRead(actor, id);
    return ok({ notification });
  } catch (error) {
    return handleApiError(error);
  }
}
