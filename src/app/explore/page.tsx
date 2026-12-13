import type { Metadata } from "next";
import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { FilterSidebar } from "@/components/FilterSidebar";
import { SwapSearchBar } from "@/components/SwapSearchBar";
import { buttonStyles, cn } from "@/components/ui";
import { getDb } from "@/db";
import { getCategories } from "@/lib/queries";
import { searchBusinesses } from "@/lib/search";
import { parseExploreParams, type ExploreParams } from "@/lib/validations";

export const dynamic = "force-dynamic";

type RawParams = Record<string, string | string[] | undefined>;
interface Props {
  searchParams: Promise<RawParams>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = parseExploreParams(await searchParams);
  return {
    title: q ? `Black-owned alternatives to ${q}` : "Explore Black-owned goods and services",
    description: q
      ? `Vetted Black-owned alternatives for "${q}", ranked by how directly they replace it.`
      : "Search and filter vetted Black-owned products and services by brand swap, region, price and delivery.",
  };
}

const FILTER_KEYS = ["q", "type", "category", "region", "price", "delivery"] as const;

function pageHref(params: ExploreParams, page: number): string {
  const search = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = params[key];
    if (value) search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `/explore?${query}` : "/explore";
}

export default async function ExplorePage({ searchParams }: Props) {
  const params = parseExploreParams(await searchParams);
  const db = getDb();
  const [categories, results] = await Promise.all([getCategories(db), searchBusinesses(db, params)]);

  const directBrand = results.hits.find((hit) => hit.directMatch)?.directMatch ?? null;
  const heading = directBrand
    ? `Black-owned alternatives to ${directBrand}`
    : params.q
      ? `Results for "${params.q}"`
      : "Explore Black-owned goods and services";
  const hasFilters = Boolean(params.type || params.category || params.region || params.price || params.delivery);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-5">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{heading}</h1>
        <div className="max-w-3xl">
          <SwapSearchBar key={`${params.q ?? ""}|${params.type ?? ""}`} variant="compact" initialQuery={params.q ?? ""} initialType={params.type} showQuickSwaps={false} />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
        <FilterSidebar
          categories={categories.map((category) => ({ slug: category.slug, name: category.name, type: category.type }))}
          current={params}
        />

        <section aria-live="polite" className="space-y-6">
          <p className="text-ink/70">
            {results.total === 0
              ? "No listings match."
              : `${results.total} ${results.total === 1 ? "listing" : "listings"}${results.totalPages > 1 ? `, page ${results.page} of ${results.totalPages}` : ""}.`}
            {directBrand ? ` Direct alternatives to ${directBrand} come first.` : ""}
          </p>

          {results.hits.length === 0 ? (
            <div className="space-y-4 rounded-lg border border-dashed border-ink/25 bg-white p-8">
              <h2 className="text-xl font-bold">
                {params.q ? `Nothing matches "${params.q}" yet.` : "Nothing matches these filters yet."}
              </h2>
              <p className="max-w-prose font-serif text-[16px] leading-relaxed text-ink/75">
                {hasFilters ? "Try removing a filter, or " : "Try a broader word, or "}search for the brand you want to replace, such as Sephora or
                Fiverr. If you know a business that fits, add it and help the next person who searches.
              </p>
              <div className="flex flex-wrap gap-3">
                {hasFilters ? (
                  <Link href={params.q ? `/explore?q=${encodeURIComponent(params.q)}` : "/explore"} className={buttonStyles("secondary")}>
                    Clear filters
                  </Link>
                ) : null}
                <Link href="/submit" className={buttonStyles("primary")}>
                  Add a business
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {results.hits.map((hit) => (
                <li key={hit.id}>
                  <BusinessCard business={hit} directMatch={hit.directMatch} />
                </li>
              ))}
            </ul>
          )}

          {results.totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-4 pt-2">
              <Link
                href={pageHref(params, results.page - 1)}
                aria-disabled={results.page <= 1}
                tabIndex={results.page <= 1 ? -1 : undefined}
                className={cn(buttonStyles("secondary", "sm"), results.page <= 1 && "pointer-events-none opacity-40")}
              >
                Previous
              </Link>
              <span className="text-sm text-ink/70">
                Page {results.page} of {results.totalPages}
              </span>
              <Link
                href={pageHref(params, results.page + 1)}
                aria-disabled={results.page >= results.totalPages}
                tabIndex={results.page >= results.totalPages ? -1 : undefined}
                className={cn(buttonStyles("secondary", "sm"), results.page >= results.totalPages && "pointer-events-none opacity-40")}
              >
                Next
              </Link>
            </nav>
          ) : null}
        </section>
      </div>
    </div>
  );
}
