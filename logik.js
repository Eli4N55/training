// Reine Rechenlogik ohne Oberfläche. Wird auch von den Tests benutzt.
import { EINZELN } from './dauer.js';

/* ---------- Datum ---------- */
export const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const zz = n => String(n).padStart(2, '0');
export const iso = (d = new Date()) => `${d.getFullYear()}-${zz(d.getMonth() + 1)}-${zz(d.getDate())}`;
export const vonIso = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t, 12); };
export const plus = (s, n) => { const d = vonIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const wtag = s => (vonIso(s).getDay() + 6) % 7;
export const montag = s => plus(s, -wtag(s));
// Tage seit 1970, je Datum nur einmal gerechnet
const TAGNR = new Map(), tagNr = s => { let n = TAGNR.get(s); if (n === undefined) { const [j, m, t] = s.split('-').map(Number); TAGNR.set(s, n = Date.UTC(j, m - 1, t) / 864e5); } return n; };
export const abstand = (a, b) => tagNr(b) - tagNr(a);
export const tagMonat = s => { const d = vonIso(s); return `${d.getDate()}.${d.getMonth() + 1}.`; };
export const langDatum = s => { const d = vonIso(s); return `${TAGE[wtag(s)]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`; };
export function relativ(s, heute = iso()) {
  const n = abstand(s, heute);
  if (n === 0) return 'heute'; if (n === 1) return 'gestern'; if (n === -1) return 'morgen';
  if (n > 1 && n < 7) return `vor ${n} Tagen`;
  return `am ${tagMonat(s)}${s.slice(0, 4) !== heute.slice(0, 4) ? s.slice(0, 4) : ''}`;
}

/* ---------- Zahlen ---------- */
export function zahl(t) {
  if (typeof t === 'number') return t;
  const s = String(t ?? '').slice(0, 40).replace(/\s/g, '').replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
}
// Gramm und kcal: „1.500“ ist hier tausendfünfhundert, so schreibt es auch die App. Bei kg und km geht das nicht, dort ist 1.125 eine Kommazahl.
export const zahlGross = t => zahl(/^\s*[1-9]\d{0,2}(\.\d{3})+(,\d*)?\s*$/.test(t) ? t.replace(/\./g, '') : t);
const formate = {};
export const fmt = (n, d = 0) => n == null || Number.isNaN(n) ? '–'
  : (formate[d] ||= new Intl.NumberFormat('de-DE', { maximumFractionDigits: d })).format(Math.abs(n) < 0.5 / 10 ** d ? 0 : n).replace(/^-(?=0$)/, '');
const summe = a => a.reduce((x, y) => x + y, 0);
const mittel = a => a.length ? summe(a) / a.length : NaN;
export const runde = (n, s) => Math.round(n / s) * s;

/* ---------- Training ---------- */
// Geschätztes Maximalgewicht nach Epley, nur für den Vergleich mit sich selbst gedacht
export const e1rm = (kg, w) => w <= 0 ? 0 : w === 1 ? kg : kg * (1 + w / 30);

export function koerpergewichtAm(gewichte, datum) {
  let bester = null;
  for (const g of gewichte) if (bester == null || Math.abs(abstand(g.d, datum)) < Math.abs(abstand(bester.d, datum))) bester = g;
  return bester ? bester.kg : null;
}

// Vergleichswert eines Satzes je Geräteart. Wiederholungen in Reserve zählen mit, sonst sähe eine
// leichtere Woche wie ein Rückschritt aus.
export function satzWert(u, s, kg) {
  if (!s.ok || !(s.w > 0)) return null;
  const w = s.w + (s.rir || 0);
  switch (u.art) {
    case 'zeit': return { v: s.w, e: 's' };
    case 'cardio': return { v: s.w, e: 'min' };
    // Ohne Geräte zählen die Wiederholungen. Ein Satz mit Rucksack wird umgerechnet: so viele wären es ohne gewesen.
    case 'zusatz': if (u.ohne) { const b = (kg || 75) * (u.ohne.teil || 1); return { v: s.kg > 0 ? Math.round(300 * ((b + s.kg) / b * (1 + w / 30) - 1)) / 10 : w, e: 'Wdh.' }; }
      return kg ? { v: e1rm(kg + (s.kg || 0), w), e: 'kg' } : { v: s.w, e: 'Wdh.' };
    case 'hilfe': return kg ? { v: e1rm(Math.max(1, kg - (s.kg || 0)), w), e: 'kg' } : null;
    default: return s.kg > 0 ? { v: e1rm(s.kg, w), e: 'kg' } : null;
  }
}

// Nur bei diesen Arten steckt das Körpergewicht im Ergebnis
export const MITKOERPER = ['zusatz', 'hilfe'];
export const sortiert = ws => [...ws].filter(w => w.ende).sort((a, b) => a.datum === b.datum ? (a.start || 0) - (b.start || 0) : a.datum < b.datum ? -1 : 1);

// Eine Übung mit allen Sätzen aus einem Training. Sie kann zweimal darin stehen: gewechselt, einen Satz mit der anderen gemacht und wieder zurück.
export const uebIn = (w, id) => { const l = w.ueb.filter(x => x.id === id); return l.length > 1 ? { ...l[0], saetze: l.flatMap(x => x.saetze) } : l[0]; };

// Der Vergleich rechnet die Reserve mit. Angezeigt wird trotzdem kein Satz, wenn im selben Training ein anderer mit mindestens gleichem Gewicht und gleich vielen Wiederholungen da ist.
export const stark = (u, a, b) => a.w >= b.w && (u.art === 'hilfe' ? (a.kg || 0) <= (b.kg || 0) : (a.kg || 0) >= (b.kg || 0));
export const staerkster = (u, l, satz) => l.reduce((a, s) => s.ok && s.w > 0 && (!a || stark(u, s, a)) ? s : a, satz);

export function verlauf(ws, u, gewichte = []) {
  const p = [];
  for (const w of sortiert(ws.filter(w => w.ueb.some(x => x.id === u.id)))) {
    const e = uebIn(w, u.id);
    const kg = MITKOERPER.includes(u.art) ? koerpergewichtAm(gewichte, w.datum) : null;
    let best = null, satz = null;
    for (const s of e.saetze) { const r = satzWert(u, s, kg); if (r && (!best || r.v > best.v)) { best = r; satz = s; } }
    if (best) p.push({ d: w.datum, v: best.v, e: best.e, satz: staerkster(u, e.saetze, satz), saetze: e.saetze.filter(s => s.ok), start: !!w.start0, leicht: w.phase === 'deload' || w.phase === 'einstieg' || !!e.schon, ...(w.phase === 'einstieg' ? { ein: true } : w.phase !== 'deload' && e.schon ? { schon: true } : {}) });
  }
  const e = p.length ? p[p.length - 1].e : 'kg';
  const l = p.filter(x => x.e === e); let v = null;
  // Müde oder mit Muskelkater und trotzdem mindestens so stark wie davor: Dann zählt das Training ganz normal, auch im Momentum und im Rückblick
  for (const x of l) { if (x.schon && v != null && x.v >= v) x.leicht = false; if (!x.leicht) v = x.v; }
  return l;
}

export function aenderung(punkte) {
  punkte = punkte.filter(x => !x.leicht).map(x => x.e === 'Wdh.' ? { v: 1 + x.v / 30 } : x); // Wiederholungen in Kraft umgerechnet, damit alle Übungen vergleichbar sind
  if (punkte.length < 2) return null;
  const n = Math.min(2, Math.floor(punkte.length / 2));
  const a = mittel(punkte.slice(0, n).map(x => x.v)), b = mittel(punkte.slice(-n).map(x => x.v));
  return a > 0 ? (b / a - 1) * 100 : null;
}

export function letztes(ws, id, ohne) {
  const l = sortiert(ws);
  for (let i = l.length - 1; i >= 0; i--) {
    if (l[i].id === ohne) continue;
    const e = uebIn(l[i], id);
    const s = e?.saetze.filter(x => x.ok && x.w > 0);
    if (s?.length) return { datum: l[i].datum, saetze: s, start: !!l[i].start0 };
  }
  return null;
}

export function volumen(ws, von, bis, map) {
  const v = {};
  for (const w of ws) {
    if (!w.ende || w.start0 || w.datum < von || w.datum > bis) continue;
    for (const e of w.ueb) {
      const u = map.get(e.id); if (!u) continue;
      const n = e.saetze.filter(s => s.ok && s.w > 0).length;
      for (const m of u.prim) v[m] = (v[m] || 0) + n;
      for (const m of u.sek) v[m] = (v[m] || 0) + n * 0.5;
    }
    for (const { id, n } of w.ohne || []) { const u = map.get(id); if (u) { for (const m of u.prim) v[m] = (v[m] || 0) + n; for (const m of u.sek) v[m] = (v[m] || 0) + n * 0.5; } }
  }
  return v;
}
export function volumenPlan(plan, map) {
  const v = {};
  for (const t of plan.tage) for (const p of t.ueb) {
    const u = map.get(p.id); if (!u) continue;
    for (const m of u.prim) v[m] = (v[m] || 0) + p.s;
    for (const m of u.sek) v[m] = (v[m] || 0) + p.s * 0.5;
  }
  return v;
}
export const tonnage = (w, map) => summe(w.ueb.map(e => {
  const u = map.get(e.id); if (!u || ['zeit', 'cardio', 'hilfe', 'zusatz'].includes(u.art)) return 0;
  const f = !['kh-goblet', 'kh-trizeps'].includes(u.id) && (u.art === 'seite' || u.art === 'hantel') || u.art === 'ges' && EINZELN.has(u.id) ? 2 : 1; // Goblet Squat und Trizeps über Kopf: nur eine Hantel in beiden Händen. Einseitig am Kabel oder Gerät: jede Seite bewegt das Gewicht einmal
  return summe(e.saetze.filter(s => s.ok).map(s => (s.kg || 0) * f * (s.w || 0)));
}));

// Termine einer Woche. versch: { 'JJJJ-MM-TT|tagId': 'JJJJ-MM-TT' oder 'aus' }, Schlüssel ist der Montag
export function termine(plan, versch, mo) {
  return plan.tage.map(t => {
    const v = versch[`${mo}|${t.id}`];
    return { t, id: t.id, datum: v && v !== 'aus' ? v : plus(mo, t.wtag), aus: v === 'aus', verlegt: !!v && v !== 'aus' };
  }).sort((a, b) => a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0);
}
export function erledigt(ws, tagId, mo) {
  const so = plus(mo, 6);
  return ws.find(w => w.ende && !w.start0 && w.tag === tagId && w.datum >= mo && w.datum <= so) || null;
}

const SCHEIBEN = [25, 20, 15, 10, 5, 2.5, 1.25];
export function scheiben(kg) {
  const l = []; let r = Math.min(2000, Math.max(0, kg || 0));
  for (const s of SCHEIBEN) while (r >= s - 1e-9) { l.push(s); r -= s; }
  return { l, rest: Math.round(r * 100) / 100 };
}
export function jeSeite(u, kg, stange) {
  if (u.art === 'seite') return kg;
  if (stange) return Math.max(0, (kg - stange) / 2);
  return null;
}

/* ---------- Körpergewicht ---------- */
const GLATT = new WeakMap(); // je Liste nur einmal gerechnet, denn jede Änderung legt eine neue Liste an
export function glatt(gewichte) {
  if (GLATT.has(gewichte)) return GLATT.get(gewichte);
  const g = [...gewichte].sort((a, b) => a.d < b.d ? -1 : 1);
  const t = g.map(x => tagNr(x.d)); let i = 0; // Fenster wandert mit, damit es auch nach Jahren schnell bleibt
  const r = g.map((x, j) => { while (t[j] - t[i] > 6) i++; return { d: x.d, kg: x.kg, m: mittel(g.slice(i, j + 1).map(y => y.kg)) }; }); GLATT.set(gewichte, r); return r;
}

/* ---------- Kalorienziel ---------- */
// Schritte je Tag in vier Stufen. Wer den genauen Schnitt kennt, bekommt damit gerechnet.
export const SCHRITTE = [[4000, 'unter 5.000'], [6500, '5.000 bis 8.000'], [9500, '8.000 bis 11.000'], [13000, 'über 11.000']];
export const schrittStufe = n => !(n > 0) ? null : n < 5000 ? 4000 : n < 8000 ? 6500 : n < 11000 ? 9500 : 13000;
// Verbrauch in Teilen. Ruhe: Mifflin-St Jeor für Erwachsene, Schofield für 10 bis 17 Jahre.
// Alltag: Ruhe mal 1,3 für Sitzen, Stehen und Verdauung, bis 17 mal 1,45, weil der Körper wächst. Harte Arbeit zählt extra.
// Gehen kostet je Kilogramm etwa 0,36 kcal auf 1.000 Schritte, ein Krafttraining etwa 3,5 kcal je Kilogramm.
// Schwangerschaft und Stillzeit: kcal am Tag dazu nach der Deutschen Gesellschaft für Ernährung, bei normalem Gewicht vorher und gleicher Bewegung
export const BABY = { 1: ['Schwanger, Monat 1 bis 3', 0], 2: ['Monat 4 bis 6', 250], 3: ['ab Monat 7', 500], 4: ['Ich stille', 500] };
export const istBaby = p => p?.g === 'w' && Object.hasOwn(BABY, p.baby || ''), vorBaby = p => istBaby(p) && ['1', '2', '3'].includes(String(p.baby)), babyPlus = p => istBaby(p) ? BABY[p.baby][1] : 0;
// Wer regelmäßig trainiert, verbraucht in Ruhe mehr, als Mifflin-St Jeor schätzt (O'Neill und andere 2023). Die Formel von ten Haaf und Weijs 2014 passt dort besser, stammt aber von 18- bis 35-Jährigen
// mit rund neun Stunden Sport pro Woche. Für Geübte ab drei Trainings nimmt die App darum die Mitte aus beiden. Zurück kommt nur, was dazukommt.
function sportlich({ g, kg, cm, alter, sport, baby, geuebt }) {
  if (!geuebt || !(sport >= 3) || alter < 18 || alter > 40 || kg / (cm / 100) ** 2 >= 27 || istBaby({ g, baby })) return 0; const w = g === 'w' ? 0 : 1;
  return Math.max(0, ((49.94 * kg + 24.59053 * cm - 34.014 * alter + 799.257 * w + 122.502) / 4.184 - (10 * kg + 6.25 * cm - 5 * alter + (w ? 5 : -161))) / 2);
}
export function umsatzTeile({ g = 'm', kg, cm, alter, schritte, sport, hart, baby, geuebt, kgVor } = {}) {
  // Der Zuschlag in der Schwangerschaft gilt zum Gewicht davor (DGE). Mit dem Gewicht von heute würde die Zunahme doppelt zählen. Beim Stillen zählt das Gewicht von heute.
  if (vorBaby({ g, baby }) && kgVor > 25 && kgVor <= 300) kg = kgVor;
  if (!(kg > 25 && kg <= 300 && cm >= 100 && cm <= 250 && alter >= 5 && alter <= 110)) return null; // Tippfehler ergeben kein Ziel
  const jung = alter < 18, grund = jung ? (g === 'w' ? 13.384 * kg + 692.6 : 17.686 * kg + 658.2) : 10 * kg + 6.25 * cm - 5 * alter + (g === 'w' ? -161 : 5) + sportlich({ g, kg, cm, alter, sport, baby, geuebt });
  const alltag = grund * ((jung ? 1.45 : 1.3) + (hart ? 0.25 : 0)), gehen = kg * 0.36 * (schritte > 0 ? schritte : 6500) / 1000, training = kg * 0.5 * (sport ?? 3);
  const plus = babyPlus({ g, baby }); return { grund, alltag, gehen, training, umsatz: alltag + gehen + training + plus, jung, ...(plus ? { plus } : {}) };
}

/* ---------- Lebensmittel ---------- */
// Ballaststoffe, Zucker, Salz und gesättigte Fettsäuren fehlen oft. Dann steht hier null und nicht 0. Unmögliche Angaben zählen auch als unbekannt.
export const MEHR = ['b', 'z', 's', 'gf'];
const bekannt = (p, k) => typeof p[k] === 'number' && p[k] >= 0 && p[k] <= (k === 'z' && p.k != null ? p.k + 1 : k === 'gf' && p.f != null ? p.f + 1 : 100);
export const naehr = (p, g) => { const f = g / 100, r = { kcal: (p.kcal || 0) * f, e: (p.e || 0) * f, k: (p.k || 0) * f, f: (p.f || 0) * f }; for (const k of MEHR) r[k] = bekannt(p, k) ? p[k] * f : null; return r; };
// ohne: wie viele kcal aus Einträgen stammen, bei denen der Wert fehlt. Geht auch mit Summen und mit Werten ohne die neuen Felder.
export const addiere = l => l.reduce((a, x) => {
  a.kcal += x.kcal; a.e += x.e; a.k += x.k; a.f += x.f;
  for (const k of MEHR) { a[k] += x[k] || 0; a.ohne[k] += x.ohne ? x.ohne[k] : x[k] == null ? x.kcal : 0; }
  return a;
}, { kcal: 0, e: 0, k: 0, f: 0, b: 0, z: 0, s: 0, gf: 0, ohne: { b: 0, z: 0, s: 0, gf: 0 } });

/* ---------- Wochenleiste im Tagebuch ---------- */
// Sieben Tage ab Montag, je Tag eine Säule. kcal(d) ist null, wenn nichts eingetragen ist, ziel(d) fehlt ohne Kalorienziel.
// hoch geht von 0 bis 1 und reicht bis 125 % vom Tagesziel, ohne Ziel bis zum höchsten Tag der Woche.
// art: kommt (Zukunft), leer, ohne (kein Ziel), gut (höchstens 10 % daneben), offen (heute, da wird noch gegessen), daneben
export const SAEULE_BIS = 1.25;
export function essWoche(tag, heute, kcal, ziel) {
  const mo = montag(tag), t = Array.from({ length: 7 }, (_, i) => { const d = plus(mo, i); return { d, kcal: kcal(d) ?? null, ziel: ziel(d) || 0 }; }), max = Math.max(...t.map(x => x.kcal || 0));
  for (const x of t) {
    const q = x.ziel ? x.kcal / x.ziel : 0;
    x.hoch = x.ziel ? Math.min(1, q / SAEULE_BIS) : max ? x.kcal / max : 0;
    x.art = x.d > heute ? 'kommt' : !x.kcal ? 'leer' : !x.ziel ? 'ohne' : Math.abs(x.kcal - x.ziel) <= x.ziel * 0.1 ? 'gut' : x.d === heute && q < 1 ? 'offen' : 'daneben';
  }
  const voll = t.filter(x => x.kcal > 0 && x.d < heute), m = k => mittel(voll.map(x => x[k]));
  return { mo, so: plus(mo, 6), tage: t, schnitt: voll.length > 1 ? { n: voll.length, kcal: m('kcal'), ziel: voll.every(x => x.ziel) ? m('ziel') : 0 } : null };
}
// Eine Woche vor oder zurück, der Wochentag bleibt. Weiter als zehn Jahre zurück oder eine Woche voraus geht es nicht, dann kommt null. In der laufenden Woche höchstens bis heute.
export function wocheWeiter(tag, r, heute) {
  const d = plus(tag, 7 * r), w = abstand(montag(heute), montag(d)) / 7;
  return w > 1 || w < -520 ? null : w === 0 && d > heute ? heute : d;
}

export const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
  .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9.%]+/g, ' ').trim();

const ALIAS = Object.fromEntries(Object.entries({
  nudeln: 'teigwaren|nudeln', nudel: 'teigwaren|nudel', spaghetti: 'teigwaren', penne: 'teigwaren', pasta: 'teigwaren', vollkornnudeln: 'vollkornteigwaren',
  brokkoli: 'broccoli', hüttenkäse: 'körniger frischkäse', apfelschorle: 'fruchtsaftschorle apfel', hafermilch: 'haferdrink', sojamilch: 'sojadrink',
  mandelmilch: 'mandeldrink', marmelade: 'konfitüre', nutella: 'nuss nougat creme', cola: 'colagetränk|cola', ei: 'hühnerei', eier: 'hühnerei', eiweiß: 'eiklar|eiweiß',
  rinderhack: 'rind hackfleisch', rinderhackfleisch: 'rind hackfleisch', hackfleisch: 'hackfleisch', kartoffelbrei: 'kartoffelpüree', harzer: 'sauermilchkäse',
  putenbrust: 'pute brust|putenbrust', truthahn: 'pute', möhren: 'karotte', möhre: 'karotte', karotten: 'karotte', pommes: 'pommes frites', wrap: 'weizentortilla', wraps: 'weizentortilla',
  naturjoghurt: 'joghurt mild', semmel: 'weizenbrötchen', brötchen: 'brötchen', räucherlachs: 'lachs geräuchert', sahne: 'schlagsahne|sahne', kochschinken: 'kochschinken',
  hähnchen: 'hähnchen|huhn', huhn: 'huhn|hähnchen', garnelen: 'garnele', shrimps: 'garnele', süßkartoffel: 'süßkartoffel', chiasamen: 'chia samen', olivenoel: 'olivenöl',
}).map(([a, b]) => [norm(a), b.split('|').map(x => norm(x).split(' '))]));

const ABZUG = { X: 1.3, Y: 1.3, R: 0.5, S: 0.5, D: 0.4 };
export function index(liste) {
  return liste.map(x => { const n = norm(x.n); return { x, n, w: n.split(' '), z: n.replace(/ /g, '') }; });
}
function trifft(e, t) {
  if (e.w.includes(t)) return 0;
  if (e.w.some(w => w.startsWith(t))) return 0.6;
  if (e.z.startsWith(t)) return 0.6;
  if (t.length >= 3 && (e.n.includes(t) || e.z.includes(t))) return 2;
  return null;
}
const stamm = t => [t, ...['en', 'n', 'e', 's', 'er'].filter(x => t.length - x.length >= 3 && t.endsWith(x)).map(x => t.slice(0, -x.length))];
export function suche(idx, frage, max = 40) {
  const ts = norm(frage).split(' ').filter(t => t && !['mit', 'und', 'im', 'in', 'aus', 'der', 'die', 'das', 'ohne'].includes(t));
  if (!ts.length) return [];
  const treffer = [];
  for (const e of idx) {
    let p = 0, ok = true;
    for (const t of ts) {
      let b = null;
      for (const s of stamm(t)) { const r = trifft(e, s); if (r != null && (b == null || r < b)) b = r; }
      for (const alt of ALIAS[t] || []) { const rs = alt.map(a => trifft(e, a)); if (rs.every(r => r != null)) { const r = summe(rs) / rs.length; if (b == null || r < b) b = r; } }
      if (b == null) { ok = false; break; }
      p += b;
    }
    if (!ok) continue;
    if (stamm(ts[0]).some(s => e.w[0].startsWith(s)) || (ALIAS[ts[0]] || []).some(a => e.w[0].startsWith(a[0]))) p -= 0.8;
    p += e.n.length / 45;
    if (e.x.c && !e.x.eigen) p += ABZUG[e.x.c[0]] || 0;
    if (/tiefgefroren/.test(e.n)) p += 0.5; if (/konserve|pulver|trocken/.test(e.n)) p += 0.4;
    if (e.x.bonus) p -= e.x.bonus;
    treffer.push([p, e.x]);
  }
  const da = new Set(), l = [];
  for (const [, x] of treffer.sort((a, b) => a[0] - b[0])) {
    const s = x.c || x.id; if (da.has(s)) continue;
    da.add(s); l.push(x); if (l.length >= max) break;
  }
  return l;
}

// Zeilen aus lebensmittel.json. Leere Ballaststoffe heißen im BLS „nicht nachweisbar“, zählen also als 0 (Butter, Lachs, Feta).
// Nur bei diesen fehlt die Angabe wirklich. Fehlende gesättigte Fettsäuren (gf) bleiben weg.
const OHNE_B = 'C549000 F511100 F511600 H151000 H610100 H610132 H610182 P355000 R172000 R411000 R421300 S151000 S151100 S152000';
export const ausBls = l => l.map(([c, n, kcal, e, k, f, b, z, s, gf]) => {
  const p = { kcal, e, k, f, b: b ?? (OHNE_B.includes(c) ? null : 0), z, s }; if (gf != null) p.gf = gf;
  return { c, n, p };
});

/* ---------- Barcode und Open Food Facts ---------- */
export function eanOk(c) {
  if (!/^(\d{8}|\d{12,14})$/.test(c)) return false;
  const z = [...c].map(Number), p = z.pop();
  const s = z.reverse().reduce((a, n, i) => a + n * (i % 2 ? 1 : 3), 0);
  return (10 - s % 10) % 10 === p;
}
export function offProdukt(p, code) {
  if (!p) return null;
  const n = p.nutriments || {}, w = k => { const v = Number(n[`${k}_100g`]); return n[`${k}_100g`] !== '' && n[`${k}_100g`] != null && Number.isFinite(v) && v >= 0 ? v : null; };
  let kcal = w('energy-kcal'); if (kcal == null) { const kj = w('energy-kj') ?? w('energy'); if (kj != null) kcal = kj / 4.184; }
  const name = String(p.product_name_de || p.product_name || '').trim().slice(0, 120);
  const marke = (Array.isArray(p.brands) ? p.brands.map(b => String(b).replace(/^[a-z]{2}:/, '').replace(/[_-]+/g, ' ')).sort((a, b) => b.length - a.length)[0] || '' : String(p.brands || '').split(',')[0]).trim().slice(0, 60);
  // Was nicht sein kann, wird null statt falsch: über 100 g, mehr gesättigtes Fett als Fett, mehr Zucker als Kohlenhydrate. Kleine Rundungsfehler werden gekappt.
  const teil = (x, g) => { const h = Math.min(g ?? 100, 100); return x == null || x > h * 1.02 + 0.2 ? null : Math.min(x, h); };
  const k = w('carbohydrates'), f = w('fat'), na = w('sodium');
  const werte = { kcal: kcal == null ? null : Math.round(kcal), e: w('proteins'), k, f, b: teil(w('fiber')), z: teil(w('sugars'), k), s: teil(w('salt') ?? (na == null ? null : Math.round(na * 250) / 100)), gf: teil(w('saturated-fat'), f) };
  const einheit = /\b(ml|cl|l|liter)\b/i.test(String(p.quantity || '').replace(/(\d)([a-z])/gi, '$1 $2')) || /ml/i.test(p.product_quantity_unit || '') ? 'ml' : 'g';
  const pg = Number(p.serving_quantity), ganz = Number(p.product_quantity);
  return {
    code: String(p.code || code || '').replace(/\D/g, '').slice(0, 14), n: name, marke, p: werte, einheit,
    pg: pg > 0 && pg < 2000 ? pg : null, ganz: ganz > 0 && ganz < 5000 ? ganz : null,
    voll: !!name && ['kcal', 'e', 'k', 'f'].every(k => werte[k] != null),
  };
}
// Passen Kalorien und Nährstoffe zusammen? Fängt Tippfehler in der offenen Datenbank ab.
export function stimmig(p) {
  if ([p.kcal, p.e, p.k, p.f].some(x => x == null)) return true;
  if (p.e + p.k + p.f > 105 || p.kcal > 930) return false;
  const r = p.e * 4 + p.k * 4 + p.f * 9 + (p.b || 0) * 2;
  return Math.abs(r - p.kcal) <= Math.max(35, p.kcal * 0.25);
}

/* ---------- Essensplan ---------- */
export function essensplan(ziel, vorlagen, map, stueck, start = 0) {
  const wahl = (k, i) => { const l = vorlagen[k]; return l[(i + start) % l.length]; }, tage = [];
  for (let i = 0; i < 7; i++) {
    const m = [['frueh', 'frueh', i], ['mittag', 'mittag', i], ['snack', 'snack', i], ['abend', 'abend', i + 1]];
    if (ziel.kcal < 1500) m.splice(2, 1); // Mit Zwischenmahlzeit wäre es immer zu viel
    if (ziel.kcal >= 2500) m.splice(2, 0, ['snack', 'extra', i]);
    if (ziel.kcal >= 3300) m.push(['snack', 'extra', i + 2]);
    tage.push(skaliere(m.map(([mz, k, j]) => { const v = wahl(k, j); return { mz, k, n: v.n, t: v.t.map(([c, g, r]) => ({ c, g0: g, g, r })) }; }), ziel, map, stueck));
  }
  return { tage };
}
// Passt die Mengen an Kalorien und Eiweiß an, aber nur so weit, dass die Portionen normal bleiben
export function skaliere(mahl, ziel, map, stueck) {
  const s = { e: [0, 0], k: [0, 0], '': [0, 0] };
  for (const m of mahl) for (const t of m.t) { const x = naehr(map.get(t.c).p, t.g0); s[t.r][0] += x.kcal; s[t.r][1] += x.e; }
  const eng = (v, a, b) => Math.min(b, Math.max(a, v)), T = ziel.kcal - s[''][0], P = ziel.e - s[''][1], det = s.e[0] * s.k[1] - s.k[0] * s.e[1];
  let a = Math.abs(det) > 1 ? eng((T * s.k[1] - s.k[0] * P) / det, 0.75, 1.6) : 1, b = eng((T - a * s.e[0]) / (s.k[0] || 1), 0.55, 1.75);
  a = eng((T - b * s.k[0]) / (s.e[0] || 1), a, 1.6) > a && T - a * s.e[0] - b * s.k[0] > 40 ? eng((T - b * s.k[0]) / s.e[0], a, 1.6) : a;
  const rest = (ziel.kcal - s[''][0] - a * s.e[0] - b * s.k[0]) / ziel.kcal, c = rest < -0.02 || rest > 0.02 ? eng(1 + rest * ziel.kcal / (s[''][0] || 1), 0.7, 1.35) : 1;
  // Wenig Kalorien und viel Eiweiß passen mit manchen Gerichten nicht zusammen. Dann gelten die Kalorien, sonst nimmt beim Abnehmen niemand ab.
  const viel = c * s[''][0] + a * s.e[0] + b * s.k[0] - ziel.kcal; if (viel > ziel.kcal * 0.02) a = eng(a - viel / (s.e[0] || 1), 0.75, a);
  for (const m of mahl) for (const t of m.t) {
    const g = t.g0 * (t.r === 'e' ? a : t.r === 'k' ? b : c), st = stueck[t.c];
    t.g = st ? Math.max(st, runde(g, st)) : g >= 100 ? runde(g, 10) : Math.max(5, runde(g, 5));
  }
  return mahl;
}

/* ---------- Sicherung säubern ---------- */
// Nur Namen und Notizen dürfen alle Zeichen haben, die schützt die Anzeige selbst. In Kennungen, Einheiten und Tagen fallen die Zeichen weg,
// mit denen eine fremde Datei Knöpfe, Links oder eine Umleitung in die Seite schreiben könnte.
const FREI = ['n', 'name', 'marke', 'hinweis', 'pn', 'text'], NIE = ['__proto__', 'constructor', 'prototype'];
export function sauber(v, feld = '') {
  if (typeof v === 'string') { if (FREI.includes(feld)) return v; const s = v.replace(/[<>"'&`]/g, ''); return NIE.includes(s) ? '' : s; }
  if (Array.isArray(v)) return v.map(x => sauber(x, feld));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => sauber(k) || !k).map(([k, x]) => [sauber(k), sauber(x, feld === 'unotiz' ? 'n' : k)]));
  return v;
}

/* ---------- Text von der KI oder CSV einlesen ---------- */
export function jsonAusText(text) {
  const s = String(text || '').replace(/^\uFEFF/, ''); const kandidaten = [];
  const block = /```(?:json)?([\s\S]*?)```/i.exec(s); if (block) kandidaten.push(block[1]);
  const a = s.search(/[[{]/), e = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']')); if (a >= 0 && e > a) kandidaten.push(s.slice(a, e + 1));
  // Eckige oder geschweifte Klammern im Text davor oder dahinter
  const b = s.search(/\{\s*["“”„‟]/), z = s.lastIndexOf('}'); if (b >= 0 && z > b) kandidaten.push(s.slice(b, z + 1));
  for (const k of kandidaten) for (const v of [k, k.replace(/[“”„‟]/g, '"').replace(/[‘’‚]/g, "'").replace(/\u00a0/g, ' ').replace(/,\s*([}\]])/g, '$1')]) {
    try { const o = JSON.parse(v); if (o && typeof o === 'object') return o; } catch { /* nächster Versuch */ }
  }
  return null;
}
export function datumLesen(t, heute = iso()) {
  const s = String(t || '').trim(); let m, d;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) d = [m[1], m[2], m[3]];
  else if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(s))) d = [m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1]];
  else return null;
  const r = `${d[0]}-${zz(+d[1])}-${zz(+d[2])}`;
  return iso(vonIso(r)) === r && r >= '2000-01-01' && r <= heute ? r : null;
}
const text = (t, n = 80) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const bereich = (v, a, b) => { const x = zahl(v); return x >= a && x <= b ? x : null; };

const VORRANG = ['lh', 'ma', 'ka', 'kh', 'hs', 'mp', 'kg', 'ca', 'ei'];
export function uebungFinden(name, alle, hilfe, voll) {
  const roh = String(name ?? '').trim(); if (alle.some(u => u.id === roh)) return roh;
  const sauber = t => norm(t).replace(/\./g, ' ').replace(/\s+/g, ' ').trim(), n = sauber(roh); if (!n) return null;
  const nachRang = l => l.sort((a, b) => VORRANG.indexOf(a.gruppe) - VORRANG.indexOf(b.gruppe))[0]?.id;
  const genau = alle.find(u => sauber(voll(u)) === n); if (genau) return genau.id;
  if (hilfe[n] && alle.some(u => u.id === hilfe[n])) return hilfe[n];
  const gleich = nachRang(alle.filter(u => sauber(u.name) === n)); if (gleich) return gleich;
  const wort = t => sauber(t).split(' ').filter(w => w.length > 2), a = new Set(wort(roh)); if (!a.size) return null;
  let best = null;
  for (const u of alle) {
    const b = new Set(wort(voll(u))), g = [...a].filter(w => b.has(w)).length;
    const j = Math.max(g / new Set([...a, ...b]).size, a.size >= 2 && g === a.size ? 0.6 + 0.3 / b.size : 0);
    if (j >= 0.6 && (!best || j > best[0])) best = [j, u.id];
  }
  return best ? best[1] : null;
}

export function leseAltdaten(o, such, heute = iso()) {
  const r = { trainings: [], gewicht: [], neu: [], weg: 0 }, neu = new Set(), da = new Map(), finde = n => { if (!da.has(n)) da.set(n, such(n)); return da.get(n); }; // jeden Namen nur einmal suchen, sonst hängt eine große Tabelle
  for (const t of Array.isArray(o?.trainings) ? o.trainings : []) {
    const datum = datumLesen(t?.datum, heute); if (!datum) { r.weg++; continue; }
    const ueb = [];
    for (const u of Array.isArray(t.uebungen) ? t.uebungen : []) {
      const id = finde(u?.id) || finde(u?.name), name = text(u?.name || u?.id); if (!id && !name) { r.weg++; continue; }
      const saetze = [];
      for (const s of Array.isArray(u.saetze) ? u.saetze : []) {
        const w = bereich(s?.wdh ?? s?.w ?? s?.sekunden ?? s?.minuten, 1, 3600), kg = s?.kg == null || s.kg === '' ? 0 : bereich(s.kg, 0, 1000);
        if (w == null || kg == null) { r.weg++; continue; }
        saetze.push({ kg, w: Math.round(w), ok: true });
      }
      if (!saetze.length) continue;
      if (!id) neu.add(name);
      ueb.push({ id: id || null, name, saetze });
    }
    if (ueb.length) r.trainings.push({ datum, name: text(t.name || 'Training', 50), ueb });
  }
  for (const g of Array.isArray(o?.gewicht) ? o.gewicht : []) {
    const d = datumLesen(g?.datum, heute), kg = bereich(g?.kg, 25, 300);
    if (d && kg) r.gewicht.push({ d, kg }); else r.weg++;
  }
  // Ein Gewicht, das weit weg von den Einträgen kurz davor und danach liegt, ist ein Tippfehler (27 statt 72 kg)
  const g = [...r.gewicht].sort((a, b) => a.d < b.d ? -1 : 1), falsch = new Set(g.filter((x, i) => {
    const nah = g.slice(Math.max(0, i - 3), i + 4).filter(y => y !== x && Math.abs(abstand(x.d, y.d)) <= 60).map(y => y.kg).sort((a, b) => a - b); return nah.length > 2 && Math.abs(x.kg / nah[Math.floor(nah.length / 2)] - 1) > 0.15;
  })); if (falsch.size) { r.gewicht = r.gewicht.filter(x => !falsch.has(x)); r.weg += falsch.size; }
  r.neu = [...neu];
  return r;
}
// Zeilen: Datum; Übung; kg; Wiederholungen
// Trennt das Komma die Spalten, zerfällt „62,5“ in zwei Teile. Hat die Zeile eine Spalte mehr als die Kopfzeile, gehören sie zusammen.
// Ohne Kopfzeile entscheidet die ganze Tabelle: Gibt es auch Zeilen mit vier Spalten, ist es ein Gewicht. Haben alle fünf, muss überall ein übliches Gewicht
// in Schritten von 1,25 kg herauskommen. Sonst ist die fünfte Spalte etwas anderes, zum Beispiel die Reserve. Ganz sicher ist das ohne Zeilen mit vier Spalten nicht (unklar).
const kommaZeile = z => z.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x => x.trim().replace(/^"(.*)"$/, '$1'));
const teilbar = s => /^\d+$/.test(s[2]?.trim()) && /^\d{1,3}$/.test(s[3]?.trim()) && /^\d+$/.test(s[4]?.trim()), ueblich = s => zahl(`${s[2].trim()},${s[3].trim()}`) % 1.25 === 0 && Number(s[3]) > 0;
function kommaGewicht(s, spalten, fuenf) {
  if (!teilbar(s)) return s;
  const kg = `${s[2].trim()},${s[3].trim()}`; return (spalten ? s.length === spalten + 1 : s.length === 5 && !fuenf && ueblich(s)) ? [s[0], s[1], kg, ...s.slice(4)] : s;
}
export function csvAltdaten(t) {
  const tage = new Map(); let spalten = 0, unklar = '';
  const alle = String(t || '').split(/\r?\n/).filter(z => z.trim() && !/[;\t]/.test(z)).map(kommaZeile).filter(s => s.length > 3 && /\d/.test(s[0])), nurFuenf = alle.length > 0 && alle.every(s => s.length === 5 && teilbar(s)), fuenf = nurFuenf && !alle.every(ueblich);
  for (const z of String(t || '').split(/\r?\n/)) {
    if (!z.trim()) continue;
    const komma = !/[;\t]/.test(z); let s = z.includes(';') ? z.split(';') : komma ? kommaZeile(z) : z.split('\t');
    if (s.length < 4) continue; if (!/\d/.test(s[0])) { if (komma && !tage.size) spalten = s.length; continue; }
    if (komma) { const alt = s; s = kommaGewicht(s, spalten, fuenf); if (s !== alt && !spalten && nurFuenf) unklar ||= `${s[2]} kg × ${s[3].trim()}`; }
    const d = s[0].trim(), n = s[1].trim(); if (!tage.has(d)) tage.set(d, new Map());
    const u = tage.get(d); if (!u.has(n)) u.set(n, []); u.get(n).push({ kg: s[2], wdh: s[3] });
  }
  if (!tage.size) return null;
  return { typ: 'altdaten', trainings: [...tage].map(([datum, u]) => ({ datum, name: 'Training', uebungen: [...u].map(([name, saetze]) => ({ name, saetze })) })), ...(unklar ? { unklar } : {}) };
}
// supersatz: zwei Übungen direkt untereinander mit derselben Nummer. Mehr als zwei, Cardio, zweimal dieselbe Übung und alles Unlesbare zählt nicht.
const ssNummer = v => v === true ? 'ja' : (typeof v === 'number' && v > 0 || typeof v === 'string') && /^[a-z0-9]{1,8}$/i.test(String(v).trim()) && !/^(0+|nein|no|false|null)$/i.test(String(v).trim()) ? String(v).trim().toLowerCase() : '';
function ssPaare(ueb, nummer, cardio) {
  const gleich = (a, b) => a.id ? a.id === b.id : !b.id && norm(a.name) === norm(b.name); let n = 0;
  for (let i = 0; i + 1 < ueb.length; i++) if (nummer[i] && nummer[i] === nummer[i + 1] && !gleich(ueb[i], ueb[i + 1]) && ![ueb[i], ueb[i + 1]].some(u => u.id && cardio(u.id))) ueb[i].ss = ueb[++i].ss = `c${++n}`;
  return ueb;
}
export function lesePlan(o, finde, cardio = id => id.startsWith('ca-')) {
  const wtagVon = t => { const roh = norm(t?.wochentag), w = TAGE.findIndex(x => norm(x) === roh); return w < 0 ? KURZ.findIndex(x => norm(x) === roh) : w; };
  // Ohne Wochentag kommt ein Training auf den ersten Tag, den kein anderes in der Liste belegt
  const l = (Array.isArray(o?.tage) ? o.tage : []).slice(0, 7), fest = l.map(wtagVon), tage = [], neu = new Set(), frei = new Set([0, 1, 2, 3, 4, 5, 6].filter(w => !fest.includes(w)));
  for (const [i, t] of l.entries()) {
    let w = fest[i];
    if (w < 0) w = [...frei][0] ?? 0; frei.delete(w);
    const ueb = [], nummer = [];
    for (const u of (Array.isArray(t?.uebungen) ? t.uebungen : []).slice(0, 20)) {
      const id = finde(u?.id) || finde(u?.name), name = text(u?.name || u?.id); if (!id && !name) continue;
      const s = Math.round(bereich(u.saetze, 1, 10) ?? 3), von = Math.round(bereich(u.wdh_von, 1, 3600) ?? 8), bis = Math.max(von, Math.round(bereich(u.wdh_bis, 1, 3600) ?? von + 4));
      if (!id) neu.add(name);
      ueb.push({ id: id || null, name, s, von, bis, p: Math.round(bereich(u.pause_s, 0, 600) ?? 120) }); nummer.push(ssNummer(u.supersatz));
    }
    if (ueb.length) tage.push({ name: text(t.name || TAGE[w], 40), wtag: w, ueb: ssPaare(ueb, nummer, cardio) });
  }
  return { tage, neu: [...neu] };
}
export function leseZutaten(l) {
  const r = [];
  for (const y of (Array.isArray(l) ? l : []).slice(0, 40)) {
    const z = Object.fromEntries(Object.entries(y || {}).map(([k, v]) => [k, k !== 'name' && typeof v === 'string' ? v.slice(0, 60).replace(/^\s*(ca\.?|etwa|rund|~)\s*/i, '').replace(/\s*(gramm|kcal|ml|g)\s*$/i, '') : v])); // „ca. 150 g“ ist auch eine Zahl
    const n = text(z?.name), g = bereich(z?.gramm, 0.5, 5000); if (!n || g == null) continue;
    const p = { kcal: bereich(z.kcal_100, 0, 930), e: bereich(z.eiweiss_100, 0, 100), k: bereich(z.kh_100, 0, 100), f: bereich(z.fett_100, 0, 100) }, da = Object.values(p).every(v => v != null);
    // Freiwillige Werte nur übernehmen, wenn sie möglich sind
    for (const [k, v, max] of [['b', z.ballaststoffe_100, 100], ['z', z.zucker_100, p.k], ['s', z.salz_100, 100], ['gf', z.gesaettigt_100, p.f]]) { const x = bereich(v, 0, max); if (x != null) p[k] = x; }
    // et: Werte vom Etikett oder von der Kette gelten vor der Tabelle, of: von der Kette, un: die KI ist sich nicht sicher
    r.push({ n, g: g < 20 ? Math.round(g * 10) / 10 : Math.round(g), p: da ? p : null, ...(z.etikett === true || z.offiziell === true ? { et: true } : {}), ...(z.offiziell === true ? { of: true } : {}), ...(z.unsicher === true ? { un: true } : {}) });
  }
  return r;
}
export function leseEssensplan(o) {
  const tage = Array.from({ length: 7 }, () => []), MZ = { fruhstuck: 'frueh', mittagessen: 'mittag', mittag: 'mittag', abendessen: 'abend', abend: 'abend', snack: 'snack', snacks: 'snack' };
  (Array.isArray(o?.tage) ? o.tage : []).slice(0, 7).forEach((t, i) => {
    const w = TAGE.findIndex(x => norm(x) === norm(t?.wochentag)), ziel = tage[w >= 0 ? w : i];
    for (const m of (Array.isArray(t?.mahlzeiten) ? t.mahlzeiten : []).slice(0, 8)) {
      const z = leseZutaten(m?.zutaten); if (z.length) ziel.push({ mz: MZ[norm(m.mahlzeit)] || 'snack', n: text(m.name || m.mahlzeit), t: z });
    }
  });
  return tage.some(t => t.length) ? tage : null;
}
