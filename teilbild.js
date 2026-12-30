// Training als Bild zum Teilen. Gezeichnet wird auf dem Gerät mit canvas, nichts davon geht ins Netz.
// d = { titel, tag, farbe, werte: [[Zahl, Einheit]], best: [Text], ueb: [[Name, Text]] }, alles fertiger Text. Körpergewicht und Essen gehören hier nicht hinein.
const B = 1080, RAND = 72, BREIT = B - 2 * RAND, SCHRIFT = "Saira, 'SF Compact', -apple-system, system-ui, sans-serif";
export const UEBMAX = 12, BESTMAX = 3;
// Höhe der einzelnen Teile. So wird das Bild nur so hoch, wie es sein muss, mindestens aber quadratisch.
export function masse(d) {
  const best = Math.min(d.best.length, BESTMAX) + (d.best.length > BESTMAX ? 1 : 0), ueb = Math.min(d.ueb.length, UEBMAX) + (d.ueb.length > UEBMAX ? 1 : 0);
  const kachel = 320, gold = kachel + (d.werte.length ? 220 : 0), liste = gold + (best ? 112 + best * 54 + 40 : 0);
  return { kachel, gold, liste, best, ueb, h: Math.max(B, liste + ueb * 66 + 130) };
}
// Kürzt mit Punkten, bis der Text passt
export function passend(c, t, max) { if (c.measureText(t).width <= max) return t; let n = t.length; while (n > 1 && c.measureText(`${t.slice(0, n).trimEnd()}…`).width > max) n--; return `${t.slice(0, n).trimEnd()}…`; }
function eckig(c, x, y, b, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath(); c.fill(); }
export function zeichne(d) {
  const m = masse(d), l = document.createElement('canvas'), c = l.getContext('2d'); l.width = B; l.height = m.h; if (!c) return null;
  const schreib = (t, x, y, px, f, { dick = 700, max = BREIT, an = 'left' } = {}) => { c.font = `${dick} ${px}px ${SCHRIFT}`; c.fillStyle = f; c.textAlign = an; const s = passend(c, t, max); c.fillText(s, x, y); return c.measureText(s).width; };
  c.textBaseline = 'alphabetic'; c.fillStyle = '#000'; c.fillRect(0, 0, B, m.h); c.fillStyle = d.farbe; c.fillRect(0, 0, B, 14);
  schreib(d.tag, RAND, 124, 36, '#a2a7a9', { dick: 500 }); schreib(d.titel, RAND, 214, 78, '#f2efe6'); schreib('Training geschafft', RAND, 270, 36, '#3ed285');
  const n = d.werte.length, w = (BREIT - (n - 1) * 24) / n;
  d.werte.forEach(([z, e], i) => { const x = RAND + i * (w + 24); c.fillStyle = '#15181a'; eckig(c, x, m.kachel, w, 180, 28); schreib(z, x + w / 2, m.kachel + 100, 84, '#f2efe6', { an: 'center', max: w - 24 }); schreib(e, x + w / 2, m.kachel + 148, 34, '#a2a7a9', { dick: 500, an: 'center', max: w - 24 }); });
  if (m.best) {
    c.fillStyle = '#2b2208'; eckig(c, RAND, m.gold, BREIT, 88 + m.best * 54, 28); schreib(d.best.length === 1 ? 'Neuer Bestwert' : `${d.best.length} neue Bestwerte`, RAND + 32, m.gold + 58, 40, '#ffc933', { max: BREIT - 64 });
    d.best.slice(0, BESTMAX).concat(d.best.length > BESTMAX ? [`und ${d.best.length - BESTMAX} weitere`] : []).forEach((t, i) => schreib(t, RAND + 32, m.gold + 112 + i * 54, 34, '#f2efe6', { dick: 500, max: BREIT - 64 }));
  }
  d.ueb.slice(0, UEBMAX).forEach(([name, t], i) => {
    const y = m.liste + i * 66 + 44, b = schreib(t, B - RAND, y, 34, '#a2a7a9', { dick: 500, an: 'right', max: BREIT * 0.45 }); schreib(name, RAND, y, 36, '#f2efe6', { dick: 500, max: BREIT - b - 28 });
    c.fillStyle = '#202326'; c.fillRect(RAND, y + 20, BREIT, 2);
  });
  if (d.ueb.length > UEBMAX) schreib(`und ${d.ueb.length - UEBMAX} weitere`, RAND, m.liste + UEBMAX * 66 + 44, 34, '#a2a7a9', { dick: 500 });
  return l;
}
