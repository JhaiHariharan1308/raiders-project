import { NextResponse } from "next/server";
import { AuthError } from "@/lib/auth/session";
import { ServiceError } from "@/lib/services/agency-service";
import { ZodError } from "zod";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { ok: false, error: { message: error.message, code: "AUTH_ERROR" } },
      { status: error.statusCode }
    );
  }
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { ok: false, error: { message: error.message, code: error.code } },
      { status: error.statusCode }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          message: error.issues[0]?.message || "Validation failed",
          code: "VALIDATION_ERROR",
          issues: error.issues,
        },
      },
      { status: 400 }
    );
  }
  const message =
    error instanceof Error ? error.message : "Unexpected server error";
  return NextResponse.json(
    { ok: false, error: { message, code: "INTERNAL_ERROR" } },
    { status: 500 }
  );
}
