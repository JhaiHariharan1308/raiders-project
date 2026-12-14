import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { driverRejectSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const driver = assertRole(await getCurrentSession(), ["DRIVER"]);
    const { id } = await context.params;
    const body = await req.json();
    const input = driverRejectSchema.parse({ ...body, assignmentId: id });
    const service = getAgencyService();
    const result = await service.rejectAssignment(
      driver,
      input.assignmentId,
      input.reason,
      input.notes
    );
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
