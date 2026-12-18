// Shared request handling for DevPath Edge Functions: CORS, origin checks, JSON responses, and auth.
import { createClient, type SupabaseClient, type User } from "jsr:@supabase/supabase-js@2";

const corsBase = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

/** APP_ORIGIN may list several origins separated by commas, e.g. "http://127.0.0.1:5500,https://devpath.example". */
function allowedOrigins(): string[] {
  return (Deno.env.get("APP_ORIGIN") || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

export function json(body: unknown, status: number, origin: string | null): Response {
  const headers: Record<string, string> = { ...corsBase, "Content-Type": "application/json", Vary: "Origin" };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(body), { status, headers });
}

/** Answer CORS preflight, and reject anything that is not a POST from an allowed origin. */
export function checkRequest(request: Request): { origin: string } | Response {
  const origin = request.headers.get("origin") || "";
  const allowed = allowedOrigins().includes(origin);
  if (request.method === "OPTIONS") {
    return allowed
      ? new Response("ok", { headers: { ...corsBase, "Access-Control-Allow-Origin": origin, Vary: "Origin" } })
      : new Response(null, { status: 403, headers: { Vary: "Origin" } });
  }
  if (request.method !== "POST" || !allowed) return json({ error: "Request not allowed." }, 403, allowed ? origin : null);
  return { origin };
}

/** Read a small JSON body, rejecting oversized or malformed input. */
export async function readJson(request: Request, origin: string, maxLength: number): Promise<Record<string, unknown> | Response> {
  const raw = await request.text();
  if (raw.length > maxLength) return json({ error: "Request is too large." }, 413, origin);
  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("not an object");
    return body as Record<string, unknown>;
  } catch {
    return json({ error: "Request body must be a JSON object." }, 400, origin);
  }
}

/** Supabase injects either legacy single keys or newer JSON dictionaries of keys. */
function platformKey(dictionaryName: string, legacyName: string): string | undefined {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;
  const raw = Deno.env.get(dictionaryName);
  if (!raw) return undefined;
  try {
    const keys = JSON.parse(raw) as Record<string, unknown>;
    if (typeof keys.default === "string") return keys.default;
    return Object.values(keys).find((value): value is string => typeof value === "string");
  } catch {
    return undefined;
  }
}

export interface AuthenticatedRequest {
  user: User;
  /** Service-role client: bypasses RLS, so only use it for server-side checks and admin actions. */
  admin: SupabaseClient;
}

const clientOptions = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

/**
 * Validate the caller's access token with Supabase Auth.
 * Gateway JWT verification is off (see config.toml) because newer publishable keys are not JWTs.
 */
export async function authenticate(request: Request, origin: string): Promise<AuthenticatedRequest | Response> {
  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = platformKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
  const serviceKey = platformKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishableKey || !serviceKey) return json({ error: "The service is not configured." }, 503, origin);

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in to continue." }, 401, origin);

  const { data, error } = await createClient(url, publishableKey, clientOptions).auth.getUser(token);
  if (error || !data.user) return json({ error: "Your session has expired. Sign in again." }, 401, origin);

  return { user: data.user, admin: createClient(url, serviceKey, clientOptions) };
}
