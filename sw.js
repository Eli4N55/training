// Offline-Betrieb: Beim ersten Öffnen werden alle Dateien gespeichert.
// Bei Änderungen an der App die VERSION hochzählen, dann holt sich das Handy die neuen Dateien.
const VERSION = 'training-2.3.0';
const DATEIEN = ['./', 'index.html', 'style.css', 'app.js', 'logik.js', 'uebungen.js', 'vorlagen.js', 'speicher.js', 'bild.js', 'koerper.js', 'coach.js', 'steigerung.js', 'momentum.js', 'kalorien.js', 'aktiv.js', 'planer.js', 'befinden.js', 'pause.js', 'naehrwerte.js', 'suppl.js', 'erklaerung.js', 'figur.js', 'posen.js', 'mensch.js', 'mensch-m.bin', 'mensch-m.webp', 'mensch-w.bin', 'mensch-w.webp', 'scanner.js', 'zxing-reader.js', 'zxing_reader.wasm', 'lebensmittel.json', 'saira-500.woff2', 'saira-700.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('training-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const da = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('index.html') : null);
    return da || fetch(e.request);
  }));
});
