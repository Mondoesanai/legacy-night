// Keeps the pages themselves on the device so a refresh works with no internet. Media is handled by js/assets.js.
const V = 'ln-shell-8', SHELL = ['/', '/tv', '/remote', '/play', '/css/play.css', '/js/play.js', '/guide', '/backup', '/css/show.css', '/css/remote.css', '/fonts/archivo.woff2', '/fonts/bodoni-italic.woff2', '/js/gsap.js', '/js/qrcode.js', '/js/show.js', '/js/net.js', '/js/audio.js', '/js/assets.js', '/js/scenes.js', '/js/tv.js', '/js/remote.js', '/js/ui.js', '/js/kids.js', '/js/clock.js', '/js/world.js', '/js/flex.js', '/js/scenes2d.js', '/js/three.js', '/js/type3.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ln-shell') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api') || u.pathname.startsWith('/media')) return;
  e.respondWith((async () => { const c = await caches.open(V); try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 4000); const r = await fetch(e.request, { signal: ac.signal }); clearTimeout(t); if (r.ok) c.put(u.pathname, r.clone()); return r; } catch { return (await c.match(u.pathname)) || Response.error(); } })());
});
