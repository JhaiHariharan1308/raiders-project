import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const payoutSchema = z.object({
  driverId: z.string().trim().min(1),
  payoutMethod: z.string().trim().min(2).default("BANK_TRANSFER"),
  referenceNumber: z.string().trim().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const actor = assertRole(await getCurrentSession(), ["ADMIN", "DRIVER"]);
    const driverId = req.nextUrl.searchParams.get("driverId") || undefined;
    const service = getAgencyService();
    const payouts = await service.getPayouts(actor, driverId);
    return ok({ payouts });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const body = await req.json();
    const input = payoutSchema.parse(body);
    const service = getAgencyService();
    const payout = await service.createOrApprovePayout(
      admin,
      input.driverId,
      input.payoutMethod,
      input.referenceNumber
    );
    return ok({ payout }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
