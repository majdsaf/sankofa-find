"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { QUICK_SWAPS } from "@/lib/constants";
import { buttonStyles, cn } from "./ui";

type TypeFilter = "all" | "product" | "service";

interface Props {
  initialQuery?: string;
  initialType?: "product" | "service";
  /** "hero" is the large home-page treatment, "compact" sits above the results. */
  variant?: "hero" | "compact";
  showQuickSwaps?: boolean;
}

const TYPE_OPTIONS: Array<{ value: TypeFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "product", label: "Products & Goods" },
  { value: "service", label: "Services & Pros" },
];

export function SwapSearchBar({ initialQuery = "", initialType, variant = "hero", showQuickSwaps = true }: Props) {
  const router = useRouter();
  const inputId = useId();
  const hintId = useId();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<TypeFilter>(initialType ?? "all");
  const [isPending, startTransition] = useTransition();
  const isHero = variant === "hero";

  function go(nextQuery: string, nextType: TypeFilter): void {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextType !== "all") params.set("type", nextType);
    const search = params.toString();
    startTransition(() => router.push(search ? `/explore?${search}` : "/explore"));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    go(query, type);
  }

  const trimmed = query.trim();

  return (
    <div className={cn("space-y-4", isHero && "swap-in")}>
      <form action="/explore" method="get" role="search" onSubmit={onSubmit} className="space-y-4">
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border-2 border-ink bg-white p-1.5 focus-within:border-accent sm:gap-3 sm:p-2",
            isHero ? "sm:pl-5" : "sm:pl-4",
          )}
        >
          <label
            htmlFor={inputId}
            className={cn("pl-3 font-display font-extrabold tracking-tight sm:pl-0", isHero ? "text-xl sm:text-3xl" : "text-lg")}
          >
            Swap
          </label>
          <input
            id={inputId}
            name="q"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            enterKeyHint="search"
            placeholder={isHero ? "Sephora, Fiverr, a tax preparer..." : "A brand or what you need"}
            aria-describedby={hintId}
            className={cn(
              "min-w-0 flex-1 bg-transparent font-display font-semibold placeholder:font-normal placeholder:text-ink/35 focus:outline-none",
              isHero ? "h-12 text-xl sm:h-14 sm:text-3xl" : "h-10 text-lg",
            )}
          />
          <button type="submit" disabled={isPending} className={buttonStyles("primary", isHero ? "lg" : "md", "shrink-0")}>
            <Search className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{isPending ? "Searching" : "Find alternatives"}</span>
            <span className="sr-only sm:hidden">Search</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <fieldset className="inline-flex rounded-full border border-ink/20 bg-white p-1">
            <legend className="sr-only">Show</legend>
            {TYPE_OPTIONS.map((option) => (
              <label key={option.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value={option.value === "all" ? "" : option.value}
                  checked={type === option.value}
                  onChange={() => {
                    setType(option.value);
                    if (trimmed) go(query, option.value);
                  }}
                  className="peer sr-only"
                />
                <span className="block rounded-full px-3.5 py-1.5 text-sm font-medium text-ink/70 transition-colors hover:text-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                  {option.label}
                </span>
              </label>
            ))}
          </fieldset>
          <p id={hintId} aria-live="polite" className="min-h-5 text-sm text-ink/65">
            {trimmed ? `Press Enter to see Black-owned alternatives to "${trimmed}"` : "Name a brand you buy from, or describe what you need."}
          </p>
        </div>
      </form>

      {showQuickSwaps ? (
        <ul className="flex flex-wrap gap-2" aria-label="Quick swaps">
          {QUICK_SWAPS.map((brand) => (
            <li key={brand}>
              <button
                type="button"
                onClick={() => {
                  setQuery(brand);
                  go(brand, type);
                }}
                className="rounded-full border border-ink/20 bg-white px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent"
              >
                Swap {brand}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
