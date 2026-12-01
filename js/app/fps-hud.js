// fps-hud.js: a small meter in the corner for checking how smoothly the app runs on a phone.
//
//   ?fps=1  turns it on (kept on this device, so it stays on in the home-screen app too), ?fps=0 off.
//
// It shows the frames drawn each second, the slowest frame of that second, and what the 3D base costs:
// its draw calls, its textures, and the milliseconds one redraw takes (base-gl.js cost()).

const KEY = 'moske-fps';
const q = new URLSearchParams(location.search).get('fps');
try { if (q === '1') localStorage.setItem(KEY, '1'); else if (q === '0') localStorage.removeItem(KEY); } catch { /* private mode */ }
let on = false;
try { on = localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }

if (on) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:6px;top:calc(env(safe-area-inset-top) + 4px);z-index:99999;pointer-events:none;'
    + 'font:600 11px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.65);padding:4px 6px;border-radius:6px;white-space:pre';
  document.body.appendChild(el);
  let frames = 0, worst = 0, last = performance.now(), mark = last, base = '';
  const tick = (now) => {
    const dt = now - last; last = now;
    frames++; if (dt > worst) worst = dt;
    if (now - mark >= 1000) {
      const fps = Math.round((frames * 1000) / (now - mark));
      const c = globalThis.__baseGL?.cost?.();
      if (c) base = `\n3D ${c.ms}ms  calls ${c.calls}  tex ${c.textures}\nitems ${c.items}  ${c.px[0]}x${c.px[1]}`;
      const mem = performance.memory ? `\nJS ${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB` : '';
      el.textContent = `${fps} fps  worst ${Math.round(worst)}ms${base}${mem}`;
      el.style.color = fps >= 50 ? '#9f9' : fps >= 30 ? '#ff6' : '#f77';
      frames = 0; worst = 0; mark = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
