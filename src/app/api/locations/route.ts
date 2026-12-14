import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { OPERATING_HUB } from "@/lib/domain/offline-map";
import { locationUpdateSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function GET(req: NextRequest) {
  try {
    const actor = assertRole(await getCurrentSession(), [
      "ADMIN",
      "DRIVER",
      "CUSTOMER",
    ]);
    const bookingId = req.nextUrl.searchParams.get("bookingId") || undefined;
    const simulate = req.nextUrl.searchParams.get("simulate") === "1";

    const service = getAgencyService();
    const locations = simulate
      ? await service.stepDemoFleetLocations(actor)
      : await service.getFleetLocations(actor, bookingId);

    const filtered =
      bookingId && actor.role === "CUSTOMER"
        ? locations.filter((l) => !l.bookingId || l.bookingId === bookingId)
        : locations;

    return ok({
      locations: filtered,
      hub: OPERATING_HUB,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = assertRole(await getCurrentSession(), ["DRIVER", "ADMIN"]);
    const body = await req.json();
    const input = locationUpdateSchema.parse(body);
    const service = getAgencyService();
    const location = await service.updateDriverLocation(actor, input);
    return ok({ location });
  } catch (error) {
    return handleApiError(error);
  }
}
