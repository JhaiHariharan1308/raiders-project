import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const schema = z.object({
  verificationStatus: z.enum(["VERIFIED", "REJECTED"]),
  rejectionReason: z.string().trim().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ docId: string }> }
) {
  try {
    const admin = assertRole(await getCurrentSession(), ["ADMIN"]);
    const { docId } = await context.params;
    const body = await req.json();
    const input = schema.parse(body);
    const service = getAgencyService();
    const document = await service.reviewDriverDocument(
      admin,
      docId,
      input.verificationStatus,
      input.rejectionReason
    );
    return ok({ document });
  } catch (error) {
    return handleApiError(error);
  }
}
