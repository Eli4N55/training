// Trainingssteuerung: Wochenphasen, verfügbare Gewichte und der Vorschlag für den nächsten Satz.
// Grundidee: Wiederholungen + Reserve = Wiederholungen bis zum Muskelversagen. Daraus lässt sich
// mit der Epley-Formel umrechnen, was bei anderem Gewicht und anderer Reserve möglich ist.
import { montag, plus, abstand, fmt, uebIn } from './logik.js';
import { lage, stelle } from './pause.js';

export const PHASEN = {
  normal: { name: 'Normal', kurz: 'Normal', info: 'Normales Training: Geht ein Gewicht gut, kommt eine Wiederholung oder das nächste Gewicht dazu.' },
  over: { name: 'Overreaching', kurz: 'Overreaching', eng: 'Over', info: 'Ab jetzt wird es schwerer, eine Woche lang näher ans Limit.' },
  peak: { name: 'Peak Week', kurz: 'Peak', info: 'Alles geben: keine Wiederholung in Reserve, aber sauber.' },
  deload: { name: 'Deload', kurz: 'Deload', info: 'Erholen: weniger Sätze, nicht bis ans Limit.' },
  einstieg: { name: 'Wiedereinstieg', kurz: 'Wiedereinstieg', info: 'Nach der Pause sanft anfangen: weniger Sätze und mehr in Reserve, damit sich dein Körper wieder gewöhnt.' },
  pause: { name: 'Pause', kurz: 'Pause', info: 'Der Zyklus steht still und wartet auf dich.' },
};
// Sechs Wochen im Kreis: drei normale Wochen mit zwei in Reserve ("von"), eine Woche Overreaching mit einer ("bis"), eine Peak Week mit keiner, ein Deload.
// "auf" zählt die normalen Wochen und das Overreaching zusammen.
// Wie die Reserve über die Wochen sinkt, ist eine Praxisregel. Bis zum Limit muss für Muskeln und Kraft niemand (ACSM 2026).
// Im Deload sind es weniger Sätze bei gleichem Gewicht. Vier in Reserve kann kaum jemand schätzen, zwei schon.
export const ZYKLUS0 = { v: 4, an: true, start: null, auf: 4, rir: { von: 2, bis: 1, peak: 0, deload: 2 } };
const FEST = 2; // Reserve ohne Wochenphasen
export const folge = z => [...Array(Math.min(12, Math.max(1, Math.round(z.auf) || 4)) - 1).fill('normal'), 'over', 'peak', 'deload'];
export const reserve = (z, i) => z.rir[{ normal: 'von', over: 'bis' }[folge(z)[i]] || folge(z)[i]];
// Bis gar nichts mehr geht, muss für Muskeln und Kraft niemand trainieren (ACSM 2026). Wer neu dabei oder ab 60 ist, behält in der Peak Week darum
// eine Wiederholung in Reserve, außer die Zahl wurde von Hand gewählt (peakHand). Hier steht, was dann wirklich gilt.
export const NEU_TAGE = 183;
export const sacht = ({ alter, stufe, tage }) => alter >= 60 || stufe === 'neu' && tage < NEU_TAGE;
export const mindReserve = (ph, n) => n ? { ...ph, rir: Math.max(ph.rir, n), mind: n } : ph;
// Schwere Übungen mit freier Langhantel: Wer allein trainiert, kommt beim Muskelversagen nicht mehr unter der Stange heraus. Darum bleibt auch in der Peak Week eine übrig.
export const freieStange = u => u.art === 'stange' && u.pauseAlt >= 150;
// Bis Version 2.2 hießen die Werte anders, der Platz im Zyklus bleibt.
// Von 2.3 bis 2.4.1 sank die Reserve im Aufbau von drei auf eins. Wer daran nichts verstellt hat, bekommt die neue Aufteilung.
export function zyklusNeu(z) {
  if (z?.v === 2) { const { von, bis } = { von: 3, bis: 1, ...z.rir }; z = { ...z, v: 3, rir: { ...z.rir, von: von === 3 && bis === 1 ? 2 : von, bis } }; }
  if (z?.v === 3) z = { ...z, v: 4, rir: { ...z.rir, deload: (z.rir?.deload ?? 4) === 4 ? 2 : z.rir.deload } }; // bis 2.13.2 waren es vier
  if (!z || z.v >= 4) return ganz({ ...ZYKLUS0, ...z, rir: { ...ZYKLUS0.rir, ...z?.rir } });
  const r = z.rir || {}, von = r.normal ?? 2;
  return ganz({ v: 4, an: z.an !== false, start: z.start || null, auf: (z.normal ?? 3) + 1, rir: { von, bis: Math.min(r.over ?? 1, von), peak: r.peak ?? 0, deload: (r.deload ?? 4) === 4 ? 2 : r.deload }, ...(z.start ? { frage: 1 } : {}) });
}
// Auch aus einer fremden Datei nur Zahlen, mit denen sich rechnen lässt. Eine riesige Wochenzahl würde die App anhalten.
const ganz = z => { const r = (x, a, b, sonst) => Number.isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : sonst; return { ...z, start: /^\d{4}-\d\d-\d\d$/.test(z.start) ? z.start : null, auf: r(z.auf, 1, 12, ZYKLUS0.auf), rir: Object.fromEntries(Object.entries(z.rir).map(([k, v]) => [k, r(v, 0, 6, ZYKLUS0.rir[k] ?? FEST)])) }; };

export function phase(zyklus, datum) {
  const mo = montag(datum), z = zyklus?.start ? zyklusNeu(zyklus) : zyklus; if (!z?.an || !z.start) return frei(zyklus, datum) || { art: 'normal', rir: FEST, nr: 1, von: 1, mo, fest: true };
  const f = folge(z), i = stelle(z, zyklus.pausen, mo);
  return frei(zyklus, datum) || { art: f[i], rir: reserve(z, i), nr: i + 1, von: f.length, mo };
}
// In einer Pause und in den Wochen danach gilt etwas anderes. zyklus.pausen kommt aus bloecke() in pause.js, nr ist dann die Woche, in der es weitergeht.
function frei(z, datum) {
  const l = z?.pausen?.length ? lage(z.pausen, datum, z.seit) : null; if (!l) return null; const mo = montag(datum), an = z.an && z.start, y = an && zyklusNeu(z), x = an ? { nr: stelle(y, z.pausen, plus(montag(l.b.einBis || l.b.ab), l.b.einBis ? 7 : 0)) + 1, von: folge(y).length } : { nr: 1, von: 1, fest: true };
  // Die Reserve aus der Regel ist eine Untergrenze: Es gilt der größere Wert aus Zyklus und Regel
  if (l.art === 'pause') return { art: 'pause', rir: l.b.krank ? 3 : FEST, b: l.b, mo, ...x }; const { rir, saetze, last } = l.regel;
  return { art: 'einstieg', rir: Math.max(rir ?? FEST, an ? reserve(y, x.nr - 1) : 0), saetze, last, b: l.b, mo, ...x };
}
export const phasenFolge = (z, ab, n) => Array.from({ length: n }, (_, i) => phase(z, plus(montag(ab), i * 7)));
// Zyklus so legen, dass die Woche von "datum" an Stelle i steht (0 = erste normale Woche). Pausen, die davor zu Ende waren, zählen ab dann nicht mehr.
export const zyklusAb = ({ frage, ...z }, datum, i) => ({ ...z, an: true, start: plus(montag(datum), -7 * i), seit: datum });

/* ---------- Gewichte am Gerät ---------- */
// g: { schritt, min, max, liste, start, dazu }. dazu sind einzelne Gewichte zwischen den Schritten, zum Beispiel mit einer kleinen Zusatzscheibe. Ohne Angaben gilt der Schritt der Übung.
export function gewichte(u, g = {}) {
  const hilfe = u.art === 'hilfe', ohne = u.art === 'zeit' || u.art === 'cardio';
  const s = g.schritt > 0 ? g.schritt : u.schritt || 0, liste = g.liste?.length ? [...new Set([...(u.art === 'zusatz' ? [0] : []), ...g.liste])].sort((a, b) => a - b) : null;
  const min = liste ? liste[0] : g.min ?? (['zusatz', 'hilfe'].includes(u.art) ? 0 : u.art === 'stange' ? 20 : u.art === 'sz' ? 10 : s), max = liste ? liste[liste.length - 1] : g.max > 0 || g.max === 0 && u.art === 'zusatz' ? g.max : null;
  const r2 = x => Math.round(x * 100) / 100, dazu = !liste && s ? [...new Set((Array.isArray(g.dazu) ? g.dazu : []).filter(x => x >= 0 && x <= 1000))].sort((a, b) => a - b) : [];
  const gern = l => { l = l.filter(x => x != null); return l.length ? l : null; };
  const mehr = kg => dazu.length ? gern([kg < min ? min : (x => max != null && x > max + 1e-6 ? (kg < max - 1e-6 ? max : null) : x)(r2(min + (Math.floor((kg - min) / s + 1e-6) + 1) * s)), dazu.find(x => x > kg + 1e-6)])?.reduce((a, b) => Math.min(a, b)) ?? null : liste ? liste.find(x => x > kg + 1e-6) ?? null : !s || (max != null && kg >= max - 1e-6) ? null : max != null ? Math.min(max, r2(kg + s)) : r2(kg + s);
  const wenig = kg => dazu.length ? gern([kg <= min + 1e-6 ? null : max != null && kg > max + 1e-6 ? max : r2(min + (Math.ceil((kg - min) / s - 1e-6) - 1) * s), dazu.findLast(x => x < kg - 1e-6)])?.reduce((a, b) => Math.max(a, b)) ?? null : liste ? liste.findLast(x => x < kg - 1e-6) ?? null : !s || kg <= min + 1e-6 ? null : Math.max(min, r2(kg - s));
  return {
    schritt: s, min: dazu.length ? Math.min(min, dazu[0]) : min, max: dazu.length && max != null ? Math.max(max, dazu.at(-1)) : max, liste, dazu, ohne,
    schwerer: hilfe ? wenig : mehr, leichter: hilfe ? mehr : wenig, mehr, wenig,
    voll: kg => !ohne && s > 0 && (hilfe ? wenig(kg) : mehr(kg)) == null,
    // Gewicht, das es hier wirklich gibt: nicht über dem Höchsten und aus der Liste, im Zweifel leichter
    gibt: kg => liste ? (hilfe ? liste.find(x => x >= kg - 1e-6) ?? max : liste.findLast(x => x <= kg + 1e-6) ?? min) : max != null && kg > Math.max(max, dazu.at(-1) ?? 0) ? Math.max(max, dazu.at(-1) ?? 0) : kg,
  };
}
// Zwei leichte Sätze zum Aufwärmen, 6 Wiederholungen mit 40 und 6 mit 80 % vom Trainingsgewicht (Ribeiro und andere 2021). Nur Gewichte, die es am Gerät wirklich gibt.
export function aufwaermen(u, kg, g = {}) {
  if (!['ges', 'seite', 'hantel', 'stange', 'sz'].includes(u.art) || !(kg > 0)) return [];
  const G = gewichte(u, g), runter = z => { let x = kg, y; while (x > z + 1e-6 && (y = G.wenig(x)) != null && y < x) x = y; return x; }, a = runter(kg * 0.4), b = runter(kg * 0.8);
  return [...(a <= kg * 0.6 ? [[a, 6]] : []), ...(b > a && b <= kg * 0.9 || b === a && a > kg * 0.6 && a <= kg * 0.9 ? [[b, 6]] : [])];
}

/* ---------- Leistung umrechnen ---------- */
export const last = (u, kg, koerper) => u.art === 'zusatz' ? (koerper || 75) * (u.ohne?.teil || 1) + (kg || 0) : u.art === 'hilfe' ? Math.max(5, (koerper || 75) - (kg || 0)) : kg || 0;
export const bisEnde = s => s.w + (s.rir ?? 0);
// Wiederholungen bis zum Ende bei anderer Last. Ohne Gewicht (0 kg) gibt es nichts umzurechnen, dann bleiben sie gleich.
export const umrechnen = (t, von, nach) => von > 0 && nach > 0 ? 30 * (von * (1 + t / 30) / nach - 1) : t;

const mittel = l => l.reduce((a, b) => a + b, 0) / l.length, klemme = (x, a, b) => Math.min(b, Math.max(a, x));
export const DECKEL = 20;
const WENIG = 5; // bei noch weniger Wiederholungen ist das leichtere Gewicht besser

/* ---------- Bezug: womit wird verglichen? ---------- */
// Gleicher Trainingstag zuerst (Reihenfolge und Müdigkeit sind dann ähnlich), sonst die letzte Einheit. Deload und Wiedereinstieg zählen nicht.
// Mit Muskelkater oder müde trainierte Einheiten auch nicht, solange sie frisch sind.
const FRISCH = 14, SCHON = 10;
export function bezug(ws, id, tag, datum, ohne, wert) {
  // Wer müde trotzdem mindestens so stark war wie beim Vergleich, bei dem zählt dieses Training auch
  let matt = null; const spitze = r => Math.max(...r.saetze.map(wert)), oder = r => r && matt && wert && spitze(matt) >= spitze(r) ? matt : r;
  let egal = null, start = null, neu = null, ein = null; const mit = r => r && ein != null ? { ...r, ein } : r; // ein: vor wie vielen Tagen der Wiedereinstieg war
  const l = [...ws].filter(w => w.ende && w.id !== ohne && w.datum <= datum).sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : (b.start || 0) - (a.start || 0));
  for (const w of l) {
    const e = uebIn(w, id), s = e?.saetze.filter(x => x.ok && x.w > 0); if (!s?.length) continue;
    const r = { datum: w.datum, saetze: s, tag: w.tag, id: w.id, start: !!w.start0, tage: abstand(w.datum, datum) };
    if (w.start0) { start ||= r; continue; }
    neu ||= r; if (w.phase === 'einstieg') { ein ??= r.tage; continue; } if (w.phase === 'deload' ) continue; if (e.schon && abstand(w.datum, datum) <= SCHON) { matt ||= r; continue; }
    egal ||= r;
    if (tag && w.tag === tag) return mit(oder(abstand(w.datum, datum) <= FRISCH ? r : egal));
  }
  return mit(oder(egal)) || neu || start;
}

// Seit wie vielen Wochen gibt es bei gleichem Gewicht keine Wiederholung mehr? Verglichen wird nur mit demselben Trainingstag. Unter zwei Wochen 0.
// Leichte Wochen, Wiedereinstieg, Krafttest beim Start und Einheiten mit Muskelkater zählen nicht. Gleich viele oder weniger Wiederholungen mit dafür mehr Reserve sind kein Stillstand.
export function stehtSeit(ws, id, ref, datum, ohne) {
  if (!ref || ref.start || ref.tage > 20) return 0;
  const l = ws.filter(w => w.ende && !w.start0 && w.id !== ohne && w.datum <= ref.datum && w.tag === ref.tag && !['deload', 'einstieg'].includes(w.phase)).sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : (b.start || 0) - (a.start || 0));
  const kg = s => { const z = new Map(); s.forEach(x => z.set(x.kg || 0, (z.get(x.kg || 0) || 0) + 1)); return [...z].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0]; }, summe = (s, n, f) => s.slice(0, n).reduce((a, x) => a + f(x), 0);
  const neu = ref.saetze, K = kg(neu); let seit = null, davor = ref.datum;
  for (const w of l) {
    if (w.id === ref.id) continue; const e = uebIn(w, id), s = e?.saetze.filter(x => x.ok && x.w > 0); if (!s?.length || e.schon) continue;
    if (abstand(w.datum, davor) > 20 || kg(s) !== K) break; const n = Math.min(s.length, neu.length), dw = summe(neu, n, x => x.w) - summe(s, n, x => x.w);
    if (dw > 0 || dw + summe(neu, n, x => x.rir ?? 0) - summe(s, n, x => x.rir ?? 0) > 0) break;
    seit = davor = w.datum;
  }
  const t = seit ? abstand(seit, datum) : 0; return t >= 13 ? Math.max(2, Math.round(t / 7)) : 0;
}

/* ---------- Vorschlag ---------- */
export function vorschlag({ u, p, ref, ph, g, koerper }) {
  if (p.s > 20) p = { ...p, s: 20 };
  // Nach langer Pause vorsichtig: ab 3 Wochen nichts steigern und mindestens 2 in Reserve, ab 5, 8 und 12 Wochen etwas weniger Kraft annehmen
  // Im Wiedereinstieg kommt das kleinere Gewicht aus der Regel für die Pause, die Kraft hier zählt nur für die Wiederholungen. Danach ist nur noch die Kraft etwas kleiner angesetzt.
  // plus: Abschlag oder Zuwachs durch einen anderen Standort, siehe standort.js
  const weg = ref && !ref.start && ref.tage > 20 ? ref.tage : 0, lang = ref?.ein <= 20 ? 0 : weg, kraft = (weg > 83 ? 0.85 : weg > 55 ? 0.9 : weg > 34 ? 0.95 : 1) * (1 + (ref?.plus || 0)), sanft = ph.art === 'einstieg';
  const T = lang ? Math.max(2, ph.rir) : ph.rir, G = gewichte(u, g), wdh = u.art === 'zeit' ? 'Sekunden' : 'Wiederholungen', deload = ph.art === 'deload';
  let basis = null, anders = ''; const n = deload || sanft ? Math.max(1, Math.round(p.s * (sanft ? ph.saetze : 0.6))) : p.s, alle = (kg, w) => Array.from({ length: n }, () => ({ kg, w }));
  const raus = (saetze, art, text) => ({ saetze, rir: T, ...(lang ? { mind: 2 } : {}), art, text: !sanft && (anders || lang && !G.ohne) ? `${anders && anders(saetze[0].kg)}${lang ? `Zuletzt vor ${Math.round(lang / 7)} Wochen, darum fängst du vorsichtig an, mit ${T} in Reserve.` : ''}`.trim() : text, basis: art === 'neu' || G.ohne ? null : basis });
  if (!ref) {
    let kg = g?.start ?? (u.art === 'zusatz' ? 0 : null); const weit = kg > 0 && !u.ohne && u.art !== 'hilfe' && u.art !== 'cardio' && u.art !== 'zeit' && (p.bis <= 8 || p.von >= 15); if (weit) { const x = g?.schritt || u.schritt || 2.5; kg = G.min + Math.max(0, Math.floor((kg * (1 + 10 / 30) / (1 + (p.von + p.bis) / 60) - G.min) / x)) * x; } // Startgewichte gelten für etwa 10 Wiederholungen
    if (kg != null && !G.ohne) kg = G.gibt(kg); if (deload && kg) { const x = G.leichter(kg); if (x) kg = x; }
    if (u.ohne && !kg && !G.ohne) return raus(alle(0, p.von), 'neu', `Erstes Mal: Mach so viele saubere Wiederholungen, bis ${T ? `noch ${T} ${T === 1 ? 'geht' : 'gehen'}` : 'keine mehr geht'}. Ab ${p.bis} kommt die schwerere Stufe.`);
    return raus(alle(kg, p.von), 'neu', G.ohne ? '' : kg == null || u.art === 'zusatz' && !kg ? `Erstes Mal: Wähl so, dass nach ${p.von} bis ${p.bis} ${T ? `noch ${T} ${T === 1 ? 'geht' : 'gehen'}` : 'keine mehr geht'}.` : `${weit ? 'Geschätztes Startgewicht' : 'Startgewicht'} ${fmt(kg, 2)} kg. Mach ${p.von} bis ${p.bis} Wiederholungen, so dass ${T ? `noch ${T} ${T === 1 ? 'geht' : 'gehen'}` : 'keine mehr geht'}, und trag ein, was du geschafft hast.`);
  }
  const s = ref.saetze, je = i => s[Math.min(i, s.length - 1)];
  if (u.art === 'cardio') return raus(Array.from({ length: p.s }, (_, i) => sanft ? { kg: 0, w: Math.max(5, Math.round(je(i).w * ph.saetze)) } : { kg: je(i).kg, w: je(i).w }), 'halten', sanft ? 'Zum Einsteigen etwas kürzer und locker.' : '');
  if (u.art === 'zeit') {
    const voll = s.every(x => x.w >= p.bis), auf = !deload && !lang && !sanft && !voll && s.length >= p.s && s.every(x => x.w >= p.von) ? 5 : 0;
    const lz = Array.from({ length: n }, (_, i) => ({ kg: je(i).kg || 0, w: Math.max(5, Math.min(Math.max(p.bis, je(i).w), Math.round((deload ? 0.6 : sanft ? 0.8 : 1) * je(i).w) + auf)) })), laenger = auf && lz.some((x, i) => x.w > je(i).w);
    return raus(lz, laenger ? 'wdh' : 'halten', laenger ? 'Etwas länger als letztes Mal.' : sanft ? 'Zum Einsteigen etwas kürzer.' : voll && !deload ? `${p.bis} Sekunden geschafft. Länger bringt kaum mehr. ${u.ohne?.mehr || 'Nimm lieber etwas Gewicht dazu.'}` : '');
  }
  // Hauptgewicht der letzten Einheit, alle Sätze darauf umgerechnet
  const zahl = new Map(); s.forEach(x => zahl.set(x.kg || 0, (zahl.get(x.kg || 0) || 0) + 1));
  const K0 = [...zahl].sort((a, b) => b[1] - a[1] || last(u, b[0], koerper) - last(u, a[0], koerper))[0][0], K = G.gibt(K0), L = kg => last(u, kg, koerper);
  // Ohne gemeldete Reserve: so rechnen, als hätte sie zum Ziel gepasst
  const alt = ref.start || deload || sanft ? 2 : ph.basis ?? T, t0 = s.map(x => umrechnen(x.w + (x.rir > 3 ? Math.max(4, T) : x.rir ?? alt), L(x.kg || 0), L(K) / kraft)), haupt = s.map((x, i) => (x.kg || 0) === K0 ? i : -1).filter(i => i >= 0); // 4 heißt 4 oder mehr
  // Ein leichterer Satz, zum Beispiel zum Herantasten, sagt nicht, dass beim Hauptgewicht weniger geht. Dann zählt der nächste Satz mit dem Hauptgewicht.
  // Genauso ein schwererer Satz davor: Was danach mit dem Hauptgewicht ging, geht am Anfang erst recht.
  const t = t0.map((y, i) => (s[i].kg || 0) !== K0 ? Math.max(y, t0[haupt.find(h => h > i) ?? haupt.at(-1)]) : y);
  // Von Satz zu Satz werden es nie mehr Wiederholungen, außer es war letztes Mal bei diesem Gewicht genauso, und dann höchstens so viele mehr wie da
  const stufig = l => { l.forEach((x, i) => { const v = l[i - 1]; if (v && x.w > v.w) x.w = Math.min(x.w, v.w + (s[i] && [s[i - 1], s[i]].every(y => (y.kg || 0) === x.kg) ? Math.max(0, s[i].w - s[i - 1].w) : 0)); }); return l; };
  // Vergleich mit letztem Mal, damit der Satz dazu stimmt: gem heißt verschiedene Gewichte, d sind die Wiederholungen insgesamt mehr, max und min je Satz
  const zuletzt = x => { const l = x.slice(0, s.length).map((y, i) => y.w - s[i].w); return { gem: s.some(y => (y.kg || 0) !== K), d: l.reduce((a, y) => a + y, 0), max: Math.max(...l), min: Math.min(...l) }; };
  const tt = Array.from({ length: n }, (_, i) => t[Math.min(i, t.length - 1)]), rirAlt = mittel(s.map(x => x.rir > 3 ? Math.max(4, T) : x.rir ?? alt)), D = Math.max(DECKEL, p.bis);
  basis = { kg: K, t: tt };
  const kgT = kg => u.art === 'zusatz' ? (kg ? `${fmt(kg, 2)} kg Zusatz` : 'nur Körpergewicht') : u.art === 'hilfe' ? `${fmt(kg, 2)} kg Hilfe` : `${fmt(kg, 2)} kg`;
  if (K !== K0) anders = kg => `${kgT(K0)} gibt es hier nicht, darum ${kgT(kg)}. `;
  const bei = (kg, min) => tt.map(x => Math.max(min, Math.round(umrechnen(x, L(K), L(kg)) - T)));

  if (deload) {
    // Mit höchstens zwei in Reserve bleibt das Gewicht, und mehr Wiederholungen als zuletzt werden es nicht. Leichter wird es nur, wenn sonst zu wenige übrig blieben oder mehr Reserve gewünscht ist.
    if (T < 3) { const w = bei(K, 1).map((x, i) => { const y = s[Math.min(i, s.length - 1)]; return Math.min(x, p.bis, (y.kg || 0) === K0 ? Math.max(1, y.w) : p.bis); }); if (Math.min(...w) >= Math.max(4, p.von - 3)) return raus(stufig(w.map(x => ({ kg: K, w: x }))), 'deload', `Deload: ${n < p.s ? 'weniger Sätze, ' : ''}${zuletzt([]).gem ? kgT(K) : 'gleiches Gewicht'}, ${T} in Reserve lassen.`); }
    let kg = K; for (let i = 0; i < 20; i++) { const x = G.leichter(kg); if (x == null || L(x) < L(K) * (i ? 0.8 : 0.7)) break; kg = x; if (L(kg) <= L(K) * 0.92) break; }
    return raus(stufig(bei(kg, 1).map(w => ({ kg, w: klemme(w, kg === K ? 3 : Math.max(5, p.von - 2), p.bis) }))), 'deload', `Deload: ${[n < p.s && 'weniger Sätze', kg !== K && `${kgT(kg)} statt ${kgT(K)}`, `etwa ${T} in Reserve lassen`].filter(Boolean).join(', ')}.`);
  }
  if (sanft) {
    // Schrittweise leichter bis zum Anteil aus der Regel, aber nie viel weiter. Passen die Wiederholungen dann nicht, noch einen Schritt.
    let kg = K; for (let i = 0; i < 20; i++) { const x = G.leichter(kg), zuViel = L(kg) > L(K) * ph.last * 1.015, schwer = mittel(bei(kg, 0)) < p.von - 1.5; if (x == null || !zuViel && !schwer || L(x) < L(K) * (ph.last - (i ? 0.12 : 0.2))) break; kg = x; }
    return raus(stufig(bei(kg, 1).map(w => ({ kg, w: klemme(w, Math.min(3, p.von), p.bis) }))), 'einstieg', `${anders && anders(kg)}Wiedereinstieg: ${[n < p.s && `${n} statt ${p.s} Sätze`, kg !== K && `${kgT(kg)} statt ${kgT(K)}`, `${T} in Reserve`].filter(Boolean).join(', ')}.`);
  }
  const vorsicht = ph.min > 1 || ph.mind > 1; // unter 16, schwanger oder in der Stillzeit bleibt es immer im Bereich
  const schon = ph.rir > ph.basis; // müde oder mit Muskelkater: Heute steigt nichts, kein Gewicht, keine Wiederholung und keine schwerere Übung
  const r0 = tt.map(x => x - T), g1 = Math.abs(rirAlt - Math.max(T, ph.rir < ph.basis ? ph.basis : 0)) < 0.5 && !ref.start && !lang ? 1 : 0, oben = !lang && !schon && mittel(r0) >= p.bis - 0.34 && Math.min(...r0) >= p.bis - 1.05;
  // An einem schwachen Tag nie mehr Wiederholungen als letztes Mal mit diesem Gewicht, auch wenn da noch viel Luft war
  const hoechst = i => { const y = je(i); return schon && !ref.start && (y.kg || 0) === K ? y.w : Infinity; };
  const gleich = (max, plus = g1) => stufig(r0.map((x, i) => ({ kg: K, w: Math.round(klemme(Math.floor(x + 0.05) + plus, 1, Math.min(max, hoechst(i)))) })));
  const geschafft = (n, wort = `${n} ${wdh} geschafft`) => s.some(y => y.w >= n) ? wort : `Du hast genug Reserve für ${n} ${wdh}`; // „geschafft“ nur, wenn es auch so war
  const wenigerText = (d, max) => d < 0 ? rirAlt < T ? `Wieder ${T} in Reserve, darum etwas weniger ${wdh}.` : `Etwas weniger ${wdh} als letztes Mal.` : max > 0 ? `Zusammen so viele ${wdh} wie letztes Mal.` : 'Wie letztes Mal.';
  // Ohne Geräte und ohne Zusatzgewicht: erst mehr Wiederholungen, am oberen Ende die schwerere Übung. Bei vielen Wiederholungen sind zwei mehr so viel wie sonst eine.
  if (u.ohne && !K) {
    const o = u.ohne, x = stufig(r0.map((y, i) => ({ kg: 0, w: Math.round(klemme(Math.floor(y + 0.05) + (g1 && !schon ? y >= 14.5 ? 2 : 1 : 0), 1, Math.min(p.bis, hoechst(i)))) }))), { gem, d, max, min } = zuletzt(x);
    if (oben) return raus(x, 'variante', `${geschafft(p.bis)}. ${o.hoch ? 'Zeit für die schwerere Übung.' : o.mehr}`);
    // Ab fünf Wiederholungen bringt auch die schwere Übung etwas, darunter ist die leichtere besser
    if (!lang && mittel(x.map(y => y.w)) < Math.min(5, p.von)) return raus(x, 'leichter', `Das sind noch wenige Wiederholungen. ${o.tief ? 'Mit der leichteren Übung schaffst du mehr.' : `So wird es leichter: ${o.weniger}`}`);
    if (gem) return raus(x, 'halten', `Heute ohne Zusatzgewicht${T ? `, mit ${T} in Reserve` : ''}.`);
    return raus(x, d > 0 ? 'wdh' : 'halten', d > 0 ? rirAlt - T >= 0.5 ? `Ein paar mehr als letztes Mal, ${T ? `nur noch ${T}` : 'keine'} in Reserve.` : max > 2 || min < 0 ? 'Zusammen etwas mehr Wiederholungen als letztes Mal.' : max > 1 ? 'Ein bis zwei Wiederholungen mehr als letztes Mal.' : 'Eine Wiederholung mehr als letztes Mal.' : wenigerText(d, max));
  }
  // Viel mehr Wiederholungen als der Bereich vorsieht, zum Beispiel nach dem Wechsel auf 5 bis 8: gleich passend schwerer, höchstens ein Viertel auf einmal
  if (oben && !vorsicht && mittel(r0) >= p.bis + 1.5 && s.every(y => !(y.rir > 3))) {
    let kg = K; for (let i = 0; i < 20; i++) { const x = G.schwerer(kg); if (x == null || L(x) > L(K) * 1.25 || mittel(bei(x, 0)) < (p.von + p.bis) / 2 - 0.5) break; kg = x; }
    if (kg !== K) return raus(stufig(bei(kg, 1).map(w => ({ kg, w: klemme(w, p.von, p.bis) }))), 'mehr', `Passend zu ${p.von} bis ${p.bis} ${wdh}: heute ${kgT(kg)} statt ${kgT(K)}.`);
  }
  if (oben) {
    const hoch = G.schwerer(K);
    if (hoch == null) {
      const x = gleich(D, g1), voll = x.every(y => y.w >= D);
      const wo = u.art === 'hilfe' ? 'Weniger Hilfe geht nicht' : u.art === 'zusatz' && !K ? 'Ohne Zusatzgewicht' : 'Höchstes Gewicht erreicht'; return raus(x, 'limit', voll ? `${wo}${K || u.art === 'hilfe' ? '' : ' ist hier Schluss'}. Lass jetzt drei Sekunden lang ab oder mach einen Satz mehr.` : (z => !z.gem && z.d > 0)(zuletzt(x)) ? `${wo}, darum mehr ${wdh}.` : `${wo}. Hier steigerst du über die ${wdh}.`);
    }
    const q = bei(hoch, 0);
    // Unter 16 (ph.min aus jung.js) erst, wenn der Bereich auch mit dem neuen Gewicht ganz geschafft wird. Das sind höchstens gut 10 % mehr auf einmal (NSCA: 5 bis 10 %).
    const knapp = ph.min > 1 ? 0 : 1; if (mittel(q) + knapp >= p.von) return raus(stufig(q.map(w => ({ kg: hoch, w: L(K) > 0 ? klemme(w, p.von, p.bis) : p.von }))), 'mehr', `${geschafft(p.bis, 'Ziel geschafft')}: heute ${kgT(hoch)} statt ${kgT(K)}.`);
    const braucht = Math.ceil(umrechnen(p.von - knapp + T, L(hoch), L(K)) - T);
    const x = gleich(D, Math.max(1, g1)), voll = x.every(y => y.w >= D);
    // Kleine Gewichte, große Stufen (3 auf 4 kg, 7,5 auf 10 kg): Mit höchstens 20 Wiederholungen und „4 oder mehr“ in Reserve käme man rechnerisch nie weiter. Dann geht es hoch, auch wenn es erst einmal etwas weniger als im Bereich sind.
    if (voll && !vorsicht && mittel(r0) >= D - 0.34 && mittel(q) >= Math.max(WENIG, Math.round(p.von * 0.6))) return raus(stufig(q.map(w => ({ kg: hoch, w: klemme(w, 1, p.bis) }))), 'mehr', `${geschafft(D)}: heute ${kgT(hoch)} statt ${kgT(K)}. Am Anfang dürfen es weniger als ${p.von} sein.`);
    if (voll && !vorsicht && s.filter(y => y.rir > 3).length * 2 >= s.length) return raus(x, 'stufe', `Du hast noch viel Luft. Probier heute ${kgT(hoch)}. Ist das zu schwer, nimm wieder ${kgT(K)} und lass drei Sekunden lang ab.`);
    return raus(x, 'stufe', `${kgT(hoch)} wäre noch zu schwer. ${voll ? 'Lass jetzt drei Sekunden lang ab oder mach einen Satz mehr.' : `Geh mit ${kgT(K)} erst auf ${Math.min(D, Math.max(p.bis + 1, braucht))} ${wdh}.`}`);
  }
  if (mittel(r0) + g1 < p.von - 0.25) {
    let tief = G.leichter(K);
    // Reicht ein Schritt nicht, gleich weiter runter. Sonst stehen dort Wiederholungen, die nicht gehen
    for (let i = 0; i < 20 && tief != null && mittel(bei(tief, 0)) < p.von - 1.5; i++) { const x = G.leichter(tief); if (x == null || L(x) < L(K) * 0.6) break; tief = x; }
    // Bei großen Schritten ist das kleinere Gewicht oft viel zu leicht. Dann lieber ein paar Wiederholungen unter dem Bereich bleiben.
    const q = tief == null ? [] : bei(tief, 1), zuLeicht = mittel(q) > Math.min(p.bis + 1.5, DECKEL - 0.34) && mittel(r0) >= (vorsicht || lang ? p.von - 2 : Math.min(WENIG, p.von - 2));
    if (tief != null && !zuLeicht) { return raus(stufig(q.map(w => ({ kg: tief, w: klemme(w, p.von, D) }))), 'weniger', q.some(w => w > p.bis) ? `Etwas leichter und dafür mehr ${wdh}, ${T ? `mit ${T} in` : 'ohne'} Reserve.` : `Etwas leichter, damit du ${T ? `mit ${T} in` : 'ohne'} Reserve in deinem Bereich bleibst.`); }
  }
  const x = gleich(schon ? D : p.bis, schon ? 0 : g1), { gem, d, max, min } = zuletzt(x);
  if (gem) return raus(x, 'halten', `Letztes Mal waren die Gewichte verschieden. Heute ${kgT(K)}${n > 1 ? ' in jedem Satz' : ''}.`);
  return raus(x, d > 0 ? 'wdh' : 'halten', d > 0 ? (rirAlt - T >= 0.5 ? `Gleiches Gewicht, aber ${T ? `nur noch ${T}` : 'keine Wiederholung'} in Reserve.` : max > 1 || min < 0 ? `Gleiches Gewicht, zusammen etwas mehr ${wdh}.` : `Gleiches Gewicht, eine Wiederholung mehr.`) : wenigerText(d, max));
}

// Von Hand anderes Gewicht gewählt: passende Wiederholungen für Satz i
export function wdhBei(u, basis, kg, i, T, koerper, p) {
  if (!basis?.t?.length || kg == null) return p?.von ?? 8;
  const t = umrechnen(basis.t[Math.min(i, basis.t.length - 1)], last(u, basis.kg, koerper), last(u, kg, koerper)); return Math.round(klemme(Math.floor(t - T + 0.05), 1, Math.max(DECKEL, p?.bis || 0)));
}

// Nach einem geschafften Satz x: Mit dem Gewicht kg nicht mehr Wiederholungen vorschlagen, als danach noch drin sind. 4 heißt 4 oder mehr, hier gerechnet mit 6.
export const hoechstens = (u, x, kg, w, T, koerper) => !x || x.rir == null || !(last(u, x.kg, koerper) > 0) ? w : Math.min(w, Math.max(1, Math.floor(umrechnen(x.w + (x.rir > 3 ? 6 : x.rir), last(u, x.kg, koerper), last(u, kg, koerper)) - T + 0.05)));

/* ---------- Während des Trainings nachregeln ---------- */
// Nach Satz j: Restliche Sätze an die gemeldete Reserve anpassen. Von Hand geänderte Sätze bleiben.
// Mit g ({ u, g, koerper, von, bis }) geht bei viel zu schwerem Gewicht auch das Gewicht runter, statt weit unter dem Bereich zu landen. kg0 merkt sich das alte, falls die Meldung noch geändert wird.
export const gewichtZurueck = saetze => saetze.forEach(y => { if (y.kg0 == null) return; if (!y.ok && !y.hand) { y.kg = y.kg0; y.w = y.plan ?? y.w; } delete y.kg0; });
export function nachregeln(saetze, j, T, g) {
  const x = saetze[j]; if (!x?.ok || x.rir == null) return 0;
  const r = x.rir > 3 ? Math.max(4, T) : x.rir, t = x.w + r; let n = 0, leichter = null;
  if (g && x.kg > 0 && g.von > 1 && t - T <= g.von - 2) {
    const G = gewichte(g.u, g.g), L = kg => last(g.u, kg, g.koerper); let kg = x.kg, w = t - T;
    if (!G.ohne) for (let i = 0; i < 20 && w < g.von; i++) { const k = G.leichter(kg); if (k == null || !(L(k) > 0) || L(k) < L(x.kg) * 0.6) break; kg = k; w = Math.floor(umrechnen(t, L(x.kg), L(kg)) - T + 0.05); }
    if (kg !== x.kg && w > t - T) leichter = { kg, w: klemme(w, 1, g.bis) };
  }
  saetze.forEach((y, i) => {
    if (i <= j || y.ok || y.hand || y.folgt || y.kg == null) return;
    if (y.kg !== x.kg) { if (g && !y.wb) { const w = hoechstens(g.u, x, y.kg, y.plan ?? y.w, T, g.koerper); if (w !== y.w) { y.w = w; n++; } } return; } // anderes Gewicht: Es bleibt, nur zu viele Wiederholungen werden weniger
    // kgh: so viele Sätze waren geschafft, als das Gewicht von Hand gewählt wurde. Diese Wahl gilt, bis ein weiterer Satz zeigt, dass es zu schwer ist
    if (leichter && !(j < y.kgh)) { y.kg0 = y.kg; y.kg = leichter.kg; y.w = leichter.w; n++; return; }
    let ziel = Math.max(1, Math.min(y.plan ?? y.w, t - T) + Math.max(0, r - T - 1)); if (g?.ruhig) ziel = Math.min(ziel, x.w); /* müde oder mit Muskelkater: nie mehr als im Satz davor */ if (ziel !== y.w) { y.w = ziel; n++; }
  });
  return n;
}
