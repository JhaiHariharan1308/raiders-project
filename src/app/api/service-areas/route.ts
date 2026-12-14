import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const toggleSchema = z.object({
  areaId: z.string().trim().min(1),
  active: z.boolean(),
});

export async function GET() {
  try {
    const service = getAgencyService();
    const areas = await service.getServiceAreas();
    return ok({ areas });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const body = await req.json();
    const input = toggleSchema.parse(body);
    const service = getAgencyService();
    const area = await service.toggleServiceArea(
      admin,
      input.areaId,
      input.active
    );
    return ok({ area });
  } catch (error) {
    return handleApiError(error);
  }
}
