// bluff-view.js: the club race, "Call the bluff" (rules js/core/bluff.js, server 0063_bluff_race.sql). Battle tab, PvP.
// On Thursday the lobby picture and your call; from Friday the 3D relay fills the screen (bluff3d.js), the gap on top, a
// small menu with everyone's bar below. The practice race is the same screen over a made-up weekend (bluff.js practice()), in a layer of its own.

import { esc } from './ui.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { haptic } from './haptics.js';
import { toast, confetti, prefersReducedMotion } from './effects.js';
import { client, currentUser } from './auth.js';
import { isDemo, demoBluffCrew } from './demo.js';
import { loadLook } from './wardrobe-view.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { crestArt } from '../core/clubs.js';
import { clubRankOf, rankLabel, rankArt } from '../core/club-rank.js';
import { BOSSES } from '../core/bosses.js';
import { SKINS } from '../core/skins.js';
import { ALL_OUTFITS, modelFor, clipsFor, gearFor, hairOf, skinTint, eyeColour, normaliseLook } from '../core/wardrobe.js';
import { BLUFF, SPORTS, inKm, phaseEnd, practice, relay, castOf, topCast, rankRacers, legOf, legsOf, inPoints, floorFor, amountOf, splitOf, bonusOf } from '../core/bluff.js';
import { MAPS, mapOf, weekOf, stormAt } from '../core/bluff-maps.js';
import { getWorkouts } from './store.js';
import { addDays, todayISO, parseISO } from '../core/dates.js';
import { sfxBank } from './sfx-bank.js';

const ART = 'icons/UI/bluff';
const COIN = '<img src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt="">';
const ITEM = { banana: `${ART}/banana.webp`, gel: 'icons/Gels/gel-race.webp' };
const RELIC = { forest: 'lantern', summit: 'rope', blizzard: 'snow-plough' };
/** A card's picture (icons/UI/bluff/cards, 0076): the relic's is the map's. */
const cardArt = (k, map) => `${ART}/cards/${k === 'relic' ? RELIC[map] || 'lantern' : k}.webp`;
/** Its small mark on a racer's row. */
const markArt = (k, map) => ITEM[k] || cardArt(k, map);
const SEEN = 'moske-bluff-seen';   // the last finish watched on this phone
const PART = 'moske-bluff-part';   // who of your club was on the course when last looked at on this phone
const ALL = [...ALL_OUTFITS, ...SKINS.map((s) => s.id)];
const still = () => prefersReducedMotion() || document.body.classList.contains('rm');
const pic = (src, cls = '', alt = '') => `<img src="${src}" class="${cls}" alt="${esc(alt)}" width="96" height="96" draggable="false">`;

const bossOf = (key) => (key.startsWith('bot:') ? BOSSES.find((b) => b.id === key.slice(4)) : null);
const nameOf = (p, me) => (p.key === me ? t('bl.you') : bossOf(p.key)?.name || p.name || t('bl.someone'));
const bodyOf = (p) => bossOf(p.key)?.body || (/female/.test(clipsFor(normaliseLook(p.look, ALL))) ? 'female' : 'male');
/** Points, one decimal. Everything in the race is in points (1 km run = 3 km ride = 333 m swim); km show small. */
const p1 = (n) => fmtNum(Math.round(Number(n) * 10) / 10);
const sfx = sfxBank('audio/chests', { 'chest-burst': 0.5, 'reward-collect': 0.5 });
/**
 * Your last three race weekends (Friday to Sunday) in a sport, from your own workouts: [low, high] km, or null.
 * Something to call against.
 */
function weekendsIn(sport) {
  let all = []; try { all = getWorkouts() || []; } catch { return null; }
  const today = todayISO(); const dow = parseISO(today).getDay();   // 0 Sunday .. 5 Friday
  const off = (dow + 2) % 7;                                         // days since Friday
  let fri = addDays(today, -off - (off <= 2 ? 7 : 0));               // the Friday of the last weekend that's over
  const kms = [];
  for (let i = 0; i < 3; i++, fri = addDays(fri, -7)) {
    const days = [fri, addDays(fri, 1), addDays(fri, 2)];
    kms.push(all.filter((w) => w.completed && w.type === sport && days.includes(w.date)).reduce((a, w) => a + (Number(w.metrics?.distanceKm) || 0), 0));
  }
  if (!kms.some((k) => k > 0)) return null;
  return [Math.min(...kms), Math.max(...kms)].map((k) => Math.round(k * 10) / 10);
}
const kmIn = (n, sport) => `<span class="bl-trio">${svg(`g-${sport}`)}${fmtNum(inKm(n, sport))}<i>km</i></span>`;
const short = (n) => n.split(' ')[0];

/** A player as spawnChar wants them. Someone else's look is checked like a saved one. */
function charOf(p, sport) {
  const boss = bossOf(p.key);
  if (boss) return { model: boss.model, clips: boss.clips };
  const look = normaliseLook(p.look, ALL);
  if (look.outfit === 'base' && !look.premium) look.outfit = 'tracksuit';   // nobody races undressed
  look.gear = { ...look.gear, shoes: sport === 'swim' ? null : look.gear?.shoes || 'shoe-runner' };   // or barefoot, out of the water
  return { model: modelFor(look, ALL), clips: clipsFor(look), gear: gearFor(look, ALL), hair: hairOf(look),
    uniforms: { uSkin: { value: skinTint(look.skin) }, uEye: { value: eyeColour(look.eyes) } } };
}

async function rpc(fn, args) {
  const { data, error } = await (await client()).rpc(fn, args);
  if (error) throw new Error(/bluff:([a-z]+)/.exec(error.message)?.[1] || 'generic');
  return data;
}

/** The real weekend. */
const live = () => ({
  state: null, at: 0,
  async load() { this.state = await rpc('bluff_state'); this.at = Date.now(); },
  async call(n, legs) { const l = [].concat(legs || []); this.state = await rpc('bluff_call', { p_call: n, p_look: loadLook(), p_leg: l[0] || null, p_legs: l.length ? l : null }); this.at = Date.now(); },
  async throw(kind, target, value) { this.state = await rpc('bluff_throw', { p_kind: kind, p_target: target ?? null, p_value: value ?? null }); this.at = Date.now(); },
  async emote(e) { await rpc('bluff_emote', { p_emote: e }); await this.load(); },
  async size(n) { this.state = await rpc('bluff_size', { p_size: n }); this.at = Date.now(); },
  async board() { return rpc('bluff_boss_board'); },
});

/** The practice race on a map: hidden as the server hides it (0075_pvp_maps.sql). A storm is on when you get to Friday. */
function onMap(s, map) {
  s.map = map; s.storms = map === 'blizzard' && s.phase !== 'call' ? [[28, 31], [44, 47]] : null;
  const them = s.race?.teams?.[1];
  if (s.phase === 'race' && them && map !== 'blizzard') {
    Object.assign(them, { share: null, pts: null }); if (map === 'forest') them.on = null;
    for (const x of them.players) { x.part = null; x.points = null; }
    s.race.gap = map === 'forest' ? null : Math.sign(s.race.gap || 0);
  }
  return s;
}

/** A made-up one: you and two others against three bosses, on this weekend's map (the village: any of the others). */
function made() {
  const bots = [...BOSSES].sort(() => Math.random() - 0.5).slice(0, 3).map((b) => b.id);
  const week = mapOf(weekOf(Date.now())); const map = week !== 'village' ? week : MAPS[Math.floor(Math.random() * 3)];
  const nine = isDemo() && /[?&]race=9\b/.test(location.search);
  const crew = nine ? Array.from({ length: 8 }, (_, i) => ({ ...demoBluffCrew()[i % 2], key: `m${i}`, name: ['Ana', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gus', 'Hana'][i] })) : demoBluffCrew();
  if (nine) bots.push(...[...BOSSES].filter((b) => !bots.includes(b.id)).slice(0, 6).map((b) => b.id));
  const p = practice({ crew, bots, club: { name: t('bl.yourClub'), crest: 'wave' }, look: loadLook(), name: t('bl.you'), map });
  return { practice: true, part: '0|ana', at: Date.now(), load: async () => {}, get state() { return onMap(p.state, map); }, call: async (n, leg) => p.call(n, leg), throw: async (k, x, v) => p.throw(k, x, v), emote: async (e) => p.emote(e), next: (did) => p.next(did) };
}

// ---- the screen ----------------------------------------------------------------------------------

/** Into `host`; `src`: live() or made(). Returns its clean-up. */
function mountRace(host, src) {
  let gone = false; let road = null; let roadMap = null; let mounting = null; let failed = false; let busy = false;
  let pick = null; let editing = false; let tray = false; let film = null; let leg = null; let waiting = 0; let shown = '';
  host.innerHTML = `<div class="bl${src.practice ? ' is-practice' : ''}">
    <section class="bl-stage" data-bl-stage><div class="bl-road" data-bl-road></div><div class="bl-hud" data-bl-hud></div></section>
    <div class="bl-panel" data-bl-panel></div></div>`;
  const root = host.firstElementChild;
  const $ = (n) => root.querySelector(`[data-bl-${n}]`);
  const stage = $('stage');

  const clock = () => {
    const s = src.state; const now = new Date(s.now).getTime() + (src.practice ? 0 : Date.now() - src.at);
    const ms = Math.max(0, phaseEnd(s.phase, new Date(s.go).getTime()) - now); const h = Math.floor(ms / 36e5);
    return { ms, text: h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h ${Math.floor(ms / 6e4) % 60}m` : `${Math.max(1, Math.ceil(ms / 6e4))}m` };
  };
  const fog = () => ['fog', 'count'].includes(src.state.phase);
  // the weekend's map (bluff-maps.js): Dark Forest hides the other club all weekend, Summit Pass shows only who's ahead,
  // Blizzard Ridge's storms hold their km back
  const mapNow = () => src.state?.map || 'village';
  const blind = () => fog() || (src.state?.phase === 'race' && (mapNow() === 'forest' || !!src.state.race?.teams?.[1]?.fx?.fog));
  const nowMs = () => new Date(src.state.now).getTime() + (src.practice ? 0 : Date.now() - src.at);
  const storm = () => (src.state?.phase === 'race' ? stormAt(src.state.storms, new Date(src.state.go).getTime(), nowMs()) : null);
  const hm = (h, day = false) => new Date(new Date(src.state.go).getTime() + h * 36e5).toLocaleString(undefined, { ...(day ? { weekday: 'short' } : {}), hour: '2-digit', minute: '2-digit' });
  const clockAt = (iso) => (iso ? new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '');
  // a fog bomb lasts BLUFF.cards.fog hours, so it went off that long before it ends
  const fogFrom = (until) => new Date(new Date(until).getTime() - BLUFF.cards.fog * 36e5).toISOString();
  /** Up to when you see the other club's km (a fog bomb on them, a storm), or null when you see it all. */
  const seenUpTo = (s) => {
    if (s.phase !== 'race') return null;
    const f = s.race.teams[1]?.fx?.fog; const st = storm();
    const at = [f && new Date(fogFrom(f)).getTime(), st && new Date(s.go).getTime() + st[0] * 36e5].filter(Boolean);
    return at.length ? { at: Math.min(...at), why: f && (!st || new Date(fogFrom(f)).getTime() <= new Date(s.go).getTime() + st[0] * 36e5) ? 'fog' : 'storm' } : null;
  };
  /** What the cards do on the two clubs right now: fog bombs, a horn, a relic. */
  const fxLines = (s) => {
    const [us, them] = s.race.teams.map((x) => x.fx || {}); const out = [];
    if (us.fog) out.push(['fog', t('bl.fx.fogUs', { at: clockAt(fogFrom(us.fog)), t: clockAt(us.fog) })]);
    if (us.horn) out.push(['horn', t('bl.fx.horn', { t: clockAt(us.horn) })]);
    if (us.relic) out.push(['relic', t('bl.fx.relic', { name: t(`bl.relic.${mapNow()}`), t: clockAt(us.relic) })]);
    return out.map(([k, x]) => `<p class="bl-aim is-fx">${pic(cardArt(k, mapNow()))}<span>${esc(x)}</span></p>`).join('');
  };
  const mapArt = (m) => (m === 'village' ? `${ART}/backdrop.webp` : `${ART}/maps/${m}-backdrop.webp`);
  const mapCard = (s, short_ = false) => {
    const m = mapNow(); const st = storm();
    const storms = s.storms?.length ? `<p class="bl-storms"><b>${esc(t('bl.storms'))}</b> ${s.storms.map(([a, b]) => `<span class="${st?.[0] === a ? 'is-on' : ''}">${esc(hm(a, true))}–${esc(hm(b))}</span>`).join(' ')}</p>` : '';
    return `<div class="bl-card bl-mapcard is-${m}${short_ ? ' is-short' : ''}" style="--bl-map:url('${new URL(mapArt(m), document.baseURI).href}')"><div class="bl-mapcard-top"><small>${esc(t('bl.mapThis'))}</small><h3>${esc(t(`bl.map.${m}`))}</h3></div>
      <p>${esc(t(`bl.mapRule.${m}`))}</p>${storms}</div>`;
  };
  const onRoad = () => !!src.state?.race && src.state.phase !== 'call';
  /** Who a club has on the course: [{ p, sport }], you first of all. */
  const cast = (team) => castOf(team, [src.state.me?.key]);
  /** How many race for a side; a big race (6 or more a side) ends on the results table. */
  const racing = (team) => team.players.filter((p) => p.spot === 'in').length;
  const bigRace = (s) => !!s?.race && Math.max(...s.race.teams.map(racing)) >= 6;
  const meOf = (s) => (s.me ? { key: s.me.key, points: s.me.points == null ? null : Number(s.me.points) } : null);
  const partSeen = (id) => { let x = ''; try { x = src.practice ? src.part || '' : localStorage.getItem(PART) || ''; } catch { /* private mode */ } const [i, p] = x.split('|'); return i === String(id) ? p : null; };
  const keepPart = (id, p) => { const x = `${id}|${p}`; if (src.practice) src.part = x; else try { localStorage.setItem(PART, x); } catch { /* private mode */ } };

  const gapPill = (s) => {
    const g = s.race.gap;
    if (film || g == null || s.phase === 'done') return film === 'end' ? '<p class="bl-gap is-end" data-bl-gap hidden></p>' : '';
    if (mapNow() === 'summit' && s.phase === 'race') { const k = g > 0 ? 'up' : g < 0 ? 'down' : 'level'; return `<div class="bl-gap is-arrow${g ? ` is-${k}` : ''}"><i class="bl-arrow" aria-hidden="true">${g > 0 ? '▲' : g < 0 ? '▼' : '='}</i><b>${esc(t(`bl.ahead.${k}`))}</b></div>`; }
    return g ? `<div class="bl-gap is-${g > 0 ? 'up' : 'down'}"><b>${esc(t(g > 0 ? 'bl.gap.up' : 'bl.gap.down'))}</b>${s.me?.call && !inPoints(s.me) ? `${kmIn(Math.abs(g), legOf(s.me))}${legOf(s.me) === 'run' ? '' : `<small class="bl-gap-pts">${esc(t('bl.pts', { n: p1(Math.abs(g)) }))}</small>`}` : `<span class="bl-trio">${t('bl.pts', { n: fmtNum(Math.abs(g)) })}</span>`}</div>` : `<div class="bl-gap"><b>${esc(t('bl.gap.level'))}</b></div>`;
  };
  /** Who won, as the finish arch says it. */
  const signOf = (s) => `${t(`bl.won.${s.race.won}`)}${s.race.gap ? ` +${fmtNum(Math.abs(s.race.gap))}` : ''}`;
  const hud = () => {
    const s = src.state; const el = $('hud'); const full = onRoad();
    root.classList.toggle('is-road', full); stage.classList.toggle('is-film', !!film);
    const info = `<button type="button" class="bl-i" data-bl-info aria-haspopup="dialog" aria-label="${esc(t('bl.how'))}"><b aria-hidden="true">i</b></button>`;
    if (!s) { el.innerHTML = `<div class="bl-line">${info}</div>`; return; }
    const time = film || s.phase === 'done' ? '' : `<span class="bl-clock">${svg('clock')}${src.practice ? esc(t(`bl.day.${s.phase}`)) : esc(t(`bl.till.${s.phase}`, { t: clock().text }))}</span>`;
    if (!full) { el.innerHTML = `<div class="bl-line">${time}${info}</div><p class="bl-motto">${t('bl.motto').split('|').map((m) => `<span>${esc(m)}</span>`).join(' ')}</p>`; return; }
    const skip = film ? `<button type="button" class="sh-close bl-skip" data-bl-skip><span>${esc(t('bl.skip'))}</span></button><p class="bl-hand" data-bl-hand role="status"></p>` : '';
    if (film === 'pass') { el.innerHTML = skip; return; }
    const bar = (team, i) => {
      const name = team.bots ? t('bl.bosses') : team.club?.name || t('bl.club'); const hide = film || team.share == null;
      const rk = !team.bots && team.club?.league != null && clubRankOf(team.club.league);
      return `<div class="bl-team is-${i ? 'them' : 'us'}">${pic(team.bots ? 'icons/UI/battle/tab-pve.webp' : crestArt(team.club?.crest))}<b>${esc(name)}${film && racing(team) > 3 ? `<span class="bl-more" title="${esc(t('bl.moreRacing', { n: racing(team) - 3 }))}">+${racing(team) - 3}</span>` : ''}${rk ? `<img class="bl-rank" src="${rankArt(rk)}" alt="${esc(rankLabel(rk))}" title="${esc(rankLabel(rk))}" width="28" height="28" style="scale:${0.85 + rk.rank * 0.04}">` : ''}</b>
        <span class="bl-bar" role="img" aria-label="${esc(hide ? t('bl.hidden') : `${Math.round(team.share * 100)}%`)}"><i style="scale:${hide ? (film ? 0.5 : 0) : Math.max(0.03, team.share)} 1"></i>${hide && !film ? '<em>?</em>' : ''}</span><strong>${film || team.pts == null ? '?' : fmtNum(Number(team.pts))}</strong></div>`;
    };
    el.innerHTML = `${skip}<div class="bl-score">${s.race.teams.map(bar).join(pic('icons/siege/vs-crest.webp', 'bl-vs'))}</div>${gapPill(s)}
      ${film ? '' : `${time}<div class="bl-line">${info}</div>`}
      ${!film && storm() ? `<p class="bl-storm" role="status">${esc(t('bl.stormNow', { t: hm(storm()[1]) }))}</p>` : ''}
      ${!film && s.phase === 'done' ? `<div class="bl-result is-${s.race.won}" role="status"><b>${esc(signOf(s))}</b></div>` : ''}
      ${film || !s.me || s.phase === 'count' ? '' : `<button type="button" class="bl-say" data-bl-tray aria-expanded="${tray}" aria-label="${esc(t('bl.emotes'))}">${pic(`${ART}/emote-laugh.webp`)}</button>`}
      ${tray ? `<div class="bl-tray" role="group" aria-label="${esc(t('bl.emotes'))}">${BLUFF.emotes.map((e) => `<button type="button" data-bl-emote="${e}" aria-label="${esc(t(`bl.emote.${e}`))}">${pic(`${ART}/emote-${e}.webp`)}</button>`).join('')}</div>` : ''}`;
  };

  // ---- the panel: what this part of the weekend asks of you ----
  // your sports (tick one, two or all three: 0079), then your call: km of one sport, or points over several
  const legs = () => `<div class="bl-legs" role="group" aria-label="${esc(t('bl.part'))}">${SPORTS.map((s) => `<button type="button" data-bl-leg="${s}" aria-pressed="${leg.includes(s)}">${pic(`icons/UI/sports/sport-${s}.webp`)}<b>${esc(t(`bl.sport.${s}`))}</b></button>`).join('')}</div><p class="bl-legs-note">${esc(t(leg.length > 1 ? 'bl.mixOn' : 'bl.mixHow'))}</p>`;
  const worth = (n, l) => (l.length > 1 ? t('bl.worthMix', { n: p1(n), list: l.map((x) => t('bl.kmOf', { km: fmtNum(inKm(n, x)), sport: t(`bl.sport.${x}`).toLowerCase() })).join(t('bl.orList')) }) : t('bl.worth', { km: fmtNum(inKm(n, l[0])), n: p1(n) }));
  const hint = (l) => { if (l.length > 1) return ''; const w = weekendsIn(l[0]); return w ? `<p class="bl-hint">${esc(t(`bl.hint.${l[0]}`, { lo: fmtNum(w[0]), hi: fmtNum(w[1]) }))}</p>` : ''; };
  const floorOf = () => floorFor(src.state.me.floors, leg);
  const sameLegs = (a, b) => a.join() === b.join();
  /** A racer's sports as small icons. */
  /** An amount as it reads for a racer: "12 km" (one sport) or "12 pts". */
  const amt = (n, p) => { const a = amountOf(n, p); return `${fmtNum(a.n)} ${t(`bl.unit.${a.unit}`)}`; };
  /** The bar's fill for someone on several sports: their sports' colours, by the share each brought. */
  const splitFill = (p) => {
    if (!inPoints(p)) return ''; const sp = splitOf(p); let at = 0;
    const stops = SPORTS.filter((x) => sp[x] > 0).map((x) => { const a = at; at += sp[x] * 100; return `var(--sport-${x}) ${a}% ${at}%`; });
    return `;background:linear-gradient(90deg,${stops.join(',')})`;
  };
  /** "Ride 60% · Run 40%", or before anything's done "Ride + Run". */
  const splitText = (p) => { const sp = splitOf(p); const l = legsOf(p); return p.split ? l.map((x) => `${t(`bl.sport.${x}`)} ${Math.round(sp[x] * 100)}%`).join(' · ') : l.map((x) => t(`bl.sport.${x}`)).join(' + '); };
  const legIcons = (p) => legsOf(p).map((x) => pic(`icons/UI/sports/sport-${x}.webp`, '', t(`bl.sport.${x}`))).join('');
  const practiceBtn = () => (src.practice ? '' : `<button type="button" class="b2 is-cream bl-wide" data-bl-practice>${esc(t('bl.practice'))}</button>`);
  // the club's queue, 3v3 to 9v9 (0072): the owner picks, the others see it
  const queue = (s) => {
    const c = s.club; if (!c || src.practice) return '';
    const now = c.size ? t('bl.queue.size', { n: c.size }) : t('bl.queue.auto');
    const rk = clubRankOf(c.league); const rank = `<div class="bl-rankline"><img src="${rankArt(rk)}" width="${44 + rk.rank * 4}" height="${44 + rk.rank * 4}" alt=""><span><b>${esc(rankLabel(rk))}</b><small>${esc(t('bl.rank.pts', { n: fmtNum(Number(c.league) || 0) }))}${rk.to ? ` · ${esc(t('bl.rank.next', { n: fmtNum(rk.to - (Number(c.league) || 0)) }))}` : ''}</small></span></div>`;
    if (!c.owner) return `<div class="bl-card bl-queue">${rank}<p class="bl-queue-note">${esc(t('bl.queue.title'))}: <b>${esc(now)}</b></p></div>`;
    return `<div class="bl-card bl-queue">${rank}<h3>${esc(t('bl.queue.title'))}</h3><div class="bl-legs is-4" role="group" aria-label="${esc(t('bl.queue.title'))}">${[null, ...BLUFF.queues].map((n) => `<button type="button" data-bl-queue="${n ?? ''}" aria-pressed="${(c.size ?? null) === n}"><b>${esc(n ? t('bl.queue.size', { n }) : t('bl.queue.auto'))}</b></button>`).join('')}</div><p>${esc(t('bl.queue.how'))}</p></div>`;
  };
  const callPanel = (s) => {
    const others = (s.in || []).filter((p) => p.key !== s.me.key);
    const list = `<ul class="bl-in" aria-label="${esc(t('bl.in'))}">${(s.me.call ? [{ key: s.me.key }, ...others] : others).map((p) => `<li>${pic(`${ART}/card-back.webp`)}<span>${esc(short(nameOf(p, s.me.key)))}</span></li>`).join('')}</ul>`;
    if (s.me.call && !editing) { const a = amountOf(s.me.call, s.me); return `<div class="bl-card"><h3>${esc(t('bl.called'))}</h3><div class="bl-mine${inPoints(s.me) ? ' is-mix' : ''}">${legIcons(s.me)}<b class="bl-big">${fmtNum(a.n)}<small>${esc(t(`bl.unit.${a.unit}`))}</small></b></div>
      <p class="bl-part">${esc(inPoints(s.me) ? worth(s.me.call, legsOf(s.me)) : t('bl.pts', { n: p1(s.me.call) }))}</p><p>${esc(t('bl.secret'))}</p>${src.practice ? `<button type="button" class="b2 bl-wide" data-bl-next>${esc(t('bl.toFriday'))}</button>` : `<button type="button" class="b2 is-cream bl-wide" data-bl-edit>${esc(t('bl.change'))}</button>`}</div>${list}${queue(s)}`; }
    leg ||= legsOf(s.me); const floor = floorOf(); pick = Math.min(BLUFF.maxCall, Math.max(floor, pick ?? s.me.call ?? Math.max(10, Math.round(floor * 1.15))));
    return `<div class="bl-card"><h3>${pic(`${ART}/call.webp`)}${esc(t('bl.callIt'))}</h3>${legs()}
      <div class="bl-dial"><button type="button" data-bl-step="-1" aria-label="${esc(t('bl.less'))}">${svg('minus')}</button><output class="bl-big" data-bl-n>${big()}</output><button type="button" data-bl-step="1" aria-label="${esc(t('bl.more'))}">${svg('plus')}</button></div>
      <input type="range" class="bl-range" data-bl-range min="${floor}" max="${BLUFF.maxCall}" value="${pick}" aria-label="${esc(t('bl.callIt'))}">
      <p class="bl-part" data-bl-worth>${esc(worth(pick, leg))}</p><div data-bl-hint>${hint(leg)}</div><button type="button" class="b2 is-confirm bl-wide" data-bl-call${busy ? ' disabled' : ''}>${esc(t('bl.go'))}</button></div>${list}${queue(s)}`;
  };
  // a row: points done of points called on the right, the km they did small by their name. Someone else's are known
  // to a quarter of their call (~); a boss's to the point
  const row = (p, s, fogged = false) => {
    const me = p.key === s.me?.key; const end = film ? null : p.end; const sport = legOf(p); const racing = p.spot === 'in';
    const pts = me ? Number(s.me.points) : p.points == null ? null : Number(p.points); const k = pts == null ? p.part : pts / p.call;
    const call = p.call == null ? '?' : p1(p.call);
    const done = !racing || k == null ? null : pts != null ? { n: pts } : p.call == null ? null : k >= 1 ? { n: p.call, more: true } : { n: p.call * k, about: true };
    const over = s.phase === 'done';
    const km = inPoints(p) ? `<small class="bl-km-s bl-split${fogged ? ' is-seen' : ''}">${esc(splitText(p))}</small>` : done ? `<small class="bl-km-s${fogged ? ' is-seen' : ''}">${fmtNum(inKm(done.n, sport))}${done.more && over ? '+' : ''} km</small>` : '';
    const did = done && !done.more ? `<span class="${fogged ? 'is-seen' : ''}">${p1(done.n)}</span><i>/</i>` : '';
    const fx = Object.keys(p.fx || {});
    const marks = ['banana', 'gel'].filter((x) => p[x]).map((x) => `<span class="bl-mark${p[x].by === s.me?.key ? ' is-mine' : ''}">${pic(ITEM[x], '', t(`bl.item.${x}`))}</span>`).join('')
      + fx.map((x) => `<span class="bl-mark is-card${p.fx[x] === s.me?.key ? ' is-mine' : ''}">${pic(markArt(x, mapNow()), '', t(`bl.fx.${x}`, { t: x === 'envelope' ? clockAt(p.fx[x]) : '' }))}</span>`).join('');
    const plus = end && racing ? Math.round(p.call * bonusOf(p) * 10) / 10 : 0;
    return `<li class="${me ? 'is-me ' : ''}${racing ? '' : 'is-off'}">${svg(`g-${sport}`)}<span class="bl-name"><span class="bl-nm">${esc(short(nameOf(p, s.me?.key)))}</span>${racing ? km : ` <small>${esc(t(`bl.spot.${p.spot}`))}</small>`}</span>${!me && /^[0-9a-f]{8}-/.test(p.key) ? `<button type="button" class="bl-who-btn" data-athlete="${esc(p.key)}" data-name="${esc(nameOf(p, s.me?.key))}" aria-label="${esc(t('room.openProfile', { name: nameOf(p, s.me?.key) }))}"></button>` : ''}${marks}
      <span class="bl-r2"><span class="bl-bar${k >= 1 ? ' is-done' : ''}${inPoints(p) ? ' is-mix' : ''}"><i style="scale:${Math.min(1, k || 0)} 1${splitFill(p)}"></i>${(k == null || fogged) && racing ? '<em>?</em>' : ''}</span><b class="bl-of">${plus ? `<span class="bl-plus${plus < 0 ? ' is-less' : ''}">${plus < 0 ? '−' : '+'}${p1(Math.abs(plus))}</span>` : ''}${did}${call}${!did && done?.more && over ? '+' : ''}<i>${esc(t('bl.ptsShort'))}</i></b></span></li>`;
  };
  const fogged = (s) => !film && mapNow() !== 'forest' && !!seenUpTo(s);
  const seenTag = (s) => { const v = fogged(s) && seenUpTo(s); return v ? `<li class="bl-seen is-${v.why}">${pic(v.why === 'fog' ? cardArt('fog', mapNow()) : `${ART}/maps/blizzard-snowman.webp`)}<span><b>${esc(t(`bl.seenWhy.${v.why}`))}</b>${esc(t('bl.seen', { t: clockAt(new Date(v.at).toISOString()) }))}</span></li>` : ''; };
  const teams = (s) => `<div class="bl-teams">${s.race.teams.map((x, i) => `<ul class="is-${i ? 'them' : 'us'}${i && fogged(s) ? ' is-fogged' : ''}" aria-label="${esc(i ? t('bl.them') : t('bl.us'))}">${i ? seenTag(s) : ''}${[...relay(x.players).map((l) => l.p), ...x.players.filter((p) => p.spot !== 'in')].map((p) => row(p, s, !!i && fogged(s))).join('')}</ul>`).join('')}</div>`;
  const myRow = (s) => s.race.teams[0].players.find((p) => p.key === s.me?.key);
  const mine = (s) => {
    const m = s.me; if (!m) return `<p class="bl-aim">${esc(t('bl.notIn'))}</p>`;
    const me = myRow(s); const by = me?.banana && Number(m.points) < m.call && s.race.teams[1].players.find((p) => p.key === me.banana.by);
    const aim = m.item && s.race.teams.flatMap((x) => x.players).find((p) => p.key === m.item.target);
    const line = (art, text, cls = '') => `<p class="bl-aim ${cls}">${pic(art)}<span>${esc(text)}</span></p>`;
    if (m.spot !== 'in') return `<p class="bl-aim">${esc(t(`bl.mySpot.${m.spot}`))}</p>`;
    if (m.box) return `<button type="button" class="bl-box" data-bl-box>${pic(`${ART}/box.webp`)}<span>${esc(t('bl.open'))}</span></button>`;
    if (by) return line(ITEM.banana, t('bl.doubted', { name: short(nameOf(by, m.key)) }));
    return m.item ? line(markArt(m.item.kind, mapNow()), t(`bl.sent.${m.item.kind}`, { name: aim ? short(nameOf(aim, m.key)) : '' })) : s.phase === 'race' ? line(`${ART}/box.webp`, t(inPoints(m) ? 'bl.train.mix' : `bl.train.${legOf(m)}`), 'is-shut') : '';
  };
  /** Your own sum, in points: what you did (its km small), what your call added, the total. */
  const adds = (m, p) => {
    const sport = legOf(m); const plus = Math.round(m.call * bonusOf(p) * 10) / 10; const a = plus < 0 ? 'is-less' : '';
    return `<p class="bl-adds"><span>${svg(`g-${sport}`)}<b>${p1(m.points)}</b> ${esc(t('bl.ptsShort'))}${inPoints(m) ? `<small>${esc(splitText(p || m))}</small>` : sport === 'run' ? '' : `<small>${esc(t('bl.kmIn', { km: fmtNum(inKm(Number(m.points), sport)) }))}</small>`}</span>${plus ? `<span class="is-bonus ${a}"><b>${plus < 0 ? '−' : '+'}${p1(Math.abs(plus))}</b> ${esc(t('bl.bonus'))}</span>` : ''}<span class="is-sum"><b>= ${p1(m.final)}</b> ${esc(t('bl.points'))}</span></p>`;
  };
  /** Why the weekend went as it did: who got caught, who jumped a banana, who missed; the biggest first, three at most. */
  const whyLines = (s) => {
    const all = s.race.teams.flatMap((x, i) => x.players.map((p) => ({ p, ours: !i }))).filter(({ p }) => p.end && p.spot === 'in');
    const pts = (p) => (p.key === s.me?.key ? Number(s.me.points) : p.points == null ? null : Number(p.points));
    const out = [];
    for (const { p, ours } of all) {
      if (p.key === s.me?.key && p.end.slip) continue;          // the head over your sum already says it
      const sport = legOf(p); const name = short(nameOf(p, s.me?.key)); const swing = Math.abs(p.call * bonusOf(p)); const did = pts(p);
      if (p.end.slip) out.push({ w: 3, swing, ours, art: `${ART}/caught.webp`, text: t('bl.why.caught', { name, call: amt(p.call, p), did: did == null ? '?' : amt(did, p), n: p1(swing) }) });
      else if (p.end.jump) out.push({ w: 2, swing, ours, art: ITEM.banana, text: t('bl.why.jump', { name, n: p1(swing) }) });
      else if (!p.end.made && did != null) out.push({ w: 1, swing: p.call - did, ours, art: `${ART}/card-back.webp`, text: t('bl.why.missed', { name, km: amt(p.call - did, p) }) });
    }
    // the winners who made their call: one line for all of them
    const win = s.race.won === 'us' ? 0 : s.race.won === 'them' ? 1 : -1;
    const made = win < 0 ? [] : s.race.teams[win].players.filter((p) => p.spot === 'in' && p.end?.made && !p.end.jump);
    if (made.length) out.push({ w: 1.5, swing: 0, ours: !win, art: `${ART}/made.webp`, text: t(made.length === 1 ? 'bl.why.made1' : 'bl.why.made', { names: made.slice(0, 3).map((p) => short(nameOf(p, s.me?.key))).join(', '), n: p1(made.reduce((x, p) => x + p.call * bonusOf(p), 0)) }) });
    const list = out.sort((a, b) => b.w - a.w || b.swing - a.swing).slice(0, 3);
    const won = s.race.won; const head = won === 'tie' ? '' : `<h4 class="bl-why-h">${esc(t(won === 'us' ? 'bl.whyUs' : 'bl.whyThem'))}</h4>`;
    return list.length ? `${head}<ul class="bl-why">${list.map((x) => `<li class="is-${x.ours ? 'us' : 'them'}">${pic(x.art)}<span>${esc(x.text)}</span></li>`).join('')}</ul>` : '';
  };
  /** What to do now, in one line: the km left to make your call, in your sport. */
  const lead = (s) => {
    const m = s.me; if (!m || m.spot !== 'in' || !m.call || !['race', 'fog'].includes(s.phase)) return '';
    const sport = legOf(m); const left = m.call - Number(m.points);
    const text = left > 0.05 ? t(s.phase === 'fog' ? 'bl.lead.last' : 'bl.lead.left', { verb: t(inPoints(m) ? 'bl.verb.mix' : `bl.verb.${sport}`), km: amt(left, m) }) : t('bl.lead.made');
    return `<p class="bl-lead${left > 0.05 ? '' : ' is-made'}">${svg(`g-${sport}`)}<span>${esc(text)}</span></p>`;
  };
  const donePanel = (s) => {
    const m = s.me; const how = Number(m?.points) >= m?.call ? 'made' : myRow(s)?.end?.slip ? 'caught' : 'card-back';
    return `${m?.spot === 'in' ? `<div class="bl-sum"><span>${pic(`${ART}/${how}.webp`)}${esc(t({ made: 'bl.madeIt', caught: 'bl.caught' }[how] || 'bl.missed'))}</span>${m.coins ? `<span class="bl-coins">${COIN}+${m.coins}</span>` : ''}</div>${adds(m, myRow(s))}` : ''}${whyLines(s)}${teams(s)}
      ${bigRace(s) ? `<button type="button" class="b2 is-cream bl-wide" data-bl-results>${esc(t('bl.res.open'))}</button>` : ''}<div class="bl-two"><button type="button" class="b2 is-cream" data-bl-replay>${esc(t('bl.replay'))}</button><button type="button" class="b2" ${src.practice ? 'data-bl-again' : 'data-bl-practice'}>${esc(t(src.practice ? 'bl.again' : 'bl.practice'))}</button></div>`;
  };
  const ask = () => `<div class="bl-ask"><h3>${esc(t('bl.didYou'))}</h3><div class="bl-two"><button type="button" class="b2 is-confirm" data-bl-next="1.05">${esc(t('bl.yesMade'))}</button><button type="button" class="b2 is-danger" data-bl-next="0.8">${esc(t('bl.noMissed'))}</button></div></div>`;
  // the boss board: this month's clubs that beat the bosses, by how much (0073); filled in once it comes
  let board = null; let boardFor = null;
  const bossBoard = (s) => {
    if (src.practice || !s.race?.teams?.[1]?.bots) return '';
    if (boardFor !== s.race.id) { boardFor = s.race.id; board = null; src.board().then((b) => { board = b; const el = root.querySelector('[data-bl-board]'); if (el) el.outerHTML = bossBoard(src.state); }).catch(() => {}); }
    const rows = board?.top?.map((x) => `<li class="${x.mine ? 'is-me' : ''}"><b class="bl-n">${x.place}</b>${pic(crestArt(x.crest))}<span>${esc(x.name)}</span><small>${esc(t('bl.board.size', { n: x.size }))}</small><strong>+${fmtNum(Number(x.margin))}</strong></li>`).join('');
    const mine = board?.mine && !board.top.some((x) => x.mine) ? `<p>${esc(t('bl.board.mine', { n: board.mine.place, of: board.clubs }))}</p>` : '';
    return `<div class="bl-card bl-board" data-bl-board><h3>${pic('icons/UI/battle/tab-pve.webp')}${esc(t('bl.board.title'))}</h3><p>${esc(t('bl.board.how'))}</p>${board ? rows ? `<ol>${rows}</ol>${mine}` : `<p>${esc(t('bl.board.none'))}</p>` : ''}</div>`;
  };
  const panel = () => {
    const s = src.state; const el = $('panel'); const line = (k) => `<div class="bl-card"><p>${esc(t(k))}</p></div>${practiceBtn()}`;
    if (failed && !s) { el.innerHTML = `<div class="bl-card"><p>${esc(t('bl.err.generic'))}</p><button type="button" class="b2 bl-wide" data-bl-retry>${esc(t('bl.retry'))}</button></div>${practiceBtn()}`; return; }
    if (!s) { el.innerHTML = !currentUser() && !src.practice ? line('bl.signIn') : '<div class="bl-card is-wait"></div>'; return; }
    if (film) { el.innerHTML = ''; return; }
    if (!s.club) { el.innerHTML = line('bl.noClub'); return; }
    if (s.phase === 'call') { el.innerHTML = mapCard(s) + callPanel(s) + practiceBtn(); return; }
    if (!s.race) { el.innerHTML = line('bl.next'); return; }
    if (s.phase === 'done') { el.innerHTML = donePanel(s) + bossBoard(s); return; }
    const p = src.practice;
    el.innerHTML = `${lead(s)}${s.phase === 'count' ? `<p class="bl-aim">${esc(t('bl.counting'))}</p>` : p && s.phase === 'fog' ? '' : mine(s)}${teams(s)}
      ${s.phase === 'race' ? fxLines(s) : ''}${p && s.phase === 'fog' ? ask() : ''}${p && s.phase === 'race' ? `<button type="button" class="b2 bl-wide" data-bl-next>${esc(t('bl.toSunday'))}</button>` : ''}`;
    cardNews(s);
  };

  // ---- the road ----
  const tagOf = (p, s) => {
    const said = p.emote && Date.now() - new Date(p.emoteAt).getTime() < 12 * 36e5;
    return `${said && !film ? `<span class="bl-bubble">${pic(`${ART}/emote-${p.emote}.webp`)}</span>` : ''}<span class="bl-call"><i>${esc(short(nameOf(p, s.me?.key)))}</i>${p.banana ? pic(ITEM.banana) : ''}</span>`;
  };
  const man = ({ p, sport }) => ({ key: p.key, sport, body: bodyOf(p), char: charOf(p, sport), tag: tagOf(p, src.state) });
  const drawRoad = async () => {
    stage.classList.toggle('is-road', onRoad());
    if (!onRoad() || (road && roadMap !== mapNow())) { road?.dispose(); road = null; if (!onRoad()) return; }   // a new weekend may bring a new map
    if (!road) {
      const map = mapNow(); roadMap = map;
      mounting ||= import('./bluff3d.js').then((m) => (gone ? null : m.mountRoad($('road'), { still: still(), map }))).catch(() => null);
      const r = await mounting; mounting = null;
      if (gone) { r?.dispose(); return; }
      if (!r || !onRoad()) { r?.dispose(); if (!r) stage.classList.add('is-flat'); return; }
      if (road && road !== r) return;
      road = r;
    }
    if (film) return;
    const { race, phase } = src.state; const [a, b] = race.teams; const over = phase === 'done'; const us = cast(a); const them = cast(b);
    if (over && shown !== String(race.id)) {
      let seen = null; try { seen = localStorage.getItem(SEEN); } catch { /* private mode */ }
      shown = String(race.id); if (src.practice || seen !== shown) { finish(); return; }
    }
    // whoever trained last is on the course (nobody yet: the first one waits); since you last looked your club may have handed over
    const opts = { ahead: b.share == null ? (mapNow() === 'summit' && race.gap != null ? race.gap * 0.5 : 0.3) : (a.share - b.share) * 3, fog: blind() };
    road.storm(storm() ? 1 : 0);
    if (over) { road.show([us, them].map((l) => l.map(man)), { won: race.won, sign: signOf(src.state) }); return; }
    const on = [a, b].map((x, i) => x.on || [us, them][i][0]?.p.key); const wait = [!a.on, !b.on && !blind()];
    const was = partSeen(race.id); const from = a.on && was !== a.on && relay(a.players).find((x) => x.p.key === was);
    if (a.on) keepPart(race.id, a.on);
    if (from && !still()) {
      film = 'pass'; tray = false; hud(); panel();
      road.show([[from, us.find((x) => x.p.key === a.on)].map(man), them.filter((x) => x.p.key === on[1]).map(man)], { ...opts, on: [was, on[1]], wait, all: true });
      await road.ready(); if (gone || !road) return;
      await road.pass(was, a.on, hand); if (gone || !road) return;
      film = null; draw(); return;
    }
    road.show([us, them].map((l) => l.map(man)), { ...opts, on, wait });
  };
  /** Whose turn it is now, over a handover. */
  const hand = (from, to) => {
    const x = cast(src.state.race.teams[0]).find((y) => y.p.key === to); const el = $('hand'); if (!x || !el) return;
    haptic('tick'); el.innerHTML = `<span>${pic(`icons/UI/sports/sport-${x.sport}.webp`)}${esc(short(nameOf(x.p, src.state.me?.key)))}</span>`;
  };
  const finish = async () => {
    if (film || !road) return;
    film = 'end'; tray = false; hud(); panel();
    for (const x of stage.querySelectorAll('.bl-bubble.is-end')) x.remove();   // a replay
    const s = src.state; const all = s.race.teams.flatMap((x) => x.players); const on = s.race.teams.map((x) => (racing(x) > 3 ? topCast(x, meOf(s)) : cast(x))); const { gap } = s.race;
    road.hold(); road.show(on.map((l) => l.map(man)), { on: on.map((l) => l[0]?.p.key), all: true, sign: signOf(s), wait: [true, true] }); await road.ready();
    if (gone || !road) return;
    // over each head: the km going up to what they did, against what they called
    const kms = new Map(on.flat().map(({ p, sport }) => {
      const pts = p.key === s.me?.key ? Number(s.me.points) : p.points == null ? null : Number(p.points); const part = pts == null ? p.part : pts / p.call; const tag = road.tag(p.key);
      if (part == null || !tag) return [p.key, null];
      tag.querySelector('.bl-km')?.remove(); tag.insertAdjacentHTML('afterbegin', `<span class="bl-km"><b></b><span class="bl-bar"><i style="scale:0 1${splitFill(p)}"></i></span>${sport === 'run' || inPoints(p) ? '' : '<small></small>'}</span>`);
      const el = tag.querySelector('.bl-km'); const b = el.firstChild; const i = el.querySelector('i'); const sm = el.querySelector('small'); const sure = pts != null;
      return [p.key, (k) => {
        i.style.scale = `${Math.min(1, part * k)} 1`; el.classList.toggle('is-done', part * k >= 0.999);
        const v = p.call * Math.min(sure ? 9 : 1, part) * k; const more = !sure && k === 1 && part >= 1 ? '+' : ''; const n = inPoints(p) ? `${p1(v)}${more} / ${p1(p.call)} ${t('bl.unit.pts')}` : `${fmtNum(inKm(v, sport))}${more} / ${fmtNum(inKm(p.call, sport))} km`; if (b.textContent !== n) b.textContent = n;
        if (sm) { const q = t('bl.pts', { n: p1(v) }); if (sm.textContent !== q) sm.textContent = q; }
      }];
    }));
    for (const f of kms.values()) f?.(0);
    await road.finale({ won: s.race.won, ends: new Map(all.filter((p) => p.end).map((p) => [p.key, p.end])), say: hand, count: (key, k) => kms.get(key)?.(k),
      on: (key, e) => {
        haptic(e.slip ? 'refuse' : 'tick');
        if (e.made || e.slip) road?.tag(key)?.insertAdjacentHTML('afterbegin', `<span class="bl-bubble is-end">${pic(`${ART}/${e.made ? 'made' : 'caught'}.webp`)}</span>`);
      },
      gap: (k) => { const el = $('gap'); if (!el || !gap) return; el.hidden = false; el.classList.add(gap > 0 ? 'is-up' : 'is-down'); const n = `+${Math.round(Math.abs(gap) * k)}`; if (el.textContent !== n) el.textContent = n; } });
    if (gone) return;
    for (const x of stage.querySelectorAll('.bl-km')) x.remove();
    film = null;
    if (!src.practice) try { localStorage.setItem(SEEN, String(s.race.id)); } catch { /* private mode */ }
    hud(); panel();
    if (s.race.won === 'us') { haptic('win'); const r = stage.getBoundingClientRect(); if (!still()) confetti(r.left + r.width / 2, r.top + r.height / 2); }
    if (bigRace(s)) setTimeout(() => { if (!gone) results(s); }, s.race.won === 'us' ? 900 : 300);
  };
  /** The results of a big race, full screen: each side best first, place, name, sports, points, how the call went. */
  const results = (s) => {
    const over = openLayer('bluff-results', { className: 'gear-layer bl-layer bl-results-layer', reuse: false });
    const side = (team, i) => {
      const name = team.bots ? t('bl.bosses') : team.club?.name || t('bl.club'); const list = rankRacers(team.players, meOf(s));
      const off = team.players.filter((p) => p.spot !== 'in');
      const how = (p) => (p.end?.slip ? ['caught', 'bl.res.slip'] : p.end?.made ? ['made', p.end.jump ? 'bl.res.jump' : 'bl.res.made'] : ['card-back', 'bl.res.missed']);
      const rows = list.map((p, n) => { const [art, k] = how(p); return `<li class="bl-res-row${p.key === s.me?.key ? ' is-me' : ''}"><span class="bl-res-place">${n + 1}</span><span class="bl-res-end" title="${esc(t(k))}">${pic(`${ART}/${art}.webp`, '', t(k))}</span>${row(p, s).replace(/^<li class="[^"]*">/, '<div class="bl-res-body">').replace(/<\/li>$/, '</div>')}</li>`; }).join('');
      return `<section class="bl-res is-${i ? 'them' : 'us'}${s.race.won === (i ? 'them' : 'us') ? ' is-won' : ''}"><h3>${pic(team.bots ? 'icons/UI/battle/tab-pve.webp' : crestArt(team.club?.crest))}<b>${esc(name)}</b><strong>${team.pts == null ? '?' : fmtNum(Number(team.pts))}<i>${esc(t('bl.ptsShort'))}</i></strong></h3>
        <ol class="bl-res-list">${rows}</ol>${off.length ? `<p class="bl-res-off">${esc(t('bl.res.off', { names: off.map((p) => short(nameOf(p, s.me?.key))).join(', ') }))}</p>` : ''}</section>`;
    };
    const order = s.race.won === 'them' ? [1, 0] : [0, 1];
    over.innerHTML = `<div class="fh-screen bl-screen bl-results">${sheetHead({ lead: 'back', title: esc(t('bl.res.title')) })}<div class="bl-res-sign is-${s.race.won}" role="status"><b>${esc(signOf(s))}</b></div>
      ${order.map((i) => side(s.race.teams[i], i)).join('')}<button type="button" class="b2 bl-wide" data-bl-res-close>${esc(t('bl.res.back'))}</button></div>`;
    over.querySelector('[data-bl-res-close]').onclick = () => closeLayer(over);
  };
  const draw = () => { if (gone) return; hud(); panel(); if (src.state) drawRoad(); };
  // someone changed their call (Recall): say so once, on this phone
  const RECALLS = 'moske-bluff-recalls';
  const cardNews = (s) => {
    if (!s.race || src.practice) return;
    let seen = []; try { seen = JSON.parse(localStorage.getItem(RECALLS) || '[]'); } catch { /* private mode */ }
    const fresh = s.race.teams.flatMap((x) => x.players).filter((p) => p.fx?.recall && p.key !== s.me?.key && !seen.includes(`${s.race.id}:${p.key}`));
    if (!fresh.length) return;
    for (const p of fresh) toast(`<b>${esc(t('bl.recalled', { name: short(nameOf(p, s.me?.key)), km: p.call == null ? '?' : amt(p.call, p) }))}</b>`, { icon: pic(cardArt('recall', mapNow())) });
    try { localStorage.setItem(RECALLS, JSON.stringify([...seen, ...fresh.map((p) => `${s.race.id}:${p.key}`)].slice(-40))); } catch { /* private mode */ }
  };

  // ---- the box: a banana or a gel, then who ----
  const openBox = async (from) => {
    const { popUp } = await import('./siege-view.js');
    if (gone) return;
    const s = src.state; let kind = null; let n = null; const map = mapNow();
    const over = openLayer('bluff-pop', { className: 'sg-rules-layer', instant: true, reuse: false });
    const [us, them] = s.race.teams;
    const name = (k) => (k === 'relic' ? t(`bl.relic.${map}`) : t(`bl.item.${k}`));
    const what = (k) => (k === 'relic' ? t(`bl.relicWhat.${map}`) : t(`bl.what.${k}`));
    const off = (k) => (k === 'flare' && !them.fx?.fog) || (k === 'fog' && !!us.fx?.fog) || (k === 'relic' && map === 'village');
    const hand = s.me.hand?.length ? s.me.hand : ['banana', 'gel'];
    const floor = () => Math.max(BLUFF.minCall, Number(s.me.floor) || 0);
    const pick = () => `<h3>${esc(t('bl.pick'))}</h3><div class="bl-pick is-cards">${hand.map((k) => `<button type="button" data-bl-kind="${k}"${off(k) ? ' disabled' : ''}>${pic(cardArt(k, map), 'bl-cardart')}<b>${esc(name(k))}</b><span>${esc(off(k) && k === 'flare' ? t('bl.err.nofog') : what(k))}</span></button>`).join('')}</div>`;
    const back = `<button type="button" class="b2 is-cream bl-wide" data-bl-back>${esc(t('sheet.back'))}</button>`;
    const head = (k) => `<div class="bl-played">${pic(cardArt(k, map), 'bl-cardart')}<div><h3>${esc(name(k))}</h3><p>${esc(what(k))}</p></div></div>`;
    const people = (k) => {
      const side = ['banana', 'mark'].includes(k) ? them : us; const taken = (p) => (k === 'banana' || k === 'gel') && !!p[k];
      return `<h3>${esc(t(`bl.who.${k}`))}</h3><ul class="bl-who">${side.players.filter((p) => p.spot === 'in' && p.key !== s.me.key).map((p) => `<li><button type="button" data-bl-at="${esc(p.key)}"${taken(p) ? ' disabled' : ''}>${svg(`g-${legOf(p)}`)}<span>${esc(nameOf(p, s.me.key))}</span><b class="bl-n">${p.call == null ? '?' : `${fmtNum(inKm(p.call, legOf(p)))} km`}</b>${taken(p) ? pic(ITEM[k], '', t('bl.err.taken')) : svg('chevron')}</button></li>`).join('') || `<li>${esc(t('bl.nobody'))}</li>`}</ul>${back}`;
    };
    const inner = () => {
      if (!kind) return pick();
      if (['banana', 'gel', 'mark', 'buddy'].includes(kind)) return head(kind) + people(kind);
      if (kind === 'envelope') return `${head(kind)}<h3>${esc(t('bl.who.envelope'))}</h3><div class="bl-legs">${BLUFF.cards.seal.map((h) => `<button type="button" data-bl-val="${h}"><b>${esc(t('bl.hours', { n: h }))}</b></button>`).join('')}</div>${back}`;
      if (kind === 'recall') {
        n ??= s.me.call; const sport = legOf(s.me);
        return `${head(kind)}<h3>${esc(t('bl.who.recall'))}</h3><div class="bl-dial"><button type="button" data-bl-n="-1" aria-label="${esc(t('bl.less'))}">${svg('minus')}</button><output class="bl-big">${fmtNum(inKm(n, sport))}<small>km</small></output><button type="button" data-bl-n="1" aria-label="${esc(t('bl.more'))}">${svg('plus')}</button></div>
          <button type="button" class="b2 is-confirm bl-wide" data-bl-val="${n}"${n === s.me.call ? ' disabled' : ''}>${esc(t('bl.play'))}</button>${back}`;
      }
      return `${head(kind)}<button type="button" class="b2 is-confirm bl-wide" data-bl-val="">${esc(t('bl.play'))}</button>${back}`;
    };
    const { box } = popUp(over, inner(), { from, cls: 'is-bluff', label: t('bl.open'), head: pic(`${ART}/box-open.webp`, 'bl-opened'), onClose: () => setTimeout(() => closeLayer(over), 150), onClick: async (e, shut) => {
      const k = e.target.closest('[data-bl-kind]'); const at = e.target.closest('[data-bl-at]'); const val = e.target.closest('[data-bl-val]'); const step = e.target.closest('[data-bl-n]');
      const redraw = () => { const b = box.querySelector('.sg-pop-body'); b.innerHTML = inner(); b.querySelector('button:not([disabled])')?.focus({ preventScroll: true }); };
      if (k || e.target.closest('[data-bl-back]')) { haptic('select'); kind = k ? k.dataset.blKind : null; n = null; redraw(); return; }
      if (step) { haptic('tick'); n = Math.min(BLUFF.maxCall, Math.max(floor(), n + Number(step.dataset.blN))); redraw(); return; }
      const go = at ? [at.dataset.blAt, null] : val ? [null, val.dataset.blVal === '' ? null : Number(val.dataset.blVal)] : null;
      if (go && !busy) {
        const k2 = kind;
        if (await act(() => src.throw(k2, ...go))) {
          haptic('win');
          if (k2 === 'flare') { sfx.play('chest-burst'); const ul = root.querySelector('.bl-teams ul.is-them'); ul?.classList.remove('is-flared'); void ul?.offsetWidth; ul?.classList.add('is-flared'); }
        }
        shut();
      }
    } });
  };
  const rules = async (from) => {
    const { popUp } = await import('./siege-view.js');
    if (gone) return;
    const over = openLayer('bluff-pop', { className: 'sg-rules-layer', instant: true, reuse: false });
    const pics = [`${ART}/call.webp`, `${ART}/box.webp`, ITEM.banana, ITEM.gel, `${ART}/made.webp`];
    const sc = [['made', 'made', '+10%'], ['banana', 'jump', '+10%'], ['gel', 'gel', '+5%'], ['caught', 'slip', '−20%']];
    const s = src.state; const map = s && s.phase !== 'call' && mapNow() !== 'village' ? mapCard(s, true) : '';
    popUp(over, `${map}<h3>${esc(t('bl.title'))}</h3><ol class="bl-rules">${pics.map((p, i) => `<li>${pic(p)}<div><b>${esc(t(`bl.rule.${i}.t`))}</b><span>${esc(t(`bl.rule.${i}.d`))}</span></div></li>`).join('')}</ol>
      <dl class="bl-sc">${sc.map(([p, k, v]) => `<div><dt>${pic(p === 'gel' ? ITEM.gel : `${ART}/${p}.webp`)}${esc(t(`bl.sc.${k}`))}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <button type="button" class="b2 is-cream bl-wide" data-bl-tut>${esc(t('raceTut.again'))}</button><details class="sg-more"><summary>${esc(t('bl.fine'))}</summary><ul class="sg-more-all">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<li>${esc(t(`bl.fineprint.${i}`))}</li>`).join('')}</ul></details>`,
    { from, cls: 'is-rules', label: t('bl.title'), onClose: () => setTimeout(() => closeLayer(over), 150), onClick: (e, shut) => { if (!e.target.closest('[data-bl-tut]')) return; shut(); setTimeout(() => { if (src.practice) closeLayer(root.closest('.layer')); openPractice({ tutorial: true }); }, 200); } });
  };

  const act = async (fn) => {
    busy = true; let ok = true;
    try { await fn(); } catch (e) { ok = false; haptic('refuse'); const k = `bl.err.${e.message}`; const s = t(k); toast(esc(s === k ? t('bl.err.generic') : s), { icon: svg('warn') }); if (e.message !== 'generic') await src.load().catch(() => {}); }
    busy = false; draw(); return ok;
  };
  const big = () => (leg.length > 1 ? `${p1(pick)}<small>${esc(t('bl.unit.pts'))}</small>` : `${fmtNum(inKm(pick, leg[0]))}<small>km</small>`);
  const setPick = (n) => {
    const r = $('range'); pick = Math.min(+r.max, Math.max(+r.min, n)); r.value = pick; $('n').innerHTML = big(); $('worth').textContent = worth(pick, leg);
  };
  root.oninput = (e) => { if (e.target.matches('[data-bl-range]')) setPick(+e.target.value); };
  root.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset; const has = (k) => k in d;
    if (has('blSkip')) { road?.skip(); return; }
    if (has('blLeg')) {
      // a tick on or off; one sport stays ticked
      const x = d.blLeg; const was = leg || legsOf(src.state.me); const next = was.includes(x) ? was.filter((y) => y !== x) : SPORTS.filter((y) => y === x || was.includes(y));
      if (!next.length) { haptic('refuse'); return; }
      haptic('select'); leg = next; pick = null; editing = true; const y = src.state.me; const c = y.call; if (!sameLegs(legsOf(y), leg)) y.call = null; panel(); y.call = c; root.querySelector(`[data-bl-leg="${x}"]`)?.focus({ preventScroll: true }); return;
    }
    if (has('blQueue')) { haptic('select'); act(() => src.size(d.blQueue ? +d.blQueue : null)); return; }
    if (has('blInfo')) { haptic('select'); rules(b); } else if (has('blStep')) { haptic('tick'); setPick(pick + +d.blStep); } else if (has('blCall')) {
      b.disabled = true; editing = false;
      if (await act(() => src.call(pick, leg))) haptic('win'); else { editing = true; panel(); }
    } else if (has('blEdit')) { haptic('tick'); editing = true; pick = null; leg = null; panel(); } else if (has('blBox')) { haptic('select'); openBox(b); } else if (has('blTray')) { haptic('tick'); tray = !tray; hud(); $('tray')?.focus({ preventScroll: true }); } else if (has('blEmote')) { haptic('select'); tray = false; act(() => src.emote(d.blEmote)); } else if (has('blPractice')) { haptic('tick'); openPractice(); } else if (has('blReplay')) { haptic('select'); finish(); } else if (has('blResults')) { haptic('select'); results(src.state); } else if (has('blRetry')) load(); else if (has('blNext')) { haptic('select'); src.next(+d.blNext || 1); host.closest('.fh-screen, .view')?.scrollTo({ top: 0 }); draw(); } else if (has('blAgain')) { haptic('tick'); api.again?.(); }
  };

  const load = async () => {
    if (!src.practice && !currentUser()) { draw(); return; }
    try { await src.load(); failed = false; } catch { failed = true; }
    if (!gone && !film && !busy) {
      // a slider being moved stays as it is
      if (src.state?.phase === 'call' && root.querySelector('[data-bl-range]') && (editing || !src.state.me?.call)) { hud(); return; }
      draw();
    }
  };
  draw(); load();
  if (!src.practice) waiting = setInterval(() => { if (!document.hidden && stage.isConnected && stage.offsetParent) load(); }, 60e3);
  const back = () => { if (!document.hidden && !src.practice) load(); };
  document.addEventListener('visibilitychange', back);
  const api = { stop() { if (gone) return; gone = true; clearInterval(waiting); document.removeEventListener('visibilitychange', back); road?.dispose(); road = null; }, again: null };
  return api;
}

/** The PvP page of the Battle tab. Returns its clean-up. */
/** A racer's body and figure for the 3D road (duel-road.js races 1v1s on it too). */
export { bodyOf, charOf };

export function mountBluff(host) {
  let r = null;
  const start = () => { r?.stop(); r = mountRace(host, isDemo() ? made() : live()); r.again = start; };
  start();
  // the first time here: the tutorial, once the coach's own lines (guide-view.js) are done
  import('./race-tutorial.js').then(({ raceTutSeen }) => {
    if (raceTutSeen()) return;
    const go = () => { if (!host.isConnected) return; if (document.querySelector('.gd-layer, .layer.bl-layer')) { setTimeout(go, 500); return; } openPractice({ tutorial: true }); };
    setTimeout(go, 900);
  });
  return () => r.stop();
}

/** The practice race, over the app. */
export function openPractice({ tutorial = false } = {}) {
  let r = null; let tut = null;
  const root = openLayer('bluff', { className: 'gear-layer bl-layer', reuse: false, onClose: () => { tut?.stop(); r?.stop(); } });
  root.innerHTML = `<div class="fh-screen bl-screen">${sheetHead({ lead: 'back', title: esc(t('bl.title')) })}<div data-bl-host></div></div>`;
  const start = () => { r?.stop(); r = mountRace(root.querySelector('[data-bl-host]'), made()); r.again = start; };
  start();
  if (tutorial) import('./race-tutorial.js').then((m) => { if (root.isConnected) tut = m.runRaceTutorial(root); });
  return root;
}
