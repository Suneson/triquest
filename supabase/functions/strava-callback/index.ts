// strava-callback — OAuth redirect target. Strava sends ?code & ?state (a
// one-time code from strava_begin()). We verify the user, exchange the
// code for tokens, store them, then bounce back to the app.
//
// Deploy WITHOUT JWT verification (Strava calls it unauthenticated):
//   supabase functions deploy strava-callback --no-verify-jwt

import { adminClient, exchangeCode, CORS } from "../_shared/util.ts";

const APP_URL = () => Deno.env.get("APP_REDIRECT_URL") || "https://suneson.github.io/triquest/";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  const back = (q: string) => Response.redirect(`${APP_URL()}?${q}`, 302);
  // a short reason, so a failed connect can be looked into
  const fail = (reason: string) => back(`strava=error&sr=${encodeURIComponent(reason.slice(0, 90))}`);

  if (error) return back(`strava=denied`);
  if (!code || !state) return fail("missing code or state");

  try {
    const admin = adminClient();
    // the code strava_begin() made when the athlete agreed to the consent screen: used once, good for 30 minutes
    if (!/^[0-9a-f-]{36}$/i.test(state)) return back(`strava=auth_failed`);
    const { data: link } = await admin.from("strava_links").delete().eq("code", state)
      .gt("created_at", new Date(Date.now() - 30 * 60_000).toISOString()).select("user_id, created_at").maybeSingle();
    if (!link) return back(`strava=auth_failed`);
    const userId = link.user_id;

    const tok = await exchangeCode(code);
    const { error: upErr } = await admin.from("strava_accounts").upsert({
      user_id: userId,
      athlete_id: tok.athlete?.id ?? null,
      access_token: tok.access_token,
      refresh_token: tok.refresh_token,
      expires_at: new Date(tok.expires_at * 1000).toISOString(),
      scope: url.searchParams.get("scope") ?? null,
      consented_at: link.created_at,
      updated_at: new Date().toISOString(),
    });
    if (upErr) return fail(`db: ${upErr.message}`);

    return back(`strava=connected`);
  } catch (e) {
    console.error("strava-callback error", e);
    return fail(String((e as Error)?.message || e));
  }
});
