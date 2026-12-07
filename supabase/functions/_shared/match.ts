// Reading one activity and writing it to the workouts table (strava-sync, strava-webhook).

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { activityToRow } from "./strava.ts";

/** Fetch a Strava activity, retrying once on 429 with backoff. */
export async function fetchActivity(token: string, id: number) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(`https://www.strava.com/api/v3/activities/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw Object.assign(new Error(`Strava activity fetch failed: ${res.status}`), { status: res.status });
    return await res.json();
  }
  throw new Error("Strava rate limit (429) — backoff exhausted");
}

/**
 * Match an activity-derived row to the user's planned sessions and write it.
 * Implements the documented algorithm against the workouts table.
 */
export async function matchAndWrite(admin: SupabaseClient, userId: string, activity: any) {
  const row = activityToRow(activity);

  // Already here? Linked, or frozen: its 7 days are over (or the athlete disconnected) and only what it earned is
  // kept. A frozen one stays as it is, so an old activity never earns twice (0059_strava_ready.sql).
  const { data: known, error: knownErr } = await admin.rpc("strava_rows", { p_user: userId, p_activities: [activity.id] });
  if (knownErr) throw new Error(`strava_rows: ${knownErr.message}`);
  const existing = (known || [])[0];
  if (existing?.frozen) return { action: "kept", id: existing.id };
  if (existing) {
    await admin.from("workouts").update({ ...row, updated_at: new Date().toISOString() }).eq("id", existing.id);
    return { action: "update", id: existing.id };
  }

  // Candidate planned sessions: same day, same type, not done, not linked.
  const { data: candidates } = await admin.from("workouts")
    .select("id, duration_min")
    .eq("user_id", userId).eq("date", row.date).eq("type", row.type)
    .eq("completed", false).is("strava_activity_id", null).is("kept", null);

  if (candidates && candidates.length) {
    const target = row.duration_min ?? 0;
    candidates.sort((a, b) => Math.abs((a.duration_min ?? 0) - target) - Math.abs((b.duration_min ?? 0) - target));
    const chosen = candidates[0];
    await admin.from("workouts").update({ ...row, updated_at: new Date().toISOString() }).eq("id", chosen.id);
    return { action: "link", id: chosen.id };
  }

  // No match: insert as an unplanned completed Strava session.
  const { data: inserted } = await admin.from("workouts").insert({
    user_id: userId,
    title: activity.name ?? "Strava activity",
    intensity: "steady",
    source: "strava",
    segments: [], exercises: [], packing: [],
    updated_at: new Date().toISOString(),
    ...row,
  }).select("id").single();
  return { action: "insert", id: inserted?.id };
}
