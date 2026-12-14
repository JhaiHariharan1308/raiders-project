import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const schema = z.object({
  availability: z.enum([
    "OFFLINE",
    "AVAILABLE",
    "RESERVED",
    "ASSIGNED",
    "ON_TRIP",
    "SUSPENDED",
  ]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = assertRole(await getCurrentSession(), ["DRIVER", "ADMIN"]);
    const { id } = await context.params;
    const body = await req.json();
    const input = schema.parse(body);
    const service = getAgencyService();
    const driver = await service.updateDriverAvailability(
      actor,
      id,
      input.availability
    );
    return ok({ driver });
  } catch (error) {
    return handleApiError(error);
  }
}
