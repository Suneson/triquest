// dotfield.js: the soft dots behind the Journal, Battle, Chat and Ranks (css/dotfield.css). They drift by themselves (CSS,
// on the compositor); a tap on the screen sends a ring of brighter dots out from the finger. Stops while the app is hidden.
const MODES = ['jh-mode', 'chat-mode', 'lb-mode', 'battle-mode'];
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';   // --ease-out (css/polish.css)
let field = null;
let live = 0;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('rm');
const showing = () => MODES.some((m) => document.body.classList.contains(m));

function ring(x, y) {
  if (!field || live >= 3 || !showing()) return;
  const r = field.getBoundingClientRect();
  const el = document.createElement('i');
  el.className = 'df-ring';
  el.style.left = `${x - r.left}px`; el.style.top = `${y - r.top}px`;
  field.append(el); live++;
  const still = calm();
  const a = el.animate(still
    ? [{ opacity: 0.7 }, { opacity: 0 }]
    : [{ transform: 'scale(0.35)', opacity: 0.9 }, { transform: 'scale(1.5)', opacity: 0 }],
  { duration: still ? 400 : 900, easing: EASE });
  a.onfinish = a.oncancel = () => { el.remove(); live--; };
}

/** Put the dots in (once). */
export function wireDotfield() {
  const app = document.querySelector('.app');
  if (!app || field) return;
  field = document.createElement('div');
  field.className = 'dotfield'; field.setAttribute('aria-hidden', 'true');
  app.prepend(field);
  app.addEventListener('pointerdown', (e) => { if (e.isPrimary) ring(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('visibilitychange', () => field.classList.toggle('is-still', document.hidden));
}
