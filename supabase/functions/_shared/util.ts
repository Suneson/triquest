// Shared utilities for Edge Functions: Supabase admin client, CORS, and
// Strava token management (exchange + refresh with the client secret).

import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS, ...extra },
  });
}

export function env(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

/** Service-role client — bypasses RLS. Use only in trusted server code. */
export function adminClient(): SupabaseClient {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });
}

export async function exchangeCode(code: string) {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env("STRAVA_CLIENT_ID").trim(),
      client_secret: env("STRAVA_CLIENT_SECRET").trim(),
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Strava token exchange failed: ${res.status} ${(await res.text().catch(() => "")).slice(0, 120)}`);
  return await res.json();
}

/** Return a valid access token for a user, refreshing if it has expired. */
export async function validAccessToken(admin: SupabaseClient, userId: string): Promise<string | null> {
  const { data: acct } = await admin.from("strava_accounts").select("*").eq("user_id", userId).maybeSingle();
  if (!acct) return null;

  const expiresMs = new Date(acct.expires_at).getTime();
  if (expiresMs - Date.now() > 60_000) return acct.access_token;

  // Refresh.
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env("STRAVA_CLIENT_ID").trim(),
      client_secret: env("STRAVA_CLIENT_SECRET").trim(),
      grant_type: "refresh_token",
      refresh_token: acct.refresh_token,
    }),
  });
  if (!res.ok) throw new Error(`Strava token refresh failed: ${res.status}`);
  const t = await res.json();
  await admin.from("strava_accounts").update({
    access_token: t.access_token,
    refresh_token: t.refresh_token,
    expires_at: new Date(t.expires_at * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId);
  return t.access_token;
}
