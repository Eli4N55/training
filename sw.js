// Offline-Betrieb: Beim ersten Öffnen werden alle Dateien gespeichert.
// Bei Änderungen an der App die VERSION hochzählen, dann holt sich das Handy die neuen Dateien.
const VERSION = 'training-3.4.3';
const DATEIEN = ['./', 'index.html', 'style.css', 'app.js', 'zustand.js', 'daten.js', 'bausteine.js', 'vorschlag.js', 'tageswerte.js', 'zeichnen.js', 'seite-koerper.js', 'seite-jung.js', 'seite-kalorien.js', 'lebensmittel.js', 'seite-essen.js', 'seite-suppl.js', 'seite-coach.js', 'seite-rezepte.js', 'einfuegen.js', 'seite-geraete.js', 'seite-planer.js', 'pausenuhr.js', 'seite-plan.js', 'hantel.js', 'seite-auszeit.js', 'seite-verlauf.js', 'seite-krafttest.js', 'seite-satz.js', 'wischleisten.js', 'seite-uebung.js', 'seite-training.js', 'seite-abschluss.js', 'seite-wechsel.js', 'seite-heute.js', 'abgleich.js', 'seite-freunde.js', 'freunde.js', 'postfach.js', 'kaertchen.js', 'qr.js', 'seite-einstellungen.js', 'logik.js', 'uebungen.js', 'vorlagen.js', 'speicher.js', 'geraet.js', 'bild.js', 'koerper.js', 'teilbild.js', 'standort.js', 'rueckblick.js', 'coach.js', 'steigerung.js', 'krafttest.js', 'momentum.js', 'kalorien.js', 'etappen.js', 'aktiv.js', 'planer.js', 'dauer.js', 'jung.js', 'befinden.js', 'pause.js', 'supersatz.js', 'ablauf.js', 'wischen.js', 'ersatz.js', 'stoppuhr.js', 'naehrwerte.js', 'mahlzeit.js', 'suppl.js', 'auswaerts.js', 'erklaerung.js', 'figur.js', 'posen.js', 'mensch.js', 'mensch-m.bin', 'mensch-m.webp', 'mensch-w.bin', 'mensch-w.webp', 'scanner.js', 'zxing-reader.js', 'zxing_reader.wasm', 'lebensmittel.json', 'saira-500.woff2', 'saira-700.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maske-192.png', 'icon-maske-512.png'];

// An jeder Adresse hängt die Version. So kommt jede Datei frisch vom Server, auch wenn ein Zwischenspeicher im Netz noch die alte hat.
// Sonst könnte eine Mischung aus alten und neuen Dateien gespeichert werden, und die App ginge bis zur nächsten Version nicht mehr auf.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => new Request(`${d}?${VERSION}`, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('training-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const da = await c.match(`${u.pathname}?${VERSION}`) || (e.request.mode === 'navigate' ? await c.match(`index.html?${VERSION}`) : null);
    return da || fetch(e.request);
  }));
});
