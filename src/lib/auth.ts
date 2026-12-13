import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAuthConfig } from "./env";
import { jsonError } from "./http";

export const ADMIN_COOKIE = "sf_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const ISSUER = "sankofa-find";
const AUDIENCE = "sankofa-find-admin";

function signingKey(): Uint8Array {
  return new TextEncoder().encode(getAuthConfig().SESSION_SECRET);
}

async function sha256(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let difference = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  }
  return difference === 0;
}

const BCRYPT_PREFIX = /^\$2[aby]\$\d{2}\$/;

/**
 * ADMIN_PASSWORD may be plain text (compared in constant time via SHA-256 digests) or a bcrypt hash.
 * Plain text is the default because bcrypt is CPU heavy and can exceed the free Workers CPU budget.
 */
export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const { ADMIN_PASSWORD } = getAuthConfig();
  if (BCRYPT_PREFIX.test(ADMIN_PASSWORD)) {
    return bcrypt.compare(candidate, ADMIN_PASSWORD);
  }
  const [a, b] = await Promise.all([sha256(candidate), sha256(ADMIN_PASSWORD)]);
  return constantTimeEqual(a, b);
}

export async function createAdminSessionToken(): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(signingKey());
}

export async function verifyAdminToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, signingKey(), { issuer: ISSUER, audience: AUDIENCE, algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE)?.value);
}

/** Use at the top of admin API handlers: returns a 401 response when no valid session exists. */
export async function requireAdmin(): Promise<NextResponse | null> {
  return (await isAdminAuthenticated()) ? null : jsonError(401, "Sign in to continue.");
}

export function sessionCookieOptions(maxAge: number = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}
