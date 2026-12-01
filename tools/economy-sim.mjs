// economy-sim.mjs: what three kinds of athlete earn a week and how long the things to buy take (2 Dec 2026).
// It uses the game's own rules (xp-rules, wallet, rewards, missions, jobs, kit shop) on made-up but typical weeks.
//
//   node tools/economy-sim.mjs          the table
//   node tools/economy-sim.mjs --json   the numbers, for the report

import { xpForWorkout } from '../js/core/xp-rules.js';
import { GEAR_RULES, QUEST_REWARDS } from '../js/core/gear.js';
import { coinsForDay, carbsForDay } from '../js/core/wallet.js';
import { CHEST_RULES, chestOdds, chestBonus, workoutDifficulty } from '../js/core/rewards.js';
import { MISSION_RULES } from '../js/core/missions.js';
import { JOB_RULES } from '../js/core/jobs.js';
import { BUILDERS } from '../js/core/builders.js';
import { KIT_SHOP } from '../js/core/kit-shop.js';
import { STALL_ITEMS } from '../js/core/stall.js';
import { waveDay } from '../js/core/releases.js';

const S = (type, min, km, intensity = 'steady') => ({ type, durationMin: min, intensity, completed: true, source: 'strava',
  strava_activity_id: 1, metrics: { distanceKm: km }, actual: { durationMin: min, distanceKm: km, movingSec: min * 60 } });

// a week each: [day, session] pairs (two on one day share the daily cap)
export const PROFILES = {
  casual: { label: 'Casual (3 a week, ~40 min)', quests: 3, missions: 2, week: [
    [1, S('run', 35, 5.5)], [3, S('bike', 45, 18)], [6, S('run', 40, 6.5)]] },
  regular: { label: 'Regular (5 a week, ~55 min)', quests: 6, missions: 3, week: [
    [1, S('run', 45, 8)], [2, S('swim', 40, 2)], [3, S('bike', 60, 25, 'moderate')], [5, S('run', 50, 9, 'threshold')], [6, S('bike', 90, 40)]] },
  serious: { label: 'Serious (9 a week, ~70 min)', quests: 10, missions: 3, week: [
    [1, S('swim', 50, 3)], [1, S('run', 45, 9)], [2, S('bike', 75, 32, 'threshold')], [3, S('run', 60, 12, 'quality')],
    [3, S('swim', 45, 2.6)], [4, S('bike', 60, 26)], [5, S('run', 40, 8)], [6, S('bike', 180, 85)], [0, S('run', 100, 19)]] },
};

const avg = (o) => Object.values(o).reduce((a, b) => a + b, 0);
// the expected chest bonus of one session (what opening pays on top of the session's own)
function chestExpect(w, xp) {
  if (w.durationMin < CHEST_RULES.minMinutes) return { coins: 0, carbs: 0 };
  const odds = chestOdds(workoutDifficulty(w));
  const sum = avg(odds);
  let coins = 0, carbs = 0;
  for (const [tier, p] of Object.entries(odds)) { const b = chestBonus(tier, xp); coins += b.coins * p / sum; carbs += b.carbs * p / sum; }
  return { coins, carbs };
}
const questCoins = avg(Object.fromEntries(Object.entries(QUEST_REWARDS).map(([k, v]) => [k, v.coins || 0]))) / Object.keys(QUEST_REWARDS).length;
const questCarbs = avg(Object.fromEntries(Object.entries(QUEST_REWARDS).map(([k, v]) => [k, v.carbs || 0]))) / Object.keys(QUEST_REWARDS).length;

export function weekly(p) {
  const days = new Map();
  let chest = { coins: 0, carbs: 0 }, xp = 0;
  for (const [d, w] of p.week) {
    const x = xpForWorkout(w); xp += x;
    days.set(d, (days.get(d) || 0) + x);
    const c = chestExpect(w, x); chest.coins += c.coins; chest.carbs += c.carbs;
  }
  let train = { coins: 0, carbs: 0 };
  for (const x of days.values()) { train.coins += coinsForDay(x); train.carbs += carbsForDay(x); }
  const quest = { coins: p.quests * questCoins, carbs: p.quests * questCarbs };
  const mission = { coins: p.missions * MISSION_RULES.reward.coins, carbs: p.missions * MISSION_RULES.reward.carbs };
  const total = { coins: train.coins + chest.coins + quest.coins + mission.coins, carbs: train.carbs + chest.carbs + quest.carbs + mission.carbs };
  return { xp, train, chest, quest, mission, total };
}

// what there is to buy with coins
const jobs = Object.entries(JOB_RULES.targets).flatMap(([id, lv]) => Object.entries(lv).map(([n, p]) => ({ id, level: +n, coins: p.coins, hours: p.hours })));
export const SINKS = {
  builders: BUILDERS.reduce((n, b) => n + b.cost, 0),
  upgrades: jobs.reduce((n, j) => n + j.coins, 0),
  biggestUpgrade: Math.max(...jobs.map((j) => j.coins)),
  stall: STALL_ITEMS.reduce((n, s) => n + s.cost, 0),
  kitsAll: KIT_SHOP.reduce((n, k) => n + k.cost, 0),
  kitsLaunch: KIT_SHOP.filter((k) => k.wave === 0).reduce((n, k) => n + k.cost, 0),
  kitPrices: [...new Set(KIT_SHOP.map((k) => k.cost))].sort((a, b) => a - b),
  kitPerWave: Math.round(KIT_SHOP.filter((k) => k.wave > 0).reduce((n, k) => n + k.cost, 0) / Math.max(...KIT_SHOP.map((k) => k.wave))),
  storageCap: GEAR_RULES.storageCap,
  gelWeek: GEAR_RULES.gel.cost * 2,
  lastWave: waveDay(Math.max(...KIT_SHOP.map((k) => k.wave))),
};

export function report() {
  const rows = Object.entries(PROFILES).map(([id, p]) => {
    const w = weekly(p);
    const c = w.total.coins;
    const weeks = (n) => Math.round(n / c * 10) / 10;
    return { id, label: p.label, ...w, weeksTo: {
      firstSportKit: weeks(2500), standoutKit: weeks(4000), allBuilders: weeks(SINKS.builders), allUpgrades: weeks(SINKS.upgrades),
      baseDone: weeks(SINKS.builders + SINKS.upgrades + SINKS.stall), newKitsEachWave: Math.round(SINKS.kitPerWave / (c * 2) * 100) } };
  });
  return { rows, sinks: SINKS };
}

if (process.argv[1]?.endsWith('economy-sim.mjs')) {
  const r = report();
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 1));
  else {
    console.log('sinks', r.sinks);
    for (const x of r.rows) {
      const f = (o) => `${Math.round(o.coins)} c / ${Math.round(o.carbs)} g`;
      console.log(`\n${x.label}: ${x.xp} XP a week`);
      console.log(`  training ${f(x.train)}, chests ${f(x.chest)}, quests ${f(x.quest)}, missions ${f(x.mission)} = ${f(x.total)}`);
      console.log('  weeks to', x.weeksTo);
    }
  }
}
