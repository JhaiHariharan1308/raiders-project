import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { assignDriverSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(req: NextRequest) {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const body = await req.json();
    const input = assignDriverSchema.parse(body);
    const service = getAgencyService();
    const result = await service.reassignDriver(
      admin,
      input.bookingId,
      input.driverId,
      input.notes
    );
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
