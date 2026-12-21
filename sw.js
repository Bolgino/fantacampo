// Con la rete si usa sempre la versione più recente; senza rete (o se ci mette più di 3 secondi) quella salvata.
const C = 'fantacampo-11', FILE = ['./', 'index.html', 'stile.css', 'app.js', 'logica.js', 'archivio.js', 'disegni.js', 'firebase.js', 'firebase-config.js', 'server-avvisi.js', 'archivo.woff2', 'londrina.woff2', 'manifest.webmanifest', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fantacampo-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pulito = u.origin + u.pathname;
  e.respondWith(caches.open(C).then(async c => {
    const gia = await c.match(pulito), rete = fetch(pulito, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(pulito, r.clone()); return r; });
    if (!gia) return rete;
    e.waitUntil(rete.catch(() => {}));
    return Promise.race([rete.then(r => r.ok ? r : gia, () => gia), new Promise(r => setTimeout(() => r(gia), 3000))]);
  }));
});
// Un tocco sull'avviso apre l'app, o la porta davanti se è già aperta
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : clients.openWindow('./'))); });
// Avviso dal server (anche ad app chiusa)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.titolo || 'Fantacampo', { body: d.testo || 'Novità nella tua lobby.', tag: d.tag || undefined, renotify: !!d.tag, icon: 'icona-192.png', badge: 'icona-192.png' }));
});
