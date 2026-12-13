"use client";

import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import {
  DELIVERY_LABELS,
  DELIVERY_MODES,
  PRICE_LABELS,
  PRICE_TIERS,
  REGIONS,
  REGION_LABELS,
  type CategoryType,
} from "@/lib/constants";
import type { ExploreParams } from "@/lib/validations";
import { buttonStyles, cn } from "./ui";

interface CategoryOption {
  slug: string;
  name: string;
  type: CategoryType;
}

interface Props {
  categories: CategoryOption[];
  current: ExploreParams;
}

interface RadioGroupProps {
  legend: string;
  name: string;
  value: string;
  options: Array<{ value: string; label: string }>;
}

function RadioGroup({ legend, name, value, options }: RadioGroupProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold">{legend}</legend>
      {options.map((option) => (
        <label key={option.value} className="flex cursor-pointer items-center gap-2.5 text-[15px]">
          <input type="radio" name={name} value={option.value} defaultChecked={value === option.value} className="h-4 w-4 accent-accent" />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

export function FilterSidebar({ categories, current }: Props) {
  const router = useRouter();
  const panelId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const activeCount = [current.type, current.category, current.region, current.price, current.delivery].filter(Boolean).length;
  const visibleCategories = current.type ? categories.filter((category) => category.type === current.type) : categories;

  function apply(): void {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of data.entries()) {
      if (typeof value === "string" && value !== "") params.set(key, value);
    }
    // A category from the other side of the Goods/Services split would return nothing, so drop it.
    const type = params.get("type");
    const category = categories.find((entry) => entry.slug === params.get("category"));
    if (type && category && category.type !== type) params.delete("category");
    const search = params.toString();
    startTransition(() => router.push(search ? `/explore?${search}` : "/explore"));
  }

  const clearHref = current.q ? `/explore?q=${encodeURIComponent(current.q)}` : "/explore";

  return (
    <aside aria-label="Filters" className="lg:sticky lg:top-24 lg:self-start">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className={buttonStyles("secondary", "md", "w-full lg:hidden")}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden />
        Filters{activeCount > 0 ? ` (${activeCount})` : ""}
      </button>

      <div id={panelId} className={cn("mt-3 lg:mt-0 lg:block", open ? "block" : "hidden")}>
        <form
          key={[current.q, current.type, current.category, current.region, current.price, current.delivery].join("|")}
          ref={formRef}
          action="/explore"
          method="get"
          onChange={apply}
          onSubmit={(event) => {
            event.preventDefault();
            apply();
          }}
          className={cn("space-y-6 rounded-lg border border-ink/15 bg-white p-5", isPending && "opacity-70")}
        >
          {current.q ? <input type="hidden" name="q" value={current.q} /> : null}

          <RadioGroup
            legend="What are you looking for?"
            name="type"
            value={current.type ?? ""}
            options={[
              { value: "", label: "Goods and services" },
              { value: "product", label: "Products & goods" },
              { value: "service", label: "Services & pros" },
            ]}
          />

          <div className="space-y-1.5">
            <label htmlFor={`${panelId}-category`} className="block text-sm font-semibold">
              Category
            </label>
            <select
              id={`${panelId}-category`}
              name="category"
              defaultValue={current.category ?? ""}
              className="h-11 w-full rounded-md border border-ink/25 bg-white px-3 text-[15px]"
            >
              <option value="">All categories</option>
              {visibleCategories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <RadioGroup
            legend="Region served"
            name="region"
            value={current.region ?? ""}
            options={[{ value: "", label: "Anywhere" }, ...REGIONS.map((region) => ({ value: region, label: REGION_LABELS[region] }))]}
          />
          <RadioGroup
            legend="Price"
            name="price"
            value={current.price ?? ""}
            options={[{ value: "", label: "Any price" }, ...PRICE_TIERS.map((tier) => ({ value: tier, label: `${tier} ${PRICE_LABELS[tier]}` }))]}
          />
          <RadioGroup
            legend="How you get it"
            name="delivery"
            value={current.delivery ?? ""}
            options={[
              { value: "", label: "Any" },
              ...DELIVERY_MODES.filter((mode) => mode !== "hybrid").map((mode) => ({ value: mode, label: DELIVERY_LABELS[mode] })),
            ]}
          />

          <div className="flex items-center justify-between gap-3">
            <button type="submit" className={buttonStyles("primary", "sm")}>
              Apply filters
            </button>
            {activeCount > 0 ? (
              <Link href={clearHref} className="text-sm font-medium underline underline-offset-2 hover:text-accent">
                Clear all
              </Link>
            ) : null}
          </div>
        </form>
      </div>
    </aside>
  );
}
