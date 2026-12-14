import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { contactInquirySchema } from "@/lib/domain/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const inquiry = contactInquirySchema.parse(body);
    return ok(
      {
        received: true,
        referenceId: `INQ-${Date.now().toString(36).toUpperCase()}`,
        topic: inquiry.topic,
        message:
          "Thank you for contacting DRIVARZ. Our dispatch desk will reach out shortly.",
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
