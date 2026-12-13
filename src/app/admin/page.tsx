import { desc, eq, getTableColumns } from "drizzle-orm";
import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AdminLogin } from "@/components/AdminLogin";
import { getDb } from "@/db";
import { businesses, categories, reports } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Moderation", robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!(await isAdminAuthenticated())) return <AdminLogin />;

  const db = getDb();
  const [pending, openReports, listings] = await Promise.all([
    db
      .select({ ...getTableColumns(businesses), categoryName: categories.name })
      .from(businesses)
      .innerJoin(categories, eq(businesses.categoryId, categories.id))
      .where(eq(businesses.status, "pending"))
      .orderBy(businesses.createdAt),
    db
      .select({
        id: reports.id,
        reason: reports.reason,
        notes: reports.notes,
        createdAt: reports.createdAt,
        businessId: businesses.id,
        businessName: businesses.name,
        businessSlug: businesses.slug,
      })
      .from(reports)
      .innerJoin(businesses, eq(reports.businessId, businesses.id))
      .where(eq(reports.resolved, false))
      .orderBy(desc(reports.createdAt)),
    db
      .select({
        id: businesses.id,
        name: businesses.name,
        slug: businesses.slug,
        websiteUrl: businesses.websiteUrl,
        isFeatured: businesses.isFeatured,
        lastVerifiedAt: businesses.lastVerifiedAt,
        linkStatusCode: businesses.linkStatusCode,
        linkCheckedAt: businesses.linkCheckedAt,
      })
      .from(businesses)
      .where(eq(businesses.status, "approved"))
      .orderBy(businesses.name),
  ]);

  return <AdminDashboard pending={pending} reports={openReports} listings={listings} />;
}
