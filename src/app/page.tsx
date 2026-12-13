import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { CategoryIcon } from "@/components/CategoryIcon";
import { SwapSearchBar } from "@/components/SwapSearchBar";
import { buttonStyles } from "@/components/ui";
import { getDb } from "@/db";
import { CATEGORY_HINTS } from "@/lib/constants";
import { getCategories, getFeaturedBusinesses } from "@/lib/queries";

export const dynamic = "force-dynamic";

const STEPS = [
  { title: "Name what you buy now", body: "Type a brand like Sephora or Fiverr, or just describe the thing you need." },
  { title: "Compare direct alternatives", body: "Listings that replace your brand rank first, with price tier, region and when they were last verified." },
  { title: "Buy straight from the owner", body: "Every listing links to the business's own shop or booking page, not a middleman." },
];

export default async function HomePage() {
  const db = getDb();
  const [categories, featured] = await Promise.all([getCategories(db), getFeaturedBusinesses(db, 6)]);

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
        <h1 className="max-w-4xl text-[clamp(2.5rem,7vw,5rem)] font-extrabold leading-[1.02]">
          Shift your everyday spend. Discover vetted Black-owned goods &amp; services.
        </h1>
        <p className="mt-6 max-w-2xl font-serif text-xl leading-relaxed text-ink/75">
          Name a brand you buy from today, or describe what you need. Direct alternatives rank first, every listing is
          reviewed by a person, and every link goes straight to the owner.
        </p>
        <div className="mt-10 max-w-4xl">
          <SwapSearchBar />
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="border-y border-ink/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="how-it-works" className="sr-only">How it works</h2>
          <ol className="grid gap-10 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="font-display text-4xl font-extrabold leading-none text-accent" aria-hidden>
                  {index + 1}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold">{step.title}</h3>
                  <p className="font-serif text-[15px] leading-relaxed text-ink/75">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="categories" className="mx-auto max-w-6xl space-y-12 px-4 py-20 sm:px-6">
        <h2 id="categories" className="text-3xl font-extrabold sm:text-4xl">Browse by category</h2>
        {(["product", "service"] as const).map((type) => (
          <div key={type} className="space-y-5">
            <h3 className="text-xl font-bold">{type === "product" ? "Goods" : "Services"}</h3>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
              {categories
                .filter((category) => category.type === type)
                .map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/explore?category=${category.slug}`}
                      className="group flex h-full flex-col gap-3 border-t-2 border-ink pt-4 transition-colors hover:border-accent"
                    >
                      <CategoryIcon name={category.icon} className="h-6 w-6 text-accent" />
                      <span className="font-display text-lg font-bold leading-tight group-hover:text-accent">{category.name}</span>
                      <span className="text-sm text-ink/60">{CATEGORY_HINTS[category.slug]}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>

      {featured.length > 0 ? (
        <section aria-labelledby="featured" className="mx-auto max-w-6xl space-y-8 px-4 pb-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="featured" className="text-3xl font-extrabold sm:text-4xl">Featured verified swaps</h2>
            <Link href="/explore" className="text-sm font-semibold underline underline-offset-4 hover:text-accent">
              See every listing
            </Link>
          </div>
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((business) => (
              <li key={business.id}>
                <BusinessCard business={business} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-14 sm:px-6">
          <div className="max-w-xl space-y-2">
            <h2 className="text-3xl font-extrabold">Know a Black-owned business that belongs here?</h2>
            <p className="font-serif text-lg text-paper/75">Founders and customers can both add a listing. It takes about five minutes.</p>
          </div>
          <Link href="/submit" className={buttonStyles("secondary", "lg", "border-paper bg-paper hover:bg-white")}>
            Add a business
          </Link>
        </div>
      </section>
    </>
  );
}
