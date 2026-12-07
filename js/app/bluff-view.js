// bluff-view.js: the club race, "Call the bluff" (rules js/core/bluff.js, server 0063_bluff_race.sql). Battle tab, PvP.
// The stage on top (the lobby picture, then the 3D road: bluff3d.js), under it what this part of the weekend asks of
// you. The practice race is the same screen over a made-up weekend (bluff.js practice()), in a layer of its own.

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
import { BOSSES } from '../core/bosses.js';
import { SKINS } from '../core/skins.js';
import { ALL_OUTFITS, modelFor, clipsFor, gearFor, hairOf, skinTint, eyeColour, normaliseLook } from '../core/wardrobe.js';
import { BLUFF, inKm, phaseEnd, practice } from '../core/bluff.js';

const ART = 'icons/UI/bluff';
const COIN = '<img src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt="">';
const ITEM = { banana: `${ART}/banana.webp`, gel: 'icons/Gels/gel-race.webp' };
const SPORT = ['run', 'bike', 'swim'];
const SEEN = 'moske-bluff-seen';   // the last finish watched on this phone
const ALL = [...ALL_OUTFITS, ...SKINS.map((s) => s.id)];
const still = () => prefersReducedMotion() || document.body.classList.contains('rm');
const pic = (src, cls = '', alt = '') => `<img src="${src}" class="${cls}" alt="${esc(alt)}" width="96" height="96" draggable="false">`;

const bossOf = (key) => (key.startsWith('bot:') ? BOSSES.find((b) => b.id === key.slice(4)) : null);
const nameOf = (p, me) => (p.key === me ? t('bl.you') : bossOf(p.key)?.name || p.name || t('bl.someone'));
const short = (n) => n.split(' ')[0];

/** A player as spawnChar wants them. Someone else's look is checked like a saved one. */
function charOf(p) {
  const boss = bossOf(p.key);
  if (boss) return { model: boss.model, clips: boss.clips };
  const look = normaliseLook(p.look, ALL);
  if (look.outfit === 'base' && !look.premium) look.outfit = 'tracksuit';   // nobody races undressed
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
  async call(n) { this.state = await rpc('bluff_call', { p_call: n, p_look: loadLook() }); this.at = Date.now(); },
  async throw(kind, target) { this.state = await rpc('bluff_throw', { p_kind: kind, p_target: target }); this.at = Date.now(); },
  async emote(e) { await rpc('bluff_emote', { p_emote: e }); await this.load(); },
});

/** A made-up one: you and two others against three bosses. */
function made() {
  const bots = [...BOSSES].sort(() => Math.random() - 0.5).slice(0, 3).map((b) => b.id);
  const p = practice({ crew: demoBluffCrew(), bots, club: { name: t('bl.yourClub'), crest: 'wave' }, look: loadLook(), name: t('bl.you') });
  return { practice: true, at: Date.now(), load: async () => {}, get state() { return p.state; }, call: async (n) => p.call(n), throw: async (k, x) => p.throw(k, x), emote: async (e) => p.emote(e), next: (did) => p.next(did) };
}

// ---- the screen ----------------------------------------------------------------------------------

/** Into `host`; `src`: live() or made(). Returns its clean-up. */
function mountRace(host, src) {
  let gone = false; let road = null; let mounting = null; let failed = false; let busy = false;
  let pick = null; let editing = false; let tray = false; let film = false; let waiting = 0; let shown = '';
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
  const onRoad = () => !!src.state?.race && src.state.phase !== 'call';
  /** Three of a team on the road: you first, then the ones with a banana. */
  const three = (team) => team.players.filter((p) => p.spot === 'in').map((p, i) => [p, (p.key === src.state.me?.key ? -20 : p.banana ? -10 : 0) + i]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([p]) => p);

  const hud = () => {
    const s = src.state; const el = $('hud');
    const info = `<button type="button" class="bl-i" data-bl-info aria-haspopup="dialog" aria-label="${esc(t('bl.how'))}"><b aria-hidden="true">i</b></button>`;
    if (!s) { el.innerHTML = info; return; }
    const time = film ? '' : `<span class="bl-clock">${svg('clock')}${src.practice ? esc(t(`bl.day.${s.phase}`)) : esc(t(`bl.till.${s.phase}`, { t: clock().text }))}</span>`;
    if (!onRoad()) { el.innerHTML = `<div class="bl-line">${time}${info}</div><p class="bl-motto">${t('bl.motto').split('|').map((x) => `<span>${esc(x)}</span>`).join(' ')}</p>`; return; }
    const bar = (team, i) => {
      const name = team.bots ? t('bl.bosses') : team.club?.name || t('bl.club'); const hide = film || team.share == null;
      return `<div class="bl-team is-${i ? 'them' : 'us'}">${pic(team.bots ? 'icons/UI/battle/tab-pve.webp' : crestArt(team.club?.crest))}<b>${esc(name)}</b>
        <span class="bl-bar" role="img" aria-label="${esc(hide ? t('bl.hidden') : `${Math.round(team.share * 100)}%`)}"><i style="scale:${hide ? (film ? 0.5 : 0) : Math.max(0.03, team.share)} 1"></i>${hide && !film ? '<em>?</em>' : ''}</span></div>`;
    };
    el.innerHTML = `<div class="bl-score">${s.race.teams.map(bar).join(pic('icons/siege/vs-crest.webp', 'bl-vs'))}</div><div class="bl-line">${info}</div>${time}
      ${film || !s.me || s.phase === 'count' ? '' : `<button type="button" class="bl-say" data-bl-tray aria-expanded="${tray}" aria-label="${esc(t('bl.emotes'))}">${pic(`${ART}/emote-laugh.webp`)}</button>`}
      ${tray ? `<div class="bl-tray" role="group" aria-label="${esc(t('bl.emotes'))}">${BLUFF.emotes.map((e) => `<button type="button" data-bl-emote="${e}" aria-label="${esc(t(`bl.emote.${e}`))}">${pic(`${ART}/emote-${e}.webp`)}</button>`).join('')}</div>` : ''}`;
  };

  // ---- the panel: what this part of the weekend asks of you ----
  const km = (n) => { const k = inKm(n); return `<ul class="bl-km">${SPORT.map((s) => `<li>${svg(`g-${s}`)}<b data-bl-km="${s}">${fmtNum(k[s])}</b> km</li>`).join(`<li class="bl-or">${esc(t('bl.or'))}</li>`)}</ul>`; };
  const practiceBtn = () => (src.practice ? '' : `<button type="button" class="b2 is-cream bl-wide" data-bl-practice>${esc(t('bl.practice'))}</button>`);
  const callPanel = (s) => {
    const others = (s.in || []).filter((p) => p.key !== s.me.key);
    const list = `<ul class="bl-in" aria-label="${esc(t('bl.in'))}">${(s.me.call ? [{ key: s.me.key }, ...others] : others).map((p) => `<li>${pic(`${ART}/card-back.webp`)}<span>${esc(short(nameOf(p, s.me.key)))}</span></li>`).join('')}</ul>`;
    if (s.me.call && !editing) return `<div class="bl-card"><h3>${esc(t('bl.called'))}</h3><div class="bl-mine"><b class="bl-big">${s.me.call}</b>${km(s.me.call)}</div>
      <p>${esc(t('bl.secret'))}</p>${src.practice ? `<button type="button" class="b2 bl-wide" data-bl-next>${esc(t('bl.toFriday'))}</button>` : `<button type="button" class="b2 is-cream bl-wide" data-bl-edit>${esc(t('bl.change'))}</button>`}</div>${list}`;
    const floor = Math.max(BLUFF.minCall, s.me.floor); pick = Math.min(BLUFF.maxCall, Math.max(floor, pick ?? s.me.call ?? Math.round(floor * 1.15)));
    return `<div class="bl-card"><h3>${pic(`${ART}/call.webp`)}${esc(t('bl.callIt'))}</h3>
      <div class="bl-dial"><button type="button" data-bl-step="-1" aria-label="${esc(t('bl.less'))}">${svg('minus')}</button><output class="bl-big" data-bl-n>${pick}</output><button type="button" data-bl-step="1" aria-label="${esc(t('bl.more'))}">${svg('plus')}</button></div>
      <input type="range" class="bl-range" data-bl-range min="${floor}" max="${BLUFF.maxCall}" value="${pick}" aria-label="${esc(t('bl.callIt'))}">
      ${km(pick)}<button type="button" class="b2 is-confirm bl-wide" data-bl-call${busy ? ' disabled' : ''}>${esc(t('bl.go'))}</button></div>${list}`;
  };
  const row = (p, s) => {
    const me = p.key === s.me?.key; const end = film ? null : p.end;
    const marks = ['banana', 'gel'].filter((k) => p[k]).map((k) => `<span class="bl-mark${p[k].by === s.me?.key ? ' is-mine' : ''}">${pic(ITEM[k], '', t(`bl.item.${k}`))}</span>`).join('');
    return `<li class="${me ? 'is-me ' : ''}${p.spot !== 'in' ? 'is-off' : ''}"><b class="bl-n">${p.call}</b><span>${esc(short(nameOf(p, s.me?.key)))}${p.spot === 'in' ? '' : `<small>${esc(t(`bl.spot.${p.spot}`))}</small>`}</span>${marks}${end && p.spot === 'in' && (end.made || end.slip) ? pic(`${ART}/${end.made ? 'made' : 'caught'}.webp`, 'bl-end', t(end.made ? 'bl.madeIt' : 'bl.caught')) : ''}</li>`;
  };
  const teams = (s) => `<div class="bl-teams">${s.race.teams.map((x, i) => `<ul class="is-${i ? 'them' : 'us'}" aria-label="${esc(i ? t('bl.them') : t('bl.us'))}">${x.players.map((p) => row(p, s)).join('')}</ul>`).join('')}</div>`;
  const myRow = (s) => s.race.teams[0].players.find((p) => p.key === s.me?.key);
  const mine = (s) => {
    const m = s.me; if (!m) return `<div class="bl-card"><p>${esc(t('bl.notIn'))}</p></div>`;
    const me = myRow(s); const pts = Number(m.points); const done = pts >= m.call;
    const by = me?.banana && [...s.race.teams[1].players].find((p) => p.key === me.banana.by);
    const aim = m.item && s.race.teams.flatMap((x) => x.players).find((p) => p.key === m.item.target);
    const box = m.spot !== 'in' ? `<p>${esc(t(`bl.mySpot.${m.spot}`))}</p>`
      : m.box ? `<button type="button" class="bl-box" data-bl-box>${pic(`${ART}/box.webp`)}<span>${esc(t('bl.open'))}</span></button>`
        : aim ? `<p class="bl-aim">${pic(ITEM[m.item.kind])}<span>${esc(t(`bl.sent.${m.item.kind}`, { name: short(nameOf(aim, m.key)) }))}</span></p>`
          : s.phase === 'race' ? `<p class="bl-aim is-shut">${pic(`${ART}/box.webp`)}<span>${esc(t('bl.train'))}</span></p>` : '';
    return `<div class="bl-card"><div class="bl-prog${done ? ' is-done' : ''}"><span class="bl-bar"><i style="scale:${Math.min(1, Math.max(0.02, pts / m.call))} 1"></i></span><b>${fmtNum(pts)} / ${m.call}</b>${done ? pic(`${ART}/made.webp`, '', t('bl.madeIt')) : ''}</div>
      ${by && !done ? `<p class="bl-aim">${pic(ITEM.banana)}<span>${esc(t('bl.doubted', { name: short(nameOf(by, m.key)) }))}</span></p>` : ''}${box}</div>`;
  };
  const donePanel = (s) => {
    const won = s.race.won; const m = s.me;
    return `<div class="bl-result is-${won}" role="status"><b>${esc(t(`bl.won.${won}`))}</b></div>
      ${m?.spot === 'in' ? `<div class="bl-card bl-sum"><span>${pic(`${ART}/${m.points >= m.call ? 'made' : myRow(s)?.end?.slip ? 'caught' : 'card-back'}.webp`)}${esc(t(m.points >= m.call ? 'bl.madeIt' : myRow(s)?.end?.slip ? 'bl.caught' : 'bl.missed'))}</span><b>${fmtNum(Number(m.final))}</b>${m.coins ? `<span class="bl-coins">${COIN}+${m.coins}</span>` : ''}</div>` : ''}
      <button type="button" class="b2 is-cream bl-wide" data-bl-replay>${esc(t('bl.replay'))}</button>${teams(s)}
      ${src.practice ? `<button type="button" class="b2 bl-wide" data-bl-again>${esc(t('bl.again'))}</button>` : practiceBtn()}`;
  };
  const ask = () => `<div class="bl-card"><h3>${esc(t('bl.didYou'))}</h3><div class="bl-two"><button type="button" class="b2 is-confirm" data-bl-next="1.05">${esc(t('bl.yesMade'))}</button><button type="button" class="b2 is-danger" data-bl-next="0.8">${esc(t('bl.noMissed'))}</button></div></div>`;
  const panel = () => {
    const s = src.state; const el = $('panel'); const line = (k) => `<div class="bl-card"><p>${esc(t(k))}</p></div>${practiceBtn()}`;
    if (failed && !s) { el.innerHTML = `<div class="bl-card"><p>${esc(t('bl.err.generic'))}</p><button type="button" class="b2 bl-wide" data-bl-retry>${esc(t('bl.retry'))}</button></div>${practiceBtn()}`; return; }
    if (!s) { el.innerHTML = !currentUser() && !src.practice ? line('bl.signIn') : '<div class="bl-card is-wait"></div>'; return; }
    if (film) { el.innerHTML = ''; return; }
    if (!s.club) { el.innerHTML = line('bl.noClub'); return; }
    if (s.phase === 'call') { el.innerHTML = callPanel(s) + practiceBtn(); return; }
    if (!s.race) { el.innerHTML = line('bl.next'); return; }
    if (s.phase === 'done') { el.innerHTML = donePanel(s); return; }
    const p = src.practice;
    el.innerHTML = `${p && s.phase === 'fog' ? ask() : ''}${mine(s)}${s.phase === 'count' ? `<div class="bl-card"><p>${esc(t('bl.counting'))}</p></div>` : ''}
      ${p && s.phase === 'race' ? `<button type="button" class="b2 bl-wide" data-bl-next>${esc(t('bl.toSunday'))}</button>` : ''}
      ${teams(s)}${practiceBtn()}`;
  };

  // ---- the road ----
  const tagOf = (p, s) => {
    const said = p.emote && Date.now() - new Date(p.emoteAt).getTime() < 12 * 36e5;
    return `${said && !film ? `<span class="bl-bubble">${pic(`${ART}/emote-${p.emote}.webp`)}</span>` : ''}<span class="bl-call"><b>${p.call}</b><i>${esc(short(nameOf(p, s.me?.key)))}</i>${p.banana ? pic(ITEM.banana) : ''}</span>`;
  };
  const drawRoad = async () => {
    const s = src.state;
    stage.classList.toggle('is-road', onRoad());
    if (!onRoad()) { road?.dispose(); road = null; return; }
    if (!road) {
      mounting ||= import('./bluff3d.js').then((m) => (gone ? null : m.mountRoad($('road'), { still: still() }))).catch(() => null);
      const r = await mounting; mounting = null;
      if (gone) { r?.dispose(); return; }
      if (!r || !onRoad()) { r?.dispose(); if (!r) stage.classList.add('is-flat'); return; }
      if (road && road !== r) return;
      road = r;
    }
    const [a, b] = src.state.race.teams; const over = src.state.phase === 'done';
    const ahead = b.share == null ? 0.3 : (a.share - b.share) * (over ? 8 : 3);
    road.show([a, b].map((x) => three(x).map((p) => ({ key: p.key, char: charOf(p), tag: tagOf(p, src.state) }))), { ahead: film ? 0 : ahead, fog: fog() });
    if (over && shown !== String(s.race.id)) { let seen = null; try { seen = localStorage.getItem(SEEN); } catch { /* private mode */ } shown = String(s.race.id); if (src.practice || seen !== shown) finish(); }
  };
  const finish = async () => {
    if (film || !road) { return; }
    film = true; tray = false; hud(); panel(); stage.scrollIntoView({ block: 'nearest' });
    const s = src.state; const all = s.race.teams.flatMap((x) => x.players);
    road.run(); await drawRoad(); await road?.ready();
    if (gone || !road) return;
    await road.finale({ won: s.race.won, ends: new Map(all.filter((p) => p.end).map((p) => [p.key, p.end])), on: (key, e) => {
      haptic(e.slip ? 'refuse' : 'tick');
      if (e.made || e.slip) road?.tag(key)?.insertAdjacentHTML('afterbegin', `<span class="bl-bubble is-end">${pic(`${ART}/${e.made ? 'made' : 'caught'}.webp`)}</span>`);
    } });
    if (gone) return;
    film = false;
    if (!src.practice) try { localStorage.setItem(SEEN, String(s.race.id)); } catch { /* private mode */ }
    if (s.race.won === 'us') { haptic('win'); const r = stage.getBoundingClientRect(); if (!still()) confetti(r.left + r.width / 2, r.top + r.height / 2); }
    hud(); panel();
  };
  const draw = () => { if (gone) return; hud(); panel(); if (src.state) drawRoad(); };

  // ---- the box: a banana or a gel, then who ----
  const openBox = async (from) => {
    const { popUp } = await import('./siege-view.js');
    if (gone) return;
    const s = src.state; let kind = null;
    const over = openLayer('bluff-pop', { className: 'sg-rules-layer', instant: true, reuse: false });
    const inner = () => (!kind ? `<h3>${esc(t('bl.pick'))}</h3><div class="bl-pick">${['banana', 'gel'].map((k) => `<button type="button" data-bl-kind="${k}">${pic(ITEM[k])}<b>${esc(t(`bl.item.${k}`))}</b><span>${esc(t(`bl.what.${k}`))}</span></button>`).join('')}</div>`
      : `<h3>${esc(t(`bl.who.${kind}`))}</h3><ul class="bl-who">${s.race.teams[kind === 'banana' ? 1 : 0].players.filter((p) => p.spot === 'in' && p.key !== s.me.key).map((p) => `<li><button type="button" data-bl-at="${esc(p.key)}"${p[kind] ? ' disabled' : ''}><b class="bl-n">${p.call}</b><span>${esc(nameOf(p, s.me.key))}</span>${p[kind] ? pic(ITEM[kind], '', t('bl.err.taken')) : svg('chevron')}</button></li>`).join('') || `<li>${esc(t('bl.nobody'))}</li>`}</ul>
        <button type="button" class="b2 is-cream bl-wide" data-bl-back>${esc(t('sheet.back'))}</button>`);
    const { box } = popUp(over, inner(), { from, cls: 'is-bluff', label: t('bl.open'), head: pic(`${ART}/box-open.webp`, 'bl-opened'), onClose: () => setTimeout(() => closeLayer(over), 150), onClick: async (e, shut) => {
      const k = e.target.closest('[data-bl-kind]'); const at = e.target.closest('[data-bl-at]');
      if (k || e.target.closest('[data-bl-back]')) { haptic('select'); kind = k ? k.dataset.blKind : null; const b = box.querySelector('.sg-pop-body'); b.innerHTML = inner(); b.querySelector('button:not([disabled])')?.focus({ preventScroll: true }); }
      if (at && !busy) { if (await act(() => src.throw(kind, at.dataset.blAt))) { haptic('win'); } shut(); }
    } });
  };
  const rules = async (from) => {
    const { popUp } = await import('./siege-view.js');
    if (gone) return;
    const over = openLayer('bluff-pop', { className: 'sg-rules-layer', instant: true, reuse: false });
    const pics = [`${ART}/call.webp`, `${ART}/box.webp`, ITEM.banana, ITEM.gel, `${ART}/made.webp`];
    const sc = [['made', 'made', '+10%'], ['banana', 'jump', '+10%'], ['gel', 'gel', '+5%'], ['caught', 'slip', '−20%']];
    popUp(over, `<h3>${esc(t('bl.title'))}</h3><ol class="bl-rules">${pics.map((p, i) => `<li>${pic(p)}<div><b>${esc(t(`bl.rule.${i}.t`))}</b><span>${esc(t(`bl.rule.${i}.d`))}</span></div></li>`).join('')}</ol>
      <dl class="bl-sc">${sc.map(([p, k, v]) => `<div><dt>${pic(p === 'gel' ? ITEM.gel : `${ART}/${p}.webp`)}${esc(t(`bl.sc.${k}`))}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <details class="sg-more"><summary>${esc(t('bl.fine'))}</summary><ul class="sg-more-all">${[0, 1, 2, 3, 4, 5].map((i) => `<li>${esc(t(`bl.fineprint.${i}`))}</li>`).join('')}</ul></details>`,
    { from, cls: 'is-rules', label: t('bl.title'), onClose: () => setTimeout(() => closeLayer(over), 150) });
  };

  const act = async (fn) => {
    busy = true; let ok = true;
    try { await fn(); } catch (e) { ok = false; haptic('refuse'); const k = `bl.err.${e.message}`; const s = t(k); toast(esc(s === k ? t('bl.err.generic') : s), { icon: svg('warn') }); if (e.message !== 'generic') await src.load().catch(() => {}); }
    busy = false; draw(); return ok;
  };
  const setPick = (n) => {
    const r = $('range'); pick = Math.min(+r.max, Math.max(+r.min, n)); r.value = pick; $('n').textContent = pick;
    const k = inKm(pick); for (const s of SPORT) root.querySelector(`[data-bl-km="${s}"]`).textContent = fmtNum(k[s]);
  };
  root.oninput = (e) => { if (e.target.matches('[data-bl-range]')) setPick(+e.target.value); };
  root.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset; const has = (k) => k in d;
    if (has('blInfo')) { haptic('select'); rules(b); } else if (has('blStep')) { haptic('tick'); setPick(pick + +d.blStep); } else if (has('blCall')) {
      b.disabled = true; editing = false;
      if (await act(() => src.call(pick))) haptic('win'); else { editing = true; panel(); }
    } else if (has('blEdit')) { haptic('tick'); editing = true; pick = null; panel(); } else if (has('blBox')) { haptic('select'); openBox(b); } else if (has('blTray')) { haptic('tick'); tray = !tray; hud(); $('tray')?.focus({ preventScroll: true }); } else if (has('blEmote')) { haptic('select'); tray = false; act(() => src.emote(d.blEmote)); } else if (has('blPractice')) { haptic('tick'); openPractice(); } else if (has('blReplay')) { haptic('select'); finish(); } else if (has('blRetry')) load(); else if (has('blNext')) { haptic('select'); src.next(+d.blNext || 1); draw(); host.closest('.fh-screen')?.scrollTo({ top: 0 }); } else if (has('blAgain')) { haptic('tick'); api.again?.(); }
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
export function mountBluff(host) {
  let r = null;
  const start = () => { r?.stop(); r = mountRace(host, isDemo() ? made() : live()); r.again = start; };
  start();
  return () => r.stop();
}

/** The practice race, over the app. */
export function openPractice() {
  let r = null;
  const root = openLayer('bluff', { className: 'gear-layer bl-layer', reuse: false, onClose: () => r?.stop() });
  root.innerHTML = `<div class="fh-screen bl-screen">${sheetHead({ lead: 'back', title: esc(t('bl.practice')) })}<div data-bl-host></div></div>`;
  const start = () => { r?.stop(); r = mountRace(root.querySelector('[data-bl-host]'), made()); r.again = start; };
  start();
  return root;
}
