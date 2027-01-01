// Barcode-Scan mit der Kamera. Die Kamera läuft nur, solange der Scanner offen ist.
import { eanOk } from './logik.js';

// Das Lesemodul ist groß und kommt erst bei Bedarf. Die Kamera wartet nie darauf.
let bereit;
export function vorbereiten() {
  return bereit ||= import('./zxing-reader.js').then(async m => {
    await m.prepareZXingModule({ overrides: { locateFile: d => new URL(`./${d}`, import.meta.url).href }, fireImmediately: true }); return m;
  }).catch(e => { bereit = null; throw e; });
}
const OPT = { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 1 };

// QR-Codes von Freunden haben eigene Einstellungen. So sucht der Scan fürs Essen nur nach Strichcodes und bleibt gleich schnell.
const OPTQR = { formats: ['QRCode'], tryHarder: true, tryRotate: true, tryInvert: true, maxNumberOfSymbols: 1 };

async function lies(bild, qr) {
  const { readBarcodes } = await vorbereiten();
  if (qr) return (await readBarcodes(bild, OPTQR)).find(r => r.isValid !== false && r.text)?.text || null;
  for (const r of await readBarcodes(bild, OPT)) {
    const c = String(r.text || '').replace(/\D/g, '');
    if (r.isValid !== false && eanOk(c)) return c.length === 12 ? `0${c}` : c;
  }
  return null;
}

export async function ausFoto(datei, qr = false) {
  await vorbereiten();
  const url = URL.createObjectURL(datei);
  try {
    const img = new Image(); img.src = url; await img.decode();
    for (const kante of [1600, 900, 2600]) {
      const f = Math.min(1, kante / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
      const code = await lies(x.getImageData(0, 0, c.width, c.height), qr); if (code) return code;
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}

// Zuerst das Bild, dann der Rest: Zoom, Licht und Lesen kommen nebenbei dazu, sobald sie fertig sind.
// passt: Sagt zu einem gelesenen Code false, wenn er nicht gemeint ist. Dann sucht die Kamera weiter.
export async function starte(video, { gefunden, zeitUm, licht, da, fehler, qr = false, passt = () => true }) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('Keine Kamera'), { name: 'NotFoundError' });
  const holen = navigator.mediaDevices.getUserMedia({
    audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } },
  });
  const laden = vorbereiten(); laden.catch(() => {}); const strom = await holen;
  const spur = strom.getVideoTracks()[0]; let aus = false, uhr, lampe = false;
  const stopp = () => { if (aus) return; aus = true; clearTimeout(uhr); strom.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  video.muted = true; video.setAttribute('playsinline', ''); video.addEventListener('playing', () => { if (!aus) da?.(); }, { once: true }); video.srcObject = strom; video.play().catch(() => {});
  (async () => {
    const k = spur.getCapabilities?.() || {};
    if (k.torch) licht?.(async () => { lampe = !lampe; await spur.applyConstraints({ advanced: [{ torch: lampe }] }).catch(() => {}); return lampe; });
    // Doppelter Zoom: So passt der Abstand zur Schärfe der Hauptkamera. Erst wenn das Bild läuft, sonst bremst er auf dem iPhone womöglich den Start
    if (video.readyState < 2) await new Promise(ok => video.addEventListener('playing', ok, { once: true }));
    if (!aus && !qr && k.zoom?.max >= 2) await spur.applyConstraints({ advanced: [{ zoom: 2 }] }).catch(() => {});
  })();
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const ende = Date.now() + 60000; let letzter = null;
  const runde = async () => {
    if (aus) return;
    if (document.hidden) { stopp(); zeitUm?.(); return; }
    if (Date.now() > ende) { stopp(); zeitUm?.(); return; }
    const b = video.videoWidth, h = video.videoHeight;
    if (b && h) {
      const qb = Math.round(qr ? Math.min(b, h) : b * 0.92), qh = qr ? qb : Math.round(Math.min(h * 0.6, b * 0.6)), f = Math.min(1, 1000 / qb);
      c.width = Math.round(qb * f); c.height = Math.round(qh * f);
      x.drawImage(video, (b - qb) / 2, (h - qh) / 2, qb, qh, 0, 0, c.width, c.height);
      try {
        const code = await lies(x.getImageData(0, 0, c.width, c.height), qr);
        // Zwei gleiche Lesungen hintereinander, damit kein falscher Code durchrutscht. Ein QR-Code prüft sich selbst, da reicht eine.
        if (code && (qr ? code !== letzter && passt(code) : code === letzter) && !aus) { stopp(); gefunden(code); return; }
        letzter = code || letzter;
      } catch { /* nächstes Bild */ }
    }
    if (!aus) uhr = setTimeout(runde, 110);
  };
  laden.then(runde, e => { if (!aus) { stopp(); fehler?.(e); } });
  return stopp;
}
