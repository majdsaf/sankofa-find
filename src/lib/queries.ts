import { and, arrayOverlaps, asc, desc, eq, ne, or } from "drizzle-orm";
import type { AppDb } from "@/db";
import { businesses, categories, type Category } from "@/db/schema";
import { listingColumns, type ListedBusiness } from "./search";

export async function getCategories(db: AppDb): Promise<Category[]> {
  return db.select().from(categories).orderBy(asc(categories.type), asc(categories.id));
}

export async function getFeaturedBusinesses(db: AppDb, limit = 6): Promise<ListedBusiness[]> {
  return db
    .select(listingColumns)
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .where(and(eq(businesses.status, "approved"), eq(businesses.isFeatured, true)))
    .orderBy(desc(businesses.lastVerifiedAt))
    .limit(limit);
}

export async function getBusinessBySlug(db: AppDb, slug: string): Promise<ListedBusiness | null> {
  const [row] = await db
    .select(listingColumns)
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .where(and(eq(businesses.slug, slug), eq(businesses.status, "approved")))
    .limit(1);
  return row ?? null;
}

/** Same category or overlapping "replaces" brands, ranked in memory (shared brands weigh most). */
export async function getSimilarBusinesses(db: AppDb, business: ListedBusiness, limit = 3): Promise<ListedBusiness[]> {
  const candidates = await db
    .select(listingColumns)
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .where(
      and(
        eq(businesses.status, "approved"),
        ne(businesses.id, business.id),
        or(
          eq(businesses.categoryId, business.categoryId),
          business.replacesBrands.length > 0 ? arrayOverlaps(businesses.replacesBrands, business.replacesBrands) : undefined,
        ),
      ),
    )
    .limit(40);

  const ownBrands = new Set(business.replacesBrands.map((brand) => brand.toLowerCase()));
  const scored = candidates.map((candidate) => {
    const shared = candidate.replacesBrands.filter((brand) => ownBrands.has(brand.toLowerCase())).length;
    const score = shared * 5 + (candidate.categoryId === business.categoryId ? 3 : 0) + (candidate.isFeatured ? 1 : 0);
    return { candidate, score };
  });
  scored.sort((a, b) => b.score - a.score || a.candidate.name.localeCompare(b.candidate.name));
  return scored.slice(0, limit).map((entry) => entry.candidate);
}
