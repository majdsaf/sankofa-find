const PRIVATE_HOSTNAME = /^(localhost|.+\.localhost|.+\.local|.+\.internal|.+\.lan)$/i;
const BOT_BLOCK_STATUSES = new Set([401, 403, 405, 429]);
const PROBE_TIMEOUT_MS = 5000;
const USER_AGENT = "SankofaFindLinkChecker/1.0 (directory link health check)";

function isPrivateIPv4(host: string): boolean {
  const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const first = Number(match[1]);
  const second = Number(match[2]);
  return (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

/** Guards the admin-triggered fetch against pointing at internal addresses (SSRF). */
export function isPublicHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host.includes(":")) return false; // IPv6 literals
    return !PRIVATE_HOSTNAME.test(host) && !isPrivateIPv4(host);
  } catch {
    return false;
  }
}

/** 404, 410, 5xx and unreachable hosts are broken. 401/403/405/429 usually mean "bot protection", not a dead site. */
export function isBrokenStatus(status: number): boolean {
  if (status === 0) return true;
  if (BOT_BLOCK_STATUSES.has(status)) return false;
  return status >= 400;
}

export interface ProbeResult {
  status: number;
  error?: string;
}

function send(url: string, method: "HEAD" | "GET"): Promise<Response> {
  return fetch(url, {
    method,
    redirect: "follow",
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    headers: { "user-agent": USER_AGENT, accept: "text/html,*/*;q=0.8" },
  });
}

/** HEAD first (cheap); falls back to GET because many servers answer HEAD with 404 or 405. */
export async function probeUrl(url: string): Promise<ProbeResult> {
  if (!isPublicHttpUrl(url)) return { status: 0, error: "Not a public http(s) URL" };
  try {
    let response = await send(url, "HEAD");
    if (response.status >= 400) {
      await response.body?.cancel().catch(() => undefined);
      response = await send(url, "GET");
    }
    await response.body?.cancel().catch(() => undefined);
    return { status: response.status };
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return { status: 0, error: "Timed out after 5 seconds" };
    return { status: 0, error: error instanceof Error ? error.message : "Request failed" };
  }
}

export async function mapWithConcurrency<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index] as T);
    }
  });
  await Promise.all(runners);
  return results;
}
