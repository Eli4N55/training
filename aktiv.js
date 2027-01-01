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
// Anteil, den man zusätzlich essen darf. Vorgabe: die Hälfte ohne Überschuss, drei Viertel im Aufbau. Unter 18 zählt alles, damit beim Wachsen nichts fehlt.
export const quote = (modus, alter) => alter > 0 && alter < 18 ? 1 : modus === 'aufbau' || modus === 'halten' ? 0.75 : 0.5;

// Alle Aktivitäten eines Tages: von Hand eingetragene und Cardio aus dem Training
export function amTag(d, { akt, ws, kg, modus, alter }) {
  const l = akt.filter(a => a.d === d), q = quote(modus, alter);
  for (const w of ws) if (w.datum === d && w.ende && !w.start0) for (const e of w.ueb) { const art = GERAET[e.id], min = art ? e.saetze.filter(s => s.ok).reduce((a, s) => a + (s.w || 0), 0) : 0; if (min) l.push({ id: `${w.id}-${e.id}`, d, art, stufe: 1, min, kcal: verbrannt({ art, min, kg: kg || 70 }), q, auto: true }); }
  return l.map(a => ({ ...a, q: a.q ?? q }));
}
// frei: So viele kcal Sport dürfen höchstens ungegessen bleiben (sportFrei in kalorien.js). Bei sehr viel Sport wird der Anteil dadurch größer.
export const gutschrift = (l, frei = Infinity) => Math.round(Math.max(l.reduce((a, x) => a + x.kcal * x.q, 0), l.reduce((a, x) => a + x.kcal, 0) - frei) / 10) * 10;
// Mehr Kalorien an dem Tag, vor allem als Kohlenhydrate. Eiweiß bleibt gleich.
export const zielMit = (z, g) => !z || !g ? z : { ...z, kcal: z.kcal + g, k: z.k + Math.round(g * 0.75 / 4), f: z.f + Math.round(g * 0.25 / 9) };
// Minuten für die WHO-Empfehlung von 150 pro Woche: Harte zählen doppelt
export const whoMinuten = l => Math.round(l.reduce((a, x) => { const m = ARTEN[x.art][(x.stufe ?? 1) + 1]; return a + (m >= 6 ? 2 : m >= 3 ? 1 : 0) * x.min; }, 0));

/* ---------- Am Stück ---------- */
// Essen: Tage in Folge mit mindestens einem Eintrag, egal wie viel gegessen wurde. Heute darf noch leer sein, das bricht nichts ab. Freie Tage (Urlaub, krank, Pause) ohne Eintrag zählen nicht, brechen aber auch nichts ab.
export function essenSerie(hat, heute, frei = () => false) { let n = 0, d = hat(heute) ? heute : plus(heute, -1); while (hat(d) || frei(d)) { if (hat(d)) n++; d = plus(d, -1); } return n; }
// Geplante Trainings je Woche: [{ ab: Montag, n, seit }], damit ein neuer Plan die alten Wochen nicht umwirft. seit ist der Tag der Änderung.
export const sollAm = (soll, mo) => [...soll].reverse().find(s => s.ab <= mo)?.n ?? soll[0]?.n ?? 0;
// Trägt eine Änderung ein und gibt sonst dieselbe Liste zurück. Wer noch nie trainiert hat (leer), hat auch keine alten Wochen.
export function sollNeu(soll, plan, heute, leer) {
  const n = plan.tage.length, mo = montag(heute), anders = s => s?.n !== n || plan.seit > (s.seit || ''); if (!anders(soll.at(-1))) return soll;
  const alt = leer ? [] : soll.filter(s => s.ab !== mo); return alt.length && !anders(alt.at(-1)) ? alt : [...alt, { ab: alt.length ? mo : '2000-01-03', n, seit: plan.seit > heute ? plan.seit : heute }];
}
// Training: Jedes fertige Training zählt sofort eins, auch ein zusätzliches. Die Serie endet nur durch eine abgeschlossene Woche mit weniger Trainings als geplant.
// Die Woche mit dem ersten Training und eine Woche, in der nach Montag ein neuer Plan kam, können sie nicht beenden.
// Aktive Tage ab 30 Minuten, zum Beispiel im Skiurlaub, retten die Woche wie ein Training, geben selbst aber keine Flamme.
// frei(Montag): so viele geplante Trainings fielen in der Woche in Urlaub, Krankheit oder Pause. Sie fehlen dann nicht.
export function trainingSerie(ws, soll, heute, akt = [], frei = () => 0) {
  const tage = ws.filter(w => w.ende && !w.start0 && w.datum <= heute).map(w => w.datum).sort(), am = new Set(tage), min = {}; if (!tage.length) return 0; // Was in der Zukunft liegt, zählt erst dann
  for (const a of akt) if (a.d <= heute && !am.has(a.d)) min[a.d] = (min[a.d] || 0) + a.min;
  const z = [...tage, ...Object.keys(min).filter(d => min[d] >= 30)].sort(), abTag = d => { let n = 0; while (z.at(-1) >= d) { z.pop(); n++; } return n; }, erste = montag(tage[0]); let ab = montag(heute); abTag(ab);
  while (ab > erste) {
    const m = plus(ab, -7), n = abTag(m);
    if (m > erste && n < sollAm(soll, m) - frei(m) && !soll.some(s => s.seit > m && s.seit < ab)) break;
    ab = m;
  }
  return tage.filter(d => d >= ab).length;
}
