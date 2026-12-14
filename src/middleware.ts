import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "drivarz_session";

function getEdgeKey(): Uint8Array {
  const secret = (process.env.AUTH_SESSION_SECRET || "").trim();
  const effective =
    secret.length >= 32
      ? secret
      : "drivarz-dev-ephemeral-secret-configure-AUTH_SESSION_SECRET-in-env";
  return new TextEncoder().encode(effective);
}

async function getRoleFromRequest(
  request: NextRequest
): Promise<"CUSTOMER" | "DRIVER" | "ADMIN" | null> {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getEdgeKey(), {
      algorithms: ["HS256"],
    });
    if (
      payload.role === "CUSTOMER" ||
      payload.role === "DRIVER" ||
      payload.role === "ADMIN"
    ) {
      return payload.role;
    }
    return null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public driver registration page without session
  if (pathname === "/driver/register") {
    return NextResponse.next();
  }

  const isCustomerPortal = pathname.startsWith("/customer");
  const isDriverPortal = pathname.startsWith("/driver");
  const isAdminPortal = pathname.startsWith("/admin");

  if (!isCustomerPortal && !isDriverPortal && !isAdminPortal) {
    return NextResponse.next();
  }

  const role = await getRoleFromRequest(request);
  if (!role) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isCustomerPortal && role !== "CUSTOMER" && role !== "ADMIN") {
    return NextResponse.redirect(
      new URL(role === "DRIVER" ? "/driver" : "/login", request.url)
    );
  }

  if (isDriverPortal && role !== "DRIVER" && role !== "ADMIN") {
    return NextResponse.redirect(
      new URL(role === "CUSTOMER" ? "/customer" : "/login", request.url)
    );
  }

  if (isAdminPortal && role !== "ADMIN") {
    return NextResponse.redirect(
      new URL(role === "DRIVER" ? "/driver" : "/customer", request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/customer/:path*", "/driver/:path*", "/admin/:path*"],
};
