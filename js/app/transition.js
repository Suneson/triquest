// transition.js: the cover between the map and a place that takes a moment to load (like the clouds
// in base-building games, but each place its own).
//
//   'gate'      the stadium: two steel gates slide shut from the sides and meet with a thud and a puff
//               of dust, then swing back open once the stadium is up (icons/UI/race/gate-*);
//   'curtain'   the club house: two velvet curtains draw shut under their pelmet, then open
//               (icons/UI/race/curtain-*).
//
// cover(kind) resolves once it's shut; uncover() opens it and takes it away. The pictures load only
// when it's first used. With reduced motion it fades instead.

import { haptic } from './haptics.js';

const ART = (n) => new URL(`../../icons/UI/race/${n}.webp`, import.meta.url).href;
const PARTS = {
  // one side's picture, mirrored for the other, so the two halves match
  // the door has no logo, so it mirrors cleanly; the MOSKE crest is split down the middle, each door carrying
  // its half, so the bird meets the right way round when they shut (stadium-gates.csv)
  gate: { side: 'gate-door', fx: 'gate-dust', crest: 'gate-crest' },
  curtain: { side: 'curtain-left', top: 'curtain-pelmet' },
};
const SHUT_MS = { gate: 420, curtain: 520 };
const OPEN_MS = { gate: 460, curtain: 560 };
const SAFETY_MS = 4500;   // never covers the app longer than this

let el = null, safety = 0, shut = null;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// the pictures, decoded before the cover moves (a short wait at most)
const loaded = new Map();
function load(kind) {
  if (!loaded.has(kind)) {
    const names = Object.values(PARTS[kind]);
    loaded.set(kind, Promise.race([
      Promise.all(names.map((n) => { const i = new Image(); i.src = ART(n); return i.decode().catch(() => {}); })),
      new Promise((r) => setTimeout(r, 700)),
    ]));
  }
  return loaded.get(kind);
}

/** Close the cover over the app; resolves once it's shut. */
export async function cover(kind = 'gate') {
  if (!PARTS[kind]) kind = 'gate';
  if (el) return shut;
  const p = PARTS[kind];
  el = document.createElement('div');
  el.className = `tr-cover is-${kind}${calm() ? ' is-calm' : ''}`;
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--shut', `${SHUT_MS[kind]}ms`);
  el.style.setProperty('--open', `${OPEN_MS[kind]}ms`);
  const half = (k) => (p.crest ? `<u class="tr-crest is-${k}" style="background-image:url('${ART(p.crest)}')"></u>` : '');
  el.innerHTML = `<i class="tr-left" style="background-image:url('${ART(p.side)}')">${half('l')}</i><i class="tr-right"><b style="background-image:url('${ART(p.side)}')"></b>${half('r')}</i>`
    + (p.top ? `<i class="tr-top" style="background-image:url('${ART(p.top)}')"></i>` : '')
    + (p.fx ? `<i class="tr-fx" style="background-image:url('${ART(p.fx)}')"></i>` : '');
  await load(kind);
  document.body.append(el);
  void el.offsetWidth;
  el.classList.add('is-shut');
  const node = el;
  shut = new Promise((res) => setTimeout(() => {
    if (node.isConnected) { node.classList.add('is-met'); haptic(kind === 'gate' ? 'place' : 'tick'); }
    res();
  }, calm() ? 180 : SHUT_MS[kind]));
  clearTimeout(safety);
  safety = setTimeout(uncover, SAFETY_MS);
  return shut;
}

/** Open the cover and take it away. */
export async function uncover() {
  clearTimeout(safety);
  const node = el;
  if (!node) return;
  await shut;
  if (el !== node) return;
  el = null;
  // a beat shut, so the thud reads, then open
  await new Promise((r) => setTimeout(r, 120));
  node.classList.remove('is-shut');
  node.classList.add('is-open');
  const kind = node.classList.contains('is-curtain') ? 'curtain' : 'gate';
  setTimeout(() => node.remove(), (calm() ? 200 : OPEN_MS[kind]) + 60);
}
