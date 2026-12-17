// club-base-view.js: the club's windows: the bank, the level at the statue, the shop, the gel stand and the coffee shop,
// your bag, and another club's profile. The numbers are js/core/club-base.js and club-buffs.js; the server decides
// (club-base-state.js).

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { toast, playAccept, playLevelUp, confetti, prefersReducedMotion } from './effects.js';
import { haptic } from './haptics.js';
import { closeAllLayers } from './nav.js';
import { clubSheet, coins } from './club-sheet.js';
import { clubBase, clubBank, giveCoins, buyForClub, levelUpClub, buyBuff, myBuffs, buffWeek, refreshClubBase, onClubBase } from './club-base-state.js';
import { clubState, clubLead, joinClub, refreshClub } from './clubs-state.js';
import { clubProfile, savedClubs, saveClub, startClubVisit, clubChallenges, challengeClub } from './club-visit-state.js';
import { clubElo } from '../core/club-rank.js';
import * as R from '../core/club-base.js';
import { BUFFS, COUNTERS, buffBp } from '../core/club-buffs.js';
import { placeableById } from '../core/placement.js';
import { roomCopy } from '../core/room-art.js';
import { swatch } from '../core/floor-paint.js';
import { CLUB_RULES, crestArt } from '../core/clubs.js';
import { gearState, serverNow } from './gear-state.js';
import { friendRow } from './social.js';

const thingName = (id) => (R.shopItem(id)?.mat ? t(`floorPaint.mat.${R.shopItem(id).mat}`) : t(`cp.item.${id}`));
const thingArt = (id, level) => {
  const x = R.shopItem(id); if (x?.mat) return swatch(x.mat);
  const it = placeableById(id); const tier = COUNTERS[id] ? R.counterTier(id, level) : 1;
  return roomCopy(it.art({ face: it.face || 'a', levels: { hall: level, run: level, gels: tier, coffee: tier, items: { [id]: R.machineLevel(id, level) } } }));
};
const statue = (level) => placeableById('hall-statue').art({ face: 'a', levels: { hall: level } });
/** How long ago, in words. */
export function ago(at, now = serverNow()) {
  const m = Math.max(0, Math.round((now - Date.parse(at)) / 6e4));
  return m < 1 ? t('clubBase.ago.now') : m < 60 ? t('clubBase.ago.m', { n: m }) : m < 1440 ? t('clubBase.ago.h', { n: Math.floor(m / 60) }) : t('clubBase.ago.d', { n: Math.floor(m / 1440) });
}

// ---- the bank -------------------------------------------------------------------------------

export function openBank() {
  let bank = null; let tab = 'week'; let pick = 100;
  const s = clubSheet('club-bank', { title: esc(t('clubBase.bank.title')), onTap: (act, b) => {
    if (act === 'tab') { tab = b.dataset.v; haptic('tick'); draw(); return null; }
    if (act === 'step') { pick = Number(b.dataset.v); haptic('select'); draw(); return null; }
    if (act === 'give') {
      return giveCoins(pick).then((r) => { bank = r; haptic('success'); playAccept(); toast(esc(t('clubBase.bank.thanks', { n: fmtNum(pick) })), { icon: svg('check') }); draw(); });
    }
    return null;
  } });
  const draw = () => {
    if (!bank) return;
    const mine = Number(gearState().wallet?.coins) || 0; const left = R.GIVE_WEEK - bank.given_week;
    const steps = R.GIVE_STEPS.filter((n) => n <= left);
    if (!steps.includes(pick)) pick = steps[0] || 0;
    const rows = bank[tab];
    const entry = (r) => {
      const what = r.kind === 'gift' ? t('clubBase.bank.gave', { name: r.name }) : r.kind === 'level' ? t('clubBase.bank.level', { n: r.item }) : thingName(r.item);
      return `<li><span><b>${esc(what)}</b><small>${esc(r.kind === 'gift' ? ago(r.at) : `${r.name} · ${ago(r.at)}`)}</small></span><em class="data-num${r.coins < 0 ? ' is-out' : ''}">${r.coins < 0 ? '−' : '+'}${fmtNum(Math.abs(r.coins))}</em></li>`;
    };
    s.draw(`
      <section class="cb-card cb-vault">
        <div class="cb-vault-n">${coins(bank.coins)}</div>
        <p>${esc(t('clubBase.bank.share', { pct: R.SHARE_BP / 100, n: fmtNum(bank.share_week) }))}</p>
      </section>
      <section class="cb-card"><h3>${esc(t('clubBase.bank.give'))}</h3>
        ${pick ? `<div class="cb-steps" role="group" aria-label="${esc(t('clubBase.bank.give'))}">${steps.map((n) => `<button type="button" data-cb="step" data-v="${n}" aria-pressed="${n === pick}">${fmtNum(n)}</button>`).join('')}</div>
        <button type="button" class="b2 is-confirm cb-wide" data-cb="give" ${mine < pick ? 'disabled' : ''}>${esc(t('clubBase.bank.giveBtn', { n: fmtNum(pick) }))}</button>` : ''}
        <p class="cb-note">${esc(pick ? t('clubBase.bank.have', { n: fmtNum(mine), left: fmtNum(left) }) : t('clubBase.bank.full'))}</p>
      </section>
      <section class="cb-card"><header class="cb-row-h"><h3>${esc(t('clubBase.bank.givers'))}</h3>
        <div class="cb-tabs" role="tablist">${['week', 'all'].map((v) => `<button type="button" role="tab" data-cb="tab" data-v="${v}" aria-selected="${v === tab}">${esc(t(`clubBase.bank.${v}`))}</button>`).join('')}</div></header>
        ${rows.length ? `<ol class="cb-rank">${rows.map((r, i) => `<li><span class="cb-n data-num">${i + 1}</span><b>${esc(r.name)}</b>${coins(r.coins)}</li>`).join('')}</ol>` : `<p class="cb-none">${esc(t('clubBase.bank.noGivers'))}</p>`}
      </section>
      <section class="cb-card"><h3>${esc(t('clubBase.bank.recent'))}</h3>
        ${bank.recent.length ? `<ul class="cb-log">${bank.recent.map(entry).join('')}</ul>` : `<p class="cb-none">${esc(t('clubBase.bank.nothing'))}</p>`}
      </section>`);
  };
  clubBank().then((b) => { bank = b; draw(); }).catch((e) => s.fail(e));
}

// ---- the level, at the statue ------------------------------------------------------------------

export function openLevel() {
  let off = null;
  const s = clubSheet('club-level', { title: esc(t('clubBase.level.title')), onClose: () => off?.(), onTap: (act, b) => {
    if (act === 'up') {
      const r = b.getBoundingClientRect();
      return levelUpClub().then((x) => {
        haptic('levelUp'); playLevelUp();
        if (!prefersReducedMotion()) confetti(r.left + r.width / 2, r.top, 70);
        toast(esc(x.build ? t('clubBase.level.started', { n: x.build.to, left: buildLeft(x.build) }) : t('clubBase.level.done', { n: x.level })), { icon: svg(x.build ? 'clock' : 'star') });
      });
    }
    if (act === 'give') { haptic('tick'); openBank(); }
    if (act === 'scene') { haptic('tick'); s.close(); import('./scenery-view.js').then((m) => m.openScenery()); }
    return null;
  } });
  const draw = () => {
    const b = clubBase(); const next = b.level + 1; const cost = R.costOf(next); const opens = cost ? R.opensAt(next) : null;
    const have = Math.min(1, (b.coins || 0) / (cost || 1)); const lead = clubLead();
    if (b.build) {
      const total = R.hoursOf(b.build.to) * 36e5; const done = Math.min(1, Math.max(0, 1 - (Date.parse(b.build.until) - serverNow()) / (total || 1)));
      s.draw(`
      <section class="cb-card cb-statues">
        <figure><img src="${statue(b.level)}" alt="" draggable="false"><figcaption>${esc(t('drill.level', { n: b.level }))}</figcaption></figure>
        ${svg('chevron')}<figure class="is-next is-building"><img src="${statue(b.build.to)}" alt="" draggable="false"><figcaption>${esc(t('drill.level', { n: b.build.to }))}</figcaption></figure>
      </section>
      <section class="cb-card cb-pay cb-build"><h3>${svg('clock')} ${esc(t('clubBase.level.building', { n: b.build.to }))}</h3>
        <div class="cb-meter is-build" role="img" aria-label="${esc(t('clubBase.level.leftAria', { left: buildLeft(b.build) }))}" style="--f:${done.toFixed(3)}"><i></i><b class="data-num" data-cb-left>${esc(buildLeft(b.build))}</b></div>
        <p class="cb-note">${esc(t('clubBase.level.buildNote'))}</p>
      </section>
      <button type="button" class="cb-link" data-cb="scene">${esc(t('scenery.btn'))}</button>`);
      return;
    }
    s.draw(`
      <section class="cb-card cb-statues">
        <figure><img src="${statue(b.level)}" alt="" draggable="false"><figcaption>${esc(t('drill.level', { n: b.level }))}</figcaption></figure>
        ${cost ? `${svg('chevron')}<figure class="is-next"><img src="${statue(next)}" alt="" draggable="false"><figcaption>${esc(t('drill.level', { n: next }))}</figcaption></figure>` : ''}
      </section>
      ${cost ? `<section class="cb-card"><h3>${esc(t('clubBase.level.opens', { n: next }))}</h3>
        <ul class="cb-opens">
          ${R.hoursOf(next) ? `<li>${svg('clock')}<span>${esc(t('clubBase.level.takes', { h: R.hoursOf(next) }))}</span></li>` : ''}
          ${opens.size ? `<li>${svg('home')}<span>${esc(t('clubBase.level.size', { n: opens.size }))}</span></li>` : ''}
          <li>${svg('star')}<span>${esc(t('clubBase.level.walls'))}</span></li>
          ${opens.items.map((id) => `<li><img src="${thingArt(id, next)}" width="64" height="64" alt="" loading="lazy" draggable="false"><span>${esc(thingName(id))}${R.GIVEN[id] ? ` <i>${esc(t('clubBase.level.free'))}</i>` : ''}</span></li>`).join('')}
        </ul></section>
      <section class="cb-card cb-pay">
        <div class="cb-meter" role="img" aria-label="${esc(t('clubBase.level.of', { n: fmtNum(b.coins), of: fmtNum(cost) }))}" style="--f:${have.toFixed(3)}"><i></i><b class="data-num">${fmtNum(b.coins)} / ${fmtNum(cost)}</b></div>
        ${lead ? `<button type="button" class="b2 is-confirm cb-wide" data-cb="up" ${b.coins >= cost ? '' : 'disabled'}>${esc(t('clubBase.level.up', { n: next }))}</button>` : `<p class="cb-note">${esc(t('clubBase.level.leaders'))}</p>`}
        ${b.coins >= cost && lead ? '' : `<button type="button" class="b2 is-cream cb-wide" data-cb="give">${esc(t('clubBase.bank.give'))}</button>`}
      </section>` : `<section class="cb-card"><p class="cb-note">${esc(t('clubBase.level.top'))}</p></section>`}
      <button type="button" class="cb-link" data-cb="scene">${esc(t('scenery.btn'))}</button>`);
  };
  off = onClubBase(draw);
  draw(); refreshClubBase();
  // the timer ticks while the sheet is open; when it runs out the level lands
  const tick = setInterval(() => {
    if (!s.box?.isConnected) { clearInterval(tick); return; }
    const b = clubBase(); const el = s.box.querySelector('[data-cb-left]');
    if (!b.build && el) { draw(); return; }
    if (el && b.build) el.textContent = buildLeft(b.build);
  }, 30e3);
}

/** Time left on a build, "3h 20m" or "1d 4h". */
export function buildLeft(build) {
  const min = Math.max(1, Math.ceil((Date.parse(build.until) - serverNow()) / 6e4)); const h = Math.floor(min / 60);
  return h >= 24 ? t('bd.leftD', { d: Math.floor(h / 24), h: h % 24 }) : t('bd.leftH', { h, m: min % 60 });
}

// ---- the club's shop ------------------------------------------------------------------------------

let shopTab = R.SHOP_GROUPS[0];
export function openClubShop(tab = shopTab) {
  shopTab = tab; let off = null;
  const s = clubSheet('club-shop', { title: esc(t('clubBase.shop.title')), cls: 'cb-shop', onClose: () => off?.(), onTap: (act, b) => {
    if (act === 'tab') { shopTab = b.dataset.v; haptic('tick'); draw(); s.box.scrollTop = 0; return null; }
    if (act === 'give') { haptic('tick'); openBank(); return null; }
    if (act === 'buy') {
      const id = b.dataset.v;
      return buyForClub(id).then(() => { haptic('success'); playAccept(); toast(esc(t(R.shopItem(id).mat ? 'clubBase.shop.gotFloor' : 'clubBase.shop.got', { name: thingName(id) })), { icon: svg('check') }); });
    }
    return null;
  } });
  const draw = () => {
    const b = clubBase(); const lead = clubLead();
    const rank = (x) => (b.items.includes(x.id) ? 2 : x.level > b.level ? 1 : 0);
    const card = (x) => {
      const why = R.whyNotBuy({ id: x.id, level: b.level, coins: b.coins, owned: b.items, lead: true }); const name = thingName(x.id);
      const buy = `<button type="button" class="cb-price${why ? ' is-short' : ''}" data-cb="buy" data-v="${x.id}" ${why ? 'disabled' : ''} aria-label="${esc(t('clubBase.shop.buyAria', { name, n: fmtNum(x.cost) }))}">${coins(x.cost)}</button>`;
      const foot = why === 'club:owned' ? `<span class="cb-tag is-ok">${svg('check')}${esc(t('clubBase.shop.owned'))}</span>`
        : why === 'club:level_low' ? `<span class="cb-tag">${svg('lock')}${esc(t('drill.level', { n: x.level }))}</span>`
          : lead ? buy : `<span class="cb-tag">${coins(x.cost)}</span>`;
      return `<li class="cb-thing${why === 'club:level_low' ? ' is-locked' : ''}"><span class="cb-pic${x.mat ? ' is-floor' : ''}"><img src="${thingArt(x.id, b.level)}" alt="" loading="lazy" draggable="false"></span><b>${esc(name)}</b>${foot}</li>`;
    };
    const list = R.CLUB_SHOP.filter((x) => x.group === shopTab).sort((x, y) => rank(x) - rank(y) || x.level - y.level);
    s.draw(`<div class="cb-shop-top"><button type="button" class="cb-purse" data-cb="give" aria-label="${esc(t('clubBase.bank.aria', { n: fmtNum(b.coins) }))}"><small>${esc(t('clubBase.bank.title'))}</small>${coins(b.coins)}</button>
        <div class="cb-tabs" role="tablist">${R.SHOP_GROUPS.map((g) => `<button type="button" role="tab" data-cb="tab" data-v="${g}" aria-selected="${g === shopTab}">${esc(t(`clubBase.shop.${g}`))}</button>`).join('')}</div></div>
      ${lead ? '' : `<p class="cb-note">${esc(t('clubBase.shop.leaders'))}</p>`}
      <ul class="cb-grid">${list.map(card).join('')}</ul>`);
  };
  off = onClubBase(draw);
  draw(); refreshClubBase();
}

// ---- the gel stand and the coffee shop ----------------------------------------------------------------

const pct = (bp) => `+${fmtNum(bp / 100)}%`;
const leftText = (until) => { const m = Math.max(1, Math.ceil((Date.parse(until) - serverNow()) / 6e4)); return m >= 60 ? t('clubBase.buff.h', { n: Math.ceil(m / 60) }) : t('clubBase.buff.m', { n: m }); };
export function openCounter(item) {
  const { kind } = COUNTERS[item]; let off = null;
  const s = clubSheet(`club-${kind}`, { title: esc(t(`cp.item.${item}`)), onClose: () => off?.(), onTap: (act, b) => {
    if (act !== 'buy') return null;
    const x = BUFFS.find((y) => y.id === b.dataset.v);
    return buyBuff(x.id).then(() => { haptic('success'); playAccept(); toast(esc(t('clubBase.buff.on', { pct: pct(x.bp), n: x.hours })), { icon: svg('bolt') }); });
  } });
  const draw = () => {
    const { level } = clubBase(); const now = myBuffs(); const on = now.find((h) => h.kind === kind); const wk = buffWeek(kind);
    const mine = Number(gearState().wallet?.coins) || 0;
    const row = (x) => {
      const name = t(`clubBase.buff.name.${x.id}`); const active = on?.id === x.id; const locked = x.level > level;
      const act = active ? `<span class="cb-tag is-ok">${svg('clock')}${esc(leftText(on.until))}</span>`
        : locked ? `<span class="cb-tag">${svg('lock')}${esc(t('drill.level', { n: x.level }))}</span>`
          : `<button type="button" class="cb-price" data-cb="buy" data-v="${x.id}" ${on || wk.had >= wk.of || mine < x.cost ? 'disabled' : ''} aria-label="${esc(t('clubBase.shop.buyAria', { name, n: x.cost }))}">${coins(x.cost)}</button>`;
      return `<li class="cb-card${active ? ' is-on' : ''}${locked ? ' is-locked' : ''}"><img src="${x.art}" width="96" height="96" alt="" draggable="false"><span><b>${esc(name)}</b><small><strong>${pct(x.bp)}</strong> ${esc(t('clubBase.buff.km', { n: x.hours }))}</small></span>${act}</li>`;
    };
    s.draw(`<p class="cb-note">${esc(t('clubBase.buff.how'))}</p>
      <ul class="cb-buffs">${BUFFS.filter((x) => x.kind === kind).map(row).join('')}</ul>
      <p class="cb-note">${esc(on ? t('clubBase.buff.one') : t('clubBase.buff.week', { n: wk.had, of: wk.of }))}${now.length ? ` ${esc(t('clubBase.buff.total', { pct: pct(buffBp(now, serverNow())) }))}` : ''}</p>`);
  };
  off = onClubBase(draw);
  draw();
}

// ---- your bag: what you wear, and what you hold --------------------------------------------------------

export function openBag() {
  const row = (act, pic, name, note) => `<button type="button" class="cb-card cb-go" data-cb="${act}"><img src="${pic}" width="96" height="96" alt="" draggable="false"><span><b>${esc(name)}</b><small>${esc(note)}</small></span>${svg('chevron')}</button>`;
  const s = clubSheet('club-bag', { title: esc(t('clubBase.bag.title')), onTap: (act) => {
    haptic('tick'); s.close();
    if (act === 'closet') import('./wardrobe-view.js').then((m) => m.openWardrobe());
    if (act === 'items') import('./gear-view.js').then((m) => m.openInventory());
    return null;
  } });
  const now = myBuffs();
  s.draw(`${row('closet', 'icons/Pixelart/GEAR/btn-wardrobe.webp', t('wardrobe.title'), t('clubBase.bag.closet'))}
    ${row('items', 'icons/Pixelart/GEAR/btn-inventory.png', t('gear.inventory'), t('clubBase.bag.items'))}
    ${now.length ? `<p class="cb-note">${esc(t('clubBase.buff.total', { pct: pct(buffBp(now, serverNow())) }))}</p>` : ''}`);
}

// ---- another club ---------------------------------------------------------------------------------------

/** A club's profile: who it is, save it, visit it, join it. `c`: its id, or a profile already read. */
export function openClubProfile(c) {
  let p = c && typeof c === 'object' ? c : null; const id = p ? p.id : c; let chal = null;   // your club's challenges, once read
  const s = clubSheet('club-profile', { title: esc(t('clubBase.visit.title')), onTap: (act) => {
    if (act === 'save') {
      return saveClub(id, !p.saved).then(() => {
        p = { ...p, saved: !p.saved }; haptic('tick');
        toast(esc(t(p.saved ? 'clubBase.visit.saved' : 'clubBase.visit.unsaved', { name: p.name })), { icon: svg('star') });
        document.dispatchEvent(new CustomEvent('clubs-saved')); draw();
      });
    }
    if (act === 'challenge') {
      return challengeClub(p).then(() => { haptic('success'); toast(esc(t('clubBase.ch.sent', { name: p.name })), { icon: svg('bolt') }); return clubChallenges(); })
        .then((x) => { chal = x; draw(); });
    }
    if (act === 'go') { haptic('tick'); closeAllLayers(); startClubVisit(p); document.dispatchEvent(new CustomEvent('dg-show-base')); return null; }
    if (act === 'join') return joinClub(p).then((r) => { haptic('success'); toast(esc(r === 'joined' ? t('club.joined') : t('club.f.sent', { name: p.name })), { icon: svg('check') }); s.close(); });
    return null;
  } });
  const member = (m) => `<li><button type="button" data-athlete="${esc(m.user_id)}" data-name="${esc(m.display_name)}"><span class="lb-avatar" aria-hidden="true">${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : esc(m.display_name.charAt(0).toUpperCase())}</span><b>${esc(m.display_name)}</b>${friendRow(m.user_id)?.status === 'accepted' ? `<em>${esc(t('clubBase.visit.friend'))}</em>` : ''}<small>${esc(t(`club.cr.role.${m.role === 'owner' || m.role === 'co_leader' ? m.role : 'member'}`))}</small></button></li>`;
  // a leader of another club challenges this one to the next race; what a win or a loss would move, like chess's Elo
  const challengeCard = () => {
    if (!inClub() || !chal) return '';
    const mine = clubState().board?.league; const theirs = Number(p.points);
    const odds = Number.isFinite(mine) && Number.isFinite(theirs)
      ? `<p class="cb-elo"><span class="is-win">${esc(t('clubBase.ch.win', { n: clubElo(mine, theirs, 1) }))}</span><span class="is-loss">${esc(t('clubBase.ch.loss', { n: Math.abs(clubElo(mine, theirs, 0)) }))}</span></p>` : '';
    const x = chal.find((y) => y.club?.id === p.id);
    const busy = chal.some((y) => y.status === 'accepted');
    const btn = x ? `<p class="cb-note">${svg('bolt')} ${esc(t(x.status === 'accepted' ? 'clubBase.ch.on' : x.mine ? 'clubBase.ch.waiting' : 'clubBase.ch.theyAsked'))}</p>`
      : !clubLead() ? `<p class="cb-note">${esc(t('clubBase.ch.leaders'))}</p>`
      : busy ? `<p class="cb-note">${esc(t('clubBase.ch.busy'))}</p>`
      : `<button type="button" class="b2 is-confirm cb-wide" data-cb="challenge">${svg('bolt')} ${esc(t('clubBase.ch.btn'))}</button>`;
    return `<section class="cb-card cb-chal"><h3>${esc(t('clubBase.ch.title'))}</h3><p>${esc(t('clubBase.ch.how'))}</p>${odds}${btn}</section>`;
  };
  const inClub = () => !!clubState().board;
  const draw = () => {
    const full = p.count >= CLUB_RULES.maxMembers; const inOne = !!clubState().board;
    s.draw(`<section class="cb-card cb-club"><img src="${crestArt(p.crest)}" width="88" height="88" alt="">
        <div><h3>${esc(p.name)}</h3><p>${esc(t('drill.level', { n: p.level }))}</p><p>${svg('friend')} ${p.count}/${CLUB_RULES.maxMembers} <i></i> ${svg('trophy')} ${fmtNum(Number(p.trophies) || 0)}</p></div>
        <img class="cb-club-st" src="${statue(p.level)}" width="96" height="96" alt="" draggable="false"></section>
      ${p.mine ? '' : `<div class="cb-acts">
        ${p.open ? `<button type="button" class="b2 cb-wide" data-cb="go">${svg('home')} ${esc(t('clubBase.visit.go'))}</button>` : `<p class="cb-note">${svg('lock')} ${esc(t('clubBase.visit.private'))}</p>`}
        ${!inOne && p.open && !full ? `<button type="button" class="b2 is-confirm cb-wide" data-cb="join">${esc(t(p.privacy === 'open' ? 'club.join' : 'club.f.ask'))}</button>` : ''}
        <button type="button" class="b2 is-cream cb-wide" data-cb="save" aria-pressed="${!!p.saved}">${svg('star')} ${esc(t(p.saved ? 'clubBase.visit.unsave' : 'clubBase.visit.save'))}</button></div>${challengeCard()}`}
      ${p.members ? `<section class="cb-card"><h3>${esc(t('club.cr.members'))}</h3><ul class="cb-mems">${p.members.map(member).join('')}</ul></section>` : ''}`);
  };
  if (p) draw(); else clubProfile(id).then((x) => { p = x; draw(); }).catch((e) => s.fail(e));
  // from the Ranks tab your club may not be read yet: read it, then the challenges
  (clubState().ready ? Promise.resolve() : refreshClub()).then(() => (inClub() ? clubChallenges() : null))
    .then((x) => { if (x) { chal = x; if (p) draw(); } }).catch((e) => console.warn('challenges', e));
}

/** The clubs on your list, as a strip of crests for the club finder; '' with none. */
export async function savedStrip() {
  try {
    const list = await savedClubs();
    return list.length ? `<h4>${esc(t('clubBase.visit.list'))}</h4><ul>${list.map((c) => `<li><button type="button" data-cb-club="${c.id}"><img src="${crestArt(c.crest)}" width="52" height="52" alt=""><span>${esc(c.name)}</span></button></li>`).join('')}</ul>` : '';
  } catch (e) { console.warn('saved clubs', e); return ''; }
}
