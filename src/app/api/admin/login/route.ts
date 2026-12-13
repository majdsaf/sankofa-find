import { getDb } from "@/db";
import {
  ADMIN_COOKIE,
  createAdminSessionToken,
  sessionCookieOptions,
  verifyAdminPassword,
} from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk, readJson, route } from "@/lib/http";
import { clearRateLimit, hitRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations";

const ATTEMPTS_PER_WINDOW = 5;
const WINDOW_SECONDS = 15 * 60;

/** POST /api/admin/login: exchanges the admin password for an HTTP-only signed session cookie. */
export const POST = route(async (request) => {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");

  const parsed = await readJson(request, loginSchema);
  if (!parsed.success) return parsed.response;

  const db = getDb();
  const key = await rateLimitKey("admin-login", request);
  const limit = await hitRateLimit(db, key, ATTEMPTS_PER_WINDOW, WINDOW_SECONDS);
  if (!limit.allowed) {
    return jsonError(429, "Too many sign-in attempts. Wait a few minutes and try again.", undefined, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  if (!(await verifyAdminPassword(parsed.data.password))) {
    return jsonError(401, "That password is not correct.");
  }

  await clearRateLimit(db, key);
  const response = jsonOk({ signedIn: true });
  response.cookies.set(ADMIN_COOKIE, await createAdminSessionToken(), sessionCookieOptions());
  return response;
});

/** DELETE /api/admin/login: signs out by expiring the cookie. */
export const DELETE = route(async (request) => {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");
  const response = jsonOk({ signedOut: true });
  response.cookies.set(ADMIN_COOKIE, "", sessionCookieOptions(0));
  return response;
});
