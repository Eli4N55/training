// Momentum: Volumen, Progression und Körpergewicht, jeweils 0 bis 100, mit Begründung.
import { plus, wtag, montag, abstand, fmt, e1rm, koerpergewichtAm, uebIn, MITKOERPER, TAGE } from './logik.js';
import { phase, last } from './steigerung.js';

export const GRUPPEN6 = {
  ruecken: ['Rücken', ['la', 'or']], schultern: ['Schultern', ['sv', 'ss', 'sh']], arme: ['Arme', ['bi', 'tr', 'ua']],
  beine: ['Beine', ['qu', 'bb', 'ge', 'ad', 'ab', 'wa']], core: ['Rumpf', ['ba', 'ur']], brust: ['Brust', ['br']],
};
export const ampel = x => x == null ? 'grau' : x >= 80 ? 'gruen' : x >= 50 ? 'gelb' : 'rot';
const klemme = (x, a, b) => Math.min(b, Math.max(a, x)), mittel = l => l.reduce((a, b) => a + b, 0) / l.length;
const satz = n => `${fmt(n, 1)} ${n === 1 ? 'Satz' : 'Sätze'}`;

// Ein Satz zählt je Gruppe voll, wenn sie Hauptmuskel ist, sonst halb
const anteil = (u, teile) => u.prim.some(m => teile.includes(m)) ? 1 : u.sek.some(m => teile.includes(m)) ? 0.5 : 0;
function zaehle(liste, map) {
  const v = Object.fromEntries(Object.keys(GRUPPEN6).map(k => [k, 0]));
  for (const { id, n } of liste) { const u = map.get(id); if (u) for (const [k, [, t]] of Object.entries(GRUPPEN6)) v[k] += n * anteil(u, t); }
  return v;
}
// Dasselbe für jeden Muskel einzeln, damit die Liste unter dem Körperbild zu den Gruppen passt
function jeMuskel(liste, map, v = {}) {
  for (const { id, n } of liste) { const u = map.get(id); if (u) for (const [l, x] of [[u.prim, 1], [u.sek, 0.5]]) for (const m of l) v[m] = (v[m] || 0) + n * x; }
  return v;
}
export const planSaetze = (s, art, teil) => art === 'deload' || art === 'einstieg' ? Math.max(1, Math.round(s * (art === 'deload' ? 0.6 : teil ?? 1))) : s;
// Urlaub, Krankheit und Pause: zyklus.pausen kommt aus bloecke() in pause.js. Diese Tage zählen nirgends mit.
const frei = (P, d) => !!P?.some(x => d >= x.von && d <= x.bis), freiVor = (P, a, b) => (P || []).reduce((n, x) => n + Math.max(0, abstand(x.von > a ? x.von : a, x.bis < b ? x.bis : plus(b, -1)) + 1), 0);

/* ---------- Volumen: letzte 7 Tage gegen den Plan ---------- */
export function volumenStand({ ws, plan, map, zyklus, versch = {}, datum, heuteOffen = true }) {
  // Steht das heutige Training noch aus, zählen die sieben Tage bis gestern. So steckt immer eine ganze Trainingswoche drin.
  const offen = heuteOffen && plan.tage.some(t => t.wtag === wtag(datum)) && !ws.some(w => w.ende && !w.start0 && w.datum === datum), bis = offen ? plus(datum, -1) : datum;
  const von = plus(bis, -6), da = ws.filter(w => w.ende && !w.start0 && w.datum >= von && w.datum <= bis);
  // w.ohne: Übungen aus der alten App, die trainiert wurden, deren Werte aber fehlen
  const gemacht = da.flatMap(w => [...w.ueb.map(e => ({ id: e.id, n: e.saetze.filter(s => s.ok && s.w > 0).length })), ...(w.ohne || [])]), ist = zaehle(gemacht, map), muskeln = { ist: jeMuskel(gemacht, map), soll: {} };
  const soll = Object.fromEntries(Object.keys(GRUPPEN6).map(k => [k, 0])), fehlt = [], los = ws.reduce((a, w) => w.ende && !w.start0 && w.datum < a ? w.datum : a, '9999'); // vor dem ersten Training fehlt nichts
  for (let i = 0; i < 7; i++) {
    const d = plus(von, i), ph = phase(zyklus?.start && montag(d) < zyklus.start ? { an: false, pausen: zyklus.pausen } : zyklus, d); // vor dem Zyklus gab es keinen Deload
    for (const t of plan.tage) if (t.wtag === wtag(d) && d >= los) {
      // Früher trainiert als geplant und darum schon aus den sieben Tagen gefallen: Das Training ist geschafft und fehlt nicht
      const mo = montag(d), schon = ws.filter(w => w.ende && !w.start0 && w.tag === t.id && w.datum >= mo && w.datum <= plus(mo, 6) && w.datum <= bis); if (schon.length && schon.every(w => w.datum < von)) continue;
      const fertig = da.find(w => w.tag === t.id), v = versch[`${montag(d)}|${t.id}`]; if (!fertig && v && v !== 'aus' && v > bis) continue; // auf später verschoben
      if (frei(zyklus?.pausen, v && v !== 'aus' ? v : d)) continue; // Urlaub, krank oder Pause
      // Gewechselt: Einen Satz, den die App gestrichen hat, trägt dann die neue Übung. Er fehlt trotzdem nicht.
      const ueb = fertig?.ueb || [], neu = ueb.filter(e => e.weg && !t.ueb.some(p => p.id === e.id)).slice(0, t.ueb.filter(p => !ueb.some(e => e.id === p.id)).length);
      const tag = [...t.ueb.map(p => ({ id: p.id, n: planSaetze(p.s, ph.art, ph.saetze) - (ueb.find(e => e.id === p.id)?.weg || 0) })), ...neu.map(e => ({ id: e.id, n: -1 }))], x = zaehle(tag, map); for (const k in soll) soll[k] += x[k]; jeMuskel(tag, map, muskeln.soll);
      if (!fertig && !(plan.seit > d)) fehlt.push({ name: t.name, datum: d });
    }
  }
  for (const m in muskeln.soll) muskeln.soll[m] = Math.max(0, muskeln.soll[m]); // die neue Übung kann Muskeln treffen, die der Plan gar nicht hat
  const g = Object.entries(GRUPPEN6).map(([k, [name]]) => ({ k, name, ist: ist[k], soll: soll[k], wert: soll[k] > 0 ? Math.round(klemme(ist[k] / soll[k], 0, 1) * 100) : ist[k] > 0 ? 100 : null }));
  const w = g.filter(x => x.wert != null);
  // Übernommene Trainings, von denen nur einzelne Übungen bekannt sind, taugen nicht für das Volumen
  const erst = ws.some(x => x.teil) && ws.filter(x => !x.teil && !x.start0).reduce((a, x) => x.datum < a ? x.datum : a, '9999'); if (erst && von < erst) return { wert: null, gruppen: g.map(x => ({ ...x, wert: null })), fehlt: [], teil: true, von, bis, muskeln };
  return { wert: da.length || fehlt.length ? w.length ? Math.round(mittel(w.map(x => x.wert))) : null : null, gruppen: g, fehlt, von, bis, muskeln };
}

/* ---------- Progression: Steigung der geschätzten Maximalkraft ---------- */
function reihe(ws, u, von, bis, gewichte, P) {
  const p = [];
  for (const w of ws) {
    if (!w.ende || w.start0 || w.phase === 'deload' || w.phase === 'einstieg' || w.datum < von || w.datum > bis) continue;
    const e = uebIn(w, u.id), s = e?.saetze.filter(x => x.ok && x.w > 0); if (!s?.length) continue;
    const kg = MITKOERPER.includes(u.art) ? koerpergewichtAm(gewichte, w.datum) : null, v = u.art === 'zeit' ? Math.max(...s.map(x => x.w)) : u.art === 'cardio' ? 0 : mittel(s.map(x => e1rm(last(u, x.kg, kg), x.w + (x.rir || 0))));
    if (v > 0) p.push({ x: abstand(von, w.datum) - freiVor(P, von, w.datum), v, d: w.datum, schon: !!e.schon });
  }
  // Müde Trainings zählen nur, wenn sie mindestens so stark waren wie das davor. Sie drücken den Trend nie
  let vor = null; return p.sort((a, b) => a.x - b.x).filter(y => (!y.schon || vor != null && y.v >= vor) && ((vor = y.v), true));
}
export function steigung(p) { // Prozent pro Woche
  if (p.length < 2 || p[p.length - 1].x - p[0].x < 6) return null;
  const mx = mittel(p.map(a => a.x)), my = mittel(p.map(a => a.v)), sxx = p.reduce((a, b) => a + (b.x - mx) ** 2, 0);
  return p.reduce((a, b) => a + (b.x - mx) * (b.v - my), 0) / sxx / my * 700;
}
// Beim Abnehmen ist gehaltene Kraft schon das Ziel: Bis 0,2 % Verlust pro Woche gibt es die volle Wertung, darunter sinkt sie.
// Geübte werden langsamer stärker als Neulinge: Bei ihnen ist es ab 0,25 % pro Woche grün, sonst ab 0,6 %. streng ist der Wert ohne diesen Unterschied, damit rechnet der Phasenvorschlag.
// getrennt (aus standort.js): Dieselbe Maschine an zwei Standorten sind hier zwei Übungen. Beim Volumen zählt sie zusammen.
export function progressionStand({ ws, plan, map, mehr = {}, gewichte = [], datum, zyklus, modus, geuebt }) {
  const cut = modus === 'abnehmen';
  // Freie Tage verlängern den Zeitraum. Nach mehr als vier Wochen Pause ist etwas Kraft weg, dann zählt erst wieder, was danach kommt.
  const P = zyklus?.pausen, lang = (P || []).findLast(x => x.tage > 27 && x.bis < datum), fenster = plus(datum, -41 - freiVor(P, plus(datum, -41), datum)), von = lang && lang.ab > fenster ? lang.ab : fenster, ids = [...new Set(plan.tage.flatMap(t => t.ueb.map(p => p.id)))].flatMap(id => [id, ...(mehr[id] || [])]), l = [];
  for (const id of ids) {
    const u = map.get(id); if (!u) continue; const p = reihe(ws, u, von, datum, gewichte, P), s = steigung(p); if (s == null) continue;
    l.push({ id, name: u.name, proWoche: s, wert: Math.round(klemme(cut ? 120 + s * 100 : 50 + s * (geuebt && s > 0 ? 120 : 50), 0, 100)), streng: klemme(cut ? 120 + s * 100 : 50 + s * 50, 0, 100), n: p.length, steht: !cut && p.length >= 4 && p[p.length - 1].x - p[0].x >= 20 && s < 0.1 });
  }
  l.sort((a, b) => b.proWoche - a.proWoche);
  return { wert: l.length >= 2 ? Math.round(mittel(l.map(x => x.wert))) : null, streng: l.length >= 2 ? Math.round(mittel(l.map(x => x.streng))) : null, uebungen: l, proWoche: l.length ? mittel(l.map(x => x.proWoche)) : null };
}

/* ---------- Körpergewicht: Trend gegen das Ziel ---------- */
// Zielkorridor in Prozent pro Woche
export const KORRIDOR = { reko: [-0.25, 0.25], halten: [-0.25, 0.25], aufbau: [0.15, 0.5], abnehmen: [-0.8, -0.3] };
// seit: Beginn der Phase. Was die Waage davor zeigte, gehört zum alten Ziel, und in der ersten Woche ändert sich vor allem Wasser. Beides zählt nicht.
export function gewichtStand({ gewichte: roh, modus = 'reko', datum, zyklus, baby, seit }) {
  if (baby) return { wert: null, n: 0, proWoche: null, korridor: KORRIDOR.halten, baby }; // In Schwangerschaft und Stillzeit ist jede Richtung in Ordnung
  // Was die Waage in der Pause zeigt, zählt nicht. Nach einer Woche oder mehr beginnt der Trend neu.
  const alle = seit ? roh.filter(x => x.d >= plus(seit, 7)) : roh, frisch = !!seit && abstand(seit, datum) < 28;
  const P = zyklus?.pausen, ab = (P || []).findLast(x => x.bis < datum && abstand(x.von, x.bis) >= 6)?.ab, gewichte = P?.length ? alle.filter(x => !frei(P, x.d) && !(ab && x.d < ab)) : alle;
  const g = gewichte.filter(x => x.d <= datum && abstand(x.d, datum) <= 27).map(x => ({ x: abstand(plus(datum, -27), x.d), v: x.kg })).sort((a, b) => a.x - b.x), neu = gewichte.filter(x => x.d <= datum && abstand(x.d, datum) <= 13).length;
  if (g.length < 4 || g[g.length - 1].x - g[0].x < 9) return { wert: null, n: neu, proWoche: null, korridor: KORRIDOR[modus], frisch };
  const s = steigung(g), [a, b] = KORRIDOR[modus] || KORRIDOR.reko, daneben = s < a ? a - s : s > b ? s - b : 0;
  return { wert: Math.round(klemme(100 - daneben / 0.8 * 100, 0, 100)), n: neu, proWoche: s, korridor: [a, b], richtung: s < a ? 'tief' : s > b ? 'hoch' : 'ok' };
}

// jung (aus jung.js): Unter 16 zählt das Gewicht gar nicht, mit 16 und 17 ist Zunehmen beim Wachsen normal.
KORRIDOR.jung = [-0.25, 0.5];
const gewichtJung = ctx => ctx.jung === 2 ? { wert: null, n: 0, proWoche: null, korridor: null, aus: true } : { ...gewichtStand(ctx.modus === 'aufbau' ? ctx : { ...ctx, modus: 'jung' }), jung: true };

export function momentum(ctx) {
  const v = volumenStand(ctx), p = progressionStand({ ...ctx, ...ctx.getrennt }), g = ctx.jung ? gewichtJung(ctx) : gewichtStand(ctx), t = [[v.wert, 0.4], [p.wert, 0.4], [g.wert, 0.2]].filter(([x]) => x != null), s = t.reduce((a, [, w]) => a + w, 0);
  return { wert: t.length ? Math.round(t.reduce((a, [x, w]) => a + x * w, 0) / s) : null, volumen: v, progression: p, gewicht: g };
}
export const momentumReihe = (ctx, n = 8) => Array.from({ length: n }, (_, i) => { const d = plus(ctx.datum, -7 * (n - 1 - i)); const m = momentum({ ...ctx, datum: d, ...ctx.damals?.(d) }); return { d, v: m.volumen.wert == null ? null : m.wert }; });

/* ---------- Begründungen in ganzen Sätzen ---------- */
// ruhig: leichte Woche, Schwangerschaft oder Stillzeit. Dann kein Rat zu mehr Sätzen.
export function erklaere(m, { modus = 'reko', ruhig = false } = {}) {
  const l = [], v = m.volumen, p = m.progression, g = m.gewicht;
  for (const x of v.gruppen) if (x.wert != null) {
    const f = Math.max(0, x.soll - x.ist);
    l.push({ teil: 'volumen', k: x.k, titel: x.name, wert: x.wert, zahl: `${fmt(x.ist, 1)} von ${fmt(x.soll, 1)}`, text: x.ist >= x.soll - 0.01 ? 'Alles geschafft.' : x.wert >= 95 ? 'Fast alles geschafft.' : `Es ${f === 1 ? 'fehlt' : 'fehlen'} ${satz(f)}.` });
  }
  if (v.fehlt.length) l.push({ teil: 'volumen', k: 'fehlt', titel: 'Ausgelassen', wert: null, text: v.fehlt.map(f => `${f.name} am ${TAGE[wtag(f.datum)]}`).join(', ') + '.' });
  if (p.wert == null) l.push({ teil: 'progression', k: 'p0', titel: 'Progression', wert: null, text: 'Dafür brauchst du mindestens zwei Übungen mit Einträgen aus zwei Wochen.' });
  else {
    const auf = p.uebungen.filter(x => x.proWoche > 0.1), steht = p.uebungen.filter(x => x.steht), ab = p.uebungen.filter(x => x.proWoche < -0.3);
    l.push({ teil: 'progression', k: 'p', titel: 'Kraft', wert: p.wert, zahl: `${p.proWoche >= 0 ? '+' : ''}${fmt(p.proWoche, 1)} % pro Woche`, text: modus === 'abnehmen' ? p.proWoche < -0.3 ? 'Deine Kraft geht zurück. Iss genug Eiweiß und nimm nicht zu schnell ab.' : `${p.proWoche > 0.1 ? 'Du wirst sogar stärker' : 'Kraft gehalten'}. Beim Abnehmen ist das ein Erfolg.` : `${auf.length} von ${p.uebungen.length} Übungen steigen${p.uebungen[0]?.proWoche > 0.1 ? `, am stärksten ${p.uebungen[0].name}` : ''}.` });
    for (const x of [...ab, ...steht].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3)) l.push({ teil: 'progression', k: x.id, titel: x.name, wert: x.wert, zahl: `${fmt(x.proWoche, 1)} %`, text: g.baby ? 'In Schwangerschaft und Stillzeit ist das normal.' : x.proWoche < -0.3 ? 'Wird gerade schwächer. Prüf Schlaf, Essen und Technik.' : ruhig ? 'Steht seit drei Wochen still. Jetzt erholst du dich erst einmal.' : g.aus ? 'Steht seit drei Wochen still. Probier eine andere Übung.' : 'Steht seit drei Wochen still. Tausch die Übung oder gönn dir einen Satz mehr.' });
  }
  if (g.wert == null) l.push({ teil: 'gewicht', k: 'g0', titel: 'Körpergewicht', wert: null, text: g.baby ? 'In Schwangerschaft und Stillzeit zählt dein Gewicht hier nicht.' : g.frisch ? 'Nach einem neuen Ziel ändert sich zuerst das Wasser im Körper. Deinen Trend siehst du hier nach gut zwei Wochen.' : 'Noch zu wenig Daten: Wieg dich mindestens dreimal pro Woche morgens.' });
  else l.push({ teil: 'gewicht', k: 'g', titel: 'Körpergewicht', wert: g.wert, zahl: `${g.proWoche >= 0 ? '+' : ''}${fmt(g.proWoche, 2)} % pro Woche`, text: g.richtung === 'ok' ? 'Passt genau zu deinem Ziel.' : modus === 'aufbau' ? (g.richtung === 'tief' ? 'Du nimmst zu langsam zu.' : 'Du nimmst zu schnell zu.') : modus === 'abnehmen' ? (g.richtung === 'hoch' ? 'Du nimmst zu langsam ab.' : 'Du nimmst zu schnell ab.') : g.richtung === 'hoch' ? 'Dein Gewicht steigt etwas zu schnell.' : 'Dein Gewicht sinkt, obwohl es gleich bleiben soll.' });
  return g.aus ? l.filter(x => x.teil !== 'gewicht') : g.jung ? l.map(x => x.k === 'g0' && !g.frisch ? { ...x, text: 'Noch zu wenig Daten. Einmal pro Woche wiegen reicht.' } : x.k === 'g' && g.richtung === 'tief' && modus !== 'aufbau' ? { ...x, text: 'Dein Gewicht sinkt. Iss etwas mehr, du wächst noch.' } : x) : l;
}
