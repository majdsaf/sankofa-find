CREATE TYPE "public"."business_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."category_type" AS ENUM('product', 'service');--> statement-breakpoint
CREATE TYPE "public"."delivery_mode" AS ENUM('online_shipping', 'remote_service', 'local_in_person', 'hybrid');--> statement-breakpoint
CREATE TYPE "public"."offering_type" AS ENUM('product', 'service', 'both');--> statement-breakpoint
CREATE TYPE "public"."price_tier" AS ENUM('$', '$$', '$$$');--> statement-breakpoint
CREATE TYPE "public"."report_reason" AS ENUM('broken_link', 'closed', 'not_black_owned', 'wrong_info');--> statement-breakpoint
CREATE TABLE "businesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"tagline" varchar(140) NOT NULL,
	"description" text NOT NULL,
	"offering_type" "offering_type" NOT NULL,
	"category_id" integer NOT NULL,
	"replaces_brands" text[] DEFAULT '{}'::text[] NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"price_tier" "price_tier" NOT NULL,
	"delivery_mode" "delivery_mode" NOT NULL,
	"regions_served" text[] DEFAULT '{}'::text[] NOT NULL,
	"city_state" text,
	"website_url" text NOT NULL,
	"booking_or_shop_url" text NOT NULL,
	"logo_url" text,
	"cover_image_url" text,
	"founder_story" text,
	"status" "business_status" DEFAULT 'pending' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"last_verified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitter_email" text,
	"link_status_code" integer,
	"link_checked_at" timestamp with time zone,
	CONSTRAINT "businesses_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"type" "category_type" NOT NULL,
	"icon" text NOT NULL,
	CONSTRAINT "categories_name_unique" UNIQUE("name"),
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" integer DEFAULT 1 NOT NULL,
	"window_ends_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"business_id" uuid NOT NULL,
	"reason" "report_reason" NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "businesses_status_idx" ON "businesses" USING btree ("status");--> statement-breakpoint
CREATE INDEX "businesses_category_idx" ON "businesses" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "reports_open_idx" ON "reports" USING btree ("resolved","business_id");