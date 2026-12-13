import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { getDatabaseUrl } from "@/lib/env";
import * as schema from "./schema";

export type AppDb = NeonHttpDatabase<typeof schema>;

let cached: AppDb | undefined;

/** Lazily creates the Drizzle client so `next build` never needs a database connection. */
export function getDb(): AppDb {
  cached ??= drizzle({ client: neon(getDatabaseUrl()), schema });
  return cached;
}

export * from "./schema";
