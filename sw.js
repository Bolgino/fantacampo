// Tiene l'app sul telefono: si apre senza rete e si aggiorna quando la rete c'è.
const C = 'fantacampo-1', FILE = ['./', 'index.html', 'stile.css', 'app.js', 'logica.js', 'archivio.js', 'prova.js', 'firebase.js', 'firebase-config.js', 'archivo.woff2', 'manifest.webmanifest', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fantacampo-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(async c => {
    const gia = await c.match(e.request, { ignoreSearch: true });
    const rete = fetch(e.request).then(r => { if (r.ok) c.put(u.origin + u.pathname, r.clone()); return r; });
    if (gia) { e.waitUntil(rete.catch(() => {})); return gia; }
    return rete;
  }));
});
