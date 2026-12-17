// club-fixtures-view.js: club room phase 4 (17 Dec). Three things in the room that do something:
// the phone box (the club hotline: voice, a call to come over, the club chat), the news table (the day's sports
// headlines, supabase/functions/sports-news) and the photo wall (real photos from the club, 0097 club_photo_*).

import { esc } from './ui.js';
import { t, fmtDate, fmtTime, getLang } from '../core/i18n.js';
import { haptic } from './haptics.js';
import { toast } from './effects.js';
import { svg } from '../core/icons.js';
import { clubSheet } from './club-sheet.js';
import { client, currentUser } from './auth.js';
import { isDemo } from './demo.js';
import { talk } from './club-talk.js';
import { setChatMode } from './chat.js';
import { joinVoice, voiceSupported, inVoice } from './voice.js';
import { micTap, MIC_SVG } from './voice-view.js';

const rpc = async (fn, args) => {
  const c = await client();
  const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  return data;
};

// ---- the phone box: the club hotline ----------------------------------------------------------------------------

const NUDGE_KEY = 'moske-club-nudge';
const NUDGE_GAP = 10 * 60 * 1000;   // one call to the club every ten minutes, so it never turns into spam

export function openHotline({ member = true } = {}) {
  const last = Number(localStorage.getItem(NUDGE_KEY) || 0);
  const s = clubSheet('club-hotline', {
    title: esc(t('clubFix.hotline')),
    onTap: async (act) => {
      if (act === 'voice') { s.close(); micTap(() => joinVoice()); return; }
      if (act === 'chat') { s.close(); setChatMode('club'); document.dispatchEvent(new CustomEvent('moske:open-chat', { detail: null })); return; }
      if (act === 'nudge') {
        if (Date.now() - Number(localStorage.getItem(NUDGE_KEY) || 0) < NUDGE_GAP) { toast(esc(t('clubFix.nudgeWait')), { icon: svg('clock') }); return; }
        const err = await talk(t('clubFix.nudgeText'));
        if (err) { haptic('refuse'); toast(esc(t('club.err.not_member')), { icon: svg('warn') }); return; }
        try { localStorage.setItem(NUDGE_KEY, String(Date.now())); } catch { /* private mode */ }
        haptic('success'); toast(esc(t('clubFix.nudged')), { icon: svg('chat') }); s.close();
      }
    },
  });
  const wait = Date.now() - last < NUDGE_GAP;
  const row = (act, icon, title, text, off = false) => `<button type="button" class="cb-line" data-cb="${act}"${off ? ' disabled' : ''}>
      <span class="cb-line-ic">${icon === 'mic' ? MIC_SVG : svg(icon)}</span><span><b>${esc(title)}</b><small>${esc(text)}</small></span></button>`;
  s.draw(`<img class="cb-fix-art" src="icons/Items/clan-phone-box-a.webp" width="120" height="120" alt="" draggable="false">
    <div class="cb-lines">
      ${voiceSupported() && member ? row('voice', 'mic', t(inVoice() ? 'clubFix.inVoice' : 'clubFix.voice'), t('clubFix.voiceText')) : ''}
      ${member ? row('nudge', 'bell', t('clubFix.nudge'), t(wait ? 'clubFix.nudgeWait' : 'clubFix.nudgeHow'), wait) : ''}
      ${row('chat', 'chat', t('clubFix.chat'), t('clubFix.chatText'))}
    </div>`);
}

// ---- the news table ---------------------------------------------------------------------------------------------

const DEMO_NEWS = () => ['run', 'bike', 'swim', 'tri'].map((sport, i) => ({ title: t(`clubFix.demo${i + 1}`), sport, source: t('clubFix.demoSrc'), link: 'https://example.com/', at: new Date().toISOString() }));
const SPORT_ICON = { run: 'run', bike: 'bike', swim: 'swim', tri: 'trophy', sport: 'star' };

export async function openNews() {
  const s = clubSheet('club-news', { title: esc(t('clubFix.news')), cls: 'cb-news-modal' });
  let items = [];
  try {
    if (isDemo()) items = DEMO_NEWS();
    else {
      const c = await client();
      const { data, error } = await c.functions.invoke('sports-news', { body: { lang: getLang() === 'es' ? 'es' : 'en' } });
      if (error) throw error;
      items = data?.items || [];
    }
  } catch { items = null; }
  const day = fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });
  if (!items?.length) { s.draw(`<div class="cb-paper"><header><b>${esc(t('clubFix.paper'))}</b><small>${esc(day)}</small></header><p class="cb-none">${esc(t(items ? 'clubFix.noNews' : 'clubFix.offline'))}</p></div>`); return; }
  const [top, ...rest] = items;
  const when = (x) => (x.at ? `${fmtDate(x.at, { day: 'numeric', month: 'short' })} ${fmtTime(x.at)}` : '');
  const story = (x, big = false) => `<a class="cb-story${big ? ' is-top' : ''}" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">
      <span class="cb-story-tag">${svg(SPORT_ICON[x.sport] || 'star')}${esc(t(`clubFix.sport.${x.sport}`))}</span>
      <b>${esc(x.title)}</b><small>${esc(x.source)}${x.at ? ` · ${esc(when(x))}` : ''}</small></a>`;
  s.draw(`<div class="cb-paper"><header><b>${esc(t('clubFix.paper'))}</b><small>${esc(day)}</small></header>
    ${story(top, true)}<div class="cb-stories">${rest.map((x) => story(x)).join('')}</div>
    <p class="cb-paper-foot">${esc(t('clubFix.newsFoot'))}</p></div>`);
}

// ---- the photo wall ---------------------------------------------------------------------------------------------

const MAX_SIDE = 1280;
const demoPhotos = [];

/** A photo made small before it goes up: the long side at most 1280 px, JPEG, under the bucket's 1 MB. */
async function shrink(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close?.();
  for (const q of [0.82, 0.7, 0.55]) {
    const b = await new Promise((r) => cv.toBlob(r, 'image/jpeg', q));
    if (b && b.size < 1000000) return b;
  }
  throw new Error(t('clubFix.tooBig'));
}

export async function openPhotos(clubId, { lead = false, member = true } = {}) {
  const me = currentUser()?.id || 'demo-me';
  let list = [];
  const s = clubSheet('club-photos', {
    title: esc(t('clubFix.photos')), cls: 'cb-photos-modal',
    onTap: async (act, b) => {
      const id = Number(b.dataset.id);
      if (act === 'pick') { s.root.querySelector('[data-photo-file]')?.click(); return; }
      if (act === 'view') { view(list.find((p) => p.id === id)); return; }
      if (act === 'delete') {
        if (isDemo()) { demoPhotos.splice(demoPhotos.findIndex((p) => p.id === id), 1); } else {
          const path = await rpc('club_photo_delete', { p_id: id });
          const c = await client(); await c.storage.from('club-photos').remove([path]);
        }
        haptic('tick'); toast(esc(t('clubFix.deleted')), { icon: svg('check') }); await load(); return;
      }
      if (act === 'report') {
        if (!isDemo()) await rpc('club_photo_report', { p_id: id, p_note: null });
        haptic('tick'); toast(esc(t('clubFix.reported')), { icon: svg('check') }); await load();
      }
    },
    onSubmit: async (form) => {
      const file = form.elements.file.files?.[0]; if (!file) return;
      const caption = form.elements.caption.value.trim().slice(0, 80);
      const blob = await shrink(file);
      if (isDemo()) demoPhotos.unshift({ id: Date.now(), url: URL.createObjectURL(blob), caption, created_at: new Date().toISOString(), user_id: me, name: t('clubFix.you') });
      else {
        const c = await client();
        const path = `${clubId}/${crypto.randomUUID()}.jpg`;
        const up = await c.storage.from('club-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) throw up.error;
        try { await rpc('club_photo_add', { p_club: clubId, p_path: path, p_caption: caption }); } catch (err) { await c.storage.from('club-photos').remove([path]); throw err; }
      }
      haptic('success'); toast(esc(t('clubFix.added')), { icon: svg('check') }); await load();
    },
  });

  function view(p) {
    if (!p) return;
    const v = clubSheet('club-photo', { title: esc(p.caption || t('clubFix.photo')), cls: 'cb-photo-modal', onTap: (act) => { v.close(); return s.root.querySelector(`[data-cb="${act}"][data-id="${p.id}"]`)?.click(); } });
    const mine = p.user_id === me;
    v.draw(`<img class="cb-photo-big" src="${esc(p.url)}" alt="${esc(p.caption || t('clubFix.photo'))}">
      <p class="cb-photo-by">${esc(t('clubFix.by', { name: p.name || '?', date: fmtDate(p.created_at, { day: 'numeric', month: 'short' }) }))}</p>
      <div class="cb-photo-acts">${mine || lead ? `<button type="button" class="b2 is-danger" data-cb="delete">${esc(t('clubFix.delete'))}</button>` : ''}
        ${mine ? '' : `<button type="button" class="b2 is-cream" data-cb="report">${esc(t('clubFix.report'))}</button>`}</div>`);
  }

  async function load() {
    try {
      if (isDemo()) list = demoPhotos.slice();
      else {
        const rows = await rpc('club_photo_list', { p_club: clubId }) || [];
        const c = await client();
        const { data } = rows.length ? await c.storage.from('club-photos').createSignedUrls(rows.map((r) => r.path), 3600) : { data: [] };
        const url = new Map((data || []).map((x) => [x.path, x.signedUrl]));
        list = rows.map((r) => ({ ...r, url: url.get(r.path) })).filter((r) => r.url);
      }
    } catch (err) { s.fail(err); return; }
    s.draw(`${member ? `<form class="cb-card cb-photo-add" autocomplete="off">
        <input type="file" name="file" accept="image/*" data-photo-file hidden>
        <button type="button" class="b2 is-mint" data-cb="pick">${esc(t('clubFix.pick'))}</button>
        <input name="caption" maxlength="80" placeholder="${esc(t('clubFix.caption'))}" aria-label="${esc(t('clubFix.caption'))}">
        <button type="submit" class="b2 is-confirm" disabled>${esc(t('clubFix.add'))}</button>
        <p class="cb-note">${esc(t('clubFix.rules'))}</p></form>` : ''}
      ${list.length ? `<div class="cb-photo-grid">${list.map((p) => `<button type="button" class="cb-photo" data-cb="view" data-id="${p.id}">
          <img src="${esc(p.url)}" alt="${esc(p.caption || t('clubFix.photo'))}" loading="lazy">${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</button>`).join('')}</div>
        <div hidden>${list.map((p) => `<button data-cb="delete" data-id="${p.id}"></button><button data-cb="report" data-id="${p.id}"></button>`).join('')}</div>`
      : `<p class="cb-none">${esc(t('clubFix.noPhotos'))}</p>`}`);
    const f = s.root.querySelector('[data-photo-file]');
    f?.addEventListener('change', () => {
      const go = s.root.querySelector('.cb-photo-add [type="submit"]'); const pick = s.root.querySelector('[data-cb="pick"]');
      if (go) go.disabled = !f.files?.length;
      if (pick && f.files?.[0]) pick.textContent = f.files[0].name.slice(0, 24);
    });
  }
  await load();
}
