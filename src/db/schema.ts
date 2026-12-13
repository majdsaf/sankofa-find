import { sql } from "drizzle-orm";
import { boolean, index, integer, pgEnum, pgTable, serial, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import {
  BUSINESS_STATUSES,
  CATEGORY_TYPES,
  DELIVERY_MODES,
  OFFERING_TYPES,
  PRICE_TIERS,
  REPORT_REASONS,
} from "@/lib/constants";

export const categoryTypeEnum = pgEnum("category_type", CATEGORY_TYPES);
export const offeringTypeEnum = pgEnum("offering_type", OFFERING_TYPES);
export const priceTierEnum = pgEnum("price_tier", PRICE_TIERS);
export const deliveryModeEnum = pgEnum("delivery_mode", DELIVERY_MODES);
export const businessStatusEnum = pgEnum("business_status", BUSINESS_STATUSES);
export const reportReasonEnum = pgEnum("report_reason", REPORT_REASONS);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  type: categoryTypeEnum("type").notNull(),
  /** Name of a lucide icon, resolved in components/CategoryIcon.tsx */
  icon: text("icon").notNull(),
});

/**
 * GIN indexes (replaces_brands, tags, trigram on name, full-text) live in the raw SQL migration
 * drizzle/0001_search_extensions.sql because they need pg_trgm operator classes and an
 * immutable helper function that the schema DSL cannot express.
 */
export const businesses = pgTable(
  "businesses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    tagline: varchar("tagline", { length: 140 }).notNull(),
    description: text("description").notNull(),
    offeringType: offeringTypeEnum("offering_type").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    /** Mainstream brands or platforms this business is an alternative to. */
    replacesBrands: text("replaces_brands").array().notNull().default(sql`'{}'::text[]`),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    priceTier: priceTierEnum("price_tier").notNull(),
    deliveryMode: deliveryModeEnum("delivery_mode").notNull(),
    regionsServed: text("regions_served").array().notNull().default(sql`'{}'::text[]`),
    cityState: text("city_state"),
    websiteUrl: text("website_url").notNull(),
    bookingOrShopUrl: text("booking_or_shop_url").notNull(),
    logoUrl: text("logo_url"),
    coverImageUrl: text("cover_image_url"),
    founderStory: text("founder_story"),
    status: businessStatusEnum("status").notNull().default("pending"),
    isFeatured: boolean("is_featured").notNull().default(false),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** Private: lets moderators contact the submitter. Never selected by public queries. */
    submitterEmail: text("submitter_email"),
    /** Result of the last link-health probe (0 = unreachable). */
    linkStatusCode: integer("link_status_code"),
    linkCheckedAt: timestamp("link_checked_at", { withTimezone: true }),
  },
  (table) => [
    index("businesses_status_idx").on(table.status),
    index("businesses_category_idx").on(table.categoryId),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: serial("id").primaryKey(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    reason: reportReasonEnum("reason").notNull(),
    notes: text("notes").notNull().default(""),
    resolved: boolean("resolved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("reports_open_idx").on(table.resolved, table.businessId)],
);

/** Fixed-window counters used for spam protection (stateless Workers cannot keep these in memory). */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  hits: integer("hits").notNull().default(1),
  windowEndsAt: timestamp("window_ends_at", { withTimezone: true }).notNull(),
});

export type Category = typeof categories.$inferSelect;
export type Business = typeof businesses.$inferSelect;
export type NewBusiness = typeof businesses.$inferInsert;
export type Report = typeof reports.$inferSelect;
