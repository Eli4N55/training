// Mahlzeiten: eigene Uhrzeiten, Rezepte mit Portionen und Vorschläge für den Rest des Tages. Hier wird nur gerechnet, nichts gezeichnet.
import { naehr, addiere, fmt } from './logik.js';

/* ---------- Eigene Zeiten ---------- */
// Minuten seit Mitternacht, ab denen eine Mahlzeit gilt. Die letzte gilt weiter, bis die nächste beginnt, auch über Mitternacht.
// So passt es auch bei Nachtschicht, zum Beispiel Frühstück ab 15 Uhr und Abendessen ab 3 Uhr.
export const ZEITEN0 = { frueh: 0, mittag: 630, snack: 900, abend: 1050 }, ABSTAND = 30;
const FOLGE = Object.keys(ZEITEN0), TAG = 1440;
export const zeitText = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const zeitZahl = t => { const x = /^(\d\d?):(\d\d)/.exec(t || ''); return x && x[1] < 24 && x[2] < 60 ? x[1] * 60 + Number(x[2]) : null; };
// Reihum müssen die Abstände zusammen genau einen Tag ergeben. Sonst ist etwas vertauscht.
export function zeitenFehler(z) {
  if (!z || FOLGE.some(k => !Number.isInteger(z[k]) || z[k] < 0 || z[k] >= TAG)) return 'Trag bei jeder Mahlzeit eine Uhrzeit ein.';
  const a = FOLGE.map((k, i) => (z[FOLGE[(i + 1) % 4]] - z[k] + TAG) % TAG);
  if (a.reduce((x, y) => x + y, 0) !== TAG) return 'Die Zeiten müssen nacheinander kommen: Frühstück, Mittag, Snacks, Abend.';
  return a.some(x => x < ABSTAND) ? `Zwischen zwei Mahlzeiten müssen mindestens ${ABSTAND} Minuten liegen.` : '';
}
const gleich0 = z => FOLGE.every(k => z[k] === ZEITEN0[k]);
// Für Laden und Einspielen: nur die vier Zahlen, sonst nichts. undefined heißt, es gelten die üblichen Zeiten.
export const zeitenPruefe = z => zeitenFehler(z) || gleich0(z) ? undefined : Object.fromEntries(FOLGE.map(k => [k, z[k]]));
export function mzUm(min, z) {
  const l = FOLGE.map(k => [k, (z || ZEITEN0)[k]]).sort((a, b) => b[1] - a[1]);
  return (l.find(x => x[1] <= min) || l[0])[0];
}

/* ---------- Rezepte mit Portionen ---------- */
// m.t sind die Zutaten für das ganze Rezept, m.por die Portionen. Fehlt por, ist es eine Portion wie bei allen älteren Mahlzeiten.
export const MAXPOR = 50, porVon = m => Number.isInteger(m?.por) && m.por > 1 && m.por <= MAXPOR ? m.por : 1;
export const porOk = n => Math.min(MAXPOR, Math.max(1, Math.round(n) || 1));
export const ohnePor = ({ por, ...m }) => m;
export const mahlPruefe = l => Array.isArray(l) ? l.map(m => m && typeof m === 'object' && 'por' in m && porVon(m) === 1 ? ohnePor(m) : m) : l;
// Zutaten für k Portionen
export const anteil = (m, k = 1) => { const f = k / porVon(m); return m.t.map(x => ({ ...x, g: f === 1 ? x.g : Math.round(x.g * f * 1000) / 1000 })); };
export const summeVon = l => addiere(l.map(x => naehr(x.p, x.g)));
export const auswahl = por => [...new Set([0.5, 1, 1.5, 2, 3, 4].filter(k => k <= Math.max(2, por)).concat(por))];

/* ---------- Rest des Tages ---------- */
// Ist fast alles gegessen, schweigt die App. Beim Abnehmen fragt sie erst bei einer größeren Lücke, damit niemand wegen eines kleinen Rests noch isst.
export function offen(rest, ziel, abnehmen) {
  if (!(rest.kcal >= 100)) return null;
  const e = rest.e > Math.max(25, ziel.e * 0.15), k = rest.kcal >= (abnehmen ? Math.max(350, ziel.kcal * 0.2) : Math.max(250, ziel.kcal * 0.12));
  return e || k ? { e, k } : null;
}
// Passt aus der Liste der häufigen Lebensmittel: Code und Anzahl. Alles ohne Kochen, ohne Fleisch und Fisch.
export const DAZU = [['M710100', 1], ['M713100', 1], ['E111132', 2], ['M711100', 1], ['B881100', 2], ['C133000', 1], ['F503100', 1], ['F110100', 1], ['C514200', 1], ['H210100', 1], ['M141200', 1]];
const MEHRERE = { Ei: 'Eier', Scheibe: 'Scheiben', Stück: 'Stück', Riegel: 'Riegel' };
const ALK = /(?<!sch)wein\b|bier\b|\b(pils|weizen|radler|sekt|prosecco|schnaps|wodka|vodka|rum|gin|whisky|whiskey|likör|aperol|cocktail|cola|limo|limonade|energy|energydrink)\b/i;
const rundG = g => g >= 200 ? Math.round(g / 50) * 50 : g >= 50 ? Math.round(g / 10) * 10 : Math.max(5, Math.round(g / 5) * 5);
// Übliche Mengen statt 437 g. x: g (zuletzt benutzt), pg und pn (Portion), eh. Zuerst die gewohnte, danach eine kleinere.
export function portionen(x) {
  const eh = x.eh || 'g', roh = g => ({ g, text: `${fmt(g)} ${eh}` }), wort = MEHRERE[/^1 (\S+)/.exec(x.pn || '')?.[1]];
  if (x.pg > 0 && x.pn) {
    if (wort) { const n = Math.min(4, Math.max(1, Math.round((x.g || x.pg) / x.pg))), t = i => ({ g: i * x.pg, text: `${i === 1 ? x.pn : `${i} ${wort}`}, ${fmt(i * x.pg)} ${eh}` }); return Array.from({ length: n }, (_, i) => t(n - i)); }
    const n = Math.min(2, Math.max(0.5, Math.round((x.g || x.pg) / x.pg * 2) / 2)), t = k => k === 1 ? { g: x.pg, text: `${x.pn}, ${fmt(x.pg)} ${eh}` } : roh(rundG(x.pg * k)); return n > 1 ? [t(n), t(1)] : n === 1 && x.pg >= 100 ? [t(1), t(0.5)] : [t(n)];
  }
  if (x.pg > 0 && x.pg <= 500 && Math.abs(x.g / x.pg - 1) < 0.1) { const g = Math.round(x.pg); return [{ g, text: `1 Portion, ${fmt(g)} ${eh}` }]; }
  const g = Math.min(500, rundG(x.g)); return g >= 100 ? [roh(g), roh(rundG(g / 2))] : [roh(g)];
}
// Rohes Fleisch, trockener Reis, Öl, Süßes und Getränke sind als Vorschlag für zwischendurch unbrauchbar
export const taugt = x => !ALK.test(x.n) && !(/(^|[\s,(])roh\b/i.test(x.n) && !/^[FG]/.test(x.ref || '')) && !(x.p.z > 25) && !(x.p.f * 9 > x.p.kcal * 0.75 && !(x.p.e >= 12)) && x.p.kcal <= 700;
// Was in den letzten Wochen an mindestens zwei Tagen im Tagebuch stand. tage: [[Datum, Einträge]], merk: Schlüssel zu { g }, namen: Code zu { pn, pg }
export function oftGegessen(tage, gMerk = () => null, namen = () => null) {
  const m = new Map();
  for (const [d, l] of [...tage].sort((a, b) => a[0] < b[0] ? 1 : -1)) for (const x of l) {
    if (x.mz === 'mci' || !(x.g > 0) || !(x.p?.kcal > 0)) continue;
    const s = `${x.n}|${x.marke || ''}`, a = m.get(s); if (a) { a.tage.add(d); continue; }
    m.set(s, { x, tage: new Set([d]) });
  }
  return [...m.values()].filter(a => a.tage.size > 1 && taugt(a.x)).map(({ x, tage: t }) => { const h = x.q === 'bls' ? namen(x.ref) : null; return { ...x, g: gMerk(x) || x.g, pn: h?.pn, pg: h?.pg || x.pg, tage: t.size }; });
}
// eigene: aus oftGegessen, mahl: gespeicherte Mahlzeiten, dazu: Einträge aus DAZU. heute: Namen, die heute schon gegessen wurden.
export function vorschlaege({ rest, ziel, abnehmen = false, eigene = [], mahl = [], dazu = [], heute = [] }) {
  const o = offen(rest, ziel, abnehmen); if (!o) return [];
  const passt = n => n.kcal <= rest.kcal && n.kcal >= (o.e ? 50 : 80) && (!o.e || n.e >= 10 && n.e * 4 >= n.kcal * (abnehmen ? 0.3 : 0.2));
  const wert = (n, g) => { const satt = Math.min(1, n.e * 4 / n.kcal) + Math.max(0, 1 - n.kcal / g / 3.5) + Math.min(0.5, (n.b || 0) / 12); return (o.e ? 2 * Math.min(1, n.e / rest.e) : Math.min(1, n.kcal / rest.kcal)) + (abnehmen ? satt : satt * 0.2); };
  const bau = x => { for (const q of portionen(x)) { const n = naehr(x.p, q.g); if (passt(n)) return [{ n: x.n, text: q.text, g: q.g, x, kcal: n.kcal, e: n.e, art: x.q === 'bls' ? x.ref[0] : '', wert: wert(n, q.g) + Math.min(0.6, (x.tage || 0) * 0.05) - (heute.includes(x.n) ? 0.5 : 0) }]; } return []; };
  const alsMahl = m => { const l = anteil(m), n = summeVon(l), g = l.reduce((a, x) => a + x.g, 0); return l.length && !l.some(x => ALK.test(x.n)) && !ALK.test(m.n) && passt(n) ? [{ n: m.n, text: '1 Portion', mahl: m.id, kcal: n.kcal, e: n.e, art: '', wert: wert(n, g) + 0.1 - (heute.includes(m.n) ? 0.5 : 0) }] : []; };
  const sort = l => l.sort((a, b) => b.wert - a.wert), r = [];
  for (const y of [...sort([...eigene.flatMap(bau), ...mahl.flatMap(alsMahl)]), ...sort(dazu.filter(x => !heute.includes(x.n)).flatMap(bau))]) {
    if (r.length === 3) break; if (r.some(z => z.n === y.n) || y.art && r.filter(z => z.art === y.art).length > 1) continue; r.push(y);
  }
  return r;
}
