// Supersatz: zwei Übungen im Wechsel, Pause erst nach beiden. Reine Rechnung ohne Anzeige, auch für den Planer.
// So steht er in den Daten, im Plan (plan.tage[].ueb), im laufenden und im fertigen Training: Beide Übungen tragen dieselbe Kennung im Feld ss
// und stehen direkt untereinander, die erste ist zuerst dran. Eine allein zählt als normale Übung. So bringt „Rückgängig“ nach dem Entfernen
// auch den Supersatz zurück, und Daten ohne das Feld gehen weiter. Nur im laufenden Training: sr heißt, in dieser Runde schon geschafft.
import { MUSKELN } from './uebungen.js';

const fertig = e => e.saetze.reduce((a, s) => a + (s.ok ? 1 : 0), 0), offen = e => e.saetze.some(s => !s.ok);

// Stelle der anderen Übung, ohne Supersatz -1. Es sind immer nur zwei, auch wenn in einer fremden Datei mehr dieselbe Kennung haben.
export function partner(l, i) {
  const k = l?.[i]?.ss; if (!k) return -1; let a = i; while (l[a - 1]?.ss === k) a--;
  const j = (i - a) % 2 ? i - 1 : i + 1; return l[j]?.ss === k ? j : -1;
}
// Erste (a) oder zweite Übung (b) im Supersatz, sonst leer
export const teil = (l, i) => { const p = partner(l, i); return p < 0 ? '' : p > i ? 'a' : 'b'; };
export const mit = e => e?.ss ? { ss: e.ss } : {};
export const stelle = (l, ss) => l.findIndex((e, i) => e.ss === ss && partner(l, i) >= 0);

// Paar auflösen. Gibt die Stelle der anderen Übung zurück oder -1. Beide bleiben stehen, wo sie sind.
export function loese(l, i) { const p = partner(l, i); for (const e of [l[i], l[p]]) if (e) { delete e.ss; delete e.sr; } return p; }
// Paar anlegen, i ist zuerst dran, id eine neue Kennung. Die zweite rückt direkt dahinter, alle anderen behalten ihre Reihenfolge. Alte Paare der beiden gehen dabei auf.
// Es wandern dieselben Einträge, kein Satz geht verloren. Gibt die neue Stelle der ersten zurück.
export function verbinde(l, i, j, id) {
  if (i === j || !l[i] || !l[j]) return i; loese(l, i); loese(l, j);
  const a = l[i], [b] = l.splice(j, 1), n = l.indexOf(a), v = a.saetze && b.saetze ? fertig(a) - fertig(b) : 0; l.splice(n + 1, 0, b); a.ss = b.ss = id; if (v) (v > 0 ? a : b).sr = 1; return n;
}
// Nach oben (-1) oder unten (1): Ein Supersatz wandert als Ganzes, und andere gehen an beiden vorbei. Gibt die neue Stelle zurück.
export function zug(l, i, r) {
  const p = partner(l, i); if (p >= 0 && p === i + r) { [l[i], l[p]] = [l[p], l[i]]; return p; }
  const a = p < 0 ? i : Math.min(i, p), n = p < 0 ? 1 : 2, z = r < 0 ? a - 1 : a + n; if (!l[z]) return i;
  const weit = r * (partner(l, z) < 0 ? 1 : 2), block = l.splice(a, n); l.splice(a + weit, 0, ...block); return i + weit;
}

/* ---------- Ablauf der Sätze ---------- */
// Welche der beiden ist dran? Die, der in dieser Runde noch der Satz fehlt, am Anfang einer Runde die erste. Ohne Supersatz bleibt es bei n.
export function dran(l, n) {
  const p = partner(l, n); if (p < 0) return n; const a = Math.min(n, p), A = l[a], B = l[a + 1];
  return !offen(A) && !offen(B) ? n : !offen(A) || A.sr && offen(B) ? a + 1 : a;
}
// Übung n hat einen Satz geschafft. Fehlt der anderen noch der Satz dieser Runde, geht es ohne Pause dorthin. Sonst ist die Runde vorbei,
// und es gilt die längere der beiden Pausen. Hat die andere keine Sätze mehr, gilt die eigene. null heißt: kein Supersatz.
export function geschafft(l, n) {
  const p = partner(l, n); if (p < 0) return null; const ich = l[n], du = l[p], beide = !!du.sr; delete du.sr; delete ich.sr;
  if (!beide && offen(du)) { ich.sr = 1; return { zu: p, pause: 0 }; }
  return { zu: dran(l, n), pause: beide ? Math.max(ich.p || 0, du.p || 0) : ich.p || 0 };
}
// Der Haken von Übung n ist wieder weg: Dann fehlt ihr der Satz, und die andere war schon dran.
export function zurueck(l, n) { const p = partner(l, n); if (p < 0) return; if (l[n].sr) delete l[n].sr; else if (fertig(l[p])) l[p].sr = 1; }
// Runde für die Anzeige. ohne: Die Übung, die jetzt dran ist, kommt ohne Pause gleich nach der anderen.
export function runde(l, n) {
  const d = dran(l, n), q = partner(l, d), x = [l[d], l[q]], rest = Math.max(...x.map(e => e.saetze.length - fertig(e) + (e.sr ? 1 : 0))), von = Math.max(...x.map(e => e.saetze.length));
  return x.some(offen) ? { von, jetzt: von - rest + 1, ohne: offen(l[d]) && !!l[q].sr } : { von, jetzt: von, fertig: true };
}
// Pausen eines Plantags in Sekunden. Ein Supersatz braucht je Runde nur eine, das spart Zeit. Für Zeitangaben und ein Zeitlimit.
export const pausenzeit = l => l.reduce((s, a, i) => {
  const p = partner(l, i), b = l[p], pa = a.p || 0; if (p < 0) return s + a.s * pa; if (p < i) return s;
  const pb = b.p || 0, r = Math.min(a.s, b.s); return s + r * Math.max(pa, pb) + (a.s - r) * pa + (b.s - r) * pb;
}, 0);

/* ---------- Was passt zusammen? ---------- */
// Gegenmuskeln: So wurden Supersätze in den Studien geprüft, zum Beispiel Bankdrücken und Bankziehen (Iversen und andere 2021)
const GEGEN = [[['br'], ['la', 'or', 'sh']], [['sv'], ['la', 'sh']], [['bi'], ['tr']], [['qu'], ['bb']], [['ba'], ['ur']], [['ad'], ['ab']]];
const name = l => l.map(m => MUSKELN[m][0]).join(', ');
// Zwei Übungen aus der Geräteliste. w: 3 Gegenmuskel, 2 andere Muskeln, 1 ein Muskel hilft bei beiden mit oder ist unbekannt, 0 gleicher Muskel
export function passt(u, v) {
  const gleich = u.prim.find(m => v.prim.includes(m)); if (gleich) return { w: 0, text: `Gleicher Muskel: ${name([gleich])}. Da gehen weniger Wiederholungen` };
  if (!u.prim.length || !v.prim.length) return { w: 1, text: '' };
  const hilft = v.prim.find(m => u.sek.includes(m)) || u.prim.find(m => v.sek.includes(m)); if (hilft) return { w: 1, text: `${name([hilft])} arbeitet bei beiden. Da gehen weniger Wiederholungen` };
  const hat = (x, l) => x.prim.some(m => l.includes(m)); return GEGEN.some(([a, b]) => hat(u, a) && hat(v, b) || hat(u, b) && hat(v, a)) ? { w: 3, text: `Gegenmuskel: ${name(v.prim)}` } : { w: 2, text: `Andere Muskeln: ${name(v.prim)}` };
}
// Kurz gesagt, zum Beispiel für den Planer: 'gut' sind Gegenmuskeln, 'geht' andere Muskeln, 'schlecht' alles mit einem gemeinsamen Muskel, mit Cardio oder ohne bekannten Muskel
export const guete = (u, v) => u.art === 'cardio' || v.art === 'cardio' ? 'schlecht' : ['schlecht', 'schlecht', 'geht', 'gut'][passt(u, v).w];
// Geht hier ein Supersatz? Cardio nicht, und im Training muss noch etwas zu tun sein. Im Plan gibt es noch keine Sätze.
export const geht = (e, u) => u.art !== 'cardio' && (!e.saetze || offen(e));
// Andere offene Übungen, die besten zuerst. Bei Gleichstand gewinnt die, die ohnehin als Nächstes käme.
export function vorschlaege(l, n, U) {
  const u = U(l[n].id), weit = j => j > n ? j - n : l.length + n - j;
  return l.map((e, j) => ({ j, e, u: U(e.id) })).filter(x => x.j !== n && partner(l, x.j) < 0 && geht(x.e, x.u)).map(x => ({ ...x, ...passt(u, x.u) })).sort((a, b) => b.w - a.w || weit(a.j) - weit(b.j));
}
export const INFO = {
  text: 'Du machst beide Übungen direkt hintereinander und erst danach Pause. In Studien sparte das ein Drittel bis die Hälfte der Zeit, und die Leute schafften trotzdem etwa gleich viel. Getestet wurde es mit Gegenmuskeln wie Brust und Rücken, lange Studien gibt es dazu kaum.',
  dazu: 'Es strengt mehr an, und im Studio belegst du zwei Geräte.',
  quelle: { titel: 'Iversen und andere 2021, Sports Medicine', url: 'https://doi.org/10.1007/s40279-021-01490-1' },
};
