// bluff-view.js: where a club race comes from: the real one (server 0082_race_v3.sql), or a made-up one to practise on
// (race-practice.js). Both are shown by race-view.js: in the Battle tab, or in a layer of its own.

import { esc } from './ui.js';
import { openLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { client } from './auth.js';
import { isDemo, demoBluffCrew } from './demo.js';
import { loadLook } from './wardrobe-view.js';
import { t } from '../core/i18n.js';
import { BOSSES } from '../core/bosses.js';
import { RACE } from '../core/bluff.js';
import { practiceRace } from '../core/race-practice.js';
import { mapOf, weekOf } from '../core/bluff-maps.js';
import { mountRace } from './race-view.js';

async function rpc(fn, args) {
  const { data, error } = await (await client()).rpc(fn, args);
  if (error) throw new Error(/bluff:([a-z]+)/.exec(error.message)?.[1] || 'generic');
  return data;
}

// the race as last seen, for the Battle tab's chip and its Boss page (battle-view.js)
let last = null; const watchers = new Set();
function seen(s) { last = { s, at: Date.now() }; for (const f of watchers) f(); }
export const raceNow = () => last;
export function watchRace(f) { watchers.add(f); return () => watchers.delete(f); }
/** Asks the server, at most once a minute. */
export async function refreshRace() { if (!last || Date.now() - last.at > 60e3) seen(await rpc('race_state')); return last; }
export const bossBoard = () => rpc('bluff_boss_board');
/** The club's queue, from the Boss page. */
export async function setQueue(sport, size, foe) { seen(await rpc('race_queue', { p_sport: sport, p_size: size, p_foe: foe })); }

/** The real weekend. */
function live() {
  const send = async (fn, args) => { src.state = await rpc(fn, args); src.at = Date.now(); seen(src.state); };
  const src = {
    state: null, at: 0, openPractice, tutorial: () => openPractice({ tutorial: true }),
    load: () => send('race_state'),
    call: (kms) => send('race_call', { p_kms: kms, p_look: loadLook() }),
    queue: (sport, size, foe) => send('race_queue', { p_sport: sport, p_size: size, p_foe: foe }),
    throw: (kind, target, value) => send('race_throw', { p_kind: kind, p_target: target ?? null, p_value: value ?? null }),
    nudge: (user) => send('race_nudge', { p_user: user }),
    async emote(e) { await rpc('bluff_emote', { p_emote: e }); await src.load(); },
    bossDays: () => rpc('boss_days_state'), bossClaim: (kind, key) => rpc('boss_days_claim', { p_kind: kind, p_key: key }),
    board: bossBoard, history: () => rpc('race_past'), open: (id) => rpc('race_open', { p_id: id }),
  };
  return src;
}

/** A made-up one: you and two others against three bosses, in the queue you like. Testers: ?race=9 is nine a side, ?queue=tri opens on a triathlon. */
function made() {
  const nine = isDemo() && /[?&]race=9\b/.test(location.search); const n = nine ? 9 : 3;
  const bots = [...BOSSES].sort(() => Math.random() - 0.5).slice(0, n).map((b) => b.id);
  const crew = nine ? Array.from({ length: 8 }, (_, i) => ({ ...demoBluffCrew()[i % 2], key: `m${i}`, name: ['Ana', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gus', 'Hana'][i] })) : demoBluffCrew();
  const asked = isDemo() && /[?&]queue=(\w+)/.exec(location.search)?.[1];
  const p = practiceRace({ crew, bots, club: { name: t('bl.yourClub'), crest: 'wave' }, look: loadLook(), name: t('bl.you'), map: mapOf(weekOf(Date.now())), queue: RACE.queues.includes(asked) ? asked : 'run' });
  const src = { practice: true, at: Date.now(), load: async () => {}, get state() { return p.state; }, openPractice, tutorial: () => openPractice({ tutorial: true }), next: (k) => p.next(k) };
  for (const k of ['call', 'queue', 'throw', 'nudge', 'emote']) src[k] = async (...a) => p[k](...a);
  return src;
}

/** The club race's page in the Battle tab. Returns its clean-up. */
export function mountBluff(host) {
  let r = null;
  const start = () => {
    r?.stop();
    let src = live();
    if (isDemo()) { src = made(); src.demo = true; src.bossDays = async () => (await import('./boss-days-view.js')).demoBossDays(); src.bossClaim = async () => {}; }
    r = mountRace(host, src); r.again = start;
  };
  start();
  // the first time here: the tutorial, once the coach's own lines (guide-view.js) are done
  import('./race-tutorial.js').then(({ raceTutSeen }) => {
    if (raceTutSeen()) return;
    const go = () => { if (!host.isConnected) return; if (document.querySelector('.gd-layer, .layer.bl-layer, .rc-intro-layer')) { setTimeout(go, 500); return; } openPractice({ tutorial: true }); };
    setTimeout(go, 900);
  });
  return () => r.stop();
}

/** The practice race, over the app. */
export function openPractice({ tutorial = false } = {}) {
  let r = null; let tut = null;
  const root = openLayer('bluff', { className: 'gear-layer bl-layer', reuse: false, onClose: () => { tut?.stop(); r?.stop(); } });
  root.innerHTML = `<div class="fh-screen bl-screen rc-screen">${sheetHead({ lead: 'back', title: esc(t('bl.practice')) })}<div data-bl-host></div></div>`;
  const teach = () => import('./race-tutorial.js').then((m) => { if (root.isConnected) { tut?.stop(); start(); tut = m.runRaceTutorial(root); } });
  const start = () => { r?.stop(); const src = made(); src.tutorial = teach; r = mountRace(root.querySelector('[data-bl-host]'), src); r.again = start; };
  start();
  if (tutorial) teach();
  return root;
}
