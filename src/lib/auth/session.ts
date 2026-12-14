import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { getServerEnv } from "@/lib/config/env";
import { SessionUser, UserRole } from "@/lib/domain/types";

function getJwtKey(): Uint8Array {
  const { authSecret } = getServerEnv();
  return new TextEncoder().encode(authSecret);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  const { authSessionTtlHours } = getServerEnv();
  return new SignJWT({
    userId: user.userId,
    role: user.role,
    fullName: user.fullName,
    email: user.email,
    mobile: user.mobile,
    customerId: user.customerId,
    driverId: user.driverId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.userId)
    .setIssuedAt()
    .setExpirationTime(`${authSessionTtlHours}h`)
    .sign(getJwtKey());
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtKey(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.userId !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.fullName !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      role: payload.role as UserRole,
      fullName: payload.fullName,
      email: payload.email,
      mobile: typeof payload.mobile === "string" ? payload.mobile : "",
      customerId:
        typeof payload.customerId === "string" ? payload.customerId : undefined,
      driverId:
        typeof payload.driverId === "string" ? payload.driverId : undefined,
    };
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  const { authCookieName } = getServerEnv();
  const cookieStore = await cookies();
  const token = cookieStore.get(authCookieName)?.value;
  return verifySessionToken(token);
}

const isSecureCookie =
  process.env.COOKIE_SECURE === "true" ||
  process.env.VERCEL === "1" ||
  (process.env.NEXT_PUBLIC_APP_URL || "").startsWith("https://");

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const { authCookieName, authSessionTtlHours } = getServerEnv();
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(authCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie,
    path: "/",
    maxAge: authSessionTtlHours * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const { authCookieName } = getServerEnv();
  const cookieStore = await cookies();
  cookieStore.set(authCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie,
    path: "/",
    maxAge: 0,
  });
}

export function assertRole(
  session: SessionUser | null,
  allowedRoles: UserRole[]
): SessionUser {
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  if (!allowedRoles.includes(session.role)) {
    throw new AuthError(
      `Forbidden: ${session.role} role is not permitted for this operation`,
      403
    );
  }
  return session;
}

export class AuthError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 401) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
  }
}
