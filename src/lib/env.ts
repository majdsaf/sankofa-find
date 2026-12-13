import { z } from "zod";

const databaseSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is not set"),
});

const authSchema = z.object({
  ADMIN_PASSWORD: z.string().min(8, "ADMIN_PASSWORD must be at least 8 characters"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
});

export function getDatabaseUrl(): string {
  return databaseSchema.parse(process.env).DATABASE_URL;
}

export function getAuthConfig(): z.infer<typeof authSchema> {
  return authSchema.parse(process.env);
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

/** Number of listings probed per link-health run. Free Workers allow 50 subrequests per invocation. */
export function getHealthCheckBatch(): number {
  const parsed = Number.parseInt(process.env.HEALTH_CHECK_BATCH ?? "20", 10);
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), 100) : 20;
}
