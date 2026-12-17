// club-pets-view.js: club room phase 3 (17 Dec). Tap a pet house: the pet, and its name (the leaders give it one).
// Tap the trophy shelf: the club's race wins and the bosses its members have beaten (0096 club_shelf).

import { esc } from './ui.js';
import { t, fmtNum } from '../core/i18n.js';
import { haptic } from './haptics.js';
import { clubSheet } from './club-sheet.js';
import { client } from './auth.js';
import { isDemo, demoClubList } from './demo.js';
import { clubDoc, namePet } from './club-room-state.js';
import { petOfHouse, cleanPetName, PET_NAME_MAX } from '../core/club-pets.js';
import { prizeArt } from '../core/boss-prizes.js';
import { BOSSES } from '../core/bosses.js';
import { crestArt } from '../core/clubs.js';

/** A pet house tapped: who lives there, and (for the leaders) its name to change. */
export function openPet(id, { lead = false } = {}) {
  const p = petOfHouse(id); if (!p) return;
  const kind = t(`clubPets.kind.${p.kind}`);
  const name = clubDoc()?.items?.[id]?.name || '';
  const s = clubSheet('club-pet', {
    title: esc(name || kind),
    onSubmit: (form) => {
      const v = cleanPetName(form.elements.name.value);
      namePet(id, v); haptic('success'); s.close();
    },
  });
  s.draw(`<section class="cb-card cb-pet"><img src="icons/Items/${id}-a.webp" width="160" height="160" alt="" draggable="false">
      <p>${esc(t('clubPets.lives', { kind, level: p.level }))}</p></section>
    ${lead ? `<form class="cb-card cb-pet-name"><label for="cb-pet-in">${esc(t('clubPets.name'))}</label>
      <input id="cb-pet-in" name="name" maxlength="${PET_NAME_MAX}" autocomplete="off" spellcheck="false" value="${esc(name)}" placeholder="${esc(kind)}">
      <button type="submit" class="b2 is-confirm">${esc(t('clubPets.save'))}</button></form>`
      : `<p class="cb-none">${esc(t('clubPets.onlyLead'))}</p>`}`);
}

/* the demo's shelf: the same numbers as the cells, so the lists below them aren't empty */
const DEMO = () => ({ wins: 3, ties: 1, races: 6, bossWins: 2,
  recent: demoClubList().filter((c) => c.id !== 9 /* the demo's own club */).slice(0, 3).map((c, i) => ({ week: `2026-12-0${7 - i * 2}`, club: c.name, crest: c.crest })),
  bosses: BOSSES.slice(0, 3).map((b, i) => ({ boss: b.id, n: 3 - i })) });

/** The trophy shelf: what the club has won. */
export async function openClubTrophies(clubId) {
  const s = clubSheet('club-trophies', { title: esc(t('clubPets.shelf')) });
  let d;
  try {
    if (isDemo() || !clubId) d = DEMO();
    else { const c = await client(); const r = await c.rpc('club_shelf', { p_club: clubId }); if (r.error) throw r.error; d = r.data || { recent: [], bosses: [] }; }
  } catch (e) { s.fail(e); return; }
  const cell = (label, n) => `<div class="cl-stat"><small>${esc(label)}</small><b class="data-num">${fmtNum(n || 0)}</b></div>`;
  const bossOf = (id) => BOSSES.find((b) => b.id === id);
  const bosses = (d.bosses || []).filter((b) => bossOf(b.boss));
  s.draw(`<div class="cl-stats">${cell(t('clubPets.wins'), d.wins)}${cell(t('clubPets.races'), d.races)}${cell(t('clubPets.bossWins'), d.bossWins)}</div>
    <section class="cb-card"><h3>${esc(t('clubPets.recent'))}</h3>
      ${(d.recent || []).length ? `<ul class="cb-rank">${d.recent.map((r) => `<li><img src="${crestArt(r.crest)}" width="28" height="28" alt=""><b>${esc(r.club || t('clubPets.gone'))}</b><em class="data-num">${esc(r.week || '')}</em></li>`).join('')}</ul>`
        : `<p class="cb-none">${esc(t('clubPets.noWins'))}</p>`}</section>
    <section class="cb-card"><h3>${esc(t('clubPets.bosses'))}</h3>
      ${bosses.length ? `<ul class="cb-shelf">${bosses.map((b) => `<li><img src="${prizeArt('statue', b.boss)}" width="72" height="72" alt="" loading="lazy" draggable="false"><b>${esc(bossOf(b.boss).name)}</b><em class="data-num">×${fmtNum(b.n)}</em></li>`).join('')}</ul>`
        : `<p class="cb-none">${esc(t('clubPets.noBosses'))}</p>`}</section>`);
}
