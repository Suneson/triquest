// supabase-store.js — the signed-in store. Implements the same interface as
// LocalStore, using a LocalStore as a write-through offline cache and Supabase
// Postgres as the synced source of truth. Reconciliation is last-write-wins by
// updated_at; remote changes stream in via realtime.

import { LocalStore, migrate } from './local-store.js';
import { upgradeExercises } from '../../core/sets.js';
import { deriveGymExercises } from '../../core/gym-split.js';
import { mergeByUpdatedAt, applyRemoteChange } from '../../core/sync.js';

// app-only display flags that live in the `extra` jsonb column
const EXTRA_KEYS = ['isRace', 'optional', 'phaseId', 'weekNum', 'seeded', 'hr_zone', 'ai', 'packed', 'power',
  'gymStartedAt', 'gymLoggedAt', 'gymDurationSec', 'notesParsed', 'gymCheckin'];

export function workoutToRow(w, userId) {
  const extra = {};
  for (const k of EXTRA_KEYS) if (w[k] !== undefined) extra[k] = w[k];
  const km = w.metrics?.distanceKm;
  return {
    id: w.id,
    user_id: userId,
    date: w.date,
    type: w.type,
    title: w.title ?? null,
    intensity: w.intensity ?? null,
    duration_min: Number.isFinite(+w.durationMin) ? Math.round(+w.durationMin) : null,
    distance_km: km === '' || km == null ? null : Number(km),
    completed: !!w.completed,
    completed_at: w.completedAt ?? null,
    phase: w.phase ?? null,
    deload: !!w.deload,
    segments: w.segments ?? [],
    exercises: w.exercises ?? [],
    packing: w.packing ?? [],
    notes: w.notes ?? '',
    actual: w.actual ?? null,
    strava_activity_id: w.strava_activity_id ?? null,
    source: w.source ?? 'custom',
    extra,
    updated_at: w.updated_at ?? new Date().toISOString(),
  };
}

export function rowToWorkout(r) {
  return deriveGymExercises({
    id: r.id,
    date: r.date,
    type: r.type,
    title: r.title ?? '',
    intensity: r.intensity ?? 'easy',
    durationMin: r.duration_min ?? 0,
    metrics: { distanceKm: r.distance_km == null ? '' : Number(r.distance_km) },
    completed: !!r.completed,
    completedAt: r.completed_at ?? null,
    phase: r.phase ?? '',
    deload: !!r.deload,
    segments: r.segments ?? [],
    exercises: upgradeExercises(r.exercises ?? []), // old rows from another device open in the new shape
    packing: r.packing ?? [],
    notes: r.notes ?? '',
    actual: r.actual ?? null,
    strava_activity_id: r.strava_activity_id ?? null,
    source: r.source ?? 'custom',
    ...(r.health_id ? { healthId: r.health_id } : {}), // recorded by the phone's health app (0085); server only
    boost: r.boost ?? null, // GEAR stamp, written by the server only (0014); never sent back
    // planned rest day when it first earned (0018); server only, never sent back
    ...(typeof r.on_rest_day === 'boolean' ? { onRestDay: r.on_rest_day } : {}),
    updated_at: r.updated_at,
    ...(r.extra || {}),
    ...(r.kept ? { kept: r.kept } : {}), // its Strava details are gone, what it earned stays (0059); server only
    ...(r.dup_of ? { dupOf: r.dup_of } : {}), // another recording of this workout counts instead (0058); server only
  });
}

const OWNER_KEY = 'moske-store-owner';
/** The server's "not yours" (row-level security): 42501, or a 403. */
export const refused = (e) => e?.code === '42501' || e?.status === 403 || /row-level security/i.test(e?.message || '');

export class SupabaseStore {
  constructor(client, userId, { onRemoteChange, onWriteError } = {}) {
    this.client = client;
    this.userId = userId;
    this.kind = 'supabase';
    this.cache = new LocalStore();
    this.persistent = this.cache.persistent;
    this.onRemoteChange = onRemoteChange;
    this.onWriteError = onWriteError;
    this.online = true;
    this.uploadedLocal = 0;
    this._channel = null;
  }

  async hydrate() {
    this.cache.hydrate();          // instant, offline-safe
    // one phone, two accounts: the cache is the last account's. Never let it upload as this one (9 Dec 2026: a
    // phone kept pushing another account's Strava rows, the server refused them and the sync stopped).
    const owner = this._owner();
    if (owner && owner !== this.userId) this.cache.replaceAll(migrate({ version: this.cache.snapshot()?.version, settings: {}, workouts: [], unlockedBadges: [] }));
    this._owner(this.userId);
    await this.pull();             // network — tolerant of failure
    this._subscribeRealtime();
    return this.cache.snapshot();
  }

  snapshot() { return this.cache.snapshot(); }
  list() { return this.cache.list(); }
  get(id) { return this.cache.get(id); }

  async pull() {
    try {
      const { data: rows, error } = await this.client
        .from('workouts').select('*').eq('user_id', this.userId);
      if (error) throw error;
      const remote = (rows || []).map(rowToWorkout);
      const local = this.cache.list();
      const { merged, toUpsertRemote } = mergeByUpdatedAt(local, remote);

      const snap = this.cache.snapshot();
      snap.workouts = merged;
      this.cache.replaceAll(snap);

      this.uploadedLocal = toUpsertRemote.length;
      if (toUpsertRemote.length) await this._pushRows(toUpsertRemote);

      await this._syncProfile();
      this.online = true;
    } catch (e) {
      console.warn('Supabase pull failed (offline?) — using local cache:', e?.message || e);
      this.online = false;
    }
  }

  async _syncProfile() {
    const { data } = await this.client.from('profiles')
      .select('settings').eq('id', this.userId).maybeSingle();
    if (data?.settings && Object.keys(data.settings).length) {
      const snap = this.cache.snapshot();
      snap.settings = { ...snap.settings, ...data.settings };
      this.cache.replaceAll(snap);
    } else {
      await this._pushProfile();
    }
  }

  upsert(workout) {
    const w = this.cache.upsert(workout); // stamps updated_at + caches
    this._queue(() => this.client.from('workouts').upsert(workoutToRow(w, this.userId)));
    return w;
  }

  delete(id) {
    this.cache.delete(id);
    this._queue(() => this._deleteRows([id]), { critical: true });
  }

  deleteMany(ids) {
    this.cache.deleteMany(ids);
    this._queue(() => this._deleteRows(ids), { critical: true });
  }

  /** Chunked so a plan-sized wipe stays inside the request URL length limit. */
  async _deleteRows(ids) {
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await this.client
        .from('workouts').delete().in('id', ids.slice(i, i + 100)).eq('user_id', this.userId);
      if (error) throw error;
    }
  }

  setMeta(patch = {}) {
    this.cache.setMeta(patch);
    if (patch.settings) this._queue(() => this._pushProfile());
  }

  replaceAll(snapshot) {
    this.cache.replaceAll(snapshot);
    this._queue(() => this._replaceRemoteRows(snapshot.workouts), { critical: true });
    this._queue(() => this._pushProfile());
  }

  flush() { this.cache.flush(); }

  /** Import / reseed semantics: the snapshot becomes the whole truth. Rows it
   *  drops must be deleted remotely too — pull() keeps any remote-only row, so
   *  without this an import silently resurrects everything it replaced. */
  async _replaceRemoteRows(workouts) {
    const keep = new Set(workouts.map((w) => w.id));
    const { data, error } = await this.client
      .from('workouts').select('id').eq('user_id', this.userId);
    if (error) throw error;

    const stale = (data || []).map((r) => r.id).filter((id) => !keep.has(id));
    for (let i = 0; i < stale.length; i += 100) {
      const { error: delErr } = await this.client
        .from('workouts').delete().in('id', stale.slice(i, i + 100)).eq('user_id', this.userId);
      if (delErr) throw delErr;
    }
    if (workouts.length) await this._pushRows(workouts);
  }

  _owner(set) {
    try {
      if (set === undefined) return this.cache._store?.getItem(OWNER_KEY) || null;
      this.cache._store?.setItem(OWNER_KEY, set);
    } catch { /* private mode */ }
    return null;
  }

  async _pushRows(workouts) {
    const rows = workouts.map((w) => workoutToRow(w, this.userId));
    const theirs = [];
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      const { error } = await this.client.from('workouts').upsert(chunk);
      if (!error) continue;
      if (!refused(error)) throw error;
      // some row here is another account's (its id is taken on the server): send them one by one, drop those
      for (const row of chunk) {
        const { error: e1 } = await this.client.from('workouts').upsert(row);
        if (e1 && refused(e1)) theirs.push(row.id); else if (e1) throw e1;
      }
    }
    if (theirs.length) {
      console.warn(`Supabase: ${theirs.length} cached workouts belong to another account; dropped from this phone`);
      this.cache.deleteMany(theirs);
    }
  }

  async _pushProfile() {
    const snap = this.cache.snapshot();
    await this.client.from('profiles').upsert({
      id: this.userId, settings: snap.settings, updated_at: new Date().toISOString(),
    });
  }

  // Fire-and-forget writes. If offline they fail quietly; the local cache keeps
  // the change and a later pull reconciles it (local updated_at wins via LWW).
  // Deletions are the exception — pull() restores any row still on the server,
  // so a failed delete silently undoes itself and the athlete must be told.
  _queue(fn, { critical = false } = {}) {
    Promise.resolve().then(fn).catch((e) => {
      console.warn('Supabase write deferred (offline?):', e?.message || e);
      if (critical && this.onWriteError) this.onWriteError(e);
    });
  }

  _subscribeRealtime() {
    try {
      this._channel = this.client
        .channel(`workouts-${this.userId}`)
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'workouts', filter: `user_id=eq.${this.userId}` },
          (payload) => {
            const snap = this.cache.snapshot();
            if (payload.eventType === 'DELETE') {
              snap.workouts = snap.workouts.filter((w) => w.id !== payload.old.id);
            } else {
              snap.workouts = applyRemoteChange(snap.workouts, rowToWorkout(payload.new));
            }
            this.cache.replaceAll(snap);
            if (this.onRemoteChange) this.onRemoteChange();
          })
        .subscribe();
    } catch (e) {
      console.warn('Realtime subscribe failed:', e?.message || e);
    }
  }

  async dispose() {
    if (this._channel) { try { await this.client.removeChannel(this._channel); } catch { /* ignore */ } }
  }
}
