import { getBackendStatusSummary } from "@/lib/config/env";
import { ok } from "@/lib/api/http";

export async function GET() {
  return ok(getBackendStatusSummary());
}
