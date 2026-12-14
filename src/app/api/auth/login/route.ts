import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { setSessionCookie } from "@/lib/auth/session";
import { loginSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = loginSchema.parse(body);
    const service = getAgencyService();
    const user = await service.authenticateUser(
      input.identifier,
      input.password
    );
    await setSessionCookie(user);
    return ok({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
