import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const schema = z.object({
  status: z.enum([
    "REGISTERED",
    "PROFILE_INCOMPLETE",
    "DOCUMENTS_PENDING",
    "UNDER_REVIEW",
    "APPROVED",
    "REJECTED",
    "SUSPENDED",
    "INACTIVE",
  ]),
  notes: z.string().trim().max(400).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const { id } = await context.params;
    const body = await req.json();
    const input = schema.parse(body);
    const service = getAgencyService();
    const driver = await service.updateDriverRegistrationStatus(
      admin,
      id,
      input.status,
      input.notes
    );
    return ok({ driver });
  } catch (error) {
    return handleApiError(error);
  }
}
