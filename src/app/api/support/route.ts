import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { createSupportTicketSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const service = getAgencyService();
    const tickets = await service.getSupportTickets(actor);
    return ok({ tickets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const body = await req.json();
    const input = createSupportTicketSchema.parse(body);
    const service = getAgencyService();
    const ticket = await service.createSupportTicket(actor, input);
    return ok({ ticket }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
