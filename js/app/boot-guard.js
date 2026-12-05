// boot-guard.js: the app never gets stuck crashing on start.
//
// A phone kills a page that asks for more memory than it may have, and Safari then shows "A problem
// repeatedly occurred". A start that never finished is remembered here: the next one draws the base lighter
// (bootTier 1: one picture loading at a time, no GPU-compressed copies, the map's small tiles only), and if
// that dies too, the one after draws it lighter still (bootTier 2, still three.js: the old picture-by-picture
// base was the heavier one, so it's never the fallback). A start counts as finished once the
// app has run 20 seconds, or was put away normally. A week later the full base is tried again.
//
// Imported first by main.js, so it runs before anything heavy loads.

const KEY = 'moske-boot';
const WEEK = 7 * 864e5;
let s = { open: false, tier: 0, at: 0, crashes: 0 };
try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
const crashed = !!s.open;
if (crashed) { s.crashes += 1; s.tier = Math.min(2, s.tier + 1); s.at = Date.now(); }
else if (s.tier && Date.now() - s.at > WEEK) { s.tier = 0; s.crashes = 0; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } };

/** 0: the full base; 1: the light base; 2: the light base after two crashed starts (both in three.js). */
export const bootTier = s.tier;
/** Whether the last start died before it finished (to say so once). */
export const crashedLast = crashed;

s.open = true; save();
const fine = () => { if (!s.open) return; s.open = false; save(); };
setTimeout(fine, 20000);
addEventListener('pagehide', fine);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') fine(); });
