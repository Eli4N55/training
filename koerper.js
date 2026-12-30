// Muskelfigur von vorn und hinten, selbst gezeichnet, nur Linien und Flächen.
// Gezeichnet ist immer nur eine Hälfte, die andere wird gespiegelt. Ein Muskel steht als zwei Ränder da (a | b),
// beide vom Ursprung zum Ansatz. Daraus entstehen Umriss, Fasern und Glanz von selbst.
import { MUSKELN } from './uebungen.js';
import { fmt } from './logik.js';

/* ---------- Zeichnung, Körperhöhe 404 Einheiten, Mitte bei x = 0 ---------- */
const KOPF = '0 2.4 6.6 3.5 12.3 7.4 15.9 14.8 16.9 25 16 34.4 13.6 43 9.4 50.2 4.6 54.9 0 56.2';
const OHR = '15.8 25.6 18.4 24.4 19.7 27.6 19 32.4 17 36.4 15 35.6';
const RUMPF = '0 46 11.6 46! 11.8 54 13.2 60.4 19.4 65.8 29.4 70.6 41 74.6 49 80 48.6 95 46.4 108 46.9 119 44.6 130 40.2 143 36 154 34 163 34.9 171 38.2 181 42.2 194 44.7 208 45.9 224 45.5 241 43.2 258 39.8 275 36.2 289 35.2 298 35.9 307 38.2 320 38.2 334 35.8 350 32 367 30 380 31.4 389 33.8 396 37.6 401.6 38 405.6 34.6 407.6 26 407.8 17.6 407.2 15.4 403.6 17 396.6 17.8 390 17 384 18.4 376 17.4 364 14.6 350 11.5 336 11.1 320 12.7 306 12 296 11.4 285 9.4 268 6.4 247 3.4 226 1.6 211 0 206!';
const ARM = '38 74.4 48 75.4 57 80.6 62.1 90 64.1 101 64.3 112 64.3 121 67.8 128.6 71.6 138 73.9 147 76.8 156 80.3 167 82.2 179 84 192 86 204 87.2 212 91 221 94 231 95.8 241 96 250 94.6 256.2 92.2 258.6 88.6 259.2 86.2 256.8 84.8 251 83.2 244 81.6 237.4 80.6 233.4 80.2 238 78.6 242.6 76.2 243.4 74 240.4 73 234 73 225.6 74.2 217 74.2 212 71 203 66.2 191.4 61.4 179 57.8 167 56.6 157 55.4 150 50.4 142 45.8 132 42.9 121 43.2 109 42 95';

// a | b und wie viele Fasern. a ist innen oder oben, b außen oder unten. Ein ! am ersten Punkt macht das Ende gerade, minus heißt schräge Fasern.
const VORN = [
  // Arm
  ['tr', '46 116 45.2 124 46.6 133 51 142.4 55.8 150.6|47.4 114 48 123 50.4 132 54.8 142 59 151.2', 1],
  ['bi', '46.6 104 47 119 50.4 130.6 55 142 59.6 151 63.6 158|53 110 60.4 123.4 64.8 131.4 67.4 141 67.8 150 65.6 158', 4],
  ['bi', '61.4 121 64.8 131.4 67.4 141 67.8 150 66.4 157.4|64.2 121 68.2 130 71.8 139.4 73.8 148 71.6 156', 1],
  ['ua', '56.8 154.6 58 166 61.6 179 66.4 191.4 71.2 203 74.4 212|61.8 155.6 63.4 166 67 178 71.8 191 75.6 203 77.4 212', 2],
  ['ua', '61.8 155.6 63.4 166 67 178 71.8 191 76.4 203 79 212|67.2 158.6 68.6 167 71.6 178 75.8 190 80 201 82.4 211', 3],
  ['ua', '70 151 68.4 160 70.4 172 74.6 185 79.6 198 84 211|74.4 149.4 78.6 160 81 171 82.8 183 84.8 197 86.6 211', 3],
  // Hals und Trapez
  ['', '11.4 47 7.6 57 4 67 1.6 76|13 48 12 59 8.6 69 4.4 76.6', 2],
  ['or', '13 56 18.6 64.6 28.4 69.8 38 73.2|10.8 66.6 16 72.2 26 75 35.4 76.2', 3],
  // Seite und Bauch
  ['la', '45 109 44 119.6 41.6 129 38 139.6 34.8 149|46.5 108 46.8 119.6 44.4 130 40.1 142.6 36 152.4', 1],
  ['', '43 116.4 37 119.4 28.6 125|42.6 123 38 126.4 31.8 130.8', 1], ['', '42.2 124.4 37.6 127.8 32.4 131.8|40.8 131 37.6 133.6 34 136.8', 1], ['', '40.4 132.4 37.2 135 34.4 138|38 139.6 36.6 141 35 143.4', 1],
  ['ba', '19.2 130! 20.7 138 21.3 147 20.9 156 20.7 165 19.7 175 17.6 185 13.4 196|27.4 126 33.2 136.4 34.6 147 33.4 156 33.2 164 34.2 172 35.4 179.4', -7],
  ['ba', '.6 120.6! 6 125.2 12.4 128.4 17.6 130.4|.6 138.6 9 139.9 18.2 137.4', 0], ['ba', '.6 139.8! 9.6 141 18.6 138.6|.6 153.8 9.6 154.8 18.8 152.8', 0],
  ['ba', '.6 155! 9.6 156 18.8 154|.6 170 9.4 171.2 18.4 169', 0], ['ba', '.6 171.4! .6 183 .6 195 .6 207|18.4 170.4 18 181.6 14.4 193 4.4 204.8', 0],
  // Brust und Schulter
  ['br', '1.8 79.6! 13 78 23 78.4 30.4 82 36.4 89.6 41.2 98.4 44.6 106|1.2 92 12 93 22 95.2 31 99 38 103 44.4 107.6', 4],
  ['br', '1.2 92! 12 93 22 95.2 31 99 38 103 44.4 107.6|1.6 117.4 9 123.8 19 126.4 29 124.2 37.6 118.2 44.2 110.4', 6],
  ['sv', '30.8 77.6 37 88.4 42 97.6 46.4 106 52.6 114.6 60.6 123.4|45.8 76 51 83.6 54 94 56 104 58 113 61.6 123.4', 4],
  ['ss', '45.8 76 51 83.6 54 94 56 104 58 113 61.6 122.8|48.4 76 57 81 62 90 63.9 101 64.1 112 63.9 122', 2],
  // Hüfte und Oberschenkel
  ['ad', '1.7 209.6! 4 226 6.9 245 9.8 266|23.6 194 18.4 208 14.4 226 11.6 246 10.5 266', 5],
  ['qu', '33.6 183.6 27 200 22.2 219 20.6 239 21 258 22.6 274 24 285|34.4 183.6 37.4 200 39.4 219 38.8 239 35.4 258 31 274 27.6 285', 5],
  ['qu', '39 208 40.2 222 39.4 237 36.2 256 31.6 274 28.8 287|40 209 43 225 45 241 42.7 258 39.3 275 34.4 291', 3],
  ['qu', '18.4 234 14.8 251 12.6 267 12.4 281 17 291|20.4 238 20.6 255 22 270 23.6 282 21.6 290', 3],
  ['ab', '33.4 180.4 34.8 190 36.8 201 39.6 212 43.2 230|36.8 179.6 41.4 193 44 207.6 45.4 219 45 229', 2],
  ['', '30.4 181.6 22.4 199 16 219 12.4 240 10.7 262 11.2 284|33 182 26 200 19.6 220 15.4 241 12.8 262 12.4 284', 1],
  // Knie und Unterschenkel
  ['', '24.4 286.4 28.4 288.4 29.6 294 27.2 300 24.2 302 21 300 19 294 20.2 288.4'],
  ['wa', '13.6 303 11.8 319 12.2 335 15.2 350 18.2 366|17.4 303 19.8 318 20.2 333 19.8 349 19.4 366', 2],
  ['', '24 304.6 22 318 21.8 335 22.2 352 23.4 374|29.4 303.4 32.6 317 32 334 29 352 25.8 374', 3],
  ['wa', '31.2 302.4 33.8 317 33.2 334 30.2 352 27.2 372|34.8 301.6 37.6 319 37.6 334 35.2 350 30.6 370', 2],
];
const HINTEN = [
  ['tr', '48.8 108 47.4 121 47.4 132 51 142 57 151|54.6 106 56.6 120 59 130.6 61 140 61.6 149', 4],
  ['tr', '56.4 113 57.8 122 60.2 131 62.2 140 62.8 150|63 119 67.4 131 71 139.6 73.2 147.6 70 154.4', 3],
  ['ua', '57 158 58.2 168 61.8 180 66.6 192 71.6 204 74.6 212|66.4 157 68.6 168 71.4 180 75.4 192 79.4 204 81 212', 4],
  ['ua', '70.2 154.6 69.8 164 72.6 177 77 190 81.6 203 83.6 211|74.6 150 79.4 164 81.7 177 83.7 190 85.6 203 86.6 211', 3],
  ['la', '10 128.6! 13.6 120.6 24.4 126.4 36 125.6 47 119.4|24.2 175 31.6 161.6 37.8 147 43.6 132.6 47.3 121', 7],
  ['la', '16.2 112.8 24.4 116.8 34 117.6 47 114|13.4 119 24.6 124.6 36 123.8 47.2 117.6', 2],
  ['or', '27.8 90! 34 92.4 40.6 98 46 104.4 50.4 110.8|17.4 111.4 24.4 115 33 115.8 42 114.8 50 112.6', 5],
  ['or', '.6 87! 10 87.6 19 87 29 85|.6 153 9 129 18.6 106 28.4 88', 6],
  ['or', '.6 45! 7.6 52 12 59.6 19 65.4 29.4 70.4 41 74.2 47.4 76.8|.6 87 10 87.6 19 87 28.4 84.6 38 81.4 47.4 79', 6],
  ['sh', '30 87 38 93 45 100.2 51 108 56.2 115 61.4 123|46 80.4 52 85.4 56 93.8 58.6 103 60.2 112.4 62.6 123', 4],
  ['ss', '46.6 78.6 52 84.4 56.2 93.4 58.8 103 60.6 112 62.8 122.4|49.4 76.4 57.4 81.2 62 90 63.9 101 64.1 112 64 122', 2],
  ['ur', '.6 155! .6 166 .6 177 .6 188 .6 200|9.4 131.6 14 146 19 161 23.4 175.6 13 188 4 197', 5],
  ['ba', '25.6 174.8 31.8 163 35.6 154.4 34 163 34.9 171.4 31 177.6 24.6 180'],
  ['ab', '31 179.4 38 182.2 42 193 44.5 206 45.4 218|16.6 188 25 188.8 33.2 195 39.8 204 44.8 218', 3],
  ['ad', '2 226 3.9 240 6.8 256 9.2 270|5.6 231 7.7 246 9.4 260 10.6 274', 1],
  ['qu', '43.8 226 43.2 243 41 261 38.4 277|45.7 224 45.3 242 43 259 39.4 278', 1],
  ['bb', '6.6 231 8.7 250 10.8 266 12.2 281 13 297|21.2 232 22.5 250 22.5 266 20.8 281 16.6 298', 4],
  ['bb', '22.2 232 23.6 250 24.2 266 26.4 280 31 295|43 226 42.4 244 40.2 261 37.6 277 34.8 296', 4],
  ['ge', '.7 201! 8 192.8 19 189.4 29.6 193.8 38 202.6 44.8 217|.7 224 6.4 233 17.6 237.6 31 235.4 44.8 225', 7],
  ['wa', '13.8 344.4! 16.2 355 18.4 367 20 382|19.6 353.6 21 361 22 371 22.4 382', 1],
  ['wa', '26.6 349.6! 24.6 358 24 369 23.6 382|35.4 344.6 33 355 30.2 367 26.8 382', 2],
  ['wa', '14.4 300 11.6 313 11.5 327 13.4 340 18 350.6|22.2 298 22.8 313 22.8 328 22 341 20 351', 4],
  ['wa', '23.4 298 23.4 313 23.4 327 24.2 338.6 26.6 347|32.8 299.6 37.4 313 37.8 327 36.2 339 31.6 347.4', 4],
];
// Feine Striche: Finger, Zehen, Knöchel, Schlüsselbein
const STRICHE = {
  v: ['84.8 233 86.8 244 88.6 255.4', '88 230 90.6 242 91.6 255', '20.4 401 20 407', '24.4 400.4 24.4 407.2', '28.4 400.8 28.8 407.2', '32 401.6 33 407', '19.4 386 21.6 392', '28.8 388 27 393', '3 77.6 16 75.8 29 76.8'],
  h: ['84.8 233 86.8 244 88.6 255.4', '88 230 90.6 242 91.6 255', '21.4 384 20.6 394 18.6 401', '26 384 27 394 30 401', '58.6 152.4 63 155.4 68 154.6'],
};

// Frauenfigur aus derselben Zeichnung: schmalere Schultern und Taille, breitere Hüfte, schlankere Arme. Höhe und Faktor
const FRAU = [[0, 0.96], [48, 0.94], [58, 0.86], [100, 0.88], [130, 0.88], [156, 0.88], [178, 1.02], [200, 1.08], [225, 1.05], [255, 1], [290, 0.95], [408, 0.92]];
const ARMMITTE = [[84, 50], [110, 54], [130, 60], [150, 65.5], [170, 69.5], [190, 75], [211, 80.5], [260, 90]], ARMTEILE = ['tr', 'bi', 'ua', 'sv', 'ss', 'sh'];
const wert = (t, y) => { let i = 1; while (i < t.length - 1 && t[i][0] < y) i++; const [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); };
const frau = arm => ([x, y, e]) => { const r = x * wert(FRAU, y); if (!arm) return [r, y, e]; const m = wert(ARMMITTE, y); return [r + (m + (x - m) * 0.84 - 6 - r) * Math.max(0, Math.min(1, (y - 90) / 30)), y, e]; };
const form = (w, arm) => w ? frau(arm) : p => p;

/* ---------- aus Punkten werden Linien ---------- */
// Gerechnet wird in Viertelschritten mit ganzen Zahlen und kurzen Wegen vom letzten Punkt aus, das hält die Zeichnung klein.
// Ein Weg ist eine Liste aus Buchstaben und Zahlen (x und y im Wechsel). Gespiegelt wird erst beim Aufschreiben.
const g = v => Math.round(v * 4), lang = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function punkte(t) { const w = t.split(' '), p = []; for (let i = 0; i < w.length; i += 2) { const y = w[i + 1], e = y.endsWith('!'); p.push([+w[i], +(e ? y.slice(0, -1) : y), e]); } return p; }
function schreib(w, s = 1) { let d = '', x = true, erst = true; for (const v of w) if (typeof v === 'string') { d += v; x = erst = true; } else { const z = x ? v * s : v; d += erst || z < 0 ? z : ` ${z}`; erst = false; x = !x; } return d; }
const kurve = (w, a, cx, cy, dx, dy, b) => { const x = g(a[0]), y = g(a[1]); w.push('c', g(cx) - x, g(cy) - y, g(dx) - x, g(dy) - y, g(b[0]) - x, g(b[1]) - y); };
// Weiche Linie durch alle Punkte, bei zu = true geschlossen, ein ! macht dann eine Ecke
function weich(w, p, zu) {
  const n = p.length, r = p.map((c, i) => { if (zu && c[2]) return [0, 0]; const a = p[i ? i - 1 : zu ? n - 1 : 0], b = p[i < n - 1 ? i + 1 : zu ? 0 : i], l = lang(a, c) + lang(c, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  for (let i = 0; i < (zu ? n : n - 1); i++) { const j = (i + 1) % n, a = p[i], b = p[j], l = lang(a, b) / 3; kurve(w, a, a[0] + r[i][0] * l, a[1] + r[i][1] * l, b[0] - r[j][0] * l, b[1] - r[j][1] * l, b); }
}
// Rundes Ende von einem Rand zum anderen, in Laufrichtung des Muskels
function ende(w, a, a0, b, b0) { const l = lang(a, b) * 0.36, s = l / (lang(a0, a) || 1), t = l / (lang(b0, b) || 1); kurve(w, a, a[0] + (a[0] - a0[0]) * s, a[1] + (a[1] - a0[1]) * s, b[0] + (b[0] - b0[0]) * t, b[1] + (b[1] - b0[1]) * t, b); }
const start = (w, p) => w.push('M', g(p[0]), g(p[1])), offen = (w, p) => { start(w, p[0]); weich(w, p); };
const mitte = (a, b, t) => a.map((p, i) => { const k = t.at ? t[i] : t; return [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]; });
// Stellen auf einem Rand: anteile von 0 bis 1 seiner Länge
function stellen(p, anteile) {
  const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + lang(p[i - 1], p[i]));
  return anteile.map(a => { const z = l[l.length - 1] * a; let i = 1; while (i < l.length - 1 && l[i] < z) i++; const t = (z - l[i - 1]) / (l[i] - l[i - 1] || 1), u = p[i - 1], v = p[i]; return [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; });
}
const um = p => [...p].reverse(), spiegel = p => p.map(([x, y, e]) => [-x, y, e]), ring = p => { const w = []; start(w, p[0]); weich(w, p, true); w.push('z'); return schreib(w); };
const linse = (w, a, b) => { const c = um(b); offen(w, a); w.push('l', g(c[0][0]) - g(a[2][0]), g(c[0][1]) - g(a[2][1])); weich(w, c); w.push('z'); };
const FASER = [0.04, 0.5, 0.97], GLANZ = [0.1, 0.49, 0.88], LICHT = [[0.42, 0.22, 0.4], [0.42, 0.56, 0.4]], KANTE = [1, 0.76, 1];

// Alles für eine Ansicht: je Muskel eine Fläche für beide Seiten, dazu Fasern, Licht und Schatten
function baue(teil, striche, w) {
  const m = {}, linien = [], fasern = [], licht = [], schatten = [], beide = l => schreib(l) + schreib(l, -1);
  for (const t of striche) { const p = punkte(t); offen(linien, p.map(form(w, p[0][0] > 50))); }
  for (const [k, t, n] of teil) {
    const [a, b] = t.split('|').map(x => punkte(x).map(form(w, ARMTEILE.includes(k)))), d = []; start(d, a[0]);
    if (!b) weich(d, a, true);
    else {
      const c = um(b); weich(d, a); ende(d, a[a.length - 1], a[a.length - 2], c[0], c[1]); weich(d, c); if (!a[0][2]) ende(d, b[0], b[1], a[0], a[1]);
      if (n < 0) { const z = Array.from({ length: 1 - n }, (_, i) => i / -n), p = stellen(b, z.map(x => 0.02 + x * 0.78)), q = stellen(a, z.map(x => 0.1 + x * 0.9)); p.forEach((p, i) => offen(fasern, [p, [(p[0] + q[i][0]) / 2, (p[1] + q[i][1]) / 2 + 1], q[i]])); }
      if (n > 0) { const p = stellen(a, FASER), q = stellen(b, FASER); for (let i = 1; i <= n; i++) offen(fasern, mitte(p, q, i / (n + 1))); }
      const p = stellen(a, GLANZ), q = stellen(b, GLANZ); linse(licht, mitte(p, q, LICHT[0]), mitte(p, q, LICHT[1])); linse(schatten, mitte(p, q, KANTE), q);
    }
    d.push('z'); m[k] = (m[k] || '') + beide(d);
  }
  return { m, linien: beide(linien), fasern: beide(fasern), licht: beide(licht), schatten: beide(schatten) };
}
const paar = p => ring(p) + ring(um(spiegel(p))), ganz = p => ring([...p, ...um(spiegel(p)).filter(x => x[0])]); // gleicher Drehsinn, sonst entstehen Löcher
const umriss = w => { const [k, r, o, a] = [KOPF, RUMPF, OHR, ARM].map((t, i) => punkte(t).map(form(w, i === 3))); return paar(o) + ganz(k) + ganz(r) + paar(a); };
const gebaut = {}, teilVon = (v, w) => gebaut[v + (w ? 'w' : 'm')] ||= { ...baue(v === 'v' ? VORN : HINTEN, STRICHE[v], w), rand: gebaut[w ? 'w' : 'm'] ||= umriss(w) };
// Beim Tipp auf „Beenden“ schon rechnen, dann steht die Figur nach dem Speichern sofort da
export const vorab = ({ w }) => { teilVon('v', w); teilVon('h', w); };

// Fürs Teilen-Bild: die Wege beider Ansichten zum Zeichnen auf canvas. Immer dieselbe Figur, sie verrät nichts über die eigene Person.
export const wege = () => ({ v: teilVon('v'), h: teilVon('h') });
const GEMEINT = { sv: 'Schultern', ss: 'Schultern', sh: 'Schultern', la: 'Rücken', or: 'Rücken', ur: 'Rücken' };
// Nur welche Muskeln dran waren, ohne Sätze und ohne Abstufung, immer in derselben Reihenfolge. Muskeln, die bloß mitgeholfen haben, zählen nur, wenn es sonst keine gibt.
export function fuerFreunde(t) { const da = t.haupt.length ? t.haupt : t.hilft, l = Object.keys(MUSKELN).flatMap(k => da.filter(x => x.k === k)); return { rot: l.map(x => x.k), namen: l.length ? [...new Set(l.map(x => GEMEINT[x.k] || x.name))] : t.cardio }; }

/* ---------- Farben ---------- */
export const TON = { o: ['#26467a', '#2d68cc', '#4a90ff', '#83c8ff'], r: ['#57450f', '#94711a', '#dba31e', '#ffde66'], u: ['#47307a', '#6d45c2', '#9f68ff', '#d3adff'] };
// Für die Erklärung unter der Figur: je Körperteil ein Streifen von dunkel (wenig) bis hell (Plan geschafft)
export const FARBSTUFEN = Object.fromEntries(Object.entries(TON).map(([r, t]) => [r, `linear-gradient(90deg, ${t.map((f, i) => `${f} ${i * 25}% ${i * 25 + 25}%`).join(', ')})`]));
const GRUND = 'var(--kgrund, #171b1e)', RAND = 'var(--krand, #3a4146)', RUHE = 'var(--kruhe, #2a3035)', NEBEN = 'var(--kneben, #20252a)';

let nr = 0;
// v = von vorn, h = von hinten. stufen: { br: 4, tr: 1 }, 0 bis 4. o.w zeichnet die Frauenfigur, o.tipp macht die Muskeln antippbar.
// Jede Fläche steht nur einmal da, Farbe und Schein greifen mit <use> darauf zurück.
export function figur(v, stufen, name, o = {}) {
  const { m, rand, linien, fasern, licht, schatten } = teilVon(v, o.w), id = `mf${++nr}`, hell = Object.keys(m).filter(k => k && stufen[k]), ton = (k, s = stufen[k]) => TON[MUSKELN[k][1]][s - 1];
  const stueck = (k, x) => `<use href="#${id}${k}" ${x}/>`, stark = hell.filter(k => stufen[k] > 2), schein = (b, d) => `<g fill="none" stroke-width="${b}" stroke-opacity="${d}">${stark.map(k => stueck(k, `stroke="${ton(k, 3)}"`)).join('')}</g>`;
  return `<svg viewBox="-396 0 792 1640" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}><path d="${rand}" fill="${RAND}" stroke="${RAND}" stroke-width="8"/><path d="${rand}" fill="${GRUND}"/><path d="${linien}" fill="none" stroke="${RAND}" stroke-width="3" stroke-linecap="round"/><g stroke-linejoin="round"><g fill="${RUHE}" stroke="#0b0d0e" stroke-width="3.6">${Object.entries(m).map(([k, d]) => k ? `<path id="${id}${k}" d="${d}"/>` : `<path d="${d}" fill="${NEBEN}"/>`).join('')}</g>${hell.length ? `<g class="mhell">${stark.length ? schein(54, 0.06) + schein(36, 0.08) + schein(18, 0.17) : ''}<g stroke="#0b0d0e" stroke-width="3.6">${hell.map(k => stueck(k, `fill="${ton(k)}"${o.tipp ? ` data-a="mu" data-w="${k}"` : ''}`)).join('')}</g></g>` : ''}</g><g pointer-events="none"><path d="${schatten}" fill-opacity=".2"/><path d="${licht}" fill="#fff" fill-opacity=".09"/><path d="${fasern}" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="2.2" stroke-linecap="round"/></g></svg>`;
}
const stufe = a => a <= 0 ? 0 : a >= 0.995 ? 4 : a >= 0.66 ? 3 : a >= 0.33 ? 2 : 1;
export function koerperBild(ist, soll, o) {
  const s = Object.fromEntries(Object.keys(MUSKELN).map(m => [m, stufe((ist[m] || 0) / (soll[m] || 6))]));
  return figur('v', s, 'Körper von vorn', o) + figur('h', s, 'Körper von hinten', o);
}

/* ---------- Was ein Training getroffen hat ---------- */
// Sätze je Muskel wie in der Wochenrechnung, Hilfsmuskeln zählen halb. Stufe 1 hilft nur mit, 2 bis 4 sind Hauptmuskeln.
export function trainiert(w, map) {
  const m = {}, ohne = new Set(), cardio = new Set();
  const dazu = (u, n) => {
    if (!u || !n) return; if (!u.prim?.length && !u.sek?.length) { (u.art === 'cardio' ? cardio : ohne).add(u.name); return; }
    for (const [l, f] of [[u.prim || [], 1], [u.sek || [], 0.5]]) for (const k of l) if (MUSKELN[k]) { const x = m[k] ||= { k, name: MUSKELN[k][0], n: 0, haupt: 0, ueb: [] }; x.n += n * f; if (f === 1) x.haupt += n; x.ueb.push([u.name, n]); }
  };
  for (const e of w.ueb || []) dazu(map.get(e.id), e.saetze.filter(s => s.ok && s.w > 0).length);
  for (const { id, n } of w.ohne || []) dazu(map.get(id), n);
  const l = Object.values(m).sort((a, b) => !!b.haupt - !!a.haupt || b.n - a.n);
  for (const x of l) x.stufe = !x.haupt ? 1 : x.n >= 6 ? 4 : x.n >= 3 ? 3 : 2;
  return { haupt: l.filter(x => x.haupt), hilft: l.filter(x => !x.haupt), ohne: [...ohne], cardio: [...cardio], stufen: Object.fromEntries(l.map(x => [x.k, x.stufe])) };
}
export const inWorten = l => l.map((x, i) => `${x.name} ${fmt(x.n, 1)}${i ? '' : x.n === 1 ? ' Satz' : ' Sätze'}`).join(', ');
const sag = t => t.haupt.length || t.hilft.length ? [t.haupt.length && `Trainiert: ${inWorten(t.haupt)}.`, t.hilft.length && `Mitgeholfen: ${inWorten(t.hilft)}.`].filter(Boolean).join(' ') : 'Körper von vorn und hinten, kein Muskel mit Sätzen.';
export const trainingsBild = (t, o) => `<div class="koerper" role="img" aria-label="${sag(t)}">${figur('v', t.stufen, '', o)}${figur('h', t.stufen, '', o)}</div>`;
export function muskelSaetze(t) {
  const max = Math.max(1, ...t.haupt.map(x => x.n));
  return `${t.haupt.length ? `<ul class="msaetze" aria-label="Sätze je Muskel">${t.haupt.map(x => `<li><span>${x.name}</span><b>${fmt(x.n, 1)}</b><i style="width:${Math.max(6, x.n / max * 100).toFixed(0)}%;background:${TON[MUSKELN[x.k][1]][x.stufe - 1]}"></i></li>`).join('')}</ul>` : ''}${t.hilft.length ? `<p class="leise klein">Mitgeholfen: ${inWorten(t.hilft)}.</p>` : ''}`;
}
