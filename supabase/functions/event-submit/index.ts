// event-submit: a run handed in to an event. The body is the watch's file (FIT, GPX, or either zipped), ?event=<id>.
// The file is read in memory and dropped: only the result's numbers and hashes of eight moments are kept.
// Deploy WITH JWT verification.

import { adminClient, json, env, CORS } from "../_shared/util.ts";
import { readRun, thin, places, mapHeights, result, moments, RunError } from "../_shared/run-file.js";

const MAX = 12e6;
const bad = (code: string, info?: unknown) => json({ error: code, info }, 422);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const admin = adminClient();
  const { data: u } = await admin.auth.getUser(req.headers.get("Authorization")?.replace("Bearer ", "") ?? "");
  if (!u?.user) return json({ error: "auth" }, 401);
  if (Number(req.headers.get("content-length") || 0) > MAX) return bad("big");
  const event = new URL(req.url).searchParams.get("event") ?? "";
  const own = (m: string) => /ev:([a-z]+)/.exec(m)?.[1];
  try {
    const { data: distance, error } = await admin.rpc("event_try", { p_user: u.user.id, p_event: event });
    if (error) { const c = own(error.message); if (c) return bad(c); throw error; }
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.length > MAX) return bad("big");
    const run = await readRun(bytes);
    const track = thin(run.points);
    if (track[track.length - 1].d < distance * 0.985) return bad("short", { m: Math.round(track[track.length - 1].d) });
    const spots = places(track);
    let map;
    try { map = await mapHeights(spots); } catch (e) { if (e instanceof RunError) throw e; console.error("map", String(e)); return json({ error: "map" }, 503); }
    const r = result(track, distance, spots, map);
    const salt = env("SUPABASE_SERVICE_ROLE_KEY");
    const prints = await Promise.all(moments(run.points).map(async (m: string) =>
      [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|${event}|${m}`)))].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("")));
    const { data: state, error: e2 } = await admin.rpc("event_result", { p_user: u.user.id, p_event: event, r, p_prints: prints });
    if (e2) { const c = own(e2.message); if (c) return bad(c); throw e2; }
    return json({ state, secs: r.secs, fair: r.fair, climb: r.climb, net: r.net });
  } catch (e) {
    if (e instanceof RunError) return bad((e as any).code, (e as any).info);
    console.error("event-submit", (e as Error)?.message ?? String(e));
    return json({ error: "generic" }, 500);
  }
});
