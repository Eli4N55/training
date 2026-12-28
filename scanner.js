// Barcode-Scan mit der Kamera. Die Kamera läuft nur, solange der Scanner offen ist.
import { readBarcodes, prepareZXingModule } from './zxing-reader.js';
import { eanOk } from './logik.js';

let bereit;
export function vorbereiten() {
  return bereit ||= prepareZXingModule({
    overrides: { locateFile: d => new URL(`./${d}`, import.meta.url).href },
    fireImmediately: true,
  }).catch(e => { bereit = null; throw e; });
}
const OPT = { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 1 };

async function lies(bild) {
  for (const r of await readBarcodes(bild, OPT)) {
    const c = String(r.text || '').replace(/\D/g, '');
    if (r.isValid !== false && eanOk(c)) return c.length === 12 ? `0${c}` : c;
  }
  return null;
}

export async function ausFoto(datei) {
  await vorbereiten();
  const url = URL.createObjectURL(datei);
  try {
    const img = new Image(); img.src = url; await img.decode();
    for (const kante of [1600, 900, 2600]) {
      const f = Math.min(1, kante / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
      const code = await lies(x.getImageData(0, 0, c.width, c.height)); if (code) return code;
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}

export async function starte(video, { gefunden, zeitUm, licht }) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('Keine Kamera'), { name: 'NotFoundError' });
  const laden = vorbereiten();
  const strom = await navigator.mediaDevices.getUserMedia({
    audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } },
  });
  const spur = strom.getVideoTracks()[0]; let aus = false, uhr, lampe = false;
  const stopp = () => { if (aus) return; aus = true; clearTimeout(uhr); strom.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  try {
    const k = spur.getCapabilities?.() || {};
    // Doppelter Zoom: So passt der Abstand zur Schärfe der Hauptkamera
    if (k.zoom?.max >= 2) await spur.applyConstraints({ advanced: [{ zoom: 2 }] }).catch(() => {});
    if (k.torch) licht?.(async () => { lampe = !lampe; await spur.applyConstraints({ advanced: [{ torch: lampe }] }).catch(() => {}); return lampe; });
    video.srcObject = strom; video.muted = true; video.setAttribute('playsinline', ''); await video.play().catch(() => {});
    await laden;
  } catch (e) { stopp(); throw e; }
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const ende = Date.now() + 60000; let letzter = null;
  const runde = async () => {
    if (aus) return;
    if (document.hidden) { stopp(); zeitUm?.(); return; }
    if (Date.now() > ende) { stopp(); zeitUm?.(); return; }
    const b = video.videoWidth, h = video.videoHeight;
    if (b && h) {
      const qb = Math.round(b * 0.92), qh = Math.round(Math.min(h * 0.6, b * 0.6)), f = Math.min(1, 1000 / qb);
      c.width = Math.round(qb * f); c.height = Math.round(qh * f);
      x.drawImage(video, (b - qb) / 2, (h - qh) / 2, qb, qh, 0, 0, c.width, c.height);
      try {
        const code = await lies(x.getImageData(0, 0, c.width, c.height));
        // Zwei gleiche Lesungen hintereinander, damit kein falscher Code durchrutscht
        if (code && code === letzter && !aus) { stopp(); gefunden(code); return; }
        letzter = code || letzter;
      } catch { /* nächstes Bild */ }
    }
    if (!aus) uhr = setTimeout(runde, 110);
  };
  runde();
  return stopp;
}
