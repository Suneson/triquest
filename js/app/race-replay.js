// race-replay.js: a club race played back in 3D (bluff3d.js), full screen: the weekend's km climb, the lead swings as it
// did (the race's chart, every 6 hours), and once it's over the finish with who made their call and who slipped. Skip
// jumps to the end. Without 3D or with reduced motion the score goes straight to its end.

import { esc } from './ui.js';
import { openLayer, closeLayer } from './nav.js';
import { haptic } from './haptics.js';
import { confetti, prefersReducedMotion } from './effects.js';
import { t, fmtNum } from '../core/i18n.js';
import { SPORTS, relay, topCast, raceVerdict, leadChanges } from '../core/bluff.js';
import { ART, pic, short, nameOf, bodyOf, charOf, teamName, teamArt, sportArt, sportsOf } from './race-cast.js';

const SLICE = 950;   // ms a 6-hour step takes
const still = () => prefersReducedMotion() || document.body.classList.contains('rm');
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const day = (h) => t(`rc.day.${h <= 24 ? 'fri' : h <= 48 ? 'sat' : 'sun'}`);
const clone = (x) => Object.fromEntries(Object.entries(x || {}).map(([k, v]) => [k, Number(v?.km ?? v) || 0]));

/** `s`: a race's state (race_state(), race_open() or the practice's). */
export function openReplay(s) {
  const { race } = s; const [a, b] = race.teams; const sports = sportsOf(race); const tri = sports.length > 1;
  let road = null; let gone = false; let fast = still(); let finale = false;
  const root = openLayer('race-replay', { className: 'gear-layer bl-layer', reuse: false, onClose: () => { gone = true; road?.dispose(); } });
  // under the race, everyone's km: two columns, counting up with the film; the one on the course lit
  const kmOf = (p) => Object.values(p.km || {}).reduce((n, x) => n + (Number(x) || 0), 0);
  const ins = [a, b].map((q) => q.players.filter((p) => p.spot === 'in').sort((x, y) => kmOf(y) - kmOf(x)));
  const most = Math.max(1, ...ins.flat().map(kmOf));
  const rows = ins.map((list, i) => `<ul class="is-${i ? 'them' : 'us'}">${list.map((p) => `<li data-k="${esc(p.key)}"${p.key === s.me?.key ? ' class="is-me"' : ''}>
    <b>${esc(short(nameOf(p, s.me?.key)))}</b><strong class="data-num"><span>0</span><small>${esc(t('bl.unit.km'))}</small></strong><i><u></u></i></li>`).join('')}</ul>`).join('');
  root.innerHTML = `<div class="fh-screen bl-screen"><div class="bl rc-film"><div class="rc-film-stage"><div class="bl-road" data-rp-road></div>
    <div class="rc-film-top"><div class="rc-film-score">${[a, b].map((x, i) => `<div class="is-${i ? 'them' : 'us'}">${pic(teamArt(x))}<b>${esc(teamName(x))}</b><strong data-rp-n="${i}">0</strong></div>`).join(`<span data-rp-day>${esc(t('rc.day.fri'))}</span>`)}
      <div class="rc-film-tug" aria-hidden="true"><i data-rp-tug></i><span></span></div></div>
      ${tri ? `<ul class="rc-film-tri" data-rp-tri>${sports.map((x) => `<li data-sp="${x}">${pic(sportArt(x), '', t(`bl.sport.${x}`))}<b data-i="0">0</b><i></i><b data-i="1">0</b></li>`).join('')}</ul>` : ''}</div>
    <p class="rc-film-say" data-rp-say role="status"></p></div>
    <div class="rc-film-km"><div class="rc-film-cols">${rows}</div>
    <button type="button" class="b2 is-cream rc-film-skip" data-rp-skip>${esc(t('bl.skip'))}</button></div></div></div>`;
  const $ = (n) => root.querySelector(`[data-rp-${n}]`);
  const kmRow = new Map([...root.querySelectorAll('.rc-film-km li')].map((li) => [li.dataset.k, li]));
  const endKm = { us: clone(a.sports), them: clone(b.sports) };
  const lit = (keys) => { for (const [k, li] of kmRow) li.classList.toggle('is-on', keys.includes(k)); };
  const close = () => closeLayer(root);
  $('skip').onclick = () => { haptic('tick'); if (finale || $('skip').dataset.end) { if ($('skip').dataset.end) close(); else road?.skip(); } else fast = true; };

  const score = (us, them) => {
    const v = raceVerdict(us, them); const total = (x) => fmtNum(Math.round(x[sports[0]] * 10) / 10);
    const put = (el, n) => { if (el.textContent !== n) el.textContent = n; };
    put(root.querySelector('[data-rp-n="0"]'), tri ? String(v.us) : total(us)); put(root.querySelector('[data-rp-n="1"]'), tri ? String(v.them) : total(them));
    if (tri) for (const x of sports) { const li = root.querySelector(`[data-sp="${x}"]`); li.className = `is-${v.held[x]}`; put(li.querySelector('[data-i="0"]'), fmtNum(us[x])); put(li.querySelector('[data-i="1"]'), fmtNum(them[x])); }
    [us, them].forEach((now, i) => {   // each racer's km: theirs, as far along as their club is
      const all = i ? endKm.them : endKm.us; const share = Object.fromEntries(sports.map((x) => [x, all[x] > 0 ? Math.min(1, now[x] / all[x]) : 1]));
      for (const p of ins[i]) {
        const li = kmRow.get(p.key); if (!li) continue;
        const n = Object.entries(p.km || {}).reduce((sum, [x, k]) => sum + (Number(k) || 0) * (share[x] ?? 1), 0);
        put(li.querySelector('span'), fmtNum(Math.round(n * 10) / 10)); li.querySelector('u').style.transform = `scaleX(${Math.min(1, n / most).toFixed(3)})`;
      }
    });
    { const sum = (x) => sports.reduce((n, q) => n + (Number(x[q]) || 0), 0); const u = sum(us); const all = u + sum(them);   // the clubs' km side by side
      const tug = root.querySelector('[data-rp-tug]'); if (tug) tug.style.transform = `scaleX(${(all > 0 ? u / all : 0.5).toFixed(3)})`; }
    const d = sports.reduce((sum, x) => sum + (us[x] - them[x]) / Math.max(us[x], them[x], 1), 0) / sports.length;
    return Math.max(-0.9, Math.min(0.9, d * 1.6));
  };
  const say = (text, to = '') => {
    const el = $('say'); if (!el) return; el.className = `rc-film-say is-${to}`; el.textContent = text;
    if (!still()) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  };
  const man = ({ p, sport }) => ({ key: p.key, sport, body: bodyOf(p), char: charOf(p, sport), tag: `<span class="bl-call"><i>${esc(short(nameOf(p, s.me?.key)))}</i>${p.banana ? pic(`${ART}/banana.webp`) : ''}</span>` });
  const me = s.me && a.players.some((p) => p.key === s.me.key) ? { key: s.me.key, points: 0 } : null;
  const cast = [a, b].map((x) => { const all = relay(x.players); return all.length > 3 ? topCast(x, me) : all; });

  (async () => {
    try { road = await (await import('./bluff3d.js')).mountRoad($('road'), { still: still(), map: s.map || 'village', clear: () => { const top = root.querySelector('.rc-film-top'); return top ? top.getBoundingClientRect().bottom - $('road').getBoundingClientRect().top : 58; } }); } catch { road = null; }
    if (gone) { road?.dispose(); return; }
    if (!road) root.querySelector('.rc-film').classList.add('is-flat');
    const chart = (race.chart || []).filter((x) => x.them).map((x) => ({ h: x.h, us: clone(x.us), them: clone(x.them) }));
    const over = !!race.won; const end = { us: clone(a.sports), them: clone(b.sports) };
    // Friday swims, Saturday rides, Sunday runs in a triathlon; one sport: its racers hand over a day each
    const onAt = (h) => cast.map((l) => { const i = h <= 24 ? 0 : h <= 48 ? 1 : 2; return (l.find((x) => tri && x.sport === SPORTS[i]) || l[Math.min(i, l.length - 1)])?.p.key; });
    const show = (h, ahead) => { const on = onAt(h); lit(on); if (!road) return; road.show(cast.map((l, i) => l.filter((x) => x.p.key === on[i]).map(man)), { on, ahead }); };
    const zero = Object.fromEntries(sports.map((x) => [x, 0])); let was = { h: 0, us: zero, them: zero }; let lead = null; let i = 0;
    show(1, 0); await road?.ready();
    const swaps = new Map(sports.flatMap((x) => leadChanges(chart, x).map((c) => [`${x}:${chart.findIndex((q) => q.h >= c.h)}`, c])));
    for (const c of chart) {
      if (gone || fast) break;
      $('day').textContent = day(c.h); show(c.h, score(c.us, c.them));
      const t0 = performance.now();
      while (!gone && !fast) {   // the numbers climb through the step
        const k = Math.min(1, (performance.now() - t0) / SLICE); const mix = (x, y) => Object.fromEntries(sports.map((q) => [q, Math.round((x[q] + (y[q] - x[q]) * k) * (q === 'swim' ? 2 : 1)) / (q === 'swim' ? 2 : 1)]));
        score(mix(was.us, c.us), mix(was.them, c.them)); if (k === 1) break; await wait(40);
      }
      const swap = sports.map((x) => swaps.get(`${x}:${i}`) && [x, swaps.get(`${x}:${i}`)]).find(Boolean);
      const now = raceVerdict(c.us, c.them).lead;
      if (swap && !fast) { haptic('tick'); say(tri ? t(`rc.film.swap.${swap[1].to}`, { sport: t(`bl.sport.${swap[0]}`) }) : t(`rc.film.lead.${swap[1].to}`), swap[1].to); } else if (!lead && now !== 'tie' && !fast) say(t(`rc.film.first.${now}`), now);
      if (now !== 'tie') lead = now; was = c; i += 1;
    }
    if (gone) return;
    const ahead = score(end.us, end.them); lit(over ? [] : onAt(68)); $('day').textContent = day(68);
    const sign = over ? t(`bl.won.${race.won}`) : '';
    if (over && road && !fast) {
      finale = true; road.hold(); road.show(cast.map((l) => l.map(man)), { on: cast.map((l) => l[0]?.p.key), all: true, sign, wait: [true, true] }); await road.ready();
      if (gone) return;
      await road.finale({ won: race.won, ends: new Map([...a.players, ...b.players].filter((p) => p.end).map((p) => [p.key, p.end])), say: () => {}, count: () => {}, gap: () => {},
        on: (key, e) => { haptic(e.slip ? 'refuse' : 'tick'); if (e.made || e.slip) road?.tag(key)?.insertAdjacentHTML('afterbegin', `<span class="bl-bubble is-end">${pic(`${ART}/${e.made ? 'made' : 'caught'}.webp`)}</span>`); } });
      finale = false;
    } else if (road) road.show(cast.map((l) => l.map(man)), over ? { won: race.won, sign } : { on: onAt(68), ahead });
    if (gone) return;
    const by = (() => { const sum = (x) => sports.reduce((n, q) => n + (Number(x[q]) || 0), 0); return fmtNum(Math.round(Math.abs(sum(end.us) - sum(end.them)))); })();
    say(over ? (tri ? sign : t(`rc.film.by.${race.won}`, { n: by })) : t(`rc.film.now.${race.lead}`), over ? race.won : race.lead);
    const x = $('skip'); x.dataset.end = '1'; x.textContent = t('sheet.close'); x.classList.remove('is-cream');
    if (over && race.won === 'us') { haptic('win'); if (!still()) confetti(innerWidth / 2, innerHeight * 0.45); }
  })();
  return root;
}
