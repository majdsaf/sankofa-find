import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { businesses, categories } from "@/db/schema";
import { normalizeUrl, slugify } from "@/lib/format";
import { isSameOrigin, jsonError, jsonOk, readJson, route } from "@/lib/http";
import { hitRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { businessSubmissionSchema } from "@/lib/validations";

const SUBMISSIONS_PER_HOUR = 3;
const MIN_FILL_TIME_MS = 4000;

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 3 && typeof current === "object" && current !== null; depth++) {
    if ("code" in current && current.code === "23505") return true;
    current = "cause" in current ? current.cause : undefined;
  }
  return false;
}

/** POST /api/businesses: community submission. Always lands as "pending" until a moderator approves it. */
export const POST = route(async (request) => {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");

  const parsed = await readJson(request, businessSubmissionSchema);
  if (!parsed.success) return parsed.response;
  const { company, startedAt, ...fields } = parsed.data;

  // Spam traps: a filled honeypot or an instant submission. Pretend it worked so bots do not adapt.
  if (company || (startedAt !== undefined && Date.now() - startedAt < MIN_FILL_TIME_MS)) {
    return jsonOk({ received: true }, 201);
  }

  const db = getDb();
  const limit = await hitRateLimit(db, await rateLimitKey("submit", request), SUBMISSIONS_PER_HOUR, 3600);
  if (!limit.allowed) {
    return jsonError(429, "You have sent several submissions recently. Please try again later.", undefined, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const [category] = await db
    .select({ id: categories.id, type: categories.type })
    .from(categories)
    .where(eq(categories.id, fields.categoryId))
    .limit(1);
  if (!category) return jsonError(422, "That category does not exist.", { categoryId: "Choose a category from the list" });
  if (fields.offeringType !== "both" && category.type !== fields.offeringType) {
    return jsonError(422, "The category does not match what this business offers.", {
      categoryId: "Pick a category that matches what they offer",
    });
  }

  const websiteKey = normalizeUrl(fields.websiteUrl);
  const [duplicate] = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(sql`lower(rtrim(${businesses.websiteUrl}, '/')) = ${websiteKey}`)
    .limit(1);
  if (duplicate) {
    return jsonError(409, "This website is already listed or waiting for review.", {
      websiteUrl: "This website is already in our directory",
    });
  }

  const base = slugify(fields.name) || "business";
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug = attempt === 0 ? base : `${base.slice(0, 50)}-${crypto.randomUUID().slice(0, 5)}`;
    try {
      await db.insert(businesses).values({ ...fields, slug, status: "pending", isFeatured: false });
      return jsonOk({ received: true }, 201);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  return jsonError(409, "We could not create a unique page address. Try adjusting the business name slightly.");
});
