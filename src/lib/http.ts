import { NextResponse } from "next/server";
import type { z } from "zod";

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(status: number, error: string, issues?: Record<string, string>, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ ok: false, error, issues }, { status, headers });
}

/** Wraps a route handler so unexpected failures return a clean 500 and are logged. */
export function route(handler: (request: Request) => Promise<Response>): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      return await handler(request);
    } catch (error) {
      console.error(`[api] ${request.method} ${new URL(request.url).pathname} failed`, error);
      return jsonError(500, "Something went wrong on our side. Please try again in a moment.");
    }
  };
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/** Rejects cross-site browser requests. Requests without an Origin header (curl, server-to-server) pass. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

type ParsedBody<S extends z.ZodType> =
  | { success: true; data: z.output<S> }
  | { success: false; response: NextResponse };

const MAX_BODY_BYTES = 64 * 1024;

export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<ParsedBody<S>> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) {
    return { success: false, response: jsonError(413, "That request is too large.") };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { success: false, response: jsonError(400, "The request body must be valid JSON.") };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issues: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.map(String).join(".") || "form";
      issues[key] ??= issue.message;
    }
    return { success: false, response: jsonError(422, "Please fix the highlighted fields.", issues) };
  }
  return { success: true, data: parsed.data };
}
