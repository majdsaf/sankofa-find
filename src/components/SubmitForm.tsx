"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  BRAND_SUGGESTIONS,
  DELIVERY_LABELS,
  DELIVERY_MODES,
  OFFERING_LABELS,
  OFFERING_TYPES,
  PRICE_LABELS,
  PRICE_TIERS,
  REGIONS,
  REGION_LABELS,
  type CategoryType,
  type DeliveryMode,
  type OfferingType,
  type PriceTier,
  type Region,
} from "@/lib/constants";
import { sendJson } from "@/lib/client";
import { TagInput } from "./TagInput";
import { Field, buttonStyles, cn, inputStyles } from "./ui";

interface CategoryOption {
  id: number;
  name: string;
  type: CategoryType;
}

interface FormState {
  name: string;
  offeringType: OfferingType | "";
  categoryId: string;
  tagline: string;
  description: string;
  replacesBrands: string[];
  tags: string[];
  priceTier: PriceTier | "";
  deliveryMode: DeliveryMode | "";
  regionsServed: Region[];
  cityState: string;
  websiteUrl: string;
  bookingOrShopUrl: string;
  logoUrl: string;
  coverImageUrl: string;
  founderStory: string;
  submitterEmail: string;
  company: string;
}

type TextKey =
  | "name" | "categoryId" | "tagline" | "description" | "cityState" | "websiteUrl"
  | "bookingOrShopUrl" | "logoUrl" | "coverImageUrl" | "founderStory" | "submitterEmail";

const INITIAL: FormState = {
  name: "", offeringType: "", categoryId: "", tagline: "", description: "", replacesBrands: [], tags: [],
  priceTier: "", deliveryMode: "", regionsServed: [], cityState: "", websiteUrl: "", bookingOrShopUrl: "",
  logoUrl: "", coverImageUrl: "", founderStory: "", submitterEmail: "", company: "",
};

type Status = "idle" | "sending" | "sent";

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="space-y-6 border-t border-ink/15 pt-8">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        <p className="max-w-prose text-[15px] text-ink/70">{description}</p>
      </div>
      {children}
    </section>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  name: string;
  value: T | "";
  options: Array<{ value: T; label: string; hint?: string }>;
  onChange: (value: T) => void;
  error?: string;
}

function ChoiceGroup<T extends string>({ legend, name, value, options, onChange, error }: ChoiceProps<T>) {
  return (
    <fieldset className="space-y-2" aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-1 text-sm font-semibold">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="block h-full rounded-md border border-ink/25 bg-white px-3.5 py-3 transition-colors hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              <span className="block text-[15px] font-semibold">{option.label}</span>
              {option.hint ? <span className="block text-sm opacity-70">{option.hint}</span> : null}
            </span>
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${name}-error`} role="alert" className="text-sm font-medium text-red-800">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function SubmitForm({ categories }: { categories: CategoryOption[] }) {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [formError, setFormError] = useState("");
  const startedAt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  function update<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function textProps(key: TextKey) {
    const error = issues[key];
    return {
      id: `field-${key}`,
      name: key,
      value: form[key],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => update(key, event.target.value),
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `field-${key}-error` : undefined,
    };
  }

  const categoryOptions = categories.filter(
    (category) => form.offeringType === "" || form.offeringType === "both" || category.type === form.offeringType,
  );
  const needsLocation = form.deliveryMode === "local_in_person" || form.deliveryMode === "hybrid";
  const linkLabel =
    form.offeringType === "service" ? "Booking or quote-request link" : form.offeringType === "product" ? "Shop link" : "Shop or booking link";

  function chooseOffering(value: OfferingType): void {
    setForm((previous) => {
      const stillValid = categories.some(
        (category) => String(category.id) === previous.categoryId && (value === "both" || category.type === value),
      );
      return { ...previous, offeringType: value, categoryId: stillValid ? previous.categoryId : "" };
    });
  }

  function toggleRegion(region: Region): void {
    update(
      "regionsServed",
      form.regionsServed.includes(region) ? form.regionsServed.filter((entry) => entry !== region) : [...form.regionsServed, region],
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setStatus("sending");
    setFormError("");
    setIssues({});

    const result = await sendJson("/api/businesses", {
      ...form,
      categoryId: form.categoryId === "" ? undefined : Number(form.categoryId),
      offeringType: form.offeringType || undefined,
      priceTier: form.priceTier || undefined,
      deliveryMode: form.deliveryMode || undefined,
      startedAt: startedAt.current,
    });

    if (result.ok) {
      setStatus("sent");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setStatus("idle");
    setIssues(result.issues ?? {});
    setFormError(result.error ?? "Something went wrong. Please try again.");
    requestAnimationFrame(() => {
      const firstInvalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], fieldset[aria-describedby]');
      firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
      firstInvalid?.focus({ preventScroll: true });
    });
  }

  if (status === "sent") {
    return (
      <div role="status" className="space-y-5 rounded-lg border border-verify/30 bg-verify/5 p-8">
        <CheckCircle2 className="h-9 w-9 text-verify" aria-hidden />
        <h2 className="font-display text-2xl font-bold">Thank you. Your submission is in the review queue.</h2>
        <p className="max-w-prose font-serif text-[17px] leading-relaxed text-ink/80">
          A moderator will confirm the details and the ownership before the listing goes live. If we need anything else,
          we will write to {form.submitterEmail}.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/explore" className={buttonStyles("primary")}>
            Browse the directory
          </Link>
          <button
            type="button"
            className={buttonStyles("secondary")}
            onClick={() => {
              setForm(INITIAL);
              setStatus("idle");
              startedAt.current = Date.now();
            }}
          >
            Add another business
          </button>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-10" aria-label="Add a business">
      <Section title="The business" description="Start with the basics people see first on the listing card.">
        <Field label="Business name" htmlFor="field-name" error={issues.name} required>
          <input {...textProps("name")} type="text" required maxLength={80} autoComplete="organization" className={cn(inputStyles, "h-11")} />
        </Field>

        <ChoiceGroup
          legend="What do they offer?"
          name="offeringType"
          value={form.offeringType}
          onChange={chooseOffering}
          error={issues.offeringType}
          options={OFFERING_TYPES.map((value) => ({ value, label: OFFERING_LABELS[value] }))}
        />

        <Field label="Category" htmlFor="field-categoryId" error={issues.categoryId} required>
          <select {...textProps("categoryId")} required className={cn(inputStyles, "h-11")}>
            <option value="">Choose a category</option>
            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Tagline" htmlFor="field-tagline" hint="One line, up to 140 characters." error={issues.tagline} required>
          <input {...textProps("tagline")} type="text" required maxLength={140} className={cn(inputStyles, "h-11")} />
          <p className="text-right text-xs text-ink/50">{form.tagline.length}/140</p>
        </Field>

        <Field label="Description" htmlFor="field-description" hint="What do they make or do, and what makes them a good swap?" error={issues.description} required>
          <textarea {...textProps("description")} required rows={5} maxLength={2000} className={cn(inputStyles, "py-2.5")} />
        </Field>
      </Section>

      <Section title="What it replaces" description="Name the mainstream brands or platforms people would use instead. This powers the Swap search.">
        <Field
          label="Which mainstream brands or services is this an alternative to?"
          htmlFor="field-replacesBrands"
          hint="Type a name and press Enter. Add up to 10."
          error={issues.replacesBrands}
          required
        >
          <TagInput
            id="field-replacesBrands"
            values={form.replacesBrands}
            onChange={(next) => update("replacesBrands", next)}
            suggestions={BRAND_SUGGESTIONS}
            placeholder="Sephora, Fiverr, Starbucks..."
            invalid={Boolean(issues.replacesBrands)}
            describedBy={issues.replacesBrands ? "field-replacesBrands-error" : "field-replacesBrands-hint"}
          />
        </Field>
        <Field label="Tags (optional)" htmlFor="field-tags" hint="Examples: vegan, woman-owned, same-day-quote." error={issues.tags}>
          <TagInput id="field-tags" values={form.tags} onChange={(next) => update("tags", next)} max={8} placeholder="Add a tag" />
        </Field>
      </Section>

      <Section title="Pricing and reach" description="Help people filter to what works for them.">
        <ChoiceGroup
          legend="Price tier"
          name="priceTier"
          value={form.priceTier}
          onChange={(value) => update("priceTier", value)}
          error={issues.priceTier}
          options={PRICE_TIERS.map((value) => ({ value, label: value, hint: PRICE_LABELS[value] }))}
        />
        <ChoiceGroup
          legend="How do customers get it?"
          name="deliveryMode"
          value={form.deliveryMode}
          onChange={(value) => update("deliveryMode", value)}
          error={issues.deliveryMode}
          options={DELIVERY_MODES.map((value) => ({ value, label: DELIVERY_LABELS[value] }))}
        />
        <fieldset className="space-y-2" aria-describedby={issues.regionsServed ? "regionsServed-error" : undefined}>
          <legend className="mb-1 text-sm font-semibold">Regions served</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {REGIONS.map((region) => (
              <label key={region} className="flex cursor-pointer items-center gap-2 text-[15px]">
                <input
                  type="checkbox"
                  checked={form.regionsServed.includes(region)}
                  onChange={() => toggleRegion(region)}
                  className="h-4 w-4 accent-accent"
                />
                {REGION_LABELS[region]}
              </label>
            ))}
          </div>
          {issues.regionsServed ? (
            <p id="regionsServed-error" role="alert" className="text-sm font-medium text-red-800">
              {issues.regionsServed}
            </p>
          ) : null}
        </fieldset>
        {needsLocation ? (
          <Field label="City and state or region" htmlFor="field-cityState" hint="Where customers can visit or are served." error={issues.cityState} required>
            <input {...textProps("cityState")} type="text" maxLength={80} required placeholder="Atlanta, GA" className={cn(inputStyles, "h-11")} />
          </Field>
        ) : null}
      </Section>

      <Section title="Links and story" description="Send people straight to the owner. Please link to the business's own site, not a marketplace storefront.">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Website" htmlFor="field-websiteUrl" error={issues.websiteUrl} required>
            <input {...textProps("websiteUrl")} type="url" required placeholder="https://" className={cn(inputStyles, "h-11")} />
          </Field>
          <Field label={linkLabel} htmlFor="field-bookingOrShopUrl" error={issues.bookingOrShopUrl} required>
            <input {...textProps("bookingOrShopUrl")} type="url" required placeholder="https://" className={cn(inputStyles, "h-11")} />
          </Field>
          <Field label="Logo image link (optional)" htmlFor="field-logoUrl" error={issues.logoUrl}>
            <input {...textProps("logoUrl")} type="url" placeholder="https://" className={cn(inputStyles, "h-11")} />
          </Field>
          <Field label="Cover image link (optional)" htmlFor="field-coverImageUrl" error={issues.coverImageUrl}>
            <input {...textProps("coverImageUrl")} type="url" placeholder="https://" className={cn(inputStyles, "h-11")} />
          </Field>
        </div>
        <Field label="Founder story (optional)" htmlFor="field-founderStory" hint="Why was it started? A few sentences is plenty." error={issues.founderStory}>
          <textarea {...textProps("founderStory")} rows={4} maxLength={2000} className={cn(inputStyles, "py-2.5")} />
        </Field>
      </Section>

      <Section title="Your contact" description="Only moderators see this. We use it to confirm ownership and ask follow-up questions, never for marketing.">
        <Field label="Your email" htmlFor="field-submitterEmail" error={issues.submitterEmail} required>
          <input {...textProps("submitterEmail")} type="email" required autoComplete="email" className={cn(inputStyles, "h-11 sm:max-w-sm")} />
        </Field>

        {/* Honeypot: hidden from people and assistive tech, irresistible to form-filling bots. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Company website
            <input type="text" tabIndex={-1} autoComplete="off" value={form.company} onChange={(event) => update("company", event.target.value)} />
          </label>
        </div>

        {formError ? (
          <p role="alert" className="rounded-md border border-red-800/30 bg-red-50 p-3 text-sm font-medium text-red-900">
            {formError}
          </p>
        ) : null}

        <button type="submit" disabled={status === "sending"} className={buttonStyles("primary", "lg")}>
          {status === "sending" ? "Sending" : "Submit for review"}
        </button>
      </Section>
    </form>
  );
}
