import { ExternalLink, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BusinessAvatar } from "@/components/BusinessAvatar";
import { BusinessCard } from "@/components/BusinessCard";
import { ReportModal } from "@/components/ReportModal";
import { SampleBadge, SwappedBrand, VerifiedBadge, buttonStyles } from "@/components/ui";
import { getDb } from "@/db";
import { DELIVERY_LABELS, OFFERING_LABELS, PRICE_LABELS, REGION_LABELS, SAMPLE_TAG, type Region } from "@/lib/constants";
import { hostnameOf } from "@/lib/format";
import { getBusinessBySlug, getSimilarBusinesses } from "@/lib/queries";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const business = await getBusinessBySlug(getDb(), slug);
  if (!business) return { title: "Listing not found", robots: { index: false } };
  const replaces = business.replacesBrands.slice(0, 3).join(", ");
  return {
    title: business.name,
    description: replaces ? `${business.tagline} A Black-owned alternative to ${replaces}.` : business.tagline,
    alternates: { canonical: `/business/${business.slug}` },
  };
}

function ctaLabel(offering: "product" | "service" | "both"): string {
  if (offering === "product") return "Shop Directly";
  if (offering === "service") return "Book or Request Quote";
  return "Shop or Book Directly";
}

export default async function BusinessPage({ params }: Props) {
  const { slug } = await params;
  const db = getDb();
  const business = await getBusinessBySlug(db, slug);
  if (!business) notFound();
  const similar = await getSimilarBusinesses(db, business, 3);

  const regions = business.regionsServed.map((region) => REGION_LABELS[region as Region] ?? region).join(", ");
  const showSecondaryLink = business.websiteUrl !== business.bookingOrShopUrl;
  const details: Array<[string, React.ReactNode]> = [
    ["Category", <Link key="c" href={`/explore?category=${business.categorySlug}`} className="underline underline-offset-2 hover:text-accent">{business.categoryName}</Link>],
    ["Offers", OFFERING_LABELS[business.offeringType]],
    ["How you get it", DELIVERY_LABELS[business.deliveryMode]],
    ["Regions served", regions || "Not listed"],
    ...(business.cityState ? ([["Location", business.cityState]] as Array<[string, React.ReactNode]>) : []),
    ["Price", `${business.priceTier} ${PRICE_LABELS[business.priceTier]}`],
  ];
  const otherTags = business.tags.filter((tag) => tag !== SAMPLE_TAG);

  return (
    <article>
      {business.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={business.coverImageUrl} alt="" className="h-48 w-full object-cover sm:h-64" />
      ) : null}

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink/60">
          <Link href="/explore" className="underline-offset-2 hover:underline">Explore</Link>
          <span aria-hidden> / </span>
          <Link href={`/explore?category=${business.categorySlug}`} className="underline-offset-2 hover:underline">{business.categoryName}</Link>
        </nav>

        <header className="flex flex-wrap items-start gap-5">
          <BusinessAvatar name={business.name} logoUrl={business.logoUrl} size="lg" />
          <div className="min-w-0 flex-1 space-y-3">
            <h1 className="text-4xl font-extrabold sm:text-5xl">{business.name}</h1>
            <p className="max-w-2xl font-serif text-xl leading-relaxed text-ink/80">{business.tagline}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <VerifiedBadge date={business.lastVerifiedAt} />
              {business.tags.includes(SAMPLE_TAG) ? <SampleBadge /> : null}
              {business.cityState ? (
                <span className="inline-flex items-center gap-1 text-sm text-ink/70">
                  <MapPin className="h-4 w-4" aria-hidden />
                  {business.cityState}
                </span>
              ) : null}
            </div>
          </div>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-10">
            {business.replacesBrands.length > 0 ? (
              <section aria-labelledby="alt-to" className="space-y-3">
                <h2 id="alt-to" className="text-xl font-bold">Alternative to</h2>
                <ul className="flex flex-wrap gap-2">
                  {business.replacesBrands.map((brand) => (
                    <li key={brand}>
                      <SwappedBrand href={`/explore?q=${encodeURIComponent(brand)}`}>{brand}</SwappedBrand>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-ink/60">Select a brand to see every Black-owned alternative to it.</p>
              </section>
            ) : null}

            <section aria-labelledby="about" className="space-y-3">
              <h2 id="about" className="text-xl font-bold">About</h2>
              <p className="max-w-prose whitespace-pre-line font-serif text-[18px] leading-[1.75] text-ink/85">{business.description}</p>
              {otherTags.length > 0 ? (
                <ul className="flex flex-wrap gap-2 pt-1" aria-label="Tags">
                  {otherTags.map((tag) => (
                    <li key={tag} className="rounded-full bg-ink/5 px-3 py-1 text-sm text-ink/75">{tag}</li>
                  ))}
                </ul>
              ) : null}
            </section>

            {business.founderStory ? (
              <section aria-labelledby="story" className="space-y-3 border-l-4 border-accent pl-5">
                <h2 id="story" className="text-xl font-bold">Founder story</h2>
                <p className="max-w-prose whitespace-pre-line font-serif text-[18px] leading-[1.75] text-ink/85">{business.founderStory}</p>
              </section>
            ) : null}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Listing details">
            <div className="space-y-3 rounded-lg border border-ink/15 bg-white p-5">
              <a
                href={business.bookingOrShopUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles("primary", "lg", "w-full")}
              >
                {ctaLabel(business.offeringType)}
                <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
              {showSecondaryLink ? (
                <a
                  href={business.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles("secondary", "md", "w-full")}
                >
                  Visit {hostnameOf(business.websiteUrl)}
                </a>
              ) : null}
              <p className="text-center text-xs text-ink/55">Opens {hostnameOf(business.bookingOrShopUrl)} in a new tab</p>
            </div>

            <dl className="space-y-3 rounded-lg border border-ink/15 bg-white p-5 text-[15px]">
              {details.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-2">
                  <dt className="text-ink/60">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>

            <ReportModal businessId={business.id} businessName={business.name} />
          </aside>
        </div>

        {similar.length > 0 ? (
          <section aria-labelledby="similar" className="mt-20 space-y-6 border-t border-ink/15 pt-10">
            <h2 id="similar" className="text-2xl font-extrabold sm:text-3xl">Similar Black-owned alternatives</h2>
            <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {similar.map((entry) => (
                <li key={entry.id}>
                  <BusinessCard business={entry} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}
