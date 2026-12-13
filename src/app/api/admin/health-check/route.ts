import { and, count, eq, inArray, like, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { businesses, reports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getHealthCheckBatch } from "@/lib/env";
import { isSameOrigin, jsonError, jsonOk, route } from "@/lib/http";
import { isBrokenStatus, mapWithConcurrency, probeUrl, type ProbeResult } from "@/lib/link-check";

const AUTO_NOTE_PREFIX = "Auto-detected by link check:";
const CONCURRENCY = 6; // Workers allow 6 simultaneous outbound connections

function describe(result: ProbeResult): string {
  return result.status === 0 ? (result.error ?? "Unreachable") : `HTTP ${result.status}`;
}

/**
 * POST /api/admin/health-check
 * Probes the website of the least-recently-checked approved listings (HEAD, then GET) with a 5s timeout,
 * stores the status code, files an automatic "broken_link" report for dead links and auto-resolves
 * those reports once a link recovers. Click again to work through the next batch.
 */
export const POST = route(async (request) => {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");
  const denied = await requireAdmin();
  if (denied) return denied;

  const db = getDb();
  const [targets, totals] = await Promise.all([
    db
      .select({ id: businesses.id, name: businesses.name, websiteUrl: businesses.websiteUrl })
      .from(businesses)
      .where(eq(businesses.status, "approved"))
      .orderBy(sql`${businesses.linkCheckedAt} ASC NULLS FIRST`)
      .limit(getHealthCheckBatch()),
    db.select({ total: count() }).from(businesses).where(eq(businesses.status, "approved")),
  ]);
  const totalApproved = Number(totals[0]?.total ?? 0);
  if (targets.length === 0) return jsonOk({ checked: 0, healthy: 0, totalApproved, broken: [] });

  const probes = await mapWithConcurrency(targets, CONCURRENCY, async (target) => ({
    target,
    result: await probeUrl(target.websiteUrl),
  }));

  const rows = sql.join(
    probes.map(({ target, result }) => sql`(${target.id}::uuid, ${result.status}::int)`),
    sql`, `,
  );
  await db.execute(
    sql`UPDATE businesses AS b SET link_status_code = v.code, link_checked_at = now() FROM (VALUES ${rows}) AS v(id, code) WHERE b.id = v.id`,
  );

  const broken = probes.filter(({ result }) => isBrokenStatus(result.status));
  const healthyIds = probes.filter(({ result }) => !isBrokenStatus(result.status)).map(({ target }) => target.id);

  if (broken.length > 0) {
    const existing = await db
      .select({ businessId: reports.businessId })
      .from(reports)
      .where(
        and(
          inArray(reports.businessId, broken.map(({ target }) => target.id)),
          eq(reports.reason, "broken_link"),
          eq(reports.resolved, false),
          like(reports.notes, `${AUTO_NOTE_PREFIX}%`),
        ),
      );
    const alreadyReported = new Set(existing.map((row) => row.businessId));
    const fresh = broken.filter(({ target }) => !alreadyReported.has(target.id));
    if (fresh.length > 0) {
      await db.insert(reports).values(
        fresh.map(({ target, result }) => ({
          businessId: target.id,
          reason: "broken_link" as const,
          notes: `${AUTO_NOTE_PREFIX} ${describe(result)}`,
        })),
      );
    }
  }

  if (healthyIds.length > 0) {
    await db
      .update(reports)
      .set({ resolved: true })
      .where(
        and(
          inArray(reports.businessId, healthyIds),
          eq(reports.reason, "broken_link"),
          eq(reports.resolved, false),
          like(reports.notes, `${AUTO_NOTE_PREFIX}%`),
        ),
      );
  }

  return jsonOk({
    checked: probes.length,
    healthy: probes.length - broken.length,
    totalApproved,
    broken: broken.map(({ target, result }) => ({
      id: target.id,
      name: target.name,
      url: target.websiteUrl,
      status: result.status,
      detail: describe(result),
    })),
  });
});
