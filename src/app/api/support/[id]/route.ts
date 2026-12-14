import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const updateSchema = z.object({
  message: z.string().trim().min(1).max(1500).optional(),
  status: z
    .enum([
      "OPEN",
      "IN_PROGRESS",
      "WAITING_FOR_CUSTOMER",
      "RESOLVED",
      "CLOSED",
    ])
    .optional(),
  resolutionNotes: z.string().trim().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const input = updateSchema.parse(body);
    const service = getAgencyService();
    const ticket = await service.replyOrUpdateSupportTicket(actor, id, input);
    return ok({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}
