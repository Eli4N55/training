// Training als Bild zum Teilen. Gezeichnet wird auf dem Gerät mit canvas, nichts davon geht ins Netz.
// d = { art, titel, tag, koerper, rot: [Muskel], namen: [Text], werte: [[Zahl, Einheit]], best: [Text], ueb: [[Name, Text]] }, alles fertiger Text. Körpergewicht und Essen gehören hier nicht hinein.
// art muskeln: nur Figur und Muskelnamen, keine Zahl außer Datum und Dauer. art zahlen: dazu Werte, Bestwerte und Übungen.
const B = 1080, RAND = 72, BREIT = B - 2 * RAND, SCHRIFT = "-apple-system, system-ui, 'Inter Display', sans-serif", HOCH = 1350;
const HELL = '#f2efe6', LEISE = '#a2a7a9', KONTUR = '#0e1113';
export const UEBMAX = 12, BESTMAX = 3;
// Höhe der einzelnen Teile. So wird das Bild nur so hoch, wie es sein muss, mindestens aber im Format 4:5.
export function masse(d) {
  if (d.art === 'muskeln') return { figur: 270, fh: 850, h: HOCH };
  const best = Math.min(d.best.length, BESTMAX) + (d.best.length > BESTMAX ? 1 : 0), ueb = Math.min(d.ueb.length, UEBMAX) + (d.ueb.length > UEBMAX ? 1 : 0);
  const fest = 270 + 40 + (d.werte.length ? 200 : 0) + (best ? 88 + best * 54 + 36 : 0) + ueb * 66 + 48 + 60, fh = Math.max(560, Math.min(760, HOCH - fest)), kachel = 270 + fh + 40, gold = kachel + (d.werte.length ? 200 : 0), liste = gold + (best ? 88 + best * 54 + 36 : 0);
  return { figur: 270, fh, kachel, gold, liste, best, ueb, h: Math.max(HOCH, liste + ueb * 66 + 108) };
}
// Kürzt mit Punkten, bis der Text passt
export function passend(c, t, max) { if (c.measureText(t).width <= max) return t; let n = t.length; while (n > 1 && c.measureText(`${t.slice(0, n).trimEnd()}…`).width > max) n--; return `${t.slice(0, n).trimEnd()}…`; }
// Namen auf höchstens so viele Zeilen verteilen, der Rest steht als „und 2 weitere“ da
export function zeilen(c, namen, max, viele = 2) {
  for (let n = namen.length; n > 0; n--) {
    const l = [...namen.slice(0, n), ...(n < namen.length ? [`und ${namen.length - n} weitere`] : [])], z = [''];
    for (const x of l) { const t = z.at(-1) ? `${z.at(-1)}${x.startsWith('und ') ? ' ' : ', '}${x}` : x; if (c.measureText(t).width <= max || !z.at(-1)) z[z.length - 1] = t; else { z[z.length - 1] += x.startsWith('und ') ? '' : ','; z.push(x); } }
    if (z.length <= viele) return z;
  }
  return [];
}
function eckig(c, x, y, b, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath(); c.fill(); }
// Eine Ansicht der Figur, mitte in x, oben in y, Höhe h. Trainierte Muskeln sind alle im selben Rot.
function figur(c, t, rot, x, y, h, farbe) {
  const s = h / 1640, P = d => new Path2D(d), an = Object.entries(t.m).filter(([k]) => k && rot.includes(k)).map(([, d]) => P(d)), rand = P(t.rand);
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
  const strich = (p, f, b) => { c.strokeStyle = f; c.lineWidth = b; c.stroke(p); }, fuell = (p, f) => { c.fillStyle = f; c.fill(p); };
  strich(rand, '#474e54', 9); fuell(rand, '#1b2024'); strich(P(t.linien), '#474e54', 3);
  for (const d of Object.values(t.m)) { const p = P(d); fuell(p, '#30373c'); strich(p, '#0e1113', 4); }
  c.save(); c.shadowColor = `${farbe}bf`; c.shadowBlur = 34; for (const p of an) fuell(p, farbe); c.restore();
  for (const p of an) { fuell(p, farbe); strich(p, KONTUR, 4); }
  strich(P(t.fasern), 'rgba(0,0,0,.2)', 3); fuell(P(t.licht), 'rgba(255,255,255,.1)'); fuell(P(t.schatten), 'rgba(0,0,0,.14)');
  c.restore();
}
export function zeichne(d) {
  const m = masse(d), l = document.createElement('canvas'), c = l.getContext('2d'); l.width = B; l.height = m.h; if (!c) return null;
  const schrift = (px, dick = 700) => { c.font = `${dick} ${px}px ${SCHRIFT}`; };
  const schreib = (t, x, y, px, f, { dick = 700, max = BREIT, an = 'left' } = {}) => { schrift(px, dick); c.fillStyle = f; c.textAlign = an; const s = passend(c, t, max); c.fillText(s, x, y); return c.measureText(s).width; };
  c.textBaseline = 'alphabetic'; c.fillStyle = '#0b0d0e'; c.fillRect(0, 0, B, m.h);
  const mitte = m.figur + m.fh / 2, schein = c.createRadialGradient(B / 2, mitte, 0, B / 2, mitte, 720); schein.addColorStop(0, d.rot.length ? `${d.farbe}30` : 'rgba(120,135,145,.2)'); schein.addColorStop(1, 'rgba(11,13,14,0)'); c.fillStyle = schein; c.fillRect(0, 0, B, m.h);
  let px = 88; schrift(px); while (px > 56 && c.measureText(d.titel).width > BREIT) schrift(px -= 4);
  schreib(d.art === 'muskeln' && d.dauer ? `${d.tag}, ${d.dauer}` : d.tag, B / 2, 104, 36, LEISE, { dick: 500, an: 'center' }); schreib(d.titel, B / 2, 200, px, HELL, { an: 'center' });
  const weit = Math.min(250, m.fh * 0.29); figur(c, d.koerper.v, d.rot, B / 2 - weit, m.figur, m.fh, d.farbe); figur(c, d.koerper.h, d.rot, B / 2 + weit, m.figur, m.fh, d.farbe);
  if (d.art === 'muskeln') {
    schrift(46); const z = zeilen(c, d.namen, BREIT), y = 1240 - (z.length - 1) * 30; z.forEach((t, i) => schreib(t, B / 2, y + i * 60, 46, HELL, { an: 'center' })); return l;
  }
  const n = d.werte.length, w = (BREIT - (n - 1) * 24) / n;
  d.werte.forEach(([z, e], i) => { const x = RAND + i * (w + 24); c.fillStyle = '#1b1f22'; eckig(c, x, m.kachel, w, 164, 28); schreib(z, x + w / 2, m.kachel + 90, 78, HELL, { an: 'center', max: w - 24 }); schreib(e, x + w / 2, m.kachel + 136, 34, LEISE, { dick: 500, an: 'center', max: w - 24 }); });
  if (m.best) {
    c.fillStyle = '#1b1f22'; eckig(c, RAND, m.gold, BREIT, 88 + m.best * 54, 28); schreib(d.best.length === 1 ? 'Neuer Bestwert' : `${d.best.length} neue Bestwerte`, RAND + 32, m.gold + 58, 40, d.farbe, { max: BREIT - 64 });
    d.best.slice(0, BESTMAX).concat(d.best.length > BESTMAX ? [`und ${d.best.length - BESTMAX} weitere`] : []).forEach((t, i) => schreib(t, RAND + 32, m.gold + 112 + i * 54, 34, HELL, { dick: 500, max: BREIT - 64 }));
  }
  d.ueb.slice(0, UEBMAX).forEach(([name, t], i) => {
    const y = m.liste + i * 66 + 44; let tp = 34; schrift(tp, 500); while (tp > 20 && c.measureText(t).width > BREIT * 0.6) schrift(--tp, 500); const b = schreib(t, B - RAND, y, tp, LEISE, { dick: 500, an: 'right', max: BREIT * 0.6 }); schreib(name, RAND, y, 36, HELL, { dick: 500, max: BREIT - b - 28 });
    if (i < m.ueb - 1) { c.fillStyle = '#262b2f'; c.fillRect(RAND, y + 20, BREIT, 2); }
  });
  if (d.ueb.length > UEBMAX) schreib(`und ${d.ueb.length - UEBMAX} weitere`, RAND, m.liste + UEBMAX * 66 + 44, 34, LEISE, { dick: 500 });
  return l;
}
