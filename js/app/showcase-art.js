// showcase-art.js: the showcase's picture with its trophies standing on it. Drawn once a combination on a canvas (as
// wide as the empty showcase, taller by the trophies' headroom, its foot in the same place, so it stands where the
// empty one did) and kept as a blob URL. Until it's ready the empty showcase stands in, and a 'builds-changed'
// redraws the base when it is.

import { slotSpots, trophyArt, TROPHY_RISE } from '../core/showcase.js';

const made = new Map();   // key → blob URL, or '' while it's being drawn
const pics = new Map();   // src → Promise<HTMLImageElement>
const load = (src) => {
  if (!pics.has(src)) pics.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }));
  return pics.get(src);
};

/** The picture to show for the showcase at `src` (level `n`, facing `face`) with `list` on it. */
export function showcasePic(src, n, face, list) {
  if (!list?.length) return src;
  const key = `${src}|${list.join(',')}`;
  const url = made.get(key);
  if (url) return url;
  if (url === undefined) {
    made.set(key, '');
    Promise.all([load(src), ...list.map((id) => load(trophyArt(id)))]).then(([base, ...ts]) => {
      const W = base.naturalWidth; const H = base.naturalHeight; const top = Math.round(W * TROPHY_RISE * 0.8);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H + top;
      const g = cv.getContext('2d');
      g.drawImage(base, 0, top);
      for (const s of slotSpots(n, face)) {
        const t = ts[s.i]; if (!t) continue;
        const w = s.w * W * 1.05; const h = (t.naturalHeight * w) / t.naturalWidth;
        g.drawImage(t, s.x * W - w / 2, top + s.y * H + s.w * W * 0.12 - h, w, h);
      }
      cv.toBlob((b) => { made.set(key, URL.createObjectURL(b)); document.dispatchEvent(new CustomEvent('builds-changed')); }, 'image/webp', 0.9);
    }).catch(() => made.delete(key));
  }
  return src;
}
