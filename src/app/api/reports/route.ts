import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { businesses, reports } from "@/db/schema";
import { isSameOrigin, jsonError, jsonOk, readJson, route } from "@/lib/http";
import { hitRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validations";

const REPORTS_PER_HOUR = 10;

/** POST /api/reports: community flag for dead links or outdated information. */
export const POST = route(async (request) => {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");

  const parsed = await readJson(request, reportSchema);
  if (!parsed.success) return parsed.response;
  const { businessId, reason, notes, company } = parsed.data;

  if (company) return jsonOk({ received: true }, 201); // honeypot

  const db = getDb();
  const limit = await hitRateLimit(db, await rateLimitKey("report", request), REPORTS_PER_HOUR, 3600);
  if (!limit.allowed) {
    return jsonError(429, "You have sent several reports recently. Please try again later.", undefined, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const [business] = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.status, "approved")))
    .limit(1);
  if (!business) return jsonError(404, "We could not find that listing.");

  await db.insert(reports).values({ businessId, reason, notes });
  return jsonOk({ received: true }, 201);
});
