import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const driver = assertRole(await getCurrentSession(), ["DRIVER"]);
    const { id } = await context.params;
    const service = getAgencyService();
    const result = await service.acceptAssignment(driver, id);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
