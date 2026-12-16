// sw.js — offline-first service worker. Precaches the app shell and serves
// cache-first, falling back to the network (and to index.html for navigations).

const CACHE = 'triquest-v359';
// pictures, models, fonts and the 3D library: kept across versions (see the fetch handler)
const ASSETS_CACHE = 'triquest-assets';
const checked = new Set();   // assets checked with the server while this worker runs
const ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './css/theme.css',
  './css/styles.css',
  './css/tabs.css',
  './css/journal.css',
  './css/chat.css',
  './css/backdrop.css',
  './css/shop.css',
  './css/market.css',
  './css/chests.css',
  './css/wardrobe.css',
  './css/gels.css',
  './css/coffee.css',
  './css/upgrade.css',
  './css/ranked.css',
  './css/battle.css',
  './css/events.css',
  './css/bluff.css',
  './css/kit-shop.css',
  './css/siege.css',
  './css/battle-pass.css',
  './icons/Builders/face-blue.webp',
  './icons/Builders/face-red.webp',
  './icons/Builders/face-green.webp',
  './icons/Builders/face-gold.webp',
  './css/polish.css',
  './css/transition.css',
  './css/art.css',
  './css/notify.css',
  './css/dock.css',
  './css/profile.css',
  './icons/Pixelart/NEW/UI/clock-plate.webp',
  './icons/Pixelart/NEW/UI/talk-plate.webp',
  './icons/Pixelart/NEW/UI/talk-plate-down.webp',
  './icons/Market/shop/quilt-gym.webp',
  './icons/Market/shop/quilt-bike.webp',
  './icons/Market/shop/quilt-run.webp',
  './icons/Market/shop/quilt-swim.webp',
  './icons/Market/stock/restock.webp',
  './icons/Market/stock/out-of-stock.webp',
  './icons/Pixelart/NEW/UI/close-plate.webp',
  './icons/Pixelart/NEW/UI/close-plate-down.webp',
  './icons/Pixelart/NEW/UI/sheet-handle.webp',
  './icons/AnimatedRewards/still/Common.webp',
  './icons/AnimatedRewards/still/Uncommon.webp',
  './icons/AnimatedRewards/still/Rare.webp',
  './icons/AnimatedRewards/still/Legendary.webp',
  './icons/AnimatedRewards/still/Mythic.webp',
  './icons/AnimatedRewards/still/Common-open-2.webp',
  './icons/AnimatedRewards/still/Uncommon-open-2.webp',
  './icons/AnimatedRewards/still/Rare-open-2.webp',
  './icons/AnimatedRewards/still/Legendary-open-2.webp',
  './icons/AnimatedRewards/still/Mythic-open-2.webp',
  './fonts/libre-franklin-latin.woff2',
  './fonts/libre-franklin-latin-ext.woff2',
  './fonts/figtree-latin.woff2',
  './fonts/figtree-latin-ext.woff2',
  './icons/trainer/portrait.png',
  './icons/trainer/full.png',
  './icons/logo.png',
  './icons/UI/brand/logo-line.webp',
  './icons/UI/brand/logo.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',

  // the bundled scripts main.js needs on start (tools/build.mjs writes this list)
  // dist:start
  './js/dist/c-2T2C6ZEC.js',
  './js/dist/c-3QHZEY3B.js',
  './js/dist/c-3ULUDB7H.js',
  './js/dist/c-4FF6VHJP.js',
  './js/dist/c-52S6EJ4H.js',
  './js/dist/c-54IDRR4V.js',
  './js/dist/c-5DW7FDC7.js',
  './js/dist/c-5VCPOYJD.js',
  './js/dist/c-76YW4VX7.js',
  './js/dist/c-7SLQPDQL.js',
  './js/dist/c-A3CB5CPD.js',
  './js/dist/c-AB2LOL74.js',
  './js/dist/c-BZRVLCYS.js',
  './js/dist/c-EEJ5EK62.js',
  './js/dist/c-EOKEOL5N.js',
  './js/dist/c-G6BQ5QUY.js',
  './js/dist/c-GVW744DB.js',
  './js/dist/c-GYUGNLDQ.js',
  './js/dist/c-HANWQSM5.js',
  './js/dist/c-IH65CKHG.js',
  './js/dist/c-IPPHZHJF.js',
  './js/dist/c-JJVZEIZG.js',
  './js/dist/c-KHHLKQGI.js',
  './js/dist/c-LSG35IS3.js',
  './js/dist/c-M7SOQNNM.js',
  './js/dist/c-NOBZ3CCJ.js',
  './js/dist/c-NVIVG7LB.js',
  './js/dist/c-OPKUCS3G.js',
  './js/dist/c-QKXLII7E.js',
  './js/dist/c-QYHNWZYX.js',
  './js/dist/c-RCJXG2GB.js',
  './js/dist/c-RL77TTD5.js',
  './js/dist/c-SIBDLGQZ.js',
  './js/dist/c-T3D5GIS4.js',
  './js/dist/c-UG7PKIBH.js',
  './js/dist/c-VHNSBD2M.js',
  './js/dist/c-VUAM6MHL.js',
  './js/dist/c-VYBAJUJP.js',
  './js/dist/c-XSZN5HE6.js',
  './js/dist/c-Y4G4I3WK.js',
  './js/dist/c-YITNLPNF.js',
  './js/dist/c-YZXRJLWO.js',
  './js/dist/c-ZLOPB75I.js',
  './js/dist/main.js',
  // dist:end
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache (GitHub Pages sends max-age=600),
  // so a new version never precaches the old files
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// The gym's items were repainted under their old names in v315, with new footprints: a phone coming from an older
// version drops its copies of them, once, so it doesn't draw the old pictures at the new sizes.
async function dropRepainted(keys) {
  if (!keys.some((k) => Number(/^triquest-v(\d+)$/.exec(k)?.[1]) < 315)) return;
  const c = await caches.open(ASSETS_CACHE);
  await Promise.all((await c.keys()).filter((r) => /\/icons\/(room-items\/)?Items\/[^/]*-lv\d/.test(r.url)).map((r) => c.delete(r)));
}

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => dropRepainted(keys).then(() => keys))
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== ASSETS_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  // clips and sounds (the reward chests) stream with Range requests: the browser
  // and the server handle those, and a partial response can't be cached anyway
  if (request.headers.has('range') || /\.(webm|mp4|mov|mp3|m4a)$/i.test(url.pathname)) return;

  // Pictures, models, fonts and the vendored 3D library: straight from their own cache (ASSETS_CACHE,
  // kept across versions), no wait on the network. Each is checked with the server once while this
  // worker runs (a cheap 304 when it hasn't changed), in the background; a changed one shows from
  // the next launch. Before, every deploy started an empty cache and the phone fetched every picture
  // and model again.
  if (sameOrigin && /\/(icons|models|fonts|vendor)\//.test(url.pathname)) {
    e.respondWith(caches.open(ASSETS_CACHE).then(async (c) => {
      const fresh = () => fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
        if (res.ok && res.status === 200) c.put(request, res.clone());
        return res;
      });
      // (or this version's precache, for the few it lists, so the first launch offline still has them)
      const hit = (await c.match(request)) || (await caches.match(request));
      const first = !checked.has(url.href);
      checked.add(url.href);
      if (!hit) return fresh();
      if (first) e.waitUntil(fresh().catch(() => {}));
      return hit;
    }).catch(() => fetch(request)));
    return;
  }

  // The bundle's shared chunks (js/dist/c-<hash>.js) never change under their name: a new build makes new
  // names. So they come straight from the cache, with no check with the server.
  if (sameOrigin && /\/js\/dist\/c-[A-Za-z0-9]+\.js$/.test(url.pathname)) {
    e.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
      return res;
    })));
    return;
  }

  // Network-first for same-origin app code so updates always apply when online;
  // cache is the offline fallback. (Avoids the stale-asset trap of cache-first.)
  // no-cache revalidates with the server every time (a cheap 304 when nothing
  // changed), so a deploy applies on the next load instead of up to 10 min later.
  // A navigation can't be re-made with options; it revalidates on reload anyway.
  if (sameOrigin) {
    const net = request.mode === 'navigate' ? fetch(request) : fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    e.respondWith(
      net
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
          return res;
        })
        .catch(() => caches.match(request).then((c) => c || (request.mode === 'navigate' ? caches.match('./index.html') : Promise.reject(new Error('offline')))))
    );
    return;
  }

  // The server's data (Supabase) always straight from the network, never from a cache.
  if (/\.supabase\.(co|in)$/.test(url.hostname)) return;

  // Cross-origin (e.g. CDN): cache-first.
  e.respondWith(caches.match(request).then((c) => c || fetch(request)));
});
