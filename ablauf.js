// Ablauf im laufenden Training: welcher Satz dran ist, welche Übung danach kommt und was zusammenklappt.
// Reine Rechnung ohne Anzeige, gezeichnet wird in seite-training.js. l ist die Liste der Übungen (aktiv.ueb).
import { partner, dran as paarDran } from './supersatz.js';
import { fmt } from './logik.js';

export const offen = e => e.saetze.some(x => !x.ok);
export const satzDran = e => e.saetze.findIndex(x => !x.ok); // -1: alle geschafft

// Die nächste offene Übung in der Reihenfolge vom Plan. War ein Gerät besetzt, kommt die ausgelassene Übung also gleich nach der Ersatzübung wieder dran.
// i selbst (und ein Supersatz, zu dem i gehört) nur, wenn sonst nichts mehr offen ist.
export function naechste(l, i) {
  const p = partner(l, i), such = f => l.findIndex((e, m) => f(m) && offen(e));
  let k = such(m => m !== i && m !== p); if (k < 0) k = such(() => true);
  return k < 0 ? -1 : paarDran(l, k);
}
// Übung i ist geschafft: Im Supersatz kommt zuerst die andere, wenn sie noch Sätze hat
export function danach(l, i) { const p = partner(l, i); return p >= 0 && offen(l[p]) ? p : naechste(l, i); }
// Nach einem Neustart: zuerst die angefangene Übung, sonst die nächste nach der letzten geschafften
export function weiterBei(l) {
  const a = l.findLastIndex(e => offen(e) && e.saetze.some(x => x.ok)); return a >= 0 ? paarDran(l, a) : danach(l, l.findLastIndex(e => !offen(e)));
}
// Geschaffte Übungen vor der offenen, ohne offene alle geschafften. Ein Supersatz zählt nur ganz, er wird nie getrennt.
export function fertige(l, auf) {
  const teile = i => { const p = partner(l, i); return p < 0 ? [i] : [i, p]; }, grenze = l[auf] ? Math.min(...teile(auf)) : l.length;
  return l.map((e, i) => i).filter(i => teile(i).every(m => m < grenze && !offen(l[m])));
}

// Was gerade dran ist: leer (keine Übung), satz (Übung n, Satz j), ueb (keine offen oder die offene ist fertig, weiter geht es bei n) oder fertig.
// Im Supersatz steht in dann die Übung, die ohne Pause folgt, oder -1, wenn erst Pause ist. zu ist die zuletzt zugeklappte Übung, die lässt Weiter erst einmal aus.
export function stand(l, auf, zu = -1) {
  if (!l.length) return { art: 'leer' }; const e = l[auf], j = e ? satzDran(e) : -1;
  if (j < 0) { const n = e ? danach(l, auf) : naechste(l, zu); return n < 0 ? { art: 'fertig' } : { art: 'ueb', n }; }
  const p = partner(l, auf), du = l[p]; return { art: 'satz', n: auf, j, von: e.saetze.length, ...(du ? { dann: offen(du) && !du.sr ? p : -1 } : {}) };
}

// Wie viel in Reserve bleiben soll. mind ist die Untergrenze für Kinder und Jugendliche.
export const ziel = (e, a, mind = 0) => Math.max(mind, e.rir ?? a?.rir ?? 2);
// Was in der Zeile steht: das Eingestellte, bei offenen Sätzen sonst das Ziel. Alte geschaffte Sätze ohne Angabe bleiben leer (null). 4 heißt vier oder mehr.
export const reserve = (x, z) => x.rir ?? (x.ok ? null : Math.min(4, z));
export const reserveWort = r => r == null ? '–' : r > 3 ? '4+' : `${r}`;

// Ein Satz in einer Zeile, ohne die Reserve
export function kurz(u, x) {
  const w = x.w == null ? '–' : Number(x.w), kg = x.kg == null ? '–' : fmt(x.kg, 2);
  if (u.art === 'cardio') return `${w} Min.${x.kg ? `, ${kg} km` : ''}`;
  if (u.art === 'zeit') return `${w} Sek.${x.kg ? ` mit ${kg} kg` : ''}`;
  if (u.art === 'zusatz' || x.kg == null) return `${w} Wdh.${x.kg ? ` mit ${kg} kg` : ''}`; // noch kein Gewicht bekannt: nur die Wiederholungen
  return `${kg} kg${u.art === 'hilfe' ? ' Hilfe' : ''} × ${w}`;
}

// Die Zeilen im aufgeklappten Satz: k Feld, n Name (darf bei wenig Platz getrennt werden), l Name für Plus und Minus, s steht klein darunter
export function zeilen(u, einheit, ohneKg, ohneRir) {
  const z = (k, n, s = '', l = n) => ({ k, n, l, s }), kg = ohneKg ? [] : [{ zusatz: z('kg', 'Zusatz\u00adgewicht', 'kg', 'Zusatzgewicht'), zeit: z('kg', 'Zusatz\u00adgewicht', 'kg', 'Zusatzgewicht'), hilfe: z('kg', 'Hilfe', 'kg, weniger ist schwerer'), cardio: z('kg', 'Strecke', 'km') }[u.art] || z('kg', 'Gewicht', einheit)];
  const w = { zeit: z('w', 'Sekunden'), cardio: z('w', 'Minuten') }[u.art] || z('w', 'Wieder\u00adholungen', '', 'Wiederholungen'); return ohneRir ? [w, ...kg] : [...kg, w, z('rir', 'In\u00a0Reserve', 'so viele hättest du noch geschafft', 'Reserve')];
}
