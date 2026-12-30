// Mehrere Standorte: Dieselbe Maschine ist in jedem Studio eine andere. Gewichte, Vergleich und Bestwerte zählen darum je Standort.
// einst.orte = { an, l: [{ id, n }], jetzt, gefragt }. gefragt: Die Person hat gesagt, wo sie bisher trainiert hat. Der erste Standort ist der Stamm: Zu ihm gehört alles, was vor dem Einschalten da war (Trainings ohne ort, S.gew, S.unotiz, S.uaus).
// Alles für die anderen Standorte liegt unter S.orte[id] = { gew, unotiz, uaus, ersatz }.
import { abstand, uebIn } from './logik.js';
import { last } from './steigerung.js';
export const HOECHSTENS = 4;
// Kurzhantel, Langhantel, Körpergewicht und Ausdauer sind überall gleich. Maschinen, Kabelzüge, Multipressen und eigene Geräte nicht.
export const gebunden = u => ['hs', 'ma', 'ka', 'mp', 'ei'].includes(u.gruppe) && u.art !== 'cardio' && !u.ohne;
export function pruefe(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.l)) return undefined;
  const da = new Set(), l = o.l.filter(x => x && typeof x.id === 'string' && x.id && !da.has(x.id) && da.add(x.id)).slice(0, HOECHSTENS).map(x => ({ id: x.id, n: String(x.n ?? '').slice(0, 30) }));
  return l.length ? { an: o.an === true && l.length > 1, l, jetzt: l.some(x => x.id === o.jetzt) ? o.jetzt : l[0].id, ...(o.gefragt ? { gefragt: 1 } : {}) } : undefined;
}
export const raum = x => ({ gew: { ...(x?.gew || {}) }, unotiz: { ...(x?.unotiz || {}) }, uaus: Array.isArray(x?.uaus) ? [...x.uaus] : [], ersatz: { ...(x?.ersatz || {}) } });
export const stamm = o => o?.l[0]?.id;
export const vonW = (w, o) => w.ort || stamm(o);
export const name = (o, id) => { const i = o?.l.findIndex(x => x.id === id) ?? -1; return i < 0 ? 'Anderer Standort' : o.l[i].n.trim() || `Standort ${i + 1}`; };
// Trainings, mit denen eine Übung an diesem Standort verglichen werden darf
export const nur = (ws, u, ort, o) => !(o?.l.length > 1) || !gebunden(u) ? ws : ws.filter(w => vonW(w, o) === ort);

const zaehlt = w => w.ende && !w.start0 && !['deload', 'einstieg'].includes(w.phase);
const kraft = (w, u, koerper) => { const e = uebIn(w, u.id), s = e && !e.schon ? e.saetze.filter(x => x.ok && x.w > 0) : []; return s.length ? s.reduce((a, x) => a + last(u, x.kg, koerper) * (1 + (x.w + (x.rir ?? 0)) / 30), 0) / s.length : 0; };
// Wie viel stärker ist man an den anderen Standorten geworden, seit man hier zuletzt war? Verglichen wird dort mit dort. Übernommen wird nur die Hälfte, höchstens 8 %, und nie ein Minus.
export function zuwachs(ws, u, ort, o, seit, datum, koerper) {
  let g = 0; if (!(o?.l.length > 1) || !gebunden(u)) return 0;
  for (const x of new Set(ws.map(w => vonW(w, o)))) {
    if (x === ort) continue; const l = ws.filter(w => zaehlt(w) && vonW(w, o) === x && w.datum <= datum).map(w => ({ d: w.datum, v: kraft(w, u, koerper) })).filter(x => x.v > 0).sort((a, b) => a.d < b.d ? -1 : 1);
    const alt = l.findLast(y => y.d <= seit && abstand(y.d, seit) <= 28), neu = l.at(-1); if (alt && neu && abstand(alt.d, neu.d) > 6 && neu.d > seit) g = Math.max(g, neu.v / alt.v - 1);
  }
  return Math.min(0.08, g / 2);
}
// Wann wurde die Übung überhaupt zuletzt gemacht, egal wo? Wer in der einen Stadt weitertrainiert, war nicht in der Pause.
export const zuletzt = (ws, id, datum, ohne) => ws.reduce((a, w) => w.ende && !w.start0 && w.id !== ohne && w.datum <= datum && (!a || w.datum > a) && uebIn(w, id)?.saetze.some(s => s.ok && s.w > 0) ? w.datum : a, null);

// Für Kurven und Momentum: An fremden Standorten bekommt eine Maschine eine eigene Kennung, zum Beispiel ma-add@frankfurt. So sieht ein Wechsel nicht wie ein Sprung aus.
export const kennung = (id, ort, u, o) => o?.l.length > 1 && gebunden(u) && ort !== stamm(o) ? `${id}@${ort}` : id;
export const teile = k => { const i = String(k).indexOf('@'); return i < 0 ? [k, null] : [k.slice(0, i), k.slice(i + 1)]; };
export function getrennt(ws, map, o) {
  if (!(o?.l.length > 1)) return { ws, map, mehr: {} }; const m = new Map(map), mehr = {};
  const neu = ws.map(w => vonW(w, o) === stamm(o) ? w : { ...w, ueb: w.ueb.map(e => { const u = map.get(e.id); if (!u || !gebunden(u)) return e; const k = `${e.id}@${w.ort}`; if (!m.has(k)) { m.set(k, { ...u, id: k, name: `${u.name} (${name(o, w.ort)})` }); (mehr[e.id] ||= []).push(k); } return { ...e, id: k }; }) });
  return { ws: neu, map: m, mehr };
}
