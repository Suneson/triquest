// strava-disconnect: the app's Disconnect. Strava takes our access away (which frees the athlete's place too), then
// strava_forget deletes their Strava data and tokens and keeps what it earned in the game.
// Deploy WITH JWT verification.

import { adminClient, validAccessToken, json, CORS } from "../_shared/util.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  const admin = adminClient();
  const { data: u } = await admin.auth.getUser(req.headers.get("Authorization")?.replace("Bearer ", "") ?? "");
  if (!u?.user) return json({ error: "invalid token" }, 401);
  // Strava being down, or access already taken away there, never stops the deletion here
  const token = await validAccessToken(admin, u.user.id).catch(() => null);
  if (token) {
    await fetch("https://www.strava.com/oauth/deauthorize", { method: "POST", headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { if (!r.ok) console.error("deauthorize", r.status); }).catch((e) => console.error("deauthorize", e));
  }
  const { data, error } = await admin.rpc("strava_forget", { p_user: u.user.id });
  if (error) { console.error("strava_forget", error.message); return json({ error: "delete failed" }, 500); }
  return json({ deleted: data });
});
