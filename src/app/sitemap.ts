import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { getDb } from "@/db";
import { businesses } from "@/db/schema";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const fixed: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/explore`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/submit`, changeFrequency: "yearly", priority: 0.4 },
  ];
  try {
    const rows = await getDb()
      .select({ slug: businesses.slug, lastVerifiedAt: businesses.lastVerifiedAt })
      .from(businesses)
      .where(eq(businesses.status, "approved"));
    return [
      ...fixed,
      ...rows.map((row) => ({ url: `${base}/business/${row.slug}`, lastModified: row.lastVerifiedAt, priority: 0.7 })),
    ];
  } catch (error) {
    console.error("[sitemap] falling back to static entries", error);
    return fixed;
  }
}
