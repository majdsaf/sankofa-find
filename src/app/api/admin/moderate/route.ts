import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { businesses, reports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk, readJson, route } from "@/lib/http";
import { moderateSchema } from "@/lib/validations";

/** POST /api/admin/moderate: approve, reject, re-verify or feature a listing, or resolve a report. */
export const POST = route(async (request) => {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = await readJson(request, moderateSchema);
  if (!parsed.success) return parsed.response;
  const command = parsed.data;
  const db = getDb();

  switch (command.action) {
    case "approve": {
      const rows = await db
        .update(businesses)
        .set({ status: "approved", lastVerifiedAt: new Date() })
        .where(eq(businesses.id, command.businessId))
        .returning({ id: businesses.id });
      return rows.length ? jsonOk({ updated: rows.length }) : jsonError(404, "Listing not found.");
    }
    case "reject": {
      const rows = await db
        .update(businesses)
        .set({ status: "rejected", isFeatured: false })
        .where(eq(businesses.id, command.businessId))
        .returning({ id: businesses.id });
      return rows.length ? jsonOk({ updated: rows.length }) : jsonError(404, "Listing not found.");
    }
    case "verify": {
      const rows = await db
        .update(businesses)
        .set({ lastVerifiedAt: new Date() })
        .where(eq(businesses.id, command.businessId))
        .returning({ id: businesses.id });
      return rows.length ? jsonOk({ updated: rows.length }) : jsonError(404, "Listing not found.");
    }
    case "set_featured": {
      const rows = await db
        .update(businesses)
        .set({ isFeatured: command.featured })
        .where(eq(businesses.id, command.businessId))
        .returning({ id: businesses.id });
      return rows.length ? jsonOk({ updated: rows.length }) : jsonError(404, "Listing not found.");
    }
    case "resolve_report": {
      const rows = await db
        .update(reports)
        .set({ resolved: true })
        .where(eq(reports.id, command.reportId))
        .returning({ id: reports.id });
      return rows.length ? jsonOk({ updated: rows.length }) : jsonError(404, "Report not found.");
    }
  }
});
