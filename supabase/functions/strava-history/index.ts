// strava-history: your own older workouts, read from Strava when you look at them and passed straight to your phone.
// Nothing is stored: Strava data may be kept for 7 days (0059_strava_ready.sql, docs/STRAVA-AUDIT.md).
//   POST { from, to } (dates, at most 32 days) -> { workouts: { <workout id>: { name, actual } } }
// Deploy WITH JWT verification.

import { adminClient, validAccessToken, json, CORS } from "../_shared/util.ts";
import { actualsFromActivity } from "../_shared/strava.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  const admin = adminClient();
  const { data: u } = await admin.auth.getUser(req.headers.get("Authorization")?.replace("Bearer ", "") ?? "");
  if (!u?.user) return json({ error: "invalid token" }, 401);

  const body = await req.json().catch(() => ({}));
  const from = Date.parse(`${body.from}T00:00:00Z`), to = Date.parse(`${body.to}T00:00:00Z`);
  if (!(to >= from) || to - from > 32 * 86400_000) return json({ error: "bad dates" }, 400);

  const token = await validAccessToken(admin, u.user.id).catch(() => null);
  if (!token) return json({ error: "strava not connected" }, 400);
  // a day either side: the dates are the athlete's own clock
  const q = new URLSearchParams({ per_page: "100", after: String(from / 1000 - 86400), before: String(to / 1000 + 2 * 86400) });
  const res = await fetch(`https://www.strava.com/api/v3/athlete/activities?${q}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return json({ error: `strava: ${res.status}` }, res.status === 429 ? 429 : 502);
  const list: any[] = await res.json();
  const { data: rows, error } = await admin.rpc("strava_rows", { p_user: u.user.id, p_activities: list.map((a) => a.id) });
  if (error) return json({ error: "rows" }, 500);
  const workouts: Record<string, unknown> = {};
  for (const r of rows || []) {
    const a = list.find((x) => Number(x.id) === Number(r.activity));
    if (a && r.frozen) workouts[r.id] = { name: a.name ?? null, actual: actualsFromActivity(a) };
  }
  return json({ workouts }, 200, { "Cache-Control": "no-store" });
});
