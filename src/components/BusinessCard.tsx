import { MapPin, Truck } from "lucide-react";
import Link from "next/link";
import { DELIVERY_LABELS, REGION_LABELS, SAMPLE_TAG } from "@/lib/constants";
import type { ListedBusiness } from "@/lib/search";
import { BusinessAvatar } from "./BusinessAvatar";
import { SampleBadge, SwappedBrand, VerifiedBadge } from "./ui";

interface Props {
  business: ListedBusiness;
  /** Canonical brand name when the search query matched a replaced brand exactly. */
  directMatch?: string | null;
}

function regionSummary(regions: string[]): string {
  if (regions.includes("Global")) return REGION_LABELS.Global;
  return regions.join(", ");
}

export function BusinessCard({ business, directMatch }: Props) {
  const isSample = business.tags.includes(SAMPLE_TAG);
  const place = business.cityState ?? regionSummary(business.regionsServed);
  const PlaceIcon = business.cityState ? MapPin : Truck;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-ink/15 bg-white transition-colors hover:border-ink">
      {directMatch ? (
        <p className="bg-accent px-4 py-2 text-sm font-semibold text-white">Direct alternative to {directMatch}</p>
      ) : null}
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <BusinessAvatar name={business.name} logoUrl={business.logoUrl} />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-bold leading-snug">
              <Link href={`/business/${business.slug}`} className="after:absolute after:inset-0 after:content-['']">
                {business.name}
              </Link>
            </h3>
            <p className="text-sm text-ink/60">{business.categoryName}</p>
          </div>
          <span
            className="shrink-0 rounded-md border border-ink/15 px-2 py-0.5 text-sm font-semibold"
            title={`Price tier ${business.priceTier}`}
          >
            {business.priceTier}
          </span>
        </div>

        <p className="font-serif text-[15px] leading-relaxed text-ink/80">{business.tagline}</p>

        {business.replacesBrands.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm text-ink/60">Replaces</span>
            {business.replacesBrands.slice(0, 3).map((brand) => (
              <SwappedBrand key={brand}>{brand}</SwappedBrand>
            ))}
          </div>
        ) : null}

        <div className="mt-auto space-y-2 border-t border-ink/10 pt-3 text-sm text-ink/70">
          <p className="flex items-center gap-1.5">
            <PlaceIcon className="h-4 w-4 shrink-0" aria-hidden />
            <span>{DELIVERY_LABELS[business.deliveryMode]}</span>
            <span className="text-ink/50">{place}</span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <VerifiedBadge date={business.lastVerifiedAt} />
            {isSample ? <SampleBadge /> : null}
          </div>
        </div>
      </div>
    </article>
  );
}
