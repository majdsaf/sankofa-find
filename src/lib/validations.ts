import { z } from "zod";
import { DELIVERY_MODES, OFFERING_TYPES, PRICE_TIERS, REGIONS, REPORT_REASONS } from "./constants";
import { slugify } from "./format";

const httpUrl = z
  .string()
  .trim()
  .max(2048, "That URL is too long")
  .url("Enter a full URL, like https://example.com")
  .refine((value) => /^https?:\/\//i.test(value), "The URL must start with http:// or https://");

const optionalUrl = z
  .union([z.literal(""), httpUrl])
  .optional()
  .transform((value) => (value ? value : undefined));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((value) => (value ? value : undefined));

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const brandName = z.string().trim().min(1).max(40, "Brand names must be under 40 characters");
const tagName = z
  .string()
  .trim()
  .min(1)
  .max(30, "Tags must be under 30 characters")
  .transform((value) => slugify(value))
  .refine((value) => value.length > 0, "Tags need at least one letter or number");

export const businessSubmissionSchema = z
  .object({
    name: z.string().trim().min(2, "Enter the business name").max(80, "Keep the name under 80 characters"),
    tagline: z.string().trim().min(10, "Write a short tagline (at least 10 characters)").max(140, "Keep the tagline under 140 characters"),
    description: z.string().trim().min(40, "Describe what they offer in at least 40 characters").max(2000, "Keep the description under 2,000 characters"),
    offeringType: z.enum(OFFERING_TYPES, { message: "Choose what they offer" }),
    categoryId: z.coerce.number({ message: "Choose a category" }).int().positive("Choose a category"),
    replacesBrands: z
      .array(brandName)
      .min(1, "Add at least one brand this is an alternative to")
      .max(10, "Add up to 10 brands")
      .transform(dedupe),
    tags: z.array(tagName).max(8, "Add up to 8 tags").default([]).transform(dedupe),
    priceTier: z.enum(PRICE_TIERS, { message: "Choose a price tier" }),
    deliveryMode: z.enum(DELIVERY_MODES, { message: "Choose how customers receive it" }),
    regionsServed: z.array(z.enum(REGIONS)).min(1, "Select at least one region").max(REGIONS.length),
    cityState: optionalText(80),
    websiteUrl: httpUrl,
    bookingOrShopUrl: httpUrl,
    logoUrl: optionalUrl,
    coverImageUrl: optionalUrl,
    founderStory: optionalText(2000),
    submitterEmail: z.string().trim().toLowerCase().max(254).email("Enter a valid email so moderators can reach you"),
    /** Honeypot: real visitors never see or fill this field. */
    company: z.string().max(200).optional(),
    /** Epoch milliseconds when the form was rendered; instant submissions are bots. */
    startedAt: z.number().int().optional(),
  })
  .superRefine((value, ctx) => {
    const needsLocation = value.deliveryMode === "local_in_person" || value.deliveryMode === "hybrid";
    if (needsLocation && !value.cityState) {
      ctx.addIssue({ code: "custom", path: ["cityState"], message: "Add the city and state or region customers can visit" });
    }
  });

export type BusinessSubmission = z.output<typeof businessSubmissionSchema>;

export const reportSchema = z.object({
  businessId: z.string().uuid("Invalid business"),
  reason: z.enum(REPORT_REASONS, { message: "Choose a reason" }),
  notes: z
    .string()
    .trim()
    .max(500, "Keep notes under 500 characters")
    .optional()
    .transform((value) => value ?? ""),
  company: z.string().max(200).optional(),
});

export const loginSchema = z.object({
  password: z.string().min(1, "Enter the admin password").max(200),
});

const businessId = z.string().uuid();
const businessAction = <A extends string>(action: A) => z.object({ action: z.literal(action), businessId });

export const moderateSchema = z.discriminatedUnion("action", [
  businessAction("approve"),
  businessAction("reject"),
  businessAction("verify"),
  z.object({ action: z.literal("set_featured"), businessId, featured: z.boolean() }),
  z.object({ action: z.literal("resolve_report"), reportId: z.number().int().positive() }),
]);

export type ModerateAction = z.output<typeof moderateSchema>;

const firstValue = (value: unknown): unknown => (Array.isArray(value) ? value[0] : value);

export const exploreParamsSchema = z.object({
  q: z.preprocess(firstValue, z.string().trim().max(100).optional().catch(undefined)),
  type: z.preprocess(firstValue, z.enum(["product", "service"]).optional().catch(undefined)),
  category: z.preprocess(firstValue, z.string().trim().max(60).optional().catch(undefined)),
  region: z.preprocess(firstValue, z.enum(REGIONS).optional().catch(undefined)),
  price: z.preprocess(firstValue, z.enum(PRICE_TIERS).optional().catch(undefined)),
  delivery: z.preprocess(firstValue, z.enum(DELIVERY_MODES).optional().catch(undefined)),
  page: z.preprocess(firstValue, z.coerce.number().int().min(1).max(500).catch(1)),
});

export type ExploreParams = z.output<typeof exploreParamsSchema>;

/** Never throws: invalid or missing params fall back to "no filter". */
export function parseExploreParams(raw: Record<string, string | string[] | undefined>): ExploreParams {
  return exploreParamsSchema.parse(raw);
}
