# Sankofa Find

A directory that helps people swap everyday purchases for Black-owned goods and services. Type a mainstream brand
("Sephora", "Fiverr", "Starbucks") or a need ("tax preparer") and get ranked, vetted alternatives.

**Stack, all free tier:** Next.js 15 (App Router, strict TypeScript) on Cloudflare Workers via OpenNext, Neon
serverless Postgres, Drizzle ORM, Tailwind CSS 4, Zod, `jose` + `bcryptjs` for admin auth. Search is plain Postgres
(`tsvector` full text + `pg_trgm` fuzzy matching), so there is no search service to pay for.

## Project layout

```
drizzle/                         SQL migrations (0000 tables, 0001 pg_trgm + GIN indexes)
src/db/                          schema.ts, index.ts (Neon client), seed.ts + seed-data.ts
src/lib/                         search.ts, auth.ts, validations.ts, rate-limit.ts, link-check.ts, queries.ts ...
src/app/                         pages: / , /explore, /business/[slug], /submit, /admin
src/app/api/                     businesses, reports, admin/{login,moderate,health-check}
src/components/                  Navbar, Footer, SwapSearchBar, BusinessCard, FilterSidebar, ReportModal, SubmitForm ...
```

## Deploy in 5 steps (Neon + Cloudflare, $0)

**1. Create the free database.** Sign up at neon.tech, create a project, open **Connect**, and copy the *pooled*
connection string (it ends in `?sslmode=require`).

**2. Configure, migrate and seed locally.**

```bash
npm install
cp .env.example .env.local        # paste DATABASE_URL, choose ADMIN_PASSWORD
openssl rand -base64 48           # put the output in SESSION_SECRET
npm run db:migrate                # tables, pg_trgm extension, GIN indexes
npm run db:seed                   # 8 categories + 16 sample businesses (safe to re-run)
npm run dev                       # http://localhost:3000, admin at /admin
```

**3. Log in to Cloudflare and store the secrets** (they are encrypted; never put them in `wrangler.jsonc`).

```bash
npx wrangler login
npx wrangler secret put DATABASE_URL
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
```

If Wrangler asks whether to create a Worker named `sankofa-find`, answer yes.

**4. Set the public URL and deploy.** `NEXT_PUBLIC_SITE_URL` is baked in at build time, so set it first.

```bash
echo 'NEXT_PUBLIC_SITE_URL="https://sankofa-find.YOUR-SUBDOMAIN.workers.dev"' > .env.production
npm run deploy                    # next build -> OpenNext bundle -> wrangler deploy
```

**5. Check it, then replace the sample data.** Open the URL and try `/explore?q=Sephora`, `/submit`, and `/admin`.
Add a custom domain under *Workers & Pages > sankofa-find > Settings > Domains & Routes*. When you are ready for real
listings, remove the placeholders:

```sql
DELETE FROM businesses WHERE 'sample-listing' = ANY(tags);
```

Optional: connect your Git repo under *Workers & Pages > sankofa-find > Settings > Builds* for deploy-on-push (build
command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`).

To run inside the real Workers runtime locally, copy your variables into a `.dev.vars` file and run `npm run preview`.

## How search ranks results (`src/lib/search.ts`)

| Signal | Points |
| --- | --- |
| Exact match inside `replaces_brands` (case and punctuation insensitive, so `h&m` = `H&M`) | 100, and the card shows "Direct alternative to [Brand]" |
| Partial or typo-tolerant brand match (`sephor`) | 35 |
| Name contains the query | 15 |
| Trigram similarity of the name (must exceed 0.25) | up to 25 |
| Full-text rank over name, tagline, description, tags | up to 20 |
| Featured listing | 3 |

Filters (`?type=`, `?category=`, `?region=`, `?price=`, `?delivery=`) are validated with Zod; invalid values are
ignored rather than erroring. Listings that serve `Global` match every region filter.

## Moderation and spam protection

- New submissions are always `pending` and invisible until approved in `/admin`.
- Submission and report forms use a honeypot field, a minimum-fill-time check, and a Postgres-backed rate limit
  (3 submissions and 10 reports per hour per IP). Raw IPs are never stored, only a hash. A database is used because
  Worker isolates are stateless, so in-memory counters would reset constantly.
- Admin login is limited to 5 attempts per 15 minutes. The session is an HTTP-only, `SameSite=Strict`, signed JWT
  cookie valid for 8 hours, and every state-changing route also rejects cross-origin requests.
- **Link health check:** probes the least recently checked listings (HEAD, then GET, 5 second timeout), stores the
  status code, files an automatic `broken_link` report for 404, 410, 5xx and unreachable hosts, and auto-resolves
  that report when the link recovers. A 401/403/405/429 is treated as "reachable, blocks bots", not broken. Each click
  checks `HEALTH_CHECK_BATCH` listings (default 20) because free Workers allow 50 outbound requests per invocation;
  click again for the next batch. Private and loopback addresses are refused (SSRF guard).

## Things worth knowing

- **Sample data is fictional.** The 16 seeded businesses are invented placeholders that point at `example.com`, and
  they carry a visible "Sample listing" badge. Real businesses should go through the submission and review flow so
  ownership is actually verified.
- **`ADMIN_PASSWORD`** may be plain text (compared in constant time) or a bcrypt hash. Plain text is the default
  because bcrypt is CPU heavy and the free Workers plan allows about 10 ms of CPU per request. If you use a hash in a
  `.env` file, escape each `$` as `\$`.
- **Free plan limits.** The built Worker is about 1.1 MiB gzipped, well inside the 3 MiB free limit. Server-rendered
  Next.js pages are the main CPU consumer; if you ever see Cloudflare error 1102 under real traffic, the $5/month
  Workers Paid plan removes that ceiling.
- **Images** use plain `<img>` tags with owner-supplied URLs, because `next/image` resizing needs a paid Cloudflare
  feature. Listings without a logo get a monogram.
- **Why Workers rather than Pages:** Cloudflare now recommends Workers (static assets) for Next.js via OpenNext, and
  it has the same free tier.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run typecheck` | `tsc --noEmit` (strict, zero `any`) |
| `npm run db:generate` | Generate a new migration after editing `schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:seed` | Idempotent seed (upserts by slug) |
| `npm run preview` | Build and run in the local Workers runtime |
| `npm run deploy` | Build and deploy to Cloudflare |
