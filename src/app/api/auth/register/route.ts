import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { setSessionCookie } from "@/lib/auth/session";
import { customerRegisterSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = customerRegisterSchema.parse(body);
    const service = getAgencyService();
    const user = await service.registerCustomer({
      fullName: input.fullName,
      mobile: input.mobile,
      email: input.email,
      city: input.city,
      password: input.password,
    });
    await setSessionCookie(user);
    return ok({ user }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
