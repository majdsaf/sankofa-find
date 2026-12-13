import { sql } from "drizzle-orm";
import { SAMPLE_TAG } from "@/lib/constants";
import type { AppDb } from "./index";
import { businesses, categories, type NewBusiness } from "./schema";

/**
 * IMPORTANT: every business below is a FICTIONAL placeholder so the site is fully populated on first boot.
 * They are tagged "sample-listing" and flagged in the UI. Replace them with real, verified listings before
 * launch:  DELETE FROM businesses WHERE 'sample-listing' = ANY(tags);
 */

type SeedCategory = typeof categories.$inferInsert;
type SeedBusiness = Omit<NewBusiness, "categoryId" | "websiteUrl" | "bookingOrShopUrl" | "lastVerifiedAt" | "tags"> & {
  categorySlug: string;
  tags: string[];
  verifiedDaysAgo: number;
};

export const SEED_CATEGORIES: SeedCategory[] = [
  { name: "Skincare & Hair", slug: "skincare-hair", type: "product", icon: "Sparkles" },
  { name: "Coffee & Pantry", slug: "coffee-pantry", type: "product", icon: "Coffee" },
  { name: "Apparel", slug: "apparel", type: "product", icon: "Shirt" },
  { name: "Home & Living", slug: "home-living", type: "product", icon: "Armchair" },
  { name: "Creative & Tech", slug: "creative-tech", type: "service", icon: "Palette" },
  { name: "Finance & Legal", slug: "finance-legal", type: "service", icon: "Scale" },
  { name: "Health & Wellness", slug: "health-wellness", type: "service", icon: "HeartPulse" },
  { name: "Local Trades", slug: "local-trades", type: "service", icon: "Wrench" },
];

export const SEED_BUSINESSES: SeedBusiness[] = [
  // ---------------------------------------------------------------- Goods
  {
    name: "Shea & Soleil Skincare",
    slug: "shea-and-soleil-skincare",
    tagline: "Barrier-first skincare formulated and tested on deeper skin tones.",
    description:
      "A short, honest routine: a gel cleanser, a ceramide moisturizer, a mineral sunscreen that leaves no white cast and a brightening serum for dark marks. Every formula is fragrance-free and tested on skin tones from medium to deep before it ships. Orders over $40 ship free within the US and Canada.",
    offeringType: "product",
    categorySlug: "skincare-hair",
    replacesBrands: ["Sephora", "CeraVe", "Glossier"],
    tags: ["vegan", "fragrance-free", "woman-owned"],
    priceTier: "$$",
    deliveryMode: "online_shipping",
    regionsServed: ["US", "CA"],
    founderStory:
      "After years of sunscreens that left a grey film, the founder, a former dermatology nurse, started mixing her own in a rented kitchen. Her friends asked for jars, then for a full routine.",
    isFeatured: true,
    verifiedDaysAgo: 18,
  },
  {
    name: "Coil & Crown Hair Co.",
    slug: "coil-and-crown-hair-co",
    tagline: "Curl-defining care for 3C to 4C hair, made in small batches in London.",
    description:
      "Wash-day sets, leave-in creams and scalp oils made in batches of 300. Each product page lists the hair type it was tested on and how long a bottle lasts, so you can compare it with what you use now. Subscriptions can be paused or skipped online at any time.",
    offeringType: "product",
    categorySlug: "skincare-hair",
    replacesBrands: ["Pantene", "Garnier", "Ulta Beauty"],
    tags: ["curly-hair", "small-batch", "cruelty-free"],
    priceTier: "$$",
    deliveryMode: "online_shipping",
    regionsServed: ["UK", "EU", "US"],
    founderStory:
      "Two sisters began blending products for their mother's salon in Peckham. When customers started travelling across the city for refills, they moved production into a unit of their own.",
    isFeatured: true,
    verifiedDaysAgo: 34,
  },
  {
    name: "Umber Beauty Lab",
    slug: "umber-beauty-lab",
    tagline: "Foundation and concealer in 48 shades, built deep-first instead of added later.",
    description:
      "A complexion line where the darkest shades were developed first and the lighter ones followed. Matching quizzes and free shade-swatch cards come with every order, and unopened products can be exchanged within 60 days if the match is off.",
    offeringType: "product",
    categorySlug: "skincare-hair",
    replacesBrands: ["MAC Cosmetics", "Maybelline", "Sephora"],
    tags: ["inclusive-shades", "vegan", "makeup"],
    priceTier: "$$",
    deliveryMode: "online_shipping",
    regionsServed: ["US", "CA", "UK"],
    founderStory:
      "A makeup artist who spent a decade mixing custom shades backstage at fashion shows turned her pigment recipes into a retail line.",
    isFeatured: false,
    verifiedDaysAgo: 75,
  },
  {
    name: "Baobab Street Coffee Roasters",
    slug: "baobab-street-coffee-roasters",
    tagline: "Single-origin beans roasted weekly in Toronto and shipped within 48 hours.",
    description:
      "Six rotating single-origin coffees from farms in Ethiopia, Kenya, Rwanda and Colombia, roasted on Mondays and packed the same day. Choose whole bean or ground, and set a delivery rhythm from weekly to every six weeks. Each bag lists the farm, the altitude and the roast date.",
    offeringType: "product",
    categorySlug: "coffee-pantry",
    replacesBrands: ["Starbucks", "Blue Bottle Coffee", "Dunkin'"],
    tags: ["single-origin", "fair-trade", "subscription"],
    priceTier: "$$",
    deliveryMode: "online_shipping",
    regionsServed: ["CA", "US"],
    founderStory:
      "The founder grew up drinking coffee his grandfather farmed in Jimma, Ethiopia. He opened the roastery after realising how few people in his city could name the farm behind their morning cup.",
    isFeatured: true,
    verifiedDaysAgo: 12,
  },
  {
    name: "Ember & Spice Pantry",
    slug: "ember-and-spice-pantry",
    tagline: "Small-batch spice blends and hot sauces rooted in West African and Caribbean kitchens.",
    description:
      "Suya spice, jerk rub, scotch bonnet pepper sauce and a shito that sells out every month. Every blend is gluten-free and packed without fillers, and the gift sets include a recipe card from the founder's family kitchen.",
    offeringType: "product",
    categorySlug: "coffee-pantry",
    replacesBrands: ["McCormick", "Trader Joe's", "Tabasco"],
    tags: ["small-batch", "gluten-free", "gift-sets"],
    priceTier: "$",
    deliveryMode: "online_shipping",
    regionsServed: ["US"],
    founderStory: "Started as a table at a Sunday market in Houston and now ships to all 50 states.",
    isFeatured: false,
    verifiedDaysAgo: 140,
  },
  {
    name: "Lagos & Lark Apparel",
    slug: "lagos-and-lark-apparel",
    tagline: "Everyday basics and tailored separates cut from Ghanaian and Dutch wax cotton.",
    description:
      "Shirts, wide-leg trousers and wrap dresses cut in sizes 0 to 28, made to order in Accra and finished in Manchester. Production takes three weeks, which keeps unsold stock close to zero. Alterations are free within 30 days.",
    offeringType: "product",
    categorySlug: "apparel",
    replacesBrands: ["H&M", "Zara", "Uniqlo"],
    tags: ["sustainable", "made-to-order", "extended-sizes"],
    priceTier: "$$",
    deliveryMode: "online_shipping",
    regionsServed: ["US", "UK", "EU"],
    founderStory:
      "A pattern cutter who spent ten years in fast-fashion supply chains left to build a label that produces only what customers have ordered.",
    isFeatured: true,
    verifiedDaysAgo: 27,
  },
  {
    name: "Stride Atelier",
    slug: "stride-atelier",
    tagline: "Performance and street sneakers designed by a former collegiate track coach.",
    description:
      "Two running shoes and three lifestyle sneakers, each released in runs of 500 pairs. The running line is tested by a volunteer club of 40 local athletes before every release, and worn soles can be sent back for a resoling credit.",
    offeringType: "product",
    categorySlug: "apparel",
    replacesBrands: ["Nike", "Adidas", "Foot Locker"],
    tags: ["sneakers", "running", "limited-drops"],
    priceTier: "$$$",
    deliveryMode: "online_shipping",
    regionsServed: ["US", "CA", "UK"],
    founderStory: "Built from a track coach's notebook of fit problems he saw on his athletes' feet every season.",
    isFeatured: false,
    verifiedDaysAgo: 90,
  },
  {
    name: "Hearth & Heritage Candle Co.",
    slug: "hearth-and-heritage-candle-co",
    tagline: "Hand-poured soy candles and linens inspired by Southern porches and market days.",
    description:
      "Twelve scents poured by hand in Savannah in batches of 60, plus stonewashed linen napkins and throws. Candles ship in recyclable packaging, and empty jars can be returned for a refill discount.",
    offeringType: "product",
    categorySlug: "home-living",
    replacesBrands: ["Yankee Candle", "Bath & Body Works", "West Elm"],
    tags: ["soy-wax", "gift-sets", "handmade"],
    priceTier: "$$",
    deliveryMode: "online_shipping",
    regionsServed: ["US"],
    founderStory: "Launched from a grandmother's pantry shelf with one scent, sweet tea and mint, and a borrowed pouring pot.",
    isFeatured: true,
    verifiedDaysAgo: 48,
  },
  // ------------------------------------------------------------- Services
  {
    name: "Pixel & Pine Studio",
    slug: "pixel-and-pine-studio",
    tagline: "Brand sites and online stores designed and built by a three-person team for one flat fee.",
    description:
      "A small studio that designs, builds and launches brand sites and Shopify stores in six weeks. You get a fixed quote before any work starts, a shared project board and a recorded training session so your team can edit the site without calling us.",
    offeringType: "service",
    categorySlug: "creative-tech",
    replacesBrands: ["Squarespace", "Wix", "Fiverr"],
    tags: ["web-design", "shopify", "flat-fee", "woman-owned"],
    priceTier: "$$",
    deliveryMode: "remote_service",
    regionsServed: ["Global"],
    founderStory:
      "Two designers and a developer left an agency after being asked to ship sites they had no time to test. They now take four projects at a time.",
    isFeatured: true,
    verifiedDaysAgo: 22,
  },
  {
    name: "Marigold Freelance Collective",
    slug: "marigold-freelance-collective",
    tagline: "Vetted writers, illustrators and video editors you can hire per project, with a named project lead.",
    description:
      "Instead of sorting through hundreds of profiles, describe the job and receive up to three matched freelancers within two business days. Every project has a named lead, milestone payments and one round of revisions included.",
    offeringType: "service",
    categorySlug: "creative-tech",
    replacesBrands: ["Fiverr", "Upwork"],
    tags: ["copywriting", "illustration", "video-editing", "same-day-quote"],
    priceTier: "$$",
    deliveryMode: "remote_service",
    regionsServed: ["Global"],
    founderStory: "A creative director built the collective after watching talented friends lose weeks to bidding wars on freelance marketplaces.",
    isFeatured: false,
    verifiedDaysAgo: 60,
  },
  {
    name: "Northstar Dev Co-op",
    slug: "northstar-dev-co-op",
    tagline: "Worker-owned engineering team for web apps, APIs and migrations, with weekly demos.",
    description:
      "Eight engineers who build and maintain web apps, internal tools and data migrations for startups and nonprofits. Work is scoped in two-week blocks with a working demo at the end of each one, and the code is always yours.",
    offeringType: "service",
    categorySlug: "creative-tech",
    replacesBrands: ["Upwork", "Toptal", "Fiverr"],
    tags: ["web-apps", "api", "cooperative", "migrations"],
    priceTier: "$$$",
    deliveryMode: "remote_service",
    regionsServed: ["US", "CA", "UK", "EU"],
    founderStory: "Founded by engineers who wanted a studio where every contributor holds equity and the roadmap is set by the people writing the code.",
    isFeatured: false,
    verifiedDaysAgo: 110,
  },
  {
    name: "Ledger & Leaf Tax Co.",
    slug: "ledger-and-leaf-tax-co",
    tagline: "Year-round tax prep and bookkeeping for freelancers and small shops, handled by a named preparer.",
    description:
      "Federal and state returns for freelancers, creators and single-owner businesses, plus monthly bookkeeping. You work with one named preparer by video or secure message, receive a fixed quote after a 15-minute intro call and get quarterly estimates calculated before they are due.",
    offeringType: "service",
    categorySlug: "finance-legal",
    replacesBrands: ["TurboTax", "H&R Block"],
    tags: ["tax-prep", "bookkeeping", "freelancers", "same-day-quote"],
    priceTier: "$$",
    deliveryMode: "remote_service",
    regionsServed: ["US"],
    founderStory: "A former in-house accountant who kept hearing that tax software had cost her friends more than a preparer would have.",
    isFeatured: false,
    verifiedDaysAgo: 41,
  },
  {
    name: "Counsel Square Legal",
    slug: "counsel-square-legal",
    tagline: "Flat-fee LLC formation, contracts and trademark filings reviewed by a licensed attorney.",
    description:
      "Business formation, operating agreements, client contracts and trademark applications at published flat fees. An attorney reviews every document, and the fee includes a 30-minute call to explain what you are signing in plain language.",
    offeringType: "service",
    categorySlug: "finance-legal",
    replacesBrands: ["LegalZoom", "Rocket Lawyer"],
    tags: ["llc-formation", "contracts", "flat-fee", "attorney-reviewed"],
    priceTier: "$$",
    deliveryMode: "remote_service",
    regionsServed: ["US"],
    founderStory: "Opened by two attorneys who left a large firm to price small-business work the way they would want it priced for their own families.",
    isFeatured: true,
    verifiedDaysAgo: 15,
  },
  {
    name: "Sankofa Therapy Collective",
    slug: "sankofa-therapy-collective",
    tagline: "Video therapy sessions with licensed clinicians who share your cultural context, with evening and weekend slots.",
    description:
      "A directory-style practice where you pick your clinician from short video introductions, then book sessions directly with them. Evening and weekend appointments are available, and several clinicians offer sliding-scale rates. This service is not for emergencies.",
    offeringType: "service",
    categorySlug: "health-wellness",
    replacesBrands: ["BetterHelp", "Talkspace"],
    tags: ["telehealth", "evening-slots", "sliding-scale"],
    priceTier: "$$",
    deliveryMode: "remote_service",
    regionsServed: ["US", "CA"],
    founderStory: "Founded by a psychologist who wanted clients to choose a therapist the way they would choose a doctor they trust: by meeting first.",
    isFeatured: false,
    verifiedDaysAgo: 55,
  },
  {
    name: "Kindred Fit Studio",
    slug: "kindred-fit-studio",
    tagline: "Strength and mobility coaching in a small Birmingham studio, with live-streamed classes for members anywhere.",
    description:
      "Small-group strength classes capped at eight people, one-to-one coaching and a monthly mobility clinic. Members who live elsewhere join the same classes by live stream and get a form-check video from a coach each month.",
    offeringType: "service",
    categorySlug: "health-wellness",
    replacesBrands: ["Peloton", "Planet Fitness", "ClassPass"],
    tags: ["strength", "small-group", "live-streamed"],
    priceTier: "$$",
    deliveryMode: "hybrid",
    regionsServed: ["UK", "EU"],
    cityState: "Birmingham, UK",
    founderStory: "A strength coach who trained in crowded commercial gyms opened a studio where nobody waits for a rack.",
    isFeatured: false,
    verifiedDaysAgo: 85,
  },
  {
    name: "Brick & Bough Renovations",
    slug: "brick-and-bough-renovations",
    tagline: "Licensed kitchen, bath and porch renovations with fixed quotes and a single project manager.",
    description:
      "A family-run renovation crew serving metro Atlanta. Quotes are fixed after one site visit, a single project manager is your contact from demolition to final walkthrough and every job carries a two-year workmanship warranty.",
    offeringType: "service",
    categorySlug: "local-trades",
    replacesBrands: ["Angi", "Thumbtack", "Home Depot"],
    tags: ["renovation", "licensed", "fixed-quote", "same-day-quote"],
    priceTier: "$$$",
    deliveryMode: "local_in_person",
    regionsServed: ["US"],
    cityState: "Atlanta, GA",
    founderStory: "Three generations of builders now run the company, with the founder's granddaughter managing the schedule.",
    isFeatured: true,
    verifiedDaysAgo: 30,
  },
];

export interface SeedSummary {
  categories: number;
  businesses: number;
}

/** Idempotent: upserts categories and businesses by slug, so it is safe to run repeatedly. */
export async function seedDatabase(db: AppDb): Promise<SeedSummary> {
  await db
    .insert(categories)
    .values(SEED_CATEGORIES)
    .onConflictDoUpdate({
      target: categories.slug,
      set: { name: sql`excluded.name`, type: sql`excluded.type`, icon: sql`excluded.icon` },
    });

  const categoryRows = await db.select({ id: categories.id, slug: categories.slug }).from(categories);
  const categoryIds = new Map(categoryRows.map((row) => [row.slug, row.id]));

  for (const entry of SEED_BUSINESSES) {
    const { categorySlug, verifiedDaysAgo, tags, ...rest } = entry;
    const categoryId = categoryIds.get(categorySlug);
    if (categoryId === undefined) throw new Error(`Unknown category slug: ${categorySlug}`);

    const row: NewBusiness = {
      ...rest,
      categoryId,
      tags: [...tags, SAMPLE_TAG],
      websiteUrl: `https://example.com/?ref=${entry.slug}`,
      bookingOrShopUrl: `https://example.com/?ref=${entry.slug}&action=${entry.offeringType === "product" ? "shop" : "book"}`,
      status: "approved",
      lastVerifiedAt: new Date(Date.now() - verifiedDaysAgo * 86_400_000),
    };
    const { slug: _slug, ...updatable } = row;
    await db.insert(businesses).values(row).onConflictDoUpdate({ target: businesses.slug, set: updatable });
  }

  return { categories: SEED_CATEGORIES.length, businesses: SEED_BUSINESSES.length };
}
