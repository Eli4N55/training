// Aktivitäten neben dem Krafttraining, was sie für das Kalorienziel zählen, und die Serien am Stück.
import { plus, montag } from './logik.js';

// MET-Werte aus dem Compendium of Physical Activities 2024: locker, mittel, hart
export const ARTEN = {
  ski: ['Skifahren, Snowboard', 4.3, 6.3, 8], lang: ['Langlauf', 6.8, 8.5, 11], schlitten: ['Schlittenfahren', 5, 7, 7], eis: ['Eislaufen', 5.5, 7, 9],
  laufen: ['Laufen', 7.5, 9.3, 11.8], rad: ['Radfahren', 4.3, 7, 9], schwimmen: ['Schwimmen', 5.8, 7, 9.8], wandern: ['Wandern', 3.8, 5.3, 6],
  fussball: ['Fußball', 7, 7, 9.5], handball: ['Handball', 7, 8, 12], basket: ['Basketball', 6, 7.5, 8], tennis: ['Tennis', 5, 6.8, 8], badminton: ['Badminton', 5.5, 6, 7], volley: ['Volleyball', 3, 4, 6],
  tanzen: ['Tanzen', 3.8, 5, 7], kampf: ['Kampfsport', 5.3, 8, 10.3], klettern: ['Klettern', 5.8, 7, 8], reiten: ['Reiten', 3.8, 5.5, 7.3], inline: ['Inlineskaten', 6, 7.5, 9.8],
  crosstrainer: ['Crosstrainer', 4, 5, 9], rudern: ['Rudergerät', 4, 5, 7.3], treppe: ['Stairmaster', 6, 9.3, 9.3], yoga: ['Yoga', 2.3, 2.3, 4], garten: ['Gartenarbeit, Schneeschippen', 2.3, 5.3, 7.5], sonst: ['Etwas anderes', 3, 5, 8],
};
export const STUFEN = ['Locker', 'Mittel', 'Hart'];
// Cardiogeräte im Trainingsplan
const GERAET = { 'ca-lauf': 'laufen', 'ca-stair': 'treppe', 'ca-cross': 'crosstrainer', 'ca-rad': 'rad', 'ca-ruder': 'rudern', 'ca-air': 'rad' };

// Nur die zusätzlichen Kalorien: Die Ruhe steckt schon im Tagesverbrauch, darum MET minus 1
export const verbrannt = ({ art, stufe = 1, min, kg }) => Math.round((ARTEN[art][stufe + 1] - 1) * kg * min / 60);
// Anteil, den man zusätzlich essen darf. Vorgabe: die Hälfte ohne Überschuss, drei Viertel im Aufbau. Unter 18 kein Abzug beim Wachsen.
export const quote = (modus, alter) => modus === 'aufbau' || modus === 'halten' || alter > 0 && alter < 18 ? 0.75 : 0.5;

// Alle Aktivitäten eines Tages: von Hand eingetragene und Cardio aus dem Training
export function amTag(d, { akt, ws, kg, modus, alter }) {
  const l = akt.filter(a => a.d === d), q = quote(modus, alter);
  for (const w of ws) if (w.datum === d && w.ende && !w.start0) for (const e of w.ueb) { const art = GERAET[e.id], min = art ? e.saetze.filter(s => s.ok).reduce((a, s) => a + (s.w || 0), 0) : 0; if (min) l.push({ id: `${w.id}-${e.id}`, d, art, stufe: 1, min, kcal: verbrannt({ art, min, kg: kg || 70 }), q, auto: true }); }
  return l.map(a => ({ ...a, q: a.q ?? q }));
}
export const gutschrift = l => Math.round(l.reduce((a, x) => a + x.kcal * x.q, 0) / 10) * 10;
// Mehr Kalorien an dem Tag, vor allem als Kohlenhydrate. Eiweiß bleibt gleich.
export const zielMit = (z, g) => !z || !g ? z : { ...z, kcal: z.kcal + g, k: z.k + Math.round(g * 0.75 / 4), f: z.f + Math.round(g * 0.25 / 9) };
// Minuten für die WHO-Empfehlung von 150 pro Woche: Harte zählen doppelt
export const whoMinuten = l => Math.round(l.reduce((a, x) => { const m = ARTEN[x.art][(x.stufe ?? 1) + 1]; return a + (m >= 6 ? 2 : m >= 3 ? 1 : 0) * x.min; }, 0));

/* ---------- Am Stück ---------- */
// Essen: Tage mit Einträgen. Heute darf noch leer sein, das bricht nichts ab.
export function essenSerie(hat, heute) { let n = 0, d = hat(heute) ? heute : plus(heute, -1); while (hat(d)) { n++; d = plus(d, -1); } return n; }
// Training: Wochen, in denen alle geplanten Trainings geschafft sind. Die laufende Woche zählt erst, wenn sie voll ist.
// soll: [{ ab: Montag, n }], damit ein neuer Plan die alten Wochen nicht umwirft. Aktive Tage ab 30 Minuten, zum Beispiel im Skiurlaub, zählen wie ein Training.
export const sollAm = (soll, mo) => [...soll].reverse().find(s => s.ab <= mo)?.n ?? soll[0]?.n ?? 0;
export function trainingSerie(ws, soll, heute, akt = []) {
  const z = {}; for (const w of ws) if (w.ende && !w.start0) { const m = montag(w.datum); z[m] = (z[m] || 0) + 1; }
  const frei = {}, am = new Set(ws.filter(w => w.ende && !w.start0).map(w => w.datum)); for (const a of akt) if (!am.has(a.d)) frei[a.d] = (frei[a.d] || 0) + a.min; for (const d in frei) if (frei[d] >= 30) { const m = montag(d); z[m] = (z[m] || 0) + 1; }
  const voll = m => { const s = sollAm(soll, m); return s > 0 && (z[m] || 0) >= s; }; let m = montag(heute), n = 0; if (!voll(m)) m = plus(m, -7); while (voll(m)) { n++; m = plus(m, -7); } return n;
}
