import { and, asc, count, desc, eq, getTableColumns, inArray, sql, type SQL } from "drizzle-orm";
import type { AppDb } from "@/db";
import { businesses, categories, type Business } from "@/db/schema";
import type { CategoryType } from "./constants";
import { escapeLike, normalizeBrand } from "./format";
import type { ExploreParams } from "./validations";

export const PAGE_SIZE = 12;

/** Every public query selects these columns so private fields (submitter email) can never leak. */
const { submitterEmail: _private, ...publicBusinessColumns } = getTableColumns(businesses);

export const listingColumns = {
  ...publicBusinessColumns,
  categoryName: categories.name,
  categorySlug: categories.slug,
  categoryType: categories.type,
};

export type PublicBusiness = Omit<Business, "submitterEmail">;

export interface ListedBusiness extends PublicBusiness {
  categoryName: string;
  categorySlug: string;
  categoryType: CategoryType;
}

export interface BusinessHit extends ListedBusiness {
  score: number;
  /** The canonical brand name this business replaces when the query matched it exactly, else null. */
  directMatch: string | null;
}

export interface SearchResponse {
  hits: BusinessHit[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Full-text vector over name, tagline, description and tags.
 * Must stay textually identical to the expression index in drizzle/0001_search_extensions.sql.
 */
export const searchVector = sql`to_tsvector('english', ${businesses.name} || ' ' || ${businesses.tagline} || ' ' || ${businesses.description} || ' ' || immutable_array_to_string(${businesses.tags}, ' '))`;

interface TextMatch {
  where: SQL;
  score: SQL<number>;
  directMatch: SQL<string | null>;
}

/**
 * Ranking, strongest signal first:
 *  1. exact (punctuation-insensitive, case-insensitive) match inside replaces_brands  -> 100
 *  2. partial or typo-tolerant brand match ("sephor", "starbuck")                       -> 35
 *  3. name substring match                                                              -> 15
 *  4. trigram similarity of the name (> 0.25 to qualify) and full-text rank            -> 25 / 20 weights
 */
function buildTextMatch(query: string): TextMatch {
  const normalized = normalizeBrand(query);
  const pattern = `%${escapeLike(query)}%`;

  const directMatch = (
    normalized
      ? sql`(SELECT b FROM unnest(${businesses.replacesBrands}) AS b WHERE regexp_replace(lower(b), '[^a-z0-9]', '', 'g') = ${normalized} LIMIT 1)`
      : sql`NULL::text`
  ) as SQL<string | null>;

  const brandNear = sql`EXISTS (SELECT 1 FROM unnest(${businesses.replacesBrands}) AS b WHERE b ILIKE ${pattern} OR similarity(b, ${query}) > 0.4)`;
  const tagNear = sql`EXISTS (SELECT 1 FROM unnest(${businesses.tags}) AS t WHERE t ILIKE ${pattern})`;
  const nameLike = sql`${businesses.name} ILIKE ${pattern}`;
  const nameSimilar = sql`similarity(${businesses.name}, ${query}) > 0.25`;
  const fullText = sql`${searchVector} @@ websearch_to_tsquery('english', ${query})`;

  const where = sql`(${sql.join(
    [sql`${directMatch} IS NOT NULL`, brandNear, nameLike, nameSimilar, fullText, tagNear],
    sql` OR `,
  )})`;

  const score = sql`(
    CASE WHEN ${directMatch} IS NOT NULL THEN 100 ELSE 0 END
    + CASE WHEN ${brandNear} THEN 35 ELSE 0 END
    + CASE WHEN ${nameLike} THEN 15 ELSE 0 END
    + similarity(${businesses.name}, ${query}) * 25
    + ts_rank(${searchVector}, websearch_to_tsquery('english', ${query})) * 20
    + CASE WHEN ${businesses.isFeatured} THEN 3 ELSE 0 END
  )::float8`.mapWith(Number) as SQL<number>;

  return { where, score, directMatch };
}

function filterConditions(params: ExploreParams): SQL[] {
  const conditions: SQL[] = [eq(businesses.status, "approved")];

  if (params.type === "product") conditions.push(inArray(businesses.offeringType, ["product", "both"]));
  if (params.type === "service") conditions.push(inArray(businesses.offeringType, ["service", "both"]));
  if (params.category) conditions.push(eq(categories.slug, params.category));
  if (params.price) conditions.push(eq(businesses.priceTier, params.price));
  if (params.region) {
    conditions.push(sql`(${params.region} = ANY(${businesses.regionsServed}) OR 'Global' = ANY(${businesses.regionsServed}))`);
  }
  if (params.delivery) {
    conditions.push(
      params.delivery === "online_shipping"
        ? eq(businesses.deliveryMode, "online_shipping")
        : inArray(businesses.deliveryMode, [params.delivery, "hybrid"]),
    );
  }
  return conditions;
}

export async function searchBusinesses(db: AppDb, params: ExploreParams): Promise<SearchResponse> {
  const query = params.q?.trim() ?? "";
  const page = Math.max(1, params.page);
  const conditions = filterConditions(params);
  const match = query ? buildTextMatch(query) : null;
  if (match) conditions.push(match.where);
  const where = and(...conditions);

  const [rows, totals] = await Promise.all([
    db
      .select({
        ...listingColumns,
        score: match?.score ?? (sql`0::float8`.mapWith(Number) as SQL<number>),
        directMatch: match?.directMatch ?? (sql`NULL::text` as SQL<string | null>),
      })
      .from(businesses)
      .innerJoin(categories, eq(businesses.categoryId, categories.id))
      .where(where)
      .orderBy(
        ...(match
          ? [desc(match.score), desc(businesses.isFeatured), asc(businesses.name)]
          : [desc(businesses.isFeatured), desc(businesses.lastVerifiedAt), asc(businesses.name)]),
      )
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: count() })
      .from(businesses)
      .innerJoin(categories, eq(businesses.categoryId, categories.id))
      .where(where),
  ]);

  const total = Number(totals[0]?.total ?? 0);
  return {
    hits: rows,
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}
