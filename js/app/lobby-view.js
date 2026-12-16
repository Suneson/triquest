// lobby-view.js: the top of a profile, as a lobby: the character, big, on a platform in front of a backdrop, its name,
// level and rank on a banner below. Yours has a brush that opens the picker (tabs for the backdrop, the platform, the
// banner and the club prizes; a tap shows it on the stage at once). Other players see what you picked (lobby-state.js).
// Below the stage: levels, 1v1 ranks by sport, wins. The numbers here are the game's, never anyone's training.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { toast } from './effects.js';
import { haptic } from './haptics.js';
import { levelFromTotalXp } from '../core/scoring.js';
import { CLUB_RANKS, clubRankOf, duelRankOf, rankLabel, rankArt } from '../core/club-rank.js';
import { LADDERS } from '../core/ranked.js';
import { crestArt } from '../core/clubs.js';
import { BOSS_TROPHIES, trophyArt } from '../core/showcase.js';
import { BOSSES } from '../core/bosses.js';
import { LOBBY_SLOTS, lobbyItem, cleanLobby } from '../core/backdrops.js';
import { countryList, countryName, isCountry } from '../core/countries.js';
import { ALL_OUTFITS, normaliseLook, modelFor, clipsFor, gearFor } from '../core/wardrobe.js';
import { myLobby, ownsLobby, pickLobby, buyLobby, saveCountry } from './lobby-state.js';
import { flairCard, wireFlair, bannerArt, frameArt } from './flair-view.js';
import { gearError, walletNow } from './gear-state.js';
import { CUR_ART } from './shop-ui.js';
import * as store from './store.js';

const SPORTS = ['run', 'bike', 'swim', 'gym'];
const gone = 'onerror="this.remove()"';   // art still to be painted: the colours behind it stay

// ---- the stage ------------------------------------------------------------------------------------------------

const bdVars = (x) => `--g1:${x.grad[0]};--g2:${x.grad[1]};--g3:${x.grad[2]}`;
const ribbonVars = (x) => (x.colours ? `--r1:${x.colours[0]};--r2:${x.colours[1]}` : '');
const backdropHtml = (x) => `<div class="plo-bd is-${x.id}" style="${bdVars(x)}"><img src="${x.art}" alt="" draggable="false" ${gone}></div>`;
const platformHtml = (x) => `<img class="plo-plat" src="${x.art}" alt="" draggable="false">`;
const bannerHtml = (x) => (x.art ? `<img class="plo-ban" src="${x.art}" alt="" draggable="false">` : `<span class="plo-ban is-ribbon" style="${ribbonVars(x)}"></span>`);

/** The best of a player's ladders as a rank: { ...duelRankOf, placing }. */
export function bestRank(ladders) {
  const all = Object.values(ladders || {}); const raced = all.filter((l) => Number(l.duels) > 0);
  return { ...duelRankOf(Math.max(0, ...all.map((l) => Number(l.trophies) || 0))), none: !raced.length };
}

/**
 * The stage. `lobby`: { backdrop, platform, banner }; `rank`: bestRank(); `flair`: { banner, frame } won on the boss
 * board; `mine`: with the brush, settings and the country button. mountStage() puts the character on it.
 */
export function stageHtml({ name, level, lobby, rank, country = null, club = null, flair = null, mine = false, avatarHtml = '' }) {
  const l = cleanLobby(lobby);
  const land = isCountry(country) ? `<span class="plo-chip"><b>${country}</b>${esc(countryName(country))}</span>` : '';
  return `<section class="plo${mine ? ' is-mine' : ''}" data-plo aria-label="${esc(t('prof.stageAria', { name, n: level }))}">
    <div data-plo-slot="backdrop">${backdropHtml(lobbyItem('backdrop', l.backdrop))}</div>
    ${flair?.banner ? `<img class="plo-prize" src="${bannerArt(flair.banner)}" alt="${esc(t('prof.prizeAlt', { n: flair.banner }))}" draggable="false">` : ''}
    <div data-plo-slot="platform">${platformHtml(lobbyItem('platform', l.platform))}</div>
    <div class="plo-char" data-plo-char><span class="plo-wait" data-plo-wait>${esc(t('wardrobe.loading'))}</span></div>
    <div class="plo-top">
      <div class="plo-chips">${club ? `<span class="plo-chip"><img src="${crestArt(club.crest)}" alt="">${esc(club.name)}</span>` : ''}${mine
    ? `<button type="button" class="plo-chip is-btn" data-plo-country>${country ? `<b>${country}</b>${esc(countryName(country))}` : `${svg('pin')}${esc(t('prof.addCountry'))}`}</button>` : land}</div>
      ${flair?.frame ? `<span class="plo-frame"><span class="plo-av">${avatarHtml}</span><img src="${frameArt(flair.frame)}" alt="" draggable="false"></span>` : ''}
      ${mine ? `<div class="plo-acts"><button type="button" class="plo-btn" data-plo-edit aria-label="${esc(t('prof.edit'))}">${svg('edit')}</button>
        <button type="button" class="plo-btn" data-action="open-wardrobe" aria-label="${esc(t('lobby.closet'))}">${svg('user')}</button>
        <button type="button" class="plo-btn" data-action="open-settings" aria-label="${esc(t('pg.allSettings'))}">${svg('gear')}</button></div>` : ''}
    </div>
    <div class="plo-plate"><div data-plo-slot="banner">${bannerHtml(lobbyItem('banner', l.banner))}</div>
      <img class="plo-emblem" src="${rankArt(rank)}" alt="" width="72" height="72">
      <div class="plo-txt"><h3>${esc(name)}</h3><p><span class="plo-lvl">${esc(t('prof.lvl', { n: level }))}</span>${esc(rank.none ? t('prof.unranked') : rankLabel(rank))}</p></div></div>
  </section>`;
}

// the bare body is for the wardrobe: on a profile everyone stands in a tee at least
const decent = (look, owned) => (look.outfit === 'base' && !look.premium ? { l: { ...look, outfit: 'starter-tee', gear: { ...look.gear, shoes: look.gear?.shoes || 'shoe-starter' } }, own: [...owned, 'starter-tee', 'shoe-starter'] } : { l: look, own: owned });

/** Stand the character on a stage. Returns { dispose, dress(look) }. `look`: raw, checked here; `owned`: what it may wear. */
export function mountStage(root, look, owned) {
  const host = root.querySelector('[data-plo-char]');
  let stage = null; let off = false; let now = look;
  const wait = () => root.querySelector('[data-plo-wait]');
  const dress = () => { const { l, own } = decent(now, owned); return stage?.show(modelFor(l, own), clipsFor(l), l, gearFor(l, own)).then(() => { if (!off) { wait()?.remove(); host.classList.add('is-in'); } }); };
  const fail = () => { const w = wait(); if (w) w.textContent = t('wardrobe.noGl'); };
  import('./wardrobe3d.js').then(({ mountWardrobe }) => mountWardrobe(host)).then((s) => {
    if (off) { s?.dispose(); return null; }
    stage = s;
    return stage ? dress() : fail();
  }).catch(fail);
  return { dispose() { off = true; stage?.dispose(); stage = null; }, dress(l) { now = l; return dress(); } };
}
/** Someone else's look, as it came from the server, made safe to draw: anything unknown falls back. */
export const guestLook = (raw) => { const own = [...ALL_OUTFITS, raw?.premium].filter(Boolean); return { look: normaliseLook(raw, own), owned: own }; };

// ---- the cards under it -----------------------------------------------------------------------------------------

/** Levels: the overall one with its bar (yours), and one a sport. `sport`: XP by sport; `acct`: levelFromTotalXp()-like. */
export function levelsCard({ acct = null, level, sport = {} }) {
  const p = acct && Math.round((acct.progress || 0) * 100);
  return `<section class="pr-card"><h4>${esc(t('prof.levels'))}</h4>
    ${acct ? `<div class="pr-lvl"><b>${esc(t('prof.lvl', { n: level }))}</b><span class="pr-bar" role="img" aria-label="${esc(t('pg.toLevel', { pct: p, n: level + 1 }))}"><i style="width:${p}%"></i></span><small>${esc(t('prof.toNext', { n: fmtNum(Math.round(acct.toNext || 0)) }))}</small></div>` : ''}
    <div class="pr-tiles is-4">${SPORTS.map((s) => `<div class="pr-tile">${svg(s)}<b>${levelFromTotalXp(Number(sport[s]) || 0).level}</b><small>${esc(t(`sport.${s}`))}</small></div>`).join('')}</div></section>`;
}
/** 1v1 by sport, and the club's rank. */
export function ranksBlock({ ladders = {}, club = null }) {
  const c = club?.league != null ? clubRankOf(club.league) : null;
  return `<section class="pr-card" data-pr-ranks><h4>${esc(t('pg.ranks'))}</h4>
    <div class="pr-tiles is-4">${LADDERS.map((l) => {
    const x = ladders?.[l] || {}; const r = duelRankOf(x.trophies); const raced = Number(x.duels) > 0;
    return `<div class="pr-tile is-rank${raced ? '' : ' is-off'}"><img src="${rankArt(r)}" alt="" width="52" height="52" loading="lazy"><b>${esc(raced ? rankLabel(r) : t('prof.unranked'))}</b><small>${esc(t(`ranked.ladderName.${l}`))}</small>
      ${raced ? `<span>${svg('trophy')}${fmtNum(Number(x.trophies) || 0)}</span>` : ''}</div>`;
  }).join('')}</div>
    ${club ? `<div class="pr-club"><img src="${crestArt(club.crest)}" alt="" width="44" height="44"><span><b>${esc(club.name)}</b>${c ? `<small>${esc(t('pg.rankClub'))}: ${esc(rankLabel(c))}</small>` : ''}</span>${c ? `<img src="${rankArt(c)}" alt="" width="44" height="44">` : ''}</div>` : `<p class="pr-note">${esc(t('pg.noClub'))}</p>`}</section>`;
}
/** Races won, bosses beaten, medals; and the trophies those bosses left. Null: not known (left out). */
export function winsCard({ races = null, bosses = [], medals = null }) {
  const cells = [[races, 'flag', 'prof.races'], [bosses.length, 'trophy', 'prof.bosses'], [medals, 'medal', 'prof.medals']].filter(([n]) => n != null);
  const cups = BOSS_TROPHIES.filter((b) => bosses.includes(b));
  return `<section class="pr-card"><h4>${esc(t('prof.wins'))}</h4>
    <div class="pr-tiles is-3">${cells.map(([n, ic, k]) => `<div class="pr-tile">${svg(ic)}<b>${fmtNum(Number(n) || 0)}</b><small>${esc(t(k))}</small></div>`).join('')}</div>
    ${cups.length ? `<ul class="pr-cups" aria-label="${esc(t('prof.cups'))}">${cups.map((id) => `<li><img src="${trophyArt(id)}" alt="${esc(BOSSES.find((b) => b.id === id)?.name || id)}" loading="lazy"></li>`).join('')}</ul>` : `<p class="pr-note">${esc(t('prof.noCups'))}</p>`}</section>`;
}

// ---- the picker --------------------------------------------------------------------------------------------------

const TABS = ['backdrop', 'platform', 'banner', 'prizes'];
const howTo = (x) => (x.by === 'coins' ? t('prof.howCoins', { n: fmtNum(x.cost) }) : x.by === 'rank' ? t('prof.howRank', { rank: CLUB_RANKS[x.rank].name }) : x.by === 'boss' ? t('prof.howBoss') : '');
const thumb = (x) => (x.slot === 'backdrop' ? `<span class="lo-art" style="${bdVars(x)}"><img src="${x.art.replace('.webp', '-s.webp')}" alt="" loading="lazy" draggable="false" ${gone}></span>`
  : `<span class="lo-art is-flat">${x.art ? `<img src="${x.art}" alt="" loading="lazy" draggable="false">` : `<i class="is-ribbon" style="${ribbonVars(x)}"></i>`}</span>`);

/** Change your lobby, live on the stage in `under` (the profile's root). `done`: after it closes. */
export function openLobbyPicker(under, { name, avatarHtml, done = () => {} }) {
  let tab = 'backdrop'; let look = null;   // look: the one being tried on, when it isn't yours
  const stage = () => under.querySelector('[data-plo]');   // asked each time: the profile redraws it when its data lands
  const put = (slot, id) => {
    const el = stage()?.querySelector(`[data-plo-slot="${slot}"]`); const x = lobbyItem(slot, id);
    if (el && x) el.innerHTML = slot === 'backdrop' ? backdropHtml(x) : slot === 'platform' ? platformHtml(x) : bannerHtml(x);
  };
  const putBack = () => { if (look) put(look.slot, myLobby()[look.slot]); look = null; };
  const root = openLayer('lobby-edit', { className: 'lo-layer', reuse: false, onClose: () => { putBack(); under.querySelector('.pr-screen')?.scrollTo({ top: 0 }); done(); } });
  root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
    <div class="modal lo-lobby" role="dialog" aria-modal="true" aria-labelledby="lo-title">
      ${sheetHead({ title: esc(t('prof.edit')), id: 'lo-title' })}
      <div class="lo-tabs" role="tablist" aria-label="${esc(t('prof.edit'))}">${TABS.map((k) => `<button type="button" role="tab" data-lo-tab="${k}">${esc(t(`prof.tab.${k}`))}</button>`).join('')}</div>
      <div class="lo-body" role="tabpanel" data-lo-body></div>
      <div class="lo-foot" data-lo-foot aria-live="polite"></div>
    </div>`;
  const body = root.querySelector('[data-lo-body]'); const foot = root.querySelector('[data-lo-foot]');
  // what this tab changes comes into view over the sheet: the character, or its platform and banner
  const aim = () => {
    const sc = under.querySelector('.pr-screen'); const st = stage(); if (!sc || !st) return;
    const low = tab !== 'backdrop';
    const at = st.getBoundingClientRect(); const top = sc.getBoundingClientRect().top + sc.querySelector('.sh-head').offsetHeight;
    const by = low ? at.bottom - (innerHeight - root.querySelector('.modal').offsetHeight) + 4 : at.top - top;
    sc.scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('rm') ? 'auto' : 'smooth' });
  };
  const paintFoot = () => {
    const x = look;
    foot.hidden = !x;
    if (!x) { foot.innerHTML = ''; return; }
    const poor = x.by === 'coins' && walletNow(store.getWorkouts()).coins < x.cost;
    foot.innerHTML = `<span><b>${esc(x.name)}</b><small>${esc(poor ? t('prof.poor') : howTo(x))}</small></span>${x.by === 'coins'
      ? `<button type="button" class="b2 lo-buy" data-lo-buy ${poor ? 'disabled' : ''} aria-label="${esc(t('prof.buyAria', { name: x.name, n: x.cost }))}"><img src="${CUR_ART.coins}" alt="" width="22" height="22">${fmtNum(x.cost)}</button>` : `<span class="lo-lock">${svg('lock')}</span>`}`;
  };
  const draw = () => {
    root.querySelectorAll('[data-lo-tab]').forEach((b) => { const on = b.dataset.loTab === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    if (tab === 'prizes') {
      body.innerHTML = flairCard() || `<p class="pr-note">${esc(t('flair.how'))}</p>`;
      wireFlair(body, name, avatarHtml);
    } else {
      const on = myLobby()[tab];
      body.innerHTML = `<div class="lo-grid is-${tab}">${LOBBY_SLOTS[tab].map((x) => {
        const own = ownsLobby(x); const cur = look ? look.id === x.id : on === x.id;
        return `<button type="button" class="lo-item${cur ? ' is-on' : ''}${own ? '' : ' is-locked'}" data-lo="${x.id}" aria-pressed="${on === x.id}" aria-label="${esc(own ? x.name : `${x.name}. ${howTo(x)}`)}">
          ${thumb(x)}<span class="lo-name">${esc(x.name)}</span>${on === x.id ? `<i class="lo-mark is-ok">${svg('check')}</i>` : own ? '' : x.by === 'coins' ? `<i class="lo-mark is-cost"><img src="${CUR_ART.coins}" alt="" width="14" height="14">${fmtNum(x.cost)}</i>` : `<i class="lo-mark">${svg('lock')}</i>`}</button>`;
      }).join('')}</div>`;
    }
    paintFoot();
  };
  const choose = async (x) => {
    try { await pickLobby(x); haptic('select'); } catch (e) { put(x.slot, myLobby()[x.slot]); haptic('refuse'); toast(esc(gearError(e)), { icon: svg('warn') }); }
    if (root.isConnected) redraw();
  };
  const redraw = () => { const y = body.scrollTop; draw(); body.scrollTop = y; };
  root.addEventListener('click', async (e) => {
    const tb = e.target.closest('[data-lo-tab]');
    if (tb) { if (tab !== tb.dataset.loTab) { putBack(); tab = tb.dataset.loTab; haptic('tick'); draw(); aim(); body.scrollTop = 0; } return; }
    const it = e.target.closest('[data-lo]');
    if (it) {
      const x = lobbyItem(tab, it.dataset.lo);
      putBack(); put(tab, x.id);
      if (ownsLobby(x)) { choose(x); return; }
      look = x; haptic('tick'); redraw(); return;
    }
    const buy = e.target.closest('[data-lo-buy]');
    if (!buy || buy.disabled || !look) return;
    const x = look; buy.disabled = true; buy.setAttribute('aria-busy', 'true');
    try { await buyLobby(x); look = null; haptic('select'); toast(esc(t('prof.bought', { name: x.name })), { icon: svg('check') }); await choose(x); } catch (err) {
      haptic('refuse'); toast(esc(gearError(err)), { icon: svg('warn') }); if (root.isConnected) paintFoot();
    }
  });
  root.querySelector('.lo-tabs').addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: TABS.length - 1 }[e.key]; if (!d) return;
    putBack(); tab = TABS[(TABS.indexOf(tab) + d) % TABS.length]; draw(); aim(); root.querySelector(`[data-lo-tab="${tab}"]`).focus();
  });
  draw(); aim();
  return root;
}

// ---- the country ------------------------------------------------------------------------------------------------

/** Pick your country (or none): a list with a search field. `done(code)` once it's saved. */
export function openCountryPicker(done = () => {}) {
  const root = openLayer('country', { reuse: false });
  const cur = myLobby().country;
  const rows = (q) => countryList(q).map((c) => `<li><button type="button" class="co-row${c.code === cur ? ' is-on' : ''}" data-co="${c.code}"><b>${c.code}</b><span>${esc(c.name)}</span>${c.code === cur ? svg('check') : ''}</button></li>`).join('') || `<li class="pr-note">${esc(t('prof.noMatch'))}</li>`;
  root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
    <div class="modal co-modal" role="dialog" aria-modal="true" aria-labelledby="co-title">
      ${sheetHead({ title: esc(t('prof.country')), id: 'co-title' })}
      <div class="co-top"><p>${esc(t('prof.countryNote'))}</p>
        <input class="ch-in" type="search" data-co-q placeholder="${esc(t('prof.countrySearch'))}" aria-label="${esc(t('prof.countrySearch'))}" autocomplete="off"></div>
      <ul class="co-list" data-co-list>${rows('')}</ul>
      ${cur ? `<button type="button" class="b2 is-cream co-none" data-co="">${esc(t('prof.countryNone'))}</button>` : ''}
    </div>`;
  const list = root.querySelector('[data-co-list]');
  list.querySelector('.is-on')?.scrollIntoView({ block: 'center' });
  root.querySelector('[data-co-q]').addEventListener('input', (e) => { list.innerHTML = rows(e.target.value); list.scrollTop = 0; });
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-co]'); if (!b) return;
    b.setAttribute('aria-busy', 'true');
    try { const c = await saveCountry(b.dataset.co); haptic('select'); closeLayer(root); done(c); } catch (err) { b.removeAttribute('aria-busy'); haptic('refuse'); toast(esc(/not_signed_in/.test(err?.message) ? gearError(err) : t('safety.failed')), { icon: svg('warn') }); }
  });
  return root;
}
