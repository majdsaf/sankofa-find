export const SITE_NAME = "Sankofa Find";

export const OFFERING_TYPES = ["product", "service", "both"] as const;
export const CATEGORY_TYPES = ["product", "service"] as const;
export const PRICE_TIERS = ["$", "$$", "$$$"] as const;
export const DELIVERY_MODES = ["online_shipping", "remote_service", "local_in_person", "hybrid"] as const;
export const REGIONS = ["US", "UK", "CA", "EU", "Global"] as const;
export const BUSINESS_STATUSES = ["pending", "approved", "rejected"] as const;
export const REPORT_REASONS = ["broken_link", "closed", "not_black_owned", "wrong_info"] as const;

export type OfferingType = (typeof OFFERING_TYPES)[number];
export type CategoryType = (typeof CATEGORY_TYPES)[number];
export type PriceTier = (typeof PRICE_TIERS)[number];
export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export type Region = (typeof REGIONS)[number];
export type BusinessStatus = (typeof BUSINESS_STATUSES)[number];
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REGION_LABELS: Record<Region, string> = {
  US: "United States",
  UK: "United Kingdom",
  CA: "Canada",
  EU: "European Union",
  Global: "Worldwide",
};

export const DELIVERY_LABELS: Record<DeliveryMode, string> = {
  online_shipping: "Ships online",
  remote_service: "Remote service",
  local_in_person: "Local, in person",
  hybrid: "Remote and in person",
};

export const OFFERING_LABELS: Record<OfferingType, string> = {
  product: "Products & goods",
  service: "Services & pros",
  both: "Products and services",
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  broken_link: "The link is broken",
  closed: "This business has closed",
  not_black_owned: "This is not Black-owned",
  wrong_info: "Some information is wrong",
};

export const PRICE_LABELS: Record<PriceTier, string> = {
  $: "Budget friendly",
  $$: "Mid range",
  $$$: "Premium",
};

/** Mainstream brands offered as one-tap swaps on the home page. */
export const QUICK_SWAPS = ["Sephora", "Fiverr", "Starbucks", "Nike", "LegalZoom"] as const;

/** Suggestions for the brand tag input on the submit form. */
export const BRAND_SUGGESTIONS = [
  "Amazon", "Adidas", "Bath & Body Works", "BetterHelp", "Blue Bottle Coffee", "CeraVe", "Etsy", "Fiverr",
  "H&M", "H&R Block", "LegalZoom", "MAC Cosmetics", "Nike", "Pantene", "Sephora", "Squarespace",
  "Starbucks", "Thumbtack", "TurboTax", "Ulta Beauty", "Upwork", "Wix", "Zara",
];

/** Tag that marks demo rows so they can be removed before launch. */
export const SAMPLE_TAG = "sample-listing";

/** Short "replaces" hints shown on the category tiles of the home page, keyed by category slug. */
export const CATEGORY_HINTS: Record<string, string> = {
  "skincare-hair": "Instead of Sephora, Ulta, Pantene",
  "coffee-pantry": "Instead of Starbucks, McCormick",
  apparel: "Instead of Nike, H&M, Zara",
  "home-living": "Instead of Yankee Candle, West Elm",
  "creative-tech": "Instead of Fiverr, Upwork, Wix",
  "finance-legal": "Instead of TurboTax, LegalZoom",
  "health-wellness": "Instead of BetterHelp, ClassPass",
  "local-trades": "Instead of Angi, Thumbtack",
};
