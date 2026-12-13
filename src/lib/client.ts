export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  issues?: Record<string, string>;
}

/** Small fetch wrapper for the browser. Never throws: network failures come back as { ok: false }. */
export async function sendJson<T = unknown>(url: string, body?: unknown, method: "POST" | "DELETE" = "POST"): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await response.json()) as Partial<ApiResult<T>>;
    return { ok: response.ok && json.ok === true, data: json.data, error: json.error, issues: json.issues };
  } catch {
    return { ok: false, error: "We could not reach the server. Check your connection and try again." };
  }
}
