import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { rateBookingSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const customer = assertRole(await getCurrentSession(), ["CUSTOMER", "ADMIN"]);
    const { id } = await context.params;
    const body = await req.json();
    const input = rateBookingSchema.parse({ ...body, bookingId: id });
    const service = getAgencyService();
    const booking = await service.rateBooking(customer, input);
    return ok({ booking });
  } catch (error) {
    return handleApiError(error);
  }
}
