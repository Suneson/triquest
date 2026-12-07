// strava-sync — polling fallback. Called by the app (on open and "Sync now")
// with the user's Supabase JWT. Pulls recent activities and matches each.
//
// Deploy WITH JWT verification (default):
//   supabase functions deploy strava-sync

import { adminClient, validAccessToken, json, CORS } from "../_shared/util.ts";
import { fetchActivity, matchAndWrite } from "../_shared/match.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const auth = req.headers.get("Authorization")?.replace("Bearer ", "");
  if (!auth) return json({ error: "missing auth" }, 401);

  const admin = adminClient();
  const { data: userData, error: userErr } = await admin.auth.getUser(auth);
  if (userErr || !userData?.user) return json({ error: "invalid token" }, 401);
  const userId = userData.user.id;

  const token = await validAccessToken(admin, userId);
  if (!token) return json({ error: "strava not connected" }, 400);

  // The last 30 days. Those whose 7 days here are over are frozen and stay so (strava_rows).
  const days = 30;
  const after = Math.floor((Date.now() - days * 86400_000) / 1000);

  let activities: any[] = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://www.strava.com/api/v3/athlete/activities?per_page=50&after=${after}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 2000 * (attempt + 1))); continue; }
    if (!res.ok) return json({ error: `strava list failed: ${res.status}` }, 502);
    activities = await res.json();
    break;
  }

  // The list carries no best efforts or segment efforts (feats and segment
  // challenges need them), so each activity not yet stored in detail is
  // fetched once in full, up to DETAIL_BUDGET per sync; the rest get theirs
  // on the next sync. One already stored in detail is left alone.
  const DETAIL_BUDGET = 25;
  const { data: stored, error: storedErr } = await admin.rpc("strava_rows", { p_user: userId, p_activities: activities.map((a) => a.id) });
  if (storedErr) return json({ error: "rows" }, 500);
  const detailed = new Set((stored || []).filter((w: any) => w.detail || w.frozen).map((w: any) => Number(w.activity)));
  let fetched = 0;

  const results: Record<string, number> = { link: 0, insert: 0, update: 0, detail: 0 };
  for (const summary of activities) {
    try {
      if (detailed.has(Number(summary.id))) continue;
      let a = summary;
      if (fetched < DETAIL_BUDGET) {
        fetched++;
        a = await fetchActivity(token, summary.id).catch(() => summary);
        if (a !== summary) results.detail++;
      }
      const r = await matchAndWrite(admin, userId, a);
      results[r.action] = (results[r.action] || 0) + 1;
    } catch (e) {
      console.error("sync match error", summary?.id, e);
    }
  }

  // anything new may win a feat (0018_feats.sql)
  const { data: won, error: featErr } = await admin.rpc("award_feats", { p_user: userId });
  if (featErr) console.error("award_feats", userId, featErr.message);

  return json({ synced: activities.length, ...results, feats: (won || []).map((f: any) => f.feat_id) });
});
