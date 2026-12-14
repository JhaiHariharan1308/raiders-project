import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { cancelBookingSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const input = cancelBookingSchema.parse({ ...body, bookingId: id });
    const service = getAgencyService();
    const booking = await service.cancelBooking(
      session,
      input.bookingId,
      input.reason
    );
    return ok({ booking });
  } catch (error) {
    return handleApiError(error);
  }
}
