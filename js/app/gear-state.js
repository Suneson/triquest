// gear-state.js — your GEAR inventory, spends, gels and wallet, as last read
// from the server. The server is the authority (0014_gear.sql): this module
// only reads, asks the server to buy or use, and keeps a copy on the device so
// the workshop can be browsed offline and the boosts show at once on reload.
// Buying always needs a connection.

import { visiting } from './visit-state.js';
import { baseShopItem, whyNotBase } from '../core/base-shop.js';
import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo } from './demo.js';
import { walletFold, fuelHeld } from '../core/wallet.js';
import { gearById, GEAR_RULES, GEAR_SINCE, KITS, FUELS, fuelById, currencyOf, tierId } from '../core/gear.js';
import { withFitted, jobPhase, placeJob, fitMinutes, cancelRefund, reflow, WORKSHOP_RULES } from '../core/workshop.js';
import { propById } from '../core/scenes.js';
import { canUseFuel, starRow } from '../core/boosts.js';
import { collectionAwards, sportLevel } from '../core/collections.js';
import { seasonKitsWon } from '../core/seasons.js';
import { builderById, hasBuilder } from '../core/builders.js';
import { stallItemById, stallFor, stallDay } from '../core/stall.js';
import { kitById, demoShelf, kitDay } from '../core/kit-shop.js';
import { weekOf, missionsToClaim, MISSION_RULES } from '../core/missions.js';
import { addDays, todayISO } from '../core/dates.js';
import { whyNot, levelOf, HALL, startRow as jobRow, abilityWhyNot, useAbility as useAbilityOn } from '../core/jobs.js';
import { ISLAND_RULES, isIslandPiece, isStandSpot, islandRow, pieceState, standOf, startRow } from '../core/island.js';
import { MARKET_RULES, marketIn, marketStock, marketCollect, isMarketSlot, marketNext, marketUpgrade } from '../core/markets.js';
import { EXPANSION_RULES, expandedSize, nextExpansion } from '../core/expansions.js';
import { t } from '../core/i18n.js';
import { getSettings } from './store.js';

const KEY = 'moske-gear';
// jobs, bays and offset come from workshop() (0022): offset is the server's clock
// minus this device's, so countdowns follow the server however the phone is set
// blueprints (rare props built) and prestige (stars) come from 0023 (docs/LOOP.md §4)
// missions (weekly missions paid) come from 0025 (§5)
// markets (the four round the lobby, bought) and marketCollects come from 0028 (docs/MARKETS.md)
const EMPTY = { uid: null, inventory: [], spends: [], boosts: [], quests: [], wallet: null, jobs: [], bays: 1, offset: 0, at: 0, blueprints: [], prestige: [], missions: [], markets: [], marketCollects: [], marketUpgrades: [], expansions: [], island: [], builds: [] };
const listeners = new Set();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && Array.isArray(s.inventory) ? { ...EMPTY, ...s } : { ...EMPTY };
  } catch { return { ...EMPTY }; }
}
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } }

let state = load();

// demo mode: a part-kitted athlete with a gel running, so the shop, the
// inventory and the boosted numbers can be reviewed without an account
function demoState() {
  const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
  const inventory = ['bike-wheels-t1', 'bike-wheels-t2', 'bike-frame-t1', 'bike-aerobars-t1', 'bike-power-t1', 'run-shoes-t1', 'gym-belt-t1', 'kit-moske-navy', 'kit-moske-sand']
    .map((item_id, i) => ({ item_id, acquired_at: ago(24 * 30 - i) }));
  // ?demo=1&gel=0 starts with no fuel running (to review taking one)
  let gelOn = true;
  try { gelOn = new URLSearchParams(location.search).get('gel') !== '0'; } catch { /* no location */ }
  // a gel taken and waiting for the next workout (or, with gel=0, one an old ride used up)
  const boosts = [gelOn
    ? { id: 1, kind: 'gel', started_at: ago(1.25), expires_at: 'infinity', multiplier: 1.3, until_next: true, workout_id: null }
    : { id: 1, kind: 'gel', started_at: ago(72), expires_at: ago(70), multiplier: 1.3, until_next: true, workout_id: 'demo-old' }];
  const spends = ['gel', 'gel', 'gel-caffeine', 'energy-bar', 'rice-cake', 'pasta'].map((item_id) => ({ item_id, coins: 0, currency: 'carbs', created_at: ago(80) }));
  // the workshop: the bike lights fitted last week, the run's water station done
  // an hour ago, top wheels mid-fit, and a bike rack waiting behind them
  const min = (m) => new Date(Date.now() + m * 60e3).toISOString();
  const jobs = [
    { id: 1, item_id: 'bike-lights', cost: 600, bay: 1, started_at: ago(170), finishes_at: ago(167), state: 'done' },
    { id: 2, item_id: 'run-water', cost: 180, bay: 1, started_at: ago(1.5), finishes_at: ago(1), state: 'queued' },
    { id: 3, item_id: 'bike-wheels-t3', cost: 850, bay: 1, started_at: min(-50), finishes_at: min(190), state: 'queued' },
    { id: 4, item_id: 'bike-rack', cost: 180, bay: 1, started_at: min(190), finishes_at: min(220), state: 'queued' },
  ];
  // twenty missions done since the start: twenty fragments towards a rare prop (24)
  const quests = Array.from({ length: 20 }, (_, i) => ({ day: GEAR_SINCE, quest_id: `demo-${i}` }));
  // weekly missions paid in the weeks before this one (demo only: real ones start on MISSION_RULES.since)
  const wk = weekOf(todayISO());
  const missions = [3, 3, 2, 2, 1].map((n, i) => ({ week: addDays(wk, -7 * n), mission_id: ['w-sessions-3', 'w-rest-2', 'w-hours-4', 'w-recovery', 'w-km-40'][i], claimed_at: ago(24 * 7 * n - 30 - i) }));
  // the markets: the near one on the right bought yesterday and making coins since this morning
  const markets = [{ slot: 3, level: 1, cost: MARKET_RULES.cost, bought_at: ago(26), collected_at: ago(7.2) }];
  // the island's market plot rebuilt, with three markets on it (shop-view.js)
  const island = [{ piece: 'market', cost: 0, started_at: ago(60), finishes_at: ago(48) }];
  const shops = [{ spot: 1, level: 3 }, { spot: 2, level: 6 }, { spot: 5, level: 1 }];
  const shopSlots = [
    { spot: 1, slot: 1, item: 'run-socks', units: 14, since: ago(0.3) }, { spot: 1, slot: 2, item: 'run-cap', units: 20, since: ago(0.1) }, { spot: 1, slot: 3, item: 'run-gels', units: 6, since: ago(0.5) },
    { spot: 2, slot: 1, item: 'bike-helmet', units: 35, since: ago(0.2) }, { spot: 2, slot: 2, item: 'swim-fins', units: 12, since: ago(1) }, { spot: 2, slot: 4, item: 'gym-kettlebell', units: 3, since: ago(2) },
    { spot: 5, slot: 1, item: 'swim-cap', units: 8, since: ago(0.4) },
  ];
  const shopStock = [['run-socks', 120], ['run-cap', 40], ['bike-bottle', 300], ['gym-rope', 64], ['swim-goggles', 1000], ['bike-helmet', 22]].map(([item, units]) => ({ item, units }));
  const shopChests = [{ opened_at: new Date().toISOString() }, { opened_at: new Date().toISOString() }];
  return { uid: 'demo', inventory, spends, boosts, quests, wallet: { coins: 6340, carbs: 2480, cap: GEAR_RULES.storageCap }, jobs, bays: 1, offset: 0, at: Date.now(), blueprints: [], prestige: [], missions, markets, marketCollects: [], marketUpgrades: [], expansions: [], island, builds: [],
    shops, shopSlots, shopStock, shopMoves: [], shopChests };
}

/** Can this device talk to the workshop at all (signed in, or demo)? */
export const gearEnabled = () => isDemo() || (SYNC_ENABLED && !!currentUser());

let demo = null;
function rawState() {
  if (isDemo()) return (demo ||= demoState());
  const uid = currentUser()?.id || null;
  return uid && state.uid === uid ? state : { ...EMPTY, uid };
}

/** Now, by the server's clock (as last seen). */
export const serverNow = () => Date.now() + (Number(rawState().offset) || 0);

/**
 * The current copy: { inventory, spends, boosts, wallet, jobs, bays, at }. Only
 * yours. A job that has finished counts in `inventory` from its finish time,
 * even before the server has been asked again.
 */
export function gearState() {
  const s = rawState();
  return { ...s, inventory: [...withFitted(s.inventory, s.jobs, serverNow()), ...loopRows(s)] };
}

// rare props you built, prestige stars and season kits you won, as inventory
// rows: the scene draws the props, the quadrant counts them, gearBoost() adds
// the stars and the clothes rail shows the kits
const loopRows = (s) => [
  ...(s.blueprints || []).map((b) => ({ item_id: b.item_id, acquired_at: b.built_at })),
  ...(s.prestige || []).map((p) => starRow(p.sport, p.star, p.created_at)),
  ...seasonKitsWon(s.missions).map((k) => ({ item_id: k.item_id, acquired_at: k.acquired_at })),
];

/** A sport's level from its boosted XP, after any prestige resets: { level, …, stars, artLevel }. */
export const sportLevelOf = (sport, xp) => sportLevel(xp, rawState().prestige, sport);

export function onGear(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** Demo mode only: a chest opened on the device pays into the demo wallet (chests-state.js). */
export function demoCredit(coins, carbs) {
  if (!isDemo()) return;
  const d = rawState();
  const cap = GEAR_RULES.storageCap;
  d.wallet = { ...d.wallet, coins: Math.min(cap, (Number(d.wallet?.coins) || 0) + coins), carbs: Math.min(cap, (Number(d.wallet?.carbs) || 0) + carbs) };
  listeners.forEach((fn) => { try { fn(d); } catch (e) { console.error(e); } });
}
const emit = () => {
  listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
  watchWorkshop();
};

// ---- the workshop: finishing, and saying so ------------------------------------------

const SEEN_KEY = 'moske-ws-seen';    // finished jobs you've looked at (the shop button's dot)
const SAID_KEY = 'moske-ws-said';    // finished jobs already announced
const finishListeners = new Set();
/** Called with [job…] when jobs finish while you watch (or since you last looked). */
export const onWorkshopFinish = (fn) => { finishListeners.add(fn); return () => finishListeners.delete(fn); };
const readIds = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k)) || []); } catch { return new Set(); } };
const writeIds = (k, ids) => { try { localStorage.setItem(k, JSON.stringify([...ids].slice(-200))); } catch { /* private mode */ } };
export const jobKey = (j) => `${rawState().uid || 'x'}:${j.id}`;
/** The parcels you've opened at the garage door (delivery-view.js). */
const PARCEL_KEY = 'moske-parcels-opened';
export const openedParcels = () => readIds(PARCEL_KEY);
export function markParcelOpened(j) { const s = readIds(PARCEL_KEY); s.add(jobKey(j)); writeIds(PARCEL_KEY, s); }

/** Finished jobs you haven't seen in the shop yet (the dot on the shop button). */
export function unseenFinished() {
  const seen = readIds(SEEN_KEY);
  const now = serverNow();
  return (rawState().jobs || []).filter((j) => jobPhase(j, now) === 'done' && Date.now() - Date.parse(j.finishes_at) < 7 * 864e5 && !seen.has(jobKey(j)));
}
export function markWorkshopSeen() {
  const seen = readIds(SEEN_KEY);
  const now = serverNow();
  (rawState().jobs || []).filter((j) => jobPhase(j, now) === 'done').forEach((j) => seen.add(jobKey(j)));
  writeIds(SEEN_KEY, seen);
}

let watchTimer = null;
let firstLook = true;
/** Announce what has finished, then wake for the next finish. */
function watchWorkshop() {
  clearTimeout(watchTimer);
  const s = rawState();
  const now = serverNow();
  const said = readIds(SAID_KEY);
  const done = (s.jobs || []).filter((j) => jobPhase(j, now) === 'done' && j.state !== 'cancelled' && !said.has(jobKey(j)));
  if (done.length) {
    done.forEach((j) => said.add(jobKey(j)));
    writeIds(SAID_KEY, said);
    // the first look on a device only records (no stamp for last month's jobs)
    const recent = done.filter((j) => !firstLook || Date.now() - Date.parse(j.finishes_at) < 6 * 3600e3);
    if (recent.length) finishListeners.forEach((fn) => { try { fn(recent); } catch (e) { console.error(e); } });
  }
  firstLook = false;
  const next = (s.jobs || []).filter((j) => jobPhase(j, now) !== 'done' && j.state !== 'cancelled')
    .reduce((m, j) => Math.min(m, Date.parse(j.finishes_at)), Infinity);
  if (Number.isFinite(next)) {
    const wait = Math.min(2 ** 31 - 1, Math.max(500, next - now + 800));
    watchTimer = setTimeout(() => { if (isDemo()) { listeners.forEach((fn) => fn(state)); watchWorkshop(); } else refreshGear(); }, wait);
  }
}

/** Read everything again from the server. Resolves to the state (or the cached copy offline). */
let reads = 0;   // each read's number: one that started earlier never overwrites a later one
export async function refreshGear() {
  if (isDemo()) { watchWorkshop(); return gearState(); }
  if (!gearEnabled()) return gearState();
  const uid = currentUser().id;
  const mine = ++reads;
  try {
    const c = await client();
    // the workshop first: it settles finished jobs into user_gear before the rest is read
    const t0 = Date.now();
    const ws = await c.rpc('workshop');
    const t1 = Date.now();
    const [inv, sp, bo, qc, wa, bp, pr, mc, mk, mx, mu, ex, il, sh, ss, st, sm, rc, bj, ab] = await Promise.all([
      c.from('user_gear').select('item_id, acquired_at'),
      c.from('coin_spends').select('id, item_id, coins, currency, created_at'),
      c.from('user_boosts').select('id, kind, started_at, expires_at, multiplier, until_next, workout_id'),
      c.from('quest_completions').select('day, quest_id'),
      c.rpc('wallet'),
      c.from('user_blueprints').select('item_id, fragments, built_at'),
      c.from('user_prestige').select('sport, star, xp_at, created_at'),
      c.from('mission_claims').select('week, mission_id, claimed_at'),
      c.from('user_markets').select('slot, level, cost, bought_at, collected_at'),
      c.from('market_collects').select('id, slot, coins, collected_at'),
      c.from('market_upgrades').select('id, slot, level, cost, upgraded_at'),
      c.from('user_expansions').select('*'),
      c.from('user_island').select('piece, cost, started_at, finishes_at, spot'),
      c.from('user_shops').select('spot, level, built_at'),
      c.from('user_shop_slots').select('spot, slot, item, units, since'),
      c.from('user_shop_stock').select('item, units'),
      c.from('shop_moves').select('id, kind, spot, coins, day, at'),
      c.from('reward_chests').select('opened_at').not('opened_at', 'is', null),
      c.from('builder_jobs').select('id, builder, target, to_level, cost, carbs, started_at, finishes_at'),
      c.from('builder_ability_uses').select('builder, used_at').order('used_at', { ascending: false }).limit(40),
    ]);
    const err = inv.error || sp.error || bo.error || qc.error || wa.error;
    if (err) throw err;
    // before 0022 is live there's no workshop: everything bought is owned at once, as before
    const w = ws.error ? null : ws.data;
    const offset = w?.now ? Date.parse(w.now) - (t0 + t1) / 2 : 0;
    if (mine !== reads) return gearState();
    state = { uid, inventory: inv.data || [], spends: sp.data || [], boosts: bo.data || [], quests: qc.data || [], wallet: wa.data || null,
      jobs: w?.jobs || [], bays: w?.bays || WORKSHOP_RULES.bays, offset: Number.isFinite(offset) ? offset : 0, at: Date.now(),
      // before 0023 is live these tables aren't there: nothing built, no stars
      blueprints: bp.error ? [] : bp.data || [], prestige: pr.error ? [] : pr.data || [],
      // before 0025 is live there are no weekly missions
      missions: mc.error ? [] : mc.data || [],
      // before 0028 is live there are no markets to buy
      markets: mk.error ? [] : mk.data || [], marketsLive: !mk.error, marketCollects: mx.error ? [] : mx.data || [], marketUpgrades: mu.error ? [] : mu.data || [],
      // before 0029 is live no room can be expanded
      expansions: ex.error ? [] : ex.data || [], expansionsLive: !ex.error,
      // before 0033 is live nothing on the island can be rebuilt
      island: il.error ? [] : il.data || [], islandLive: !il.error, townLive: !il.error,
      // before 0035 is live there are no markets on the market plot
      shops: sh.error ? [] : sh.data || [], shopsLive: !sh.error, shopSlots: ss.error ? [] : ss.data || [],
      shopStock: st.error ? [] : st.data || [], shopMoves: sm.error ? [] : sm.data || [], shopChests: rc.error ? [] : rc.data || [],
      // before 0039 is live nothing can be upgraded by a builder
      builds: bj.error ? [] : bj.data || [], buildsLive: !bj.error,
      // before 0041 is live the builders have no abilities
      abilityUses: ab.error ? [] : ab.data || [], abilitiesLive: !ab.error };
    save(state);
    emit();
  } catch (e) {
    console.warn('gear refresh failed', e);
  }
  return gearState();
}

/** Turn a server error ('gear:insufficient') into words. */
export function gearError(e) {
  const code = String(e?.message || e || '').match(/gear:([a-z_]+)/)?.[1];
  if (code) return t(`gear.err.${code}`);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return t('gear.err.offline');
  return t('gear.err.generic');
}

// demo mode plays the server's rules on the local copy, so the shop moment
// can be reviewed without an account (nothing is stored or sent)
function demoCall(fn, args) {
  const s = rawState();
  if (fn === 'build_blueprint') {
    s.blueprints.push({ item_id: args.p_item, fragments: 24, built_at: new Date().toISOString() });
    listeners.forEach((f) => f(s));
    return s;
  }
  if (fn === 'prestige') {
    const star = s.prestige.filter((p) => p.sport === args.p_sport).length + 1;
    s.prestige.push({ sport: args.p_sport, star, xp_at: args.xp, created_at: new Date().toISOString() });
    listeners.forEach((f) => f(s));
    return s;
  }
  if (fn === 'workshop_cancel' || fn === 'workshop_skip') return demoJob(fn, args, s);
  if (fn === 'claim_mission') {
    if (!s.missions.some((m) => m.week === args.p_week && m.mission_id === args.p_mission)) {
      s.missions.push({ week: args.p_week, mission_id: args.p_mission, claimed_at: new Date().toISOString() });
      s.wallet = { ...s.wallet, coins: s.wallet.coins + MISSION_RULES.reward.coins, carbs: s.wallet.carbs + MISSION_RULES.reward.carbs };
    }
    listeners.forEach((f) => f(s));
    return s;
  }
  if (fn === 'buy_market') {
    const slot = Number(args.p_slot);
    if (!isMarketSlot(slot)) throw new Error('gear:unknown_market');
    if (marketIn(s.markets, slot)) throw new Error('gear:owned');
    if (s.wallet.coins < MARKET_RULES.cost) throw new Error('gear:insufficient');
    const now = new Date(serverNow()).toISOString();
    s.markets.push({ slot, level: 1, cost: MARKET_RULES.cost, bought_at: now, collected_at: now });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - MARKET_RULES.cost };
    listeners.forEach((f) => f(s));
    return { coins: 0 };
  }
  if (fn === 'collect_market') {
    const m = marketIn(s.markets, args.p_slot);
    if (!m) throw new Error('gear:not_owned');
    const now = serverNow();
    if (marketStock(m, now) < 1) throw new Error('gear:market_empty');
    const got = marketCollect(m, now, GEAR_RULES.storageCap - s.wallet.coins);
    if (got.coins < 1) throw new Error('gear:wallet_full');
    m.collected_at = got.collected_at;
    s.marketCollects.push({ id: s.marketCollects.length + 1, slot: m.slot, coins: got.coins, collected_at: new Date(now).toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins + got.coins };
    listeners.forEach((f) => f(s));
    return { coins: got.coins };
  }
  if (fn === 'upgrade_market') {
    const m = marketIn(s.markets, args.p_slot);
    if (!m) throw new Error('gear:not_owned');
    const next = marketNext(m);
    if (!next) throw new Error('gear:market_max');
    if (s.wallet.coins < next.cost) throw new Error('gear:insufficient');
    const now = serverNow();
    Object.assign(m, marketUpgrade(m, now));
    (s.marketUpgrades ||= []).push({ id: s.marketUpgrades.length + 1, slot: m.slot, level: m.level, cost: next.cost, upgraded_at: new Date(now).toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - next.cost };
    listeners.forEach((f) => f(s));
    return { coins: 0 };
  }
  if (fn === 'buy_expansion') {
    const room = args.p_room;
    if (!EXPANSION_RULES.rooms.includes(room)) throw new Error('gear:unknown_room');
    const step = nextExpansion(s.expansions, room);
    if (expandedSize(s.expansions, room) >= (args.p_size || 16)) throw new Error('gear:owned');
    if (!step || step.size !== (args.p_size || 16)) throw new Error('gear:coming_soon');
    if (s.wallet.coins < step.cost) throw new Error('gear:insufficient');
    (s.expansions ||= []).push({ room, size: step.size, cost: step.cost, bought_at: new Date(serverNow()).toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - step.cost };
    listeners.forEach((f) => f(s));
    return { coins: 0 };
  }
  if (fn === 'start_builder_job') {
    const now = serverNow();
    const why = whyNot({ jobs: s.builds || [], inventory: s.inventory, coins: s.wallet.coins, carbs: s.wallet.carbs, target: args.p_target, builder: args.p_builder, now });
    if (why) throw new Error(why);
    const row = jobRow(s.builds || [], args.p_target, args.p_builder, now, (s.builds || []).length + 1);
    (s.builds ||= []).push(row);
    s.wallet = { ...s.wallet, coins: s.wallet.coins - row.cost, carbs: s.wallet.carbs - row.carbs };
    listeners.forEach((f) => f(s));
    return { coins: 0 };
  }
  if (fn === 'use_builder_ability') {
    const now = serverNow();
    const why = abilityWhyNot({ jobs: s.builds || [], inventory: s.inventory, uses: s.abilityUses || [], who: args.p_builder, now });
    if (why) throw new Error(why);
    s.builds = useAbilityOn(s.builds || [], args.p_builder, now);
    (s.abilityUses ||= []).unshift({ builder: args.p_builder, used_at: new Date(now).toISOString() });
    listeners.forEach((f) => f(s));
    return { ok: true };
  }
  if (fn === 'start_island_build') {
    const piece = args.p_piece;
    if (!isIslandPiece(piece)) throw new Error('gear:unknown_piece');
    if (islandRow(s.island, piece)) throw new Error('gear:owned');
    const cost = ISLAND_RULES.pieces[piece];
    if (s.wallet.coins < cost) throw new Error('gear:insufficient');
    (s.island ||= []).push(startRow(piece, serverNow()));
    s.wallet = { ...s.wallet, coins: s.wallet.coins - cost };
    listeners.forEach((f) => f(s));
    return { coins: 0 };
  }
  if (fn === 'buy_island_stand') {
    if (!isStandSpot(args.p_spot)) throw new Error('gear:unknown_spot');
    if (standOf(s.island)) throw new Error('gear:owned');
    if (pieceState(s.island, 'market', serverNow()).state !== 'built') throw new Error('gear:not_built');
    if (s.wallet.coins < ISLAND_RULES.standCost) throw new Error('gear:insufficient');
    const at = new Date(serverNow()).toISOString();
    s.island.push({ piece: 'stand', cost: ISLAND_RULES.standCost, started_at: at, finishes_at: at, spot: Number(args.p_spot) });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - ISLAND_RULES.standCost };
    listeners.forEach((f) => f(s));
    return { coins: 0 };
  }
  if (fn === 'move_island_stand') {
    if (!isStandSpot(args.p_spot)) throw new Error('gear:unknown_spot');
    const st = standOf(s.island);
    if (!st) throw new Error('gear:not_owned');
    st.spot = Number(args.p_spot);
    listeners.forEach((f) => f(s));
    return { coins: 0 };
  }
  if (fn === 'buy_builder') {
    const b = builderById(args.p_item);
    if (!b || b.cost === 0) throw new Error('gear:unknown_item');
    if (hasBuilder(b, s.inventory)) throw new Error('gear:owned');
    if (s.wallet.coins < b.cost) throw new Error('gear:insufficient');
    s.inventory.push({ item_id: args.p_item, acquired_at: new Date().toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - b.cost };
    listeners.forEach((f) => f(s));
    return s;
  }
  if (fn === 'buy_outfit') {
    const k = kitById(args.p_item);
    if (!k) throw new Error('gear:unknown_item');
    if (!demoShelf(args.p_body, kitDay(serverNow())).some((i) => i.id === k.id)) throw new Error('gear:not_today');
    if (s.inventory.some((r) => r.item_id === k.id)) throw new Error('gear:owned');
    if (s.wallet.coins < k.cost) throw new Error('gear:insufficient');
    s.spends.push({ item_id: k.id, coins: k.cost, currency: 'coins', created_at: new Date().toISOString() });
    s.inventory.push({ item_id: k.id, acquired_at: new Date().toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - k.cost };
    listeners.forEach((f) => f(s));
    return s;
  }
  if (fn === 'buy_base_item') {
    const why = whyNotBase({ id: args.p_item, level: levelOf(s.builds, HALL, serverNow()), day: stallDay(serverNow()), inventory: s.inventory, coins: s.wallet.coins });
    if (why) throw new Error(why);
    const { cost } = baseShopItem(args.p_item);
    s.spends.push({ item_id: args.p_item, coins: cost, currency: 'coins', created_at: new Date().toISOString() });
    s.inventory.push({ item_id: args.p_item, acquired_at: new Date().toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - cost };
    listeners.forEach((f) => f(s));
    return s;
  }
  if (fn === 'buy_stall') {
    const it = stallItemById(args.p_item);
    if (!it) throw new Error('gear:unknown_item');
    if (stallFor(stallDay(serverNow()))?.id !== it.id) throw new Error('gear:stall_gone');
    if (s.inventory.some((r) => r.item_id === it.id)) throw new Error('gear:owned');
    if (s.wallet.coins < it.cost) throw new Error('gear:insufficient');
    s.spends.push({ item_id: it.id, coins: it.cost, currency: 'coins', created_at: new Date().toISOString() });
    s.inventory.push({ item_id: it.id, acquired_at: new Date().toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins - it.cost };
    listeners.forEach((f) => f(s));
    return s;
  }
  const owned = (id) => s.inventory.some((r) => r.item_id === id);
  const now = new Date().toISOString();
  if (fn === 'use_gel') {
    const kind = args.p_kind;
    const f = fuelById(kind);
    if (!f) throw new Error('gear:unknown_item');
    const ok = canUseFuel(kind, s.boosts, fuelHeld(s.spends, s.boosts, kind, s.jobs), Date.now());
    if (!ok.ok) throw new Error(`gear:fuel_${ok.reason}`);
    s.boosts.push(f.nextWorkout
      ? { id: s.boosts.length + 1, kind, started_at: now, expires_at: 'infinity', multiplier: 1 + f.boostBp / 10000, until_next: true, workout_id: null }
      : { id: s.boosts.length + 1, kind, started_at: now, expires_at: new Date(Date.now() + f.hours * 3600e3).toISOString(), multiplier: 1 + f.boostBp / 10000 });
  } else {
    const id = args.p_item_id;
    const item = gearById(id) || KITS.find((k) => k.id === id) || fuelById(id) || propById(id);
    if (!item) throw new Error('gear:unknown_item');
    const cur = currencyOf(item);
    if (item.kind === 'gear' && item.tier === 0) throw new Error('gear:starter');
    const inShop = (x) => s.jobs.some((j) => j.item_id === x && jobPhase(j, Date.now()) !== 'done' && j.state !== 'cancelled');
    if (owned(id) || withFitted(s.inventory, s.jobs).some((r) => r.item_id === id)) throw new Error('gear:owned');
    if (inShop(id)) throw new Error('gear:in_workshop');
    const below = item.kind === 'gear' && item.tier > 1 ? tierId(item.sport, item.slot, item.tier - 1) : null;
    if (below && !owned(below) && !inShop(below) && !withFitted(s.inventory, s.jobs).some((r) => r.item_id === below)) throw new Error('gear:tier_locked');
    if (fuelById(id) && fuelHeld(s.spends, s.boosts, id, s.jobs) >= item.maxHeld) throw new Error('gear:fuel_full');
    if (s.wallet[cur] < item.cost) throw new Error('gear:insufficient');
    s.spends.push({ item_id: id, coins: item.cost, currency: cur, created_at: now });
    const mins = fitMinutes(id);
    if (mins) {
      const at = placeJob(s.jobs, s.bays, mins, Date.now());
      s.jobs.push({ id: Math.max(0, ...s.jobs.map((j) => j.id)) + 1, item_id: id, cost: item.cost, bay: at.bay, state: 'queued',
        started_at: new Date(at.startMs).toISOString(), finishes_at: new Date(at.finishMs).toISOString() });
    } else if (item.kind === 'kit') s.inventory.push({ item_id: id, acquired_at: now });
    s.wallet = { ...s.wallet, [cur]: s.wallet[cur] - item.cost };
  }
  listeners.forEach((f) => f(s));
  watchWorkshop();
  return s;
}

function demoJob(fn, args, s) {
  const j = s.jobs.find((x) => x.id === args.p_job);
  const now = Date.now();
  if (!j || ['done', 'cancelled'].includes(jobPhase(j, now))) throw new Error('gear:job_done');
  if (fn === 'workshop_skip') {
    if (jobPhase(j, now) !== 'fitting') throw new Error('gear:not_fitting');
    if (fuelHeld(s.spends, s.boosts, args.p_kind, s.jobs) < 1) throw new Error('gear:fuel_none');
    j.finishes_at = new Date(now).toISOString();
    j.skipped_with = args.p_kind;
  } else {
    const { refund, midfit } = cancelRefund(j, s.jobs, now);
    Object.assign(j, { state: 'cancelled', midfit, refund, cancelled_at: new Date(now).toISOString() });
    s.wallet = { ...s.wallet, coins: s.wallet.coins + refund };
  }
  s.jobs = reflow(s.jobs, j.bay, now);
  listeners.forEach((f) => f(s));
  watchWorkshop();
  return s;
}

async function call(fn, args) {
  if (isDemo()) return demoCall(fn, args);
  if (!gearEnabled()) throw new Error('gear:not_signed_in');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('gear:offline');
  const c = await client();
  const { error } = await c.rpc(fn, args);
  if (error) throw error;
  return refreshGear();
}

/** The markets round the lobby you've bought ({ slot, level, bought_at, collected_at }). */
export const myMarkets = () => rawState().markets || [];
/** Can markets be bought here? (Demo, or a server with 0028 live.) */
export const marketsOpen = () => isDemo() || (gearEnabled() && rawState().marketsLive !== false);
/** Buy the market in a slot (docs/MARKETS.md). Throws with a `gear:` code. */
export async function buyMarket(slot) {
  if (isDemo()) return demoCall('buy_market', { p_slot: slot });
  await call('buy_market', { p_slot: slot });
  return { coins: 0 };
}
/** The builders' jobs, finished and running (jobs.js). */
export const myBuilds = () => (visiting() ? visiting().builds || [] : rawState().builds || []);   // visiting: the host's
/** Can builders take jobs here? (Demo, or a server with 0039 live.) */
export const buildsOpen = () => isDemo() || (gearEnabled() && rawState().buildsLive !== false && rawState().uid != null);
/** Start a builder's job on a building. Throws with a `gear:` code. */
export async function startBuild(target, builder) {
  if (isDemo()) return demoCall('start_builder_job', { p_target: target, p_builder: builder });
  await call('start_builder_job', { p_target: target, p_builder: builder });
  return { coins: 0 };
}
/** When each builder last used their ability: [{ builder, used_at }], newest first. */
export const myAbilityUses = () => rawState().abilityUses || [];
/** Can builders use their abilities here? (Demo, or a server with 0041 live.) */
export const abilitiesOpen = () => isDemo() || (gearEnabled() && rawState().abilitiesLive === true && rawState().uid != null);
/** A builder's ability (jobs.js ABILITIES). Throws with a `gear:` code. */
export async function useBuilderAbility(who) {
  if (isDemo()) return demoCall('use_builder_ability', { p_builder: who });
  await call('use_builder_ability', { p_builder: who });
  return { ok: true };
}
/** What's been rebuilt on the island, and its stall (island.js). */
export const myIsland = () => (visiting() ? visiting().island || [] : rawState().island || []);
/** Can the island be rebuilt here? (Demo, or a server with 0033 live.) */
export const islandOpen = () => isDemo() || (gearEnabled() && rawState().islandLive !== false);
/** A town building's state (island.js pieceState). Till the account's rows are in, everything counts as built: no ruins flash by. */
export const townPiece = (piece) => (isDemo() || (gearEnabled() && rawState().townLive) ? pieceState(myIsland(), piece, serverNow()) : { state: 'built', left: 0, frac: 1 });
export async function startIslandBuild(piece) {
  if (isDemo()) return demoCall('start_island_build', { p_piece: piece });
  await call('start_island_build', { p_piece: piece });
  return { coins: 0 };
}
export async function buyIslandStand(spot) {
  if (isDemo()) return demoCall('buy_island_stand', { p_spot: spot });
  await call('buy_island_stand', { p_spot: spot });
  return { coins: 0 };
}
export async function moveIslandStand(spot) {
  if (isDemo()) return demoCall('move_island_stand', { p_spot: spot });
  await call('move_island_stand', { p_spot: spot });
  return { coins: 0 };
}
/** The markets on the market plot (shop.js): { shops, slots, stock: { item: units }, moves, chests }. */
export function myShop() {
  const s = rawState();
  return {
    shops: s.shops || [], slots: s.shopSlots || [], moves: s.shopMoves || [], chests: s.shopChests || [],
    stock: Object.fromEntries((s.shopStock || []).map((r) => [r.item, Number(r.units) || 0])),
  };
}
/** Can markets be built on the market plot here? (A server with 0035 live.) */
export const shopsOpen = () => gearEnabled() && rawState().shopsLive !== false;
/**
 * Ask the server to do something to the markets (0035_shop.sql: build_shop, upgrade_shop,
 * buy_shop_stock, shop_stock_slot, shop_clear_slot, collect_shop, restock_shop, use_shop_crate,
 * shop_vip). Resolves to what it answers, once the state is read again (unless `refresh` is false:
 * several calls in a row, read once after); throws with a `gear:` code.
 */
export async function shopCall(fn, args = {}, { refresh = true } = {}) {
  if (isDemo()) throw new Error('gear:demo');
  if (!shopsOpen()) throw new Error('gear:not_signed_in');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('gear:offline');
  const c = await client();
  const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  if (refresh) await refreshGear();
  return data || {};
}
/** The rooms you've expanded to 16 × 16 ({ room, cost, bought_at }). */
export const myExpansions = () => rawState().expansions || [];
/** Can rooms be expanded here? (Demo, or a server with 0029 live.) */
export const expansionsOpen = () => isDemo() || (gearEnabled() && rawState().expansionsLive !== false);
/** Expand a room to 16 × 16 (docs/ROOMS3D.md). Throws with a `gear:` code. */
export async function buyExpansion(room, size = 16) {
  if (isDemo()) return demoCall('buy_expansion', { p_room: room, p_size: size });
  await call('buy_expansion', size === 16 ? { p_room: room } : { p_room: room, p_size: size });
  return { coins: 0 };
}

/** Take a market up a level (docs/MARKETS.md). Throws with a `gear:` code. */
export async function upgradeMarket(slot) {
  if (isDemo()) return demoCall('upgrade_market', { p_slot: slot });
  await call('upgrade_market', { p_slot: slot });
  return { coins: 0 };
}
/** Take what a market has made into the wallet. Resolves to { coins } taken; throws with a `gear:` code. */
export async function collectMarket(slot) {
  if (isDemo()) return demoCall('collect_market', { p_slot: slot });
  if (!gearEnabled()) throw new Error('gear:not_signed_in');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('gear:offline');
  const c = await client();
  const { data, error } = await c.rpc('collect_market', { p_slot: slot });
  if (error) throw error;
  await refreshGear();
  return { coins: Number(data?.coins) || 0 };
}

/** Buy an item (a gear tier, clothes, or fuel). Throws with a `gear:` code. */
export const buyItem = (id) => call('buy_gear', { p_item_id: id });
/** Start a fuel (gel, energy bar, pasta). Throws with a `gear:` code. */
export const useFuel = (kind) => call('use_gel', { p_kind: kind });
export const useGel = () => useFuel('gel');
/** Take a job out of the workshop (free before it starts; see cancelRefund()). */
export const cancelJob = (id) => call('workshop_cancel', { p_job: id });
/** Finish the job being fitted now with a gel of this kind. */
export const skipJob = (id, kind) => call('workshop_skip', { p_job: id, p_kind: kind });
/** Build a rare prop from blueprint fragments (docs/LOOP.md §4.2). */
export const buildBlueprint = (id) => call('build_blueprint', { p_item: id });
/** Can builders be hired here? (Demo, or signed in: 0038_builders.sql's buy_builder.) */
export const buildersOpen = () => isDemo() || gearEnabled();
/** Hire a builder (builders.js). Throws with a `gear:` code. */
export const buyBuilder = (id) => call('buy_builder', { p_item: id });
/** Buy an outfit off today's kit shop shelf, for this body (0045_kit_shop.sql). Throws with a `gear:` code. */
export const buyOutfit = (id, body) => call('buy_outfit', { p_item: id, p_body: body });
/**
 * Today's kit shop shelf for this body: { day, items: [{ id, section, cost }], live }. The server picks it
 * (kit_shop_today), the same for everyone; the demo, and a server without 0045 yet, pick it the same way
 * here (live false: buying then fails on the server).
 */
export async function kitShelf(body) {
  const local = { day: kitDay(serverNow()), items: demoShelf(body, kitDay(serverNow())), live: isDemo() };
  if (isDemo() || !gearEnabled()) return local;
  try {
    const c = await client();
    const { data, error } = await c.rpc('kit_shop_today', { p_body: body });
    if (error || !data?.items) return local;
    return { day: data.day, items: data.items, live: true };
  } catch { return local; }
}
/** Buy today's item from the stall (docs/LOOP.md §5.3). */
/** Buy something for the base: a machine your base's level unlocks, or today's decor (0060, base-shop.js). */
export const buyBaseItem = (id) => call('buy_base_item', { p_item: id });
export const buyStall = (id) => call('buy_stall', { p_item: id });

/**
 * Ask the server to pay every weekly mission that's done and not paid yet,
 * this week's and last week's (a Sunday rest day is only over on Monday).
 * Quiet: a mission the server doesn't agree is done yet is simply tried again
 * next time. Resolves to how many were paid.
 */
let claiming = null;
const tried = new Map(); // a claim the server turned down waits ten minutes before it's asked again
export function claimMissions(workouts) {
  if (!gearEnabled() || claiming) return claiming || Promise.resolve(0);
  const today = todayISO();
  const s = rawState();
  const due = [weekOf(addDays(today, -7)), weekOf(today)].flatMap((wk) => missionsToClaim(wk, workouts, today, s.missions))
    .filter((m) => Date.now() - (tried.get(`${m.week}|${m.mission_id}`) || 0) > 10 * 60e3);
  due.forEach((m) => tried.set(`${m.week}|${m.mission_id}`, Date.now()));
  if (!due.length) return Promise.resolve(0);
  claiming = (async () => {
    let paid = 0;
    for (const m of due) {
      try {
        if (isDemo()) { demoCall('claim_mission', { p_week: m.week, p_mission: m.mission_id }); paid++; continue; }
        const c = await client();
        const { data, error } = await c.rpc('claim_mission', { p_week: m.week, p_mission: m.mission_id });
        if (!error && data?.claimed) paid++;
      } catch (e) { console.warn('mission claim failed', e); }
    }
    if (paid && !isDemo()) await refreshGear();
    return paid;
  })().finally(() => { claiming = null; });
  return claiming;
}

/** Reset a discipline's level for a star (§4.3). `xp` is only for demo mode; the server reads its own. */
export const takePrestige = (sport, xp) => (isDemo() ? demoCall('prestige', { p_sport: sport, xp }) : call('prestige', { p_sport: sport }));

/**
 * Your coins and carbs: the server's wallet when there is one; otherwise
 * worked out from your sessions the same way (wallet.js), so it shows offline.
 * { coins, carbs, cap, held: { gel, 'energy-bar', pasta } }
 */
/** Carbs the gel stand has spent on this device (settings.gelStand.spent), until its restocks go to the server. */
const gelCarbsSpent = () => Number(getSettings()?.gelStand?.spent) || 0;

export function walletNow(workouts) {
  const s = gearState();
  const w = s.wallet;
  const local = w ? null : walletFold({ workouts, quests: s.quests, spends: s.spends, awards: collectionAwards(s.inventory), missions: s.missions, markets: s.markets, marketCollects: s.marketCollects, marketUpgrades: s.marketUpgrades, expansions: s.expansions, island: s.island, shopMoves: s.shopMoves, builds: s.builds });
  const held = Object.fromEntries(FUELS.map((f) => [f.id, fuelHeld(s.spends, s.boosts, f.id, s.jobs)]));
  return {
    coins: Number(w ? w.coins : local.coins) || 0,
    // less what the gel stand has spent on this device (its restocks aren't on the server yet)
    carbs: Math.max(0, (Number(w ? w.carbs : local.carbs) || 0) - gelCarbsSpent()),
    cap: GEAR_RULES.storageCap,
    held,
    gels: held.gel,
  };
}
