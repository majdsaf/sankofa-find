import { eq, lt, sql } from "drizzle-orm";
import type { AppDb } from "@/db";
import { rateLimits } from "@/db/schema";
import { getClientIp } from "./http";

export interface RateLimitResult {
  allowed: boolean;
  hits: number;
  retryAfterSeconds: number;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Builds a privacy-preserving bucket key: the raw IP address is never stored. */
export async function rateLimitKey(scope: string, request: Request): Promise<string> {
  const hash = await sha256Hex(`sankofa-find:${getClientIp(request)}`);
  return `${scope}:${hash.slice(0, 32)}`;
}

/**
 * Fixed-window limiter backed by Postgres. One atomic upsert per call, so it works across
 * stateless Worker isolates where in-memory counters would reset constantly.
 */
export async function hitRateLimit(db: AppDb, key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const windowEnd = new Date(Date.now() + windowSeconds * 1000).toISOString();

  const [row] = await db
    .insert(rateLimits)
    .values({ key, hits: 1, windowEndsAt: new Date(windowEnd) })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        hits: sql`CASE WHEN ${rateLimits.windowEndsAt} < now() THEN 1 ELSE ${rateLimits.hits} + 1 END`,
        windowEndsAt: sql`CASE WHEN ${rateLimits.windowEndsAt} < now() THEN ${windowEnd}::timestamptz ELSE ${rateLimits.windowEndsAt} END`,
      },
    })
    .returning({ hits: rateLimits.hits, windowEndsAt: rateLimits.windowEndsAt });

  // Opportunistic cleanup keeps the table tiny without needing a cron job.
  if (Math.random() < 0.02) {
    await db.delete(rateLimits).where(lt(rateLimits.windowEndsAt, sql`now() - interval '1 day'`));
  }

  const hits = row?.hits ?? 1;
  const retryAfterSeconds = row ? Math.max(1, Math.ceil((row.windowEndsAt.getTime() - Date.now()) / 1000)) : windowSeconds;
  return { allowed: hits <= limit, hits, retryAfterSeconds };
}

export async function clearRateLimit(db: AppDb, key: string): Promise<void> {
  await db.delete(rateLimits).where(eq(rateLimits.key, key));
}
