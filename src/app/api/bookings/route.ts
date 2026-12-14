import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { createBookingSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function GET() {
  try {
    const session = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const service = getAgencyService();
    const bookings = await service.getBookings(session);
    return ok({ bookings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "ADMIN",
    ]);
    const body = await req.json();
    const input = createBookingSchema.parse(body);
    const service = getAgencyService();
    const booking = await service.createBooking(session, input);
    return ok({ booking }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
