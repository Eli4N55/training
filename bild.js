// Zeichnungen: Symbole, Wochenhantel, Scheiben, Diagramme. Alles als SVG, ohne Bilddateien.
import * as L from './logik.js';

const P = {
  hantel: 'M3 9.5v5M6.5 6v12M6.5 12h11M17.5 6v12M21 9.5v5',
  kalender: 'M5.5 5.5h13A1.5 1.5 0 0 1 20 7v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5zM4 10h16M8 3.5v4M16 3.5v4',
  besteck: 'M6 3v6.5a2.5 2.5 0 0 0 5 0V3M8.5 12v9M8.5 3v5M17 21v-6.5M17 14.5c-1.9-.9-2.7-3-2.7-5.5 0-3 1-5.2 2.7-6z',
  verlauf: 'M4 20h16M4.5 15.5 9.5 10l4 3.2L19.5 6M15.8 5.7l3.8.2-.2 3.9',
  blase: 'M5.5 4.5h13A1.5 1.5 0 0 1 20 6v9a1.5 1.5 0 0 1-1.5 1.5H12l-4.5 4v-4h-2A1.5 1.5 0 0 1 4 15V6a1.5 1.5 0 0 1 1.5-1.5z',
  freunde: 'M9 4.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zM2.8 19.4c.3-3.4 2.8-5.4 6.2-5.4s5.9 2 6.2 5.4M15.8 5.1a3.2 3.2 0 0 1 0 5.9M17.6 14.5c2.1.6 3.4 2.3 3.6 4.9', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v2.5M17 20h3M14 20v0M20 20v0M7 7v0M17 7v0M7 17v0',
  regler: 'M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20M15 5v5M9 14v5',
  scan: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8 8.5v7M11 8.5v7M13.5 8.5v7M16 8.5v7',
  lupe: 'M10.8 4.5a6.3 6.3 0 1 0 0 12.6 6.3 6.3 0 0 0 0-12.6zM15.5 15.5 20 20',
  haken: 'M5 12.8 10 17.5 19.5 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  zurueck: 'M14.5 5l-7 7 7 7', weiter: 'M9.5 5l7 7-7 7', kreuz: 'M6 6l12 12M18 6 6 18', hoch: 'M6 14.5 12 8.5l6 6', runter: 'M6 9.5l6 6 6-6',
  paar: 'M10.2 13.8a3.7 3.7 0 0 1 0-5.2l3-3a3.7 3.7 0 0 1 5.2 5.2l-1.6 1.6M13.8 10.2a3.7 3.7 0 0 1 0 5.2l-3 3a3.7 3.7 0 0 1-5.2-5.2l1.6-1.6', trennen: 'M11.5 7.3l1.7-1.7a3.7 3.7 0 0 1 5.2 5.2l-1.7 1.7M12.5 16.7l-1.7 1.7a3.7 3.7 0 0 1-5.2-5.2l1.7-1.7M4.5 7.5h2M7.5 4.5v2M19.5 16.5h-2M16.5 19.5v-2',
  wisch: 'M3.5 7.5h17M6.5 4.5l-3 3 3 3M17.5 4.5l3 3-3 3M12 12v0M9.8 21l-2.6-3.6c-.9-1.3.8-2.6 1.8-1.4l1 1.1v-4.3a1.2 1.2 0 0 1 2.4 0v3l3 .7c1.2.3 1.8 1.2 1.6 2.4l-.4 2.1',
  griff: 'M5 9h14M5 15h14', punkte: 'M5.5 12h.01M12 12h.01M18.5 12h.01', tausch: 'M7 4.5 3.5 8 7 11.5M3.5 8H17M17 12.5l3.5 3.5-3.5 3.5M20.5 16H7',
  tonne: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 10.5v5.5M14 10.5v5.5',
  licht: 'M13 3 6 13.5h5L10 21l7.5-11h-5z', loeschen: 'M9.5 4.5l-6 7.5 6 7.5H19a1.5 1.5 0 0 0 1.5-1.5V6A1.5 1.5 0 0 0 19 4.5zM12 9.5l5 5M17 9.5l-5 5',
  stern: 'M12 4l2.4 5 5.5.7-4 3.8 1 5.5L12 16.3 7.1 19l1-5.5-4-3.8 5.5-.7z', uhr: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.3l3 1.8',
  sonnenauf: 'M3.5 18.5h17M6.5 15a5.5 5.5 0 0 1 11 0M12 4.5V7M5 8.3l1.7 1.7M19 8.3 17.3 10', sonne: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4', mond: 'M19.5 14.3A7.8 7.8 0 0 1 9.7 4.5a7.8 7.8 0 1 0 9.8 9.8z',
  pille: 'M12.3 5.8a4.2 4.2 0 0 1 5.9 5.9l-6.5 6.5a4.2 4.2 0 0 1-5.9-5.9zM9 9l6 6',
  apfel: 'M12 8.2c-2-1.7-6.2-1.3-6.2 3.6 0 4 2.6 8 4.5 8 .7 0 1.1-.4 1.7-.4s1 .4 1.7.4c1.9 0 4.5-4 4.5-8 0-4.9-4.2-5.3-6.2-3.6zM12 8.2c0-2.2 1-3.6 2.7-4.3',
  flamme: 'M12.4 2.6c.9 3.4-1.1 5.2-2.9 7.3C7.9 11.8 6.6 13.4 6.6 15.6c0 3.2 2.4 5.8 5.6 5.8s5.6-2.5 5.6-5.7c0-2.7-1.5-4.6-2.9-6.5-.3 1-.9 1.7-1.8 2.2.6-3.2.4-6.2-.7-8.8z', berg: 'M3 19 9.5 7.5 13.5 14.5 15.8 11 21 19zM8 10.2l1.7 1.5 1.5-1.2',
  figur: 'M12 3.6a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zM4.8 10l7.2 1.3L19.2 10M12 11.3v4.2M12 15.5 8.6 21M12 15.5l3.4 5.5', auf: 'M12 19V6M6.5 11.5 12 6l5.5 5.5', gleich: 'M6 9.5h12M6 14.5h12', ab: 'M12 5v13M6.5 12.5 12 18l5.5-5.5',
  welle: 'M3 15.5c2.2 0 2.8-7 5.2-7s3 9 5.4 9 2.6-11.5 5-11.5c1 0 1.6.6 2.4 1.6', spielen: 'M8 5.5v13l10.5-6.5z', pause: 'M8.5 5.5v13M15.5 5.5v13', drehen: 'M4.5 12c0-2 3.4-3.7 7.5-3.7s7.5 1.7 7.5 3.7-3.4 3.7-7.5 3.7M14.5 12.8 12 15.7l3 2.4', ziel: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z', stapel: 'M6 5.5h12M6 9.5h12M6 13.5h12M6 17.5h12M12 3v18',
  fahne: 'M7 21V4M7 5h11.5l-3 4 3 4H7',
  fieber: 'M10 13.2V5.4a2 2 0 0 1 4 0v7.8a4.2 4.2 0 1 1-4 0zM12 9.5v7.6M17.5 6h2.5M17.5 9.5H19',
  waage: 'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-11A1.5 1.5 0 0 1 5.5 5zM8 10.5a5.5 5.5 0 0 1 8 0l-2 2a2.8 2.8 0 0 0-4 0zM12 11l1-2',
};
// Die brennende Flamme, von Rot nach Gelb und innen hell. Erloschen bleibt sie ein Umriss wie jedes andere Symbol.
let flNr = 0; export const flamme = () => { const id = `fl${++flNr}`; return `<svg class="sym brennt" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop style="stop-color:var(--fl1)"/><stop offset=".55" style="stop-color:var(--fl2)"/><stop offset="1" style="stop-color:var(--fl3)"/></linearGradient></defs><path d="${P.flamme}" fill="url(#${id})" stroke="none"/><path d="M12.3 13c.3 1.6-2.2 2.5-2.2 4.7 0 1.3 1 2.3 2.2 2.3s2.2-1 2.2-2.3c0-1.9-1.8-2.9-2.2-4.7z" style="fill:var(--fl4)" stroke="none"/></svg>`; };
export const symbol = (n, k = '') => `<svg class="sym ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

// Alles eine Farbe in Abstufungen: Oberkörper kräftig, Unterkörper hell, Rumpf und ganzer Körper dunkel. Rot ist frei für Warnungen und ein Minus.
// Die Töne --ro, --ru und --rg richten sich nach der Farbe, die in den Einstellungen gewählt ist (style.css).
const REGION = { o: 'var(--ro)', u: 'var(--ru)', r: 'var(--rg)', g: 'var(--rg)' };
export const regionFarbe = r => REGION[r] || 'var(--stahl)';
// Kräftige Töne für die 3D-Figur, passend zu den Scheibenfarben
export const FIGURTON = { o: '#4f9dff', u: '#b07cff', r: '#ffc933', g: '#ffc933' };
export const AMPEL = { gruen: 'var(--gruen2)', gelb: 'var(--gelb2)', rot: 'var(--schwach)', grau: 'var(--stahl)' };

/* ---------- Ring, Netz, Hantelscheibe ---------- */
export function ring(w, { g = 76, s = 8, f = 'var(--akzent)', mitte = '' } = {}) {
  const c = g / 2, r = (g - s) / 2, u = 2 * Math.PI * r, a = Math.max(0, Math.min(1, (w ?? 0) / 100));
  return `<span class="ring" style="width:${g}px;height:${g}px"><svg width="${g}" height="${g}" viewBox="0 0 ${g} ${g}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--spur)" stroke-width="${s}"/>${a > 0.004 ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${f}" stroke-width="${s}" stroke-linecap="round" stroke-dasharray="${(a * u).toFixed(1)} ${u.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/>` : ''}</svg><span>${mitte}</span></span>`;
}
// Netzdiagramm: l = [{ name, wert, ampel }], Linie in den Ampelfarben der Ecken
export function netz(l) {
  const n = l.length, cx = 180, cy = 152, R = 100, w = i => i / n * 2 * Math.PI - Math.PI / 2, pt = (i, r) => [cx + Math.cos(w(i)) * r, cy + Math.sin(w(i)) * r], f = v => v.toFixed(1);
  const q = l.map((x, i) => [...pt(i, R * Math.max(0.05, Math.min(100, x.wert ?? 0) / 100)), AMPEL[x.ampel]]);
  return `<svg class="netz" viewBox="0 0 360 306" role="img" aria-label="Volumen je Muskelgruppe: ${l.map(x => `${x.name} ${x.wert ?? 'keine Daten'}`).join(', ')}"><defs>${q.map((a, i) => { const b = q[(i + 1) % n]; return `<linearGradient id="nz${i}" gradientUnits="userSpaceOnUse" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"><stop offset=".15" stop-color="${a[2]}"/><stop offset=".85" stop-color="${b[2]}"/></linearGradient>`; }).join('')}</defs>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--eisen)" stroke="var(--linie2)" stroke-width="1.5"/>${[0.5, 0.8].map(k => `<circle cx="${cx}" cy="${cy}" r="${R * k}" fill="none" stroke="var(--linie2)" stroke-width="1" ${k === 0.8 ? 'stroke-dasharray="3 5"' : ''}/>`).join('')}
    ${l.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}" stroke="var(--linie2)" stroke-width="1"/>`; }).join('')}
    ${l.every(x => x.wert == null) ? '' : `<polygon points="${q.map(a => `${f(a[0])},${f(a[1])}`).join(' ')}" fill="var(--text)" fill-opacity=".09"/>${q.map((a, i) => { const b = q[(i + 1) % n]; return `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0] + 0.01)}" y2="${f(b[1] + 0.01)}" stroke="url(#nz${i})" stroke-width="5" stroke-linecap="round"/>`; }).join('')}
    ${q.map(a => `<circle cx="${f(a[0])}" cy="${f(a[1])}" r="6.5" fill="${a[2]}" stroke="#000" stroke-width="2.5"/>`).join('')}`}
    ${l.map((x, i) => { const [a, b] = pt(i, R + 22), c = Math.cos(w(i)), an = Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end', y = b + (Math.abs(c) < 0.2 ? (Math.sin(w(i)) < 0 ? -12 : 8) : -2); return `<text x="${f(a)}" y="${f(y)}" text-anchor="${an}" class="netzname">${x.name}</text><text x="${f(a)}" y="${f(y + 19)}" text-anchor="${an}" class="netzwert" fill="${AMPEL[x.ampel]}">${x.wert ?? '–'}</text>`; }).join('')}</svg>`;
}
export const scheibeGross = () => '<svg class="scheibegross" viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="149" fill="#000" fill-opacity=".16"/><circle cx="150" cy="150" r="126" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2.5"/><circle cx="150" cy="150" r="96" fill="#fff" fill-opacity=".09"/><circle cx="150" cy="150" r="42" fill="#000" fill-opacity=".28"/><circle cx="150" cy="150" r="18" fill="#000" fill-opacity=".55"/></svg>';

// Die Woche als Hantel: Jedes geschaffte Training steckt eine Scheibe auf, jede Scheibe ist ein Knopf.
// l = [{ id, kurz, name, region, lage, an }], Texte kommen fertig maskiert an. Die Lage ist zugleich die Klasse für das Aussehen.
export function wochenhantel(l) {
  const hoch = [94, 94, 81, 69, 59, 51, 44], alle = l.some(t => t.lage === 'fertig') && l.every(t => ['fertig', 'aus', 'frei'].includes(t.lage));
  return `<div class="wochenhantel${l.length > 7 ? ' viele' : ''}" style="--n:${l.length}"><span class="griff"></span><div role="group" aria-label="Trainings der Woche">${l.map((t, i) => `<button data-a="scheibe" data-id="${t.id}" class="${t.lage}" style="--h:${hoch[Math.min(i, 6)]}%;--f:${regionFarbe(t.region)}${{ o: ';--s:var(--so)', u: ';--s:var(--su)', g: ';--s:var(--sg)', r: ';--s:var(--sg)' }[t.region] || ''}" aria-pressed="${!!t.an}" aria-label="${t.name}"><i>${t.kurz}</i></button>`).join('')}${alle ? '<span class="klemme"></span>' : ''}</div></div>`;
}

const SCH = { 25: ['var(--rot)', 30], 20: ['var(--blau)', 30], 15: ['var(--gelb)', 25], 10: ['var(--gruen)', 21], 5: ['var(--text)', 16], 2.5: ['#6a7075', 13], 1.25: ['#a4a9ad', 10] };
export function scheibenBild(kg) {
  const { l, rest } = L.scheiben(kg); if (!l.length) return '';
  const b = 7, w = 16 + l.length * (b + 1.5) + 6;
  return `<svg class="scheiben" width="${w}" height="32" viewBox="0 0 ${w} 32" aria-hidden="true"><rect x="0" y="13.5" width="${w}" height="5" rx="1" fill="var(--stahl2)"/><rect x="8" y="9" width="4" height="14" rx="1" fill="var(--stahl)"/>${l.map((s, i) => `<rect x="${15 + i * (b + 1.5)}" y="${16 - SCH[s][1] / 2}" width="${b}" height="${SCH[s][1]}" rx="2" fill="${SCH[s][0]}"/>`).join('')}</svg><span>${l.map(s => L.fmt(s, 2)).join(' + ')}${rest ? ` (Rest ${L.fmt(rest, 2)})` : ''} je Seite</span>`;
}

function stufen(a, b, n = 3) {
  const roh = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(roh)), s = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= roh) || roh, l = [];
  for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) l.push(Math.round(v * 1000) / 1000);
  return l.length < 2 && n < 12 ? stufen(a, b, n * 2) : l;
}
export const daten = new Map();

// Linie über die Zeit. p: [{ d, v, m?, t }], m = geglätteter Wert, t = Text zum Antippen
export function linie(id, p, { b = 360, h = 190, farbe = 'var(--blau)', einheit = 'kg', stellen = 1 } = {}) {
  if (p.length < 2) return '';
  const o = 16, u = 26, l = 8, r = 46, xs = p.map(x => L.vonIso(x.d).getTime()), x0 = xs[0], x1 = xs.at(-1);
  const ys = p.flatMap(x => x.m == null ? [x.v] : [x.v, x.m]); let a = Math.min(...ys), z = Math.max(...ys); const luft = Math.max((z - a) * 0.15, z * 0.01, 0.5); a -= luft; z += luft;
  const X = t => l + (x1 === x0 ? 0.5 : (t - x0) / (x1 - x0)) * (b - l - r), Y = v => o + (1 - (v - a) / (z - a)) * (h - o - u);
  const pt = p.map((q, i) => ({ x: X(xs[i]), y: Y(q.m ?? q.v), y2: Y(q.v), q }));
  daten.set(id, { pt, einheit, stellen, b, h });
  const ende = pt.at(-1), jahr = p[0].d.slice(0, 4) !== p.at(-1).d.slice(0, 4), dt = s => L.tagMonat(s) + (jahr ? s.slice(2, 4) : '');
  return `<div class="diagramm" data-diagramm="${id}"><svg width="${b}" height="${h}" viewBox="0 0 ${b} ${h}" role="img" aria-label="Verlauf von ${L.fmt(p[0].m ?? p[0].v, stellen)} auf ${L.fmt(p.at(-1).m ?? p.at(-1).v, stellen)} ${einheit}">
    ${stufen(a, z).map(v => `<line x1="${l}" x2="${b - r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="gitter"/><text x="${b - r + 8}" y="${(Y(v) + 4).toFixed(1)}" class="achse">${L.fmt(v, 1)}</text>`).join('')}
    ${p[0].m != null ? pt.map(q => `<circle cx="${q.x.toFixed(1)}" cy="${q.y2.toFixed(1)}" r="2.5" fill="var(--leise)" opacity=".6"/>`).join('') : ''}
    <polyline points="${pt.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${farbe}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${p[0].m == null && pt.length <= 40 ? pt.map(q => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4" fill="${farbe}" stroke="#000" stroke-width="2"/>`).join('') : ''}
    <circle cx="${ende.x.toFixed(1)}" cy="${ende.y.toFixed(1)}" r="5" fill="${farbe}" stroke="#000" stroke-width="2"/>
    <g class="faden" hidden><line y1="${o - 6}" y2="${h - u}" class="fadenlinie"/><circle r="6" fill="var(--text)" stroke="#000" stroke-width="2"/></g>
    <text x="${l}" y="${h - 6}" class="achse">${dt(p[0].d)}</text><text x="${b - r}" y="${h - 6}" class="achse" text-anchor="end">${dt(p.at(-1).d)}</text></svg><p class="ablesen" aria-live="polite"></p></div>`;
}
export function mini(p, farbe) {
  if (p.length < 2) return '<svg class="mini" width="72" height="26"></svg>';
  const v = p.map(x => x.v), a = Math.min(...v), z = Math.max(...v), t = p.map(x => L.vonIso(x.d).getTime()), d = t.at(-1) - t[0] || 1, X = i => 3 + (t[i] - t[0]) / d * 66, Y = x => 22 - (z === a ? 0.5 : (x - a) / (z - a)) * 18;
  return `<svg class="mini" width="72" height="26" viewBox="0 0 72 26" aria-hidden="true"><polyline points="${v.map((x, i) => `${X(i).toFixed(1)},${Y(x).toFixed(1)}`).join(' ')}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(v.length - 1).toFixed(1)}" cy="${Y(v.at(-1)).toFixed(1)}" r="3" fill="${farbe}"/></svg>`;
}
// Säulen für Kalorien pro Tag mit Ziellinie
export function saeulen(id, t, { b = 360, h = 170, ziel }) {
  const o = 14, u = 24, r = 46, max = Math.max(ziel || 0, ...t.map(x => Math.max(x.v, ziel && x.g || 0))) * 1.12 || 1, Y = v => o + (1 - v / max) * (h - o - u), w = (b - r) / t.length, sb = Math.min(20, w - 3);
  daten.set(id, { pt: t.map((q, i) => ({ x: i * w + w / 2, y: Y(q.v), q: { d: q.d, v: q.v, t: q.v ? '' : 'nichts eingetragen' } })), einheit: 'kcal', stellen: 0, b, h });
  return `<div class="diagramm" data-diagramm="${id}"><svg width="${b}" height="${h}" viewBox="0 0 ${b} ${h}" role="img" aria-label="Kalorien der letzten ${t.length} Tage"><line x1="0" x2="${b - r}" y1="${h - u}" y2="${h - u}" class="gitter"/>
    ${t.map((q, i) => q.v ? `<path d="M${(i * w + (w - sb) / 2).toFixed(1)} ${h - u}V${(Y(q.v) + 4).toFixed(1)}q0-4 4-4h${(sb - 8).toFixed(1)}q4 0 4 4V${h - u}z" fill="${!ziel ? 'var(--eg)' : Math.abs(q.v - (q.z || ziel)) <= (q.z || ziel) * 0.1 ? 'var(--eg)' : 'var(--eg2)'}"/>` : '').join('')}
    ${ziel ? `<path d="M0 ${Y(t[0].g || ziel).toFixed(1)}${t.map((q, i) => `${i && q.g !== t[i - 1].g ? `V${Y(q.g || ziel).toFixed(1)}` : ''}H${((i + 1) * w).toFixed(1)}`).join('')}" fill="none" class="ziellinie"/><text x="${b - r + 6}" y="${(Y(ziel) + 4).toFixed(1)}" class="achse">${L.fmt(ziel)}</text><text x="${b - r + 6}" y="${(Y(ziel) + 18).toFixed(1)}" class="achse">Ziel</text>` : ''}
    <g class="faden" hidden><line y1="${o - 6}" y2="${h - u}" class="fadenlinie"/><circle r="5" fill="var(--text)" stroke="#000" stroke-width="2"/></g>
    ${t.map((q, i) => i % Math.ceil(t.length / 7) === 0 ? `<text x="${(i * w + w / 2).toFixed(1)}" y="${h - 6}" class="achse" text-anchor="middle">${L.KURZ[L.wtag(q.d)]}</text>` : '').join('')}</svg><p class="ablesen" aria-live="polite"></p></div>`;
}
// Sieben Tage als Knöpfe mit Kürzel, Säule und Datum. w kommt aus L.essWoche, an ist der gezeigte Tag. Die feine Linie ist das Ziel.
// ohne: unter 16 zählt nur, ob etwas eingetragen ist
export function wochenleiste(w, an, heute, ohne, monat) {
  const text = x => x.kcal == null ? `${x.d < heute ? '' : 'noch '}nichts eingetragen` : ohne ? 'eingetragen' : `${L.fmt(x.kcal)}${x.ziel ? ` von ${L.fmt(x.ziel)}` : ''} kcal`;
  return `<div class="wtage" role="group" aria-label="Tag wählen">${w.tage.map((x, i) => `<button class="${x.art}${x.d === heute ? ' heute' : ''}${monat && x.d.slice(0, 7) !== monat ? ' fern' : ''}" ${monat && x.d > L.plus(L.montag(heute), 13) ? 'disabled' : ''} data-a="etag" data-w="${x.d}" aria-pressed="${x.d === an}" ${x.d === heute ? 'aria-current="date"' : ''} aria-label="${x.d === heute ? 'Heute, ' : ''}${L.langDatum(x.d)}, ${text(x)}"><span>${L.KURZ[i]}</span><i ${x.ziel ? 'class="mitziel"' : ''}>${x.kcal ? `<b style="height:${Math.max(6, x.hoch * 100).toFixed(1)}%"></b>` : ''}</i><span class="nr">${L.vonIso(x.d).getDate()}</span></button>`).join('')}</div>`;
}
// Weg zum Wunschgewicht: links geht es los, jede Etappe ist ein Punkt, am Ende steht die Fahne. l kommt aus punkte() in etappen.js.
// anteil von 0 bis 1 ist das Stück zur nächsten Etappe, das schon geschafft ist. Der helle Punkt darauf ist das Gewicht von heute. ruht zeichnet den Weg ohne ihn.
export function wegleiste(l, anteil, text, ruht) {
  return `<span class="etweg${ruht ? ' ruht' : ''}" role="img" aria-label="${text}">${l.map(p => `<span class="${p.art}${p.luecke ? ' luecke' : ''}" style="--p:${p.art === 'da' ? 1 : p.art === 'jetzt' && !ruht ? anteil.toFixed(3) : 0}"><i>${p.ziel ? symbol('fahne', 's') : p.art === 'da' ? symbol('haken', 's') : ''}</i><b>${L.fmt(p.kg, 1)}</b></span>`).join('')}</span>`;
}
// Antippen und Ziehen im Diagramm
export function ablesen(el, clientX) {
  const d = daten.get(el.dataset.diagramm); if (!d) return;
  const r = el.querySelector('svg').getBoundingClientRect(), x = (clientX - r.left) * d.b / r.width; let n = d.pt[0];
  for (const q of d.pt) if (Math.abs(q.x - x) < Math.abs(n.x - x)) n = q;
  const g = el.querySelector('.faden'); g.removeAttribute('hidden');
  g.querySelector('line').setAttribute('x1', n.x); g.querySelector('line').setAttribute('x2', n.x);
  g.querySelector('circle').setAttribute('cx', n.x); g.querySelector('circle').setAttribute('cy', n.y);
  const p = el.querySelector('.ablesen'), wert = document.createElement('b'); wert.textContent = `${L.fmt(n.q.m ?? n.q.v, d.stellen)} ${d.einheit}`;
  p.replaceChildren(wert, ` ${L.KURZ[L.wtag(n.q.d)]}, ${L.tagMonat(n.q.d)}${n.q.t ? `, ${n.q.t}` : ''}`);
}
