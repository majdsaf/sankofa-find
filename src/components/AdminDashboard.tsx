"use client";

import { ExternalLink, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  DELIVERY_LABELS,
  OFFERING_LABELS,
  REPORT_REASON_LABELS,
  type DeliveryMode,
  type OfferingType,
  type PriceTier,
  type ReportReason,
} from "@/lib/constants";
import { sendJson } from "@/lib/client";
import { formatDateTime, hostnameOf } from "@/lib/format";
import { SwappedBrand, buttonStyles, cn } from "./ui";

export interface PendingBusiness {
  id: string;
  name: string;
  tagline: string;
  description: string;
  categoryName: string;
  offeringType: OfferingType;
  replacesBrands: string[];
  tags: string[];
  priceTier: PriceTier;
  deliveryMode: DeliveryMode;
  regionsServed: string[];
  cityState: string | null;
  websiteUrl: string;
  bookingOrShopUrl: string;
  founderStory: string | null;
  submitterEmail: string | null;
  createdAt: Date;
}

export interface OpenReport {
  id: number;
  reason: ReportReason;
  notes: string;
  createdAt: Date;
  businessId: string;
  businessName: string;
  businessSlug: string;
}

export interface ListingRow {
  id: string;
  name: string;
  slug: string;
  websiteUrl: string;
  isFeatured: boolean;
  lastVerifiedAt: Date;
  linkStatusCode: number | null;
  linkCheckedAt: Date | null;
}

interface HealthSummary {
  checked: number;
  healthy: number;
  totalApproved: number;
  broken: Array<{ id: string; name: string; url: string; status: number; detail: string }>;
}

interface Props {
  pending: PendingBusiness[];
  reports: OpenReport[];
  listings: ListingRow[];
}

function Panel({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl font-bold">
        {title}
        {count !== undefined ? <span className="ml-2 text-lg font-medium text-ink/50">{count}</span> : null}
      </h2>
      {children}
    </section>
  );
}

function LinkStatus({ code, checkedAt }: { code: number | null; checkedAt: Date | null }) {
  if (code === null || checkedAt === null) return <span className="text-sm text-ink/50">Not checked yet</span>;
  if (code === 0) return <span className="text-sm font-semibold text-red-800">Unreachable</span>;
  if ([401, 403, 405, 429].includes(code)) return <span className="text-sm font-semibold text-amber-800">Reachable, blocks bots ({code})</span>;
  if (code >= 400) return <span className="text-sm font-semibold text-red-800">Broken ({code})</span>;
  return <span className="text-sm font-semibold text-verify">Healthy ({code})</span>;
}

export function AdminDashboard({ pending, reports, listings }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<HealthSummary | null>(null);

  async function moderate(key: string, payload: Record<string, unknown>): Promise<void> {
    setBusy(key);
    setError("");
    const result = await sendJson("/api/admin/moderate", payload);
    if (!result.ok) setError(result.error ?? "That action failed.");
    setBusy(null);
    router.refresh(); // also shows the sign-in form again if the session expired
  }

  async function runHealthCheck(): Promise<void> {
    setChecking(true);
    setError("");
    const result = await sendJson<HealthSummary>("/api/admin/health-check", {});
    setChecking(false);
    if (result.ok && result.data) setHealth(result.data);
    else setError(result.error ?? "The link health check failed.");
    router.refresh();
  }

  async function signOut(): Promise<void> {
    await sendJson("/api/admin/login", undefined, "DELETE");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold">Moderation</h1>
          <p className="text-ink/70">
            {pending.length} waiting for review, {reports.length} open {reports.length === 1 ? "report" : "reports"},{" "}
            {listings.length} live {listings.length === 1 ? "listing" : "listings"}.
          </p>
        </div>
        <button type="button" onClick={signOut} className={buttonStyles("secondary", "sm")}>
          Sign out
        </button>
      </header>

      {error ? (
        <p role="alert" className="rounded-md border border-red-800/30 bg-red-50 p-3 text-sm font-medium text-red-900">
          {error}
        </p>
      ) : null}

      <Panel title="Pending submissions" count={pending.length}>
        {pending.length === 0 ? (
          <p className="rounded-lg border border-dashed border-ink/25 p-6 text-ink/70">Nothing is waiting. New submissions appear here.</p>
        ) : (
          <ul className="space-y-4">
            {pending.map((business) => (
              <li key={business.id} className="space-y-4 rounded-lg border border-ink/15 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold">{business.name}</h3>
                    <p className="text-sm text-ink/60">
                      {business.categoryName}, {OFFERING_LABELS[business.offeringType]}, {business.priceTier}, {DELIVERY_LABELS[business.deliveryMode]}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => moderate(`approve-${business.id}`, { action: "approve", businessId: business.id })}
                      className={buttonStyles("primary", "sm")}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => moderate(`reject-${business.id}`, { action: "reject", businessId: business.id })}
                      className={buttonStyles("danger", "sm")}
                    >
                      Reject
                    </button>
                  </div>
                </div>
                <p className="font-serif text-[15px] font-medium">{business.tagline}</p>
                <p className="max-w-3xl whitespace-pre-line font-serif text-[15px] leading-relaxed text-ink/80">{business.description}</p>
                {business.founderStory ? (
                  <p className="max-w-3xl font-serif text-[15px] leading-relaxed text-ink/70">Founder story: {business.founderStory}</p>
                ) : null}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm text-ink/60">Replaces</span>
                  {business.replacesBrands.map((brand) => (
                    <SwappedBrand key={brand}>{brand}</SwappedBrand>
                  ))}
                </div>
                <dl className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
                  <div className="flex gap-2">
                    <dt className="text-ink/60">Website</dt>
                    <dd>
                      <a href={business.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
                        {hostnameOf(business.websiteUrl)} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-ink/60">Shop or booking</dt>
                    <dd>
                      <a href={business.bookingOrShopUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
                        {hostnameOf(business.bookingOrShopUrl)} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-ink/60">Contact</dt>
                    <dd>{business.submitterEmail ?? "None given"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-ink/60">Submitted</dt>
                    <dd>{formatDateTime(business.createdAt)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Community reports" count={reports.length}>
        {reports.length === 0 ? (
          <p className="rounded-lg border border-dashed border-ink/25 p-6 text-ink/70">No open reports.</p>
        ) : (
          <ul className="divide-y divide-ink/10 rounded-lg border border-ink/15 bg-white">
            {reports.map((report) => (
              <li key={report.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold">
                    <Link href={`/business/${report.businessSlug}`} className="underline underline-offset-2 hover:text-accent">
                      {report.businessName}
                    </Link>
                    <span className="ml-2 font-normal text-ink/70">{REPORT_REASON_LABELS[report.reason]}</span>
                  </p>
                  {report.notes ? <p className="text-sm text-ink/70">{report.notes}</p> : null}
                  <p className="text-xs text-ink/50">{formatDateTime(report.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => moderate(`resolve-${report.id}`, { action: "resolve_report", reportId: report.id })}
                    className={buttonStyles("secondary", "sm")}
                  >
                    Mark resolved
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => moderate(`verify-${report.id}`, { action: "verify", businessId: report.businessId })}
                    className={buttonStyles("ghost", "sm")}
                  >
                    Verified OK
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => moderate(`unpublish-${report.id}`, { action: "reject", businessId: report.businessId })}
                    className={buttonStyles("danger", "sm")}
                  >
                    Unpublish
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Link health" count={listings.length}>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={runHealthCheck} disabled={checking} className={buttonStyles("primary")}>
            <ShieldCheck className="h-4 w-4" aria-hidden />
            {checking ? "Checking links" : "Run Link Health Check"}
          </button>
          <p className="max-w-xl text-sm text-ink/70">
            Probes the least recently checked websites (5 second timeout each) and files a report for any that are broken. Click again for the next batch.
          </p>
        </div>

        {health ? (
          <div role="status" className="space-y-2 rounded-lg border border-ink/15 bg-white p-4">
            <p className="font-semibold">
              Checked {health.checked} of {health.totalApproved} listings: {health.healthy} healthy, {health.broken.length} broken.
            </p>
            {health.broken.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {health.broken.map((entry) => (
                  <li key={entry.id}>
                    <span className="font-semibold text-red-800">{entry.name}</span> {entry.detail} at {hostnameOf(entry.url)}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <div className="overflow-x-auto rounded-lg border border-ink/15 bg-white">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b border-ink/15 bg-paper text-ink/70">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Listing</th>
                <th scope="col" className="px-4 py-3 font-semibold">Link</th>
                <th scope="col" className="px-4 py-3 font-semibold">Last verified</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {listings.map((listing) => (
                <tr key={listing.id}>
                  <td className="px-4 py-3">
                    <Link href={`/business/${listing.slug}`} className="font-semibold underline-offset-2 hover:underline">
                      {listing.name}
                    </Link>
                    <p className="text-ink/60">{hostnameOf(listing.websiteUrl)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <LinkStatus code={listing.linkStatusCode} checkedAt={listing.linkCheckedAt} />
                    {listing.linkCheckedAt ? <p className="text-xs text-ink/50">{formatDateTime(listing.linkCheckedAt)}</p> : null}
                  </td>
                  <td className="px-4 py-3">{formatDateTime(listing.lastVerifiedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => moderate(`verify-${listing.id}`, { action: "verify", businessId: listing.id })}
                        className={buttonStyles("secondary", "sm")}
                      >
                        Mark verified
                      </button>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => moderate(`feature-${listing.id}`, { action: "set_featured", businessId: listing.id, featured: !listing.isFeatured })}
                        className={cn(buttonStyles("ghost", "sm"), listing.isFeatured && "font-bold text-accent")}
                        aria-pressed={listing.isFeatured}
                      >
                        {listing.isFeatured ? "Featured" : "Feature"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
