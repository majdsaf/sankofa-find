-- Search layer: trigram fuzzy matching, full-text search and GIN indexes.
-- Statements are separated by Drizzle's statement-breakpoint marker.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
-- array_to_string() is only STABLE, which Postgres refuses inside an index expression.
-- This wrapper is safe to mark IMMUTABLE for text[] input and unlocks a full-text expression index.
CREATE OR REPLACE FUNCTION immutable_array_to_string(text[], text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$ SELECT array_to_string($1, $2) $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS businesses_replaces_brands_gin ON businesses USING gin (replaces_brands);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS businesses_tags_gin ON businesses USING gin (tags);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS businesses_name_trgm ON businesses USING gin (name gin_trgm_ops);
--> statement-breakpoint
-- Keep this expression identical to searchVector() in src/lib/search.ts so the planner can use the index.
CREATE INDEX IF NOT EXISTS businesses_search_fts ON businesses USING gin (
  to_tsvector('english', name || ' ' || tagline || ' ' || description || ' ' || immutable_array_to_string(tags, ' '))
);
