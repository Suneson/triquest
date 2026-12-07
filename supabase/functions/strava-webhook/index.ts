// strava-webhook — Strava push subscription endpoint.
//   GET  → subscription validation (echo hub.challenge if verify_token matches)
//   POST → activity create/update/delete events, and the athlete's deauthorization
//
// Deploy WITHOUT JWT verification (Strava calls it unauthenticated):
//   supabase functions deploy strava-webhook --no-verify-jwt

import { adminClient, validAccessToken, env, json, CORS } from "../_shared/util.ts";
import { fetchActivity, matchAndWrite } from "../_shared/match.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);

  // --- subscription validation handshake ---
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token === env("STRAVA_WEBHOOK_VERIFY_TOKEN").trim() && challenge) {
      return json({ "hub.challenge": challenge });
    }
    return json({ error: "verification failed" }, 403);
  }

  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  let event: any;
  try { event = await req.json(); } catch { return json({ error: "bad json" }, 400); }

  // Acknowledge fast; do the work in the background (Strava expects a quick 200).
  const work = handleEvent(event).catch((e) => console.error("webhook handler error", e));
  // @ts-ignore EdgeRuntime is provided by the Supabase runtime
  if (typeof EdgeRuntime !== "undefined" && EdgeRuntime.waitUntil) EdgeRuntime.waitUntil(work);
  else await work;

  return json({ received: true });
});

async function handleEvent(event: any) {
  // the athlete took our access away on strava.com: their Strava data goes, what it earned in the game stays
  // (strava_forget, 0053_strava_forget.sql; Strava's API agreement)
  if (event?.object_type === "athlete" && String(event?.updates?.authorized) === "false") {
    const admin = adminClient();
    const { data: acct } = await admin.from("strava_accounts").select("user_id").eq("athlete_id", event.owner_id).maybeSingle();
    if (!acct) return;
    // anyone can post here, so ask Strava: a token that still works means nobody took the access away
    // (a refresh Strava refuses means it's gone; Strava being down means nothing)
    const token = await validAccessToken(admin, acct.user_id).catch((e) => { if (/: 40[01]/.test(String(e?.message))) return null; throw e; });
    const me = token && await fetch("https://www.strava.com/api/v3/athlete", { headers: { Authorization: `Bearer ${token}` } });
    if (me && me.status !== 401) { console.error("deauthorization not confirmed", me.status); return; }
    await admin.rpc("strava_forget", { p_user: acct.user_id });
    return;
  }
  if (event?.object_type !== "activity") return;
  const admin = adminClient();
  const athleteId = event.owner_id;

  const { data: acct } = await admin.from("strava_accounts").select("user_id").eq("athlete_id", athleteId).maybeSingle();
  if (!acct) return; // unknown athlete
  const userId = acct.user_id;

  if (event.aspect_type === "delete") {
    // is it really gone? (anyone can post here)
    const tok = await validAccessToken(admin, userId);
    const gone = tok ? await fetchActivity(tok, event.object_id).then(() => false, (e) => e?.status === 404) : true;
    if (!gone) return;
    const { data: rows } = await admin.rpc("strava_rows", { p_user: userId, p_activities: [event.object_id] });
    const linked = (rows || [])[0];
    if (!linked) return;
    if (linked.source === "strava") {
      await admin.from("workouts").delete().eq("id", linked.id); // unplanned import → remove
    } else {
      await admin.from("workouts").update({ // planned session → just unlink, keep the plan
        strava_activity_id: null, strava_at: null, kept: null, actual: null, completed: false, completed_at: null,
        updated_at: new Date().toISOString(),
      }).eq("id", linked.id);
    }
    return;
  }

  // create | update → fetch detail, then match/write.
  const token = await validAccessToken(admin, userId);
  if (!token) return;
  const activity = await fetchActivity(token, event.object_id);
  await matchAndWrite(admin, userId, activity);
  // a new or changed activity may win a feat (0018_feats.sql)
  const { error } = await admin.rpc("award_feats", { p_user: userId });
  if (error) console.error("award_feats", userId, error.message);
}
