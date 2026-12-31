// Trainingsplan nach Wunsch: aus Schwerpunkten, Wochentagen, Erfahrung und Ort.
// Grundlagen: Menge zählt für Wachstum (Pelland und andere 2026, Sports Medicine; ACSM 2026: ab etwa 10 Sätzen pro Muskel und Woche),
// weniger als 4 Sätze bringen kaum etwas Messbares. Pro Training und Muskel lohnen sich bis etwa 11 Sätze (Remmert und andere 2025).
// Was zuerst kommt, wird stärker (ACSM 2026). Für das Wachstum ist die Reihenfolge egal.
// Mit einem Zeitlimit: Supersätze, Pausen und Mindestmenge nach Iversen und anderen 2021 (Sports Medicine) und der Übersicht zu Supersätzen von 2025 (Sports Medicine). Die Dauer rechnet dauer.js.
import * as D from './dauer.js';
import { partner } from './supersatz.js';
import { leicht, uebung, SAETZE, TAGE, stufe as jugend } from './jung.js';

export const ZIELE = {
  ruecken: ['Rücken', ['ruecken']], brust: ['Brust', ['brust']], schulter: ['Schultern', ['schulter']], arme: ['Arme', ['bizeps', 'trizeps']],
  bauch: ['Bauch', ['bauch']], po: ['Po', ['po']], beine: ['Beine', ['quads', 'beinbeuger']],
};
export const TEILE = {
  ruecken: ['Rücken', ['la', 'or'], 'o'], brust: ['Brust', ['br'], 'o'], schulter: ['Schultern', ['sv', 'ss', 'sh'], 'o'], bizeps: ['Bizeps', ['bi'], 'o'], trizeps: ['Trizeps', ['tr'], 'o'],
  quads: ['Beine vorn', ['qu'], 'u'], beinbeuger: ['Beine hinten', ['bb'], 'u'], po: ['Po', ['ge'], 'u'], bauch: ['Bauch', ['ba'], 'g'],
};
// Kleine Muskeln, die sonst keine eigene Übung hätten: Name, Muskel, Tag (o oben, u unten), wie oft pro Woche, Übungen im Studio, zu Hause und ohne Geräte. Oben steht, was zuerst dazukommt.
export const KLEIN = {
  wa: ['Waden', 'u', 2, ['ma-wadesteh', 'ma-wadesitz', 'ma-wadepresse'], ['kg-wade'], ['kg-wade']],
  sh: ['Schulter hinten', 'o', 1, ['ma-reverse', 'ka-face'], ['kh-hinten'], []], ss: ['Schulter seitlich', 'o', 1, ['ma-seit', 'ka-seit'], ['kh-seit'], []],
  ad: ['Beine innen', 'u', 1, ['ma-add'], [], []], ab: ['Beine außen', 'u', 1, ['ma-abd', 'ka-abd'], [], []], ur: ['Unterer Rücken', 'u', 1, ['ma-strecker', 'kg-hyper'], ['kg-superman'], ['kg-superman']],
};
export const saetzeKlein = (tage, map) => Object.fromEntries(Object.keys(KLEIN).map(m => [m, tage.reduce((a, t) => a + t.ueb.reduce((b, p) => b + (map.get(p.id).prim.includes(m) ? p.s : 0), 0), 0)]));
const AUSWAHL = {
  studio: {
    ruecken: ['ma-lat', 'ka-rudern', 'ma-lateng', 'ma-rudern', 'ka-latarm'], brust: ['ma-brust', 'ma-butterfly', 'kh-schraeg', 'ka-cross'], schulter: ['ma-seit', 'ma-schulter', 'ma-reverse', 'ka-seit'],
    bizeps: ['ka-curl', 'ma-bizeps', 'ka-hammer'], trizeps: ['ka-seil', 'ka-ueberkopf', 'ma-trizeps'], bauch: ['ma-bauch', 'ka-crunch', 'ma-dreh', 'kg-plank'],
    quads: ['ma-presse', 'ma-beinstrecker', 'kh-goblet', 'mp-knie'], beinbeuger: ['ma-beugersitz', 'kh-rdl', 'ma-beugerliegend'], po: ['ma-glute', 'ma-kick', 'kh-bulg', 'ka-kick'],
  },
  zuhause: {
    ruecken: ['kh-rudern1', 'kh-ruderbank'], brust: ['kh-bank', 'kh-schraeg', 'kh-flys', 'kg-liege'], schulter: ['kh-seit', 'kh-schulter', 'kh-hinten'],
    bizeps: ['kh-curl', 'kh-hammer', 'kh-konz'], trizeps: ['kh-trizeps'], bauch: ['kg-crunch', 'kg-plank', 'kg-seitplank'],
    quads: ['kh-goblet', 'kh-ausfall', 'kh-step'], beinbeuger: ['kh-rdl'], po: ['kh-bulg', 'kh-step', 'kh-ausfall'],
  },
  // Nur der eigene Körper, dazu Stuhl, Tisch, Türrahmen und Handtuch
  ohne: {
    ruecken: ['kg-tuer', 'kg-tisch'], brust: ['kg-liegeknie', 'kg-liege'], schulter: ['kg-pike'],
    bizeps: ['kg-curl'], trizeps: ['kg-dipstuhl', 'kg-liegeeng'], bauch: ['kg-crunch', 'kg-plank', 'kg-beinheblieg', 'kg-seitplank'],
    quads: ['kg-knie', 'kg-ausfall'], beinbeuger: ['kg-bruecke1', 'kg-beuger'], po: ['kg-bruecke', 'kg-ausfall', 'kg-bruecke1'],
  },
};
// Wer schon länger trainiert, fängt ohne Geräte gleich mit den schwereren Übungen an
const GEUEBT_OHNE = { ruecken: ['kg-tisch', 'kg-tuer'], brust: ['kg-liege', 'kg-liegefuss'], schulter: ['kg-pike', 'kg-liegefuss'], trizeps: ['kg-liegeeng', 'kg-dipstuhl'], quads: ['kg-bulg', 'kg-ausfall', 'kg-knie'], beinbeuger: ['kg-beuger', 'kg-bruecke1'], po: ['kg-bruecke1', 'kg-bulg', 'kg-bruecke'] };
const auswahl = (ort, stufe) => ort === 'ohne' && stufe === 'geuebt' ? { ...AUSWAHL.ohne, ...GEUEBT_OHNE } : AUSWAHL[ort];
// Mehrgelenkige Übungen kommen nach dem Schwerpunkt zuerst dran
const GROSS = new Set(['ma-presse', 'mp-knie', 'kh-goblet', 'kh-bulg', 'kh-ausfall', 'kh-step', 'kh-rdl', 'ma-glute', 'hs-glute', 'ma-lat', 'ma-lateng', 'ka-rudern', 'ma-rudern', 'kh-rudern1', 'kh-ruderbank', 'ma-brust', 'kh-bank', 'kh-schraeg', 'kg-liege', 'ma-schulter', 'kh-schulter',
  'kg-liegeknie', 'kg-liegefuss', 'kg-liegeeng', 'kg-pike', 'kg-knie', 'kg-ausfall', 'kg-bulg', 'kg-tuer', 'kg-tisch', 'kg-bruecke', 'kg-bruecke1']);
// satz: höchstens so viele Sätze pro Training, ziel: Sätze pro Woche für den ersten, zweiten und dritten Schwerpunkt, basis: für den Rest
const STUFE = {
  neu: { satz: 16, uebungen: 7, ohne: 8, basis: 6, ziel: [13, 11, 10], deckel: 18 },
  geuebt: { satz: 22, uebungen: 8, ohne: 11, basis: 8, ziel: [17, 14, 12], deckel: 22 },
};
// Unter 16 und für Neulinge unter 18: weniger Sätze, dafür je Übung am Anfang nur zwei (NSCA 2009). je: so viele Sätze höchstens pro Übung, mind: so viele pro Woche mindestens für die Schwerpunkte
export const JUNG = {
  neu: { satz: 14, uebungen: 7, ohne: 6, basis: 4, ziel: [8, 7, 6], deckel: 12, je: 2, mind: 6 },
  geuebt: { satz: 18, uebungen: 7, ohne: 8, basis: 6, ziel: [11, 9, 8], deckel: 14, je: SAETZE, mind: 8 },
};
const aufgeteilt = (n, je) => { const t = je === 2 ? Math.max(1, n >> 1) : Math.ceil(n / je); if (je === 2) n = t * 2; return Array.from({ length: t }, (_, i) => Math.floor((n + t - 1 - i) / t)); };
const teileSaetze = n => n <= 4 ? [Math.max(2, n)] : n <= 8 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [Math.ceil(n / 3), Math.ceil((n - 1) / 3), Math.floor(n / 3)];
export const anteil = (u, teil) => u.prim.some(m => TEILE[teil][1].includes(m)) ? 1 : u.sek.some(m => TEILE[teil][1].includes(m)) ? 0.5 : 0;

export function saetzeJeTeil(tage, map) {
  const v = Object.fromEntries(Object.keys(TEILE).map(k => [k, 0]));
  for (const t of tage) for (const p of t.ueb) for (const k in v) v[k] += p.s * anteil(map.get(p.id), k);
  return v;
}
export const minuten = (t, map, tempo) => D.minuten(t.ueb, map && (id => map.get(id)), tempo);

// Bei einem Trainingstag passt nur ein Schwerpunkt hinein, bei zwei Tagen zwei
export const nebeneinander = tage => tage.length > 1 && tage.some(t => tage.includes((t + 1) % 7));
export const hoechstens = n => Math.min(3, Math.max(1, n));
let ohneZeit = null;
// ziele: Schlüssel aus ZIELE in der Reihenfolge der Wichtigkeit, tage: Wochentage 0 bis 6
// zeit: höchstens so viele Minuten je Training (0: egal), ss: Supersätze sind erlaubt, wenn es sonst nicht passt, tempo: das gelernte Tempo aus dauer.js
export function erstelle({ ziele = [], tage, stufe = 'neu', ort = 'studio', aus = [], alter, zeit = 0, ss = false, tempo = 1 }, map) {
  const jung = leicht(alter, stufe), n = tage.length, R = (jung ? JUNG : STUFE)[stufe], wt = [...tage].sort((a, b) => a - b), Z = [...new Set(ziele)].slice(0, hoechstens(n)), fokus = Z.flatMap(z => ZIELE[z][1]), K = Object.keys(TEILE), AW = auswahl(ort, stufe);
  const liste = Object.fromEntries(K.map(k => { const a = AW[k].filter(id => map.has(id)), b = a.filter(id => !aus.includes(id)); return [k, b.length ? b : [...map.values()].filter(u => !aus.includes(u.id) && anteil(u, k) === 1 && !['zeit', 'cardio'].includes(u.art) && (ort === 'studio' || (ort === 'ohne' ? u.ohne : u.gruppe === 'kh'))).map(u => u.id).slice(0, 3)]; })); // Ausgeblendetes nie, dann lieber ein anderes Gerät oder keins
  // Bis drei Tage ganzer Körper, ab vier Tagen geteilt. So ist jeder Muskel möglichst zweimal pro Woche dran.
  const zuerst = fokus.map(k => TEILE[k][2]).find(r => r !== 'g') || 'o', andere = zuerst === 'o' ? 'u' : 'o';
  const muster = n <= 3 || !['o', 'u'].every(r => K.some(k => TEILE[k][2] === r && liste[k].length)) ? Array(n).fill('g') : Array.from({ length: n }, (_, i) => n === 5 && i === 4 ? 'g' : i % 2 ? andere : zuerst);
  const darf = (i, k) => muster[i] === 'g' || TEILE[k][2] === 'g' || TEILE[k][2] === muster[i], maxSatz = R.satz + (n === 1 ? 4 : 0), maxUeb = R.uebungen + (n === 1 ? 2 : 0);
  // Ab hier mit Nummern statt Namen, das rechnet schnell genug fürs Handy
  const reihe = [...fokus, ...K.filter(k => !fokus.includes(k))].map(k => K.indexOf(k)), alle = [...new Set(K.flatMap(k => liste[k]))], wahl = K.map(k => liste[k].map(id => alle.indexOf(id))), A = alle.map(id => K.map(k => anteil(map.get(id), k))), nK = K.length;
  // x[Tag][Muskel] = Sätze, daraus die Übungen. Über die Woche wechseln sie sich ab.
  const TEIL = Array.from({ length: 10 }, (_, s) => s ? jung ? aufgeteilt(s, R.je) : teileSaetze(s) : []);
  const da = new Uint8Array(alle.length), jeTag = (t, oft, tu) => { da.fill(0); for (const q of reihe) for (const s of TEIL[t[q]]) { let w = -1; for (const c of wahl[q]) if (!da[c] && (w < 0 || oft[c] < oft[w])) w = c; if (w >= 0) { da[w] = 1; oft[w]++; tu(w, q, s); } } };
  const istHaupt = K.map(k => !!Z.length && ZIELE[Z[0]][1].includes(k)), darfHaupt = muster.map((_, i) => K.some((k, q) => istHaupt[q] && darf(i, k)));
  const Q = K.map(k => { const z = Z.findIndex(y => ZIELE[y][1].includes(k)); return z >= 0 ? { z: n === 1 ? 6 : R.ziel[z], g: 12 - z * 2, mind: Math.min(R.mind || 99, n === 1 ? 4 : n === 2 && z ? 8 : 10) } : { z: n === 1 ? 4 : Z.length ? R.basis : R.ohne, g: 1.5, mind: n === 1 ? 2 : 4, gut: !Z.length && !jung && n > 2 ? stufe === 'geuebt' ? 8 : 6 : 0 }; });
  // gut: Ohne Schwerpunkt und ohne Zeitlimit soll kein Muskel weit hinter den anderen liegen
  const unten = q => zeit ? Q[q].mind : Math.max(Q[q].mind, Q[q].gut || 0);
  // Ein Eintrag im Plan. Auch das Zeitlimit rechnet genau mit diesen Werten.
  const eintrag = (id, s, k) => { const u = map.get(id), x = { id, s, von: u.von, bis: u.bis, p: u.pause, ...(fokus.includes(k) ? { f: 1 } : {}) }; return jung ? uebung(x, u, stufe === 'geuebt') : x; };
  // Zeitlimit: Um so viel ist ein Tag zu lang. Gleiche Rechnung und Reihenfolge wie in dauer.js, nur mit Nummern und mit einer Minute Luft (ziel). LW, LQ und LM sind Übung, Muskel und Sätze des Tages, den kosten() gerade ansieht.
  const U = id => map.get(id), hoechst = zeit ? D.grenze(zeit, tempo) : 0, ziel = hoechst - 60, LW = [], LQ = [], LM = []; let zuViel = null;
  const zeitRechner = kurz => {
    const { start, wechsel, warm, weg } = D.SEK, E = alle.map(id => eintrag(id, 1)), P = E.map(p => kurz ? Math.min(p.p, D.boden(U(p.id), stufe === 'geuebt')) : p.p), satz = E.map((p, w) => D.satzSek(U(p.id), D.mitte(p)) + P[w]);
    const bits = {}, bit = l => l.reduce((a, m) => a | (bits[m] ??= 1 << Object.keys(bits).length), 0), prim = alle.map(id => bit(U(id).prim)), mit = alle.map(id => bit([...U(id).prim, ...U(id).sek])), kalt = alle.map(id => D.mitLast(U(id)));
    const reihe = K.map(k => alle.map(id => fokus.includes(k) ? 0 : k === 'bauch' ? 3 : GROSS.has(id) ? 1 : 2)), paar = ss && alle.map(a => alle.map(b => D.paarWert(U(a), U(b))));
    return n => {
      let t = start, da = 0, letzte = 0, j = 0, c = 0;
      for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const w = LW[i]; if (reihe[LQ[i]][w] !== r) continue; t += LM[i] * satz[w] + (j++ ? wechsel : 0); if (kalt[w] && (!prim[w] || prim[w] & ~da)) t += warm; da |= mit[w]; letzte = P[w]; }
      t -= letzte; let frei = (1 << n) - 1;
      while (paar && t > ziel) {
        let wert = 0, x = 0, y = 0, sp = 0;
        for (let i = 0; i < n; i++) if (frei >> i & 1) for (let k = i + 1; k < n; k++) if (frei >> k & 1) { const a = LW[i], b = LW[k], g = paar[a][b]; if (!g) continue; const q = D.spart(LM[i], P[a], LM[k], P[b]); if (q < 60) continue; const v = D.rang(g, !reihe[LQ[i]][a] || !reihe[LQ[k]][b], LM[i] === LM[k], q); if (v > wert) { wert = v; x = i; y = k; sp = q; } }
        if (!wert) break; t -= sp; frei &= ~(1 << x | 1 << y); c += 0.3; // Jeder Supersatz strengt mehr an, also nur so viele wie nötig
      }
      return c + 3 * Math.max(0, t - ziel);
    };
  };
  const W = new Float64Array(nK), T = new Float64Array(nK), oft = new Uint8Array(alle.length);
  // Vor jedem Tag steht hier der Stand bis dahin. Eine Probe ab Tag ab rechnet die Tage davor nicht noch einmal, und weil nur etwas dazukommt, hört sie auf, sobald sie nicht mehr unter grenz bleibt.
  const CV = [], WV = muster.map(() => new Float64Array(nK)), OV = muster.map(() => new Uint8Array(alle.length));
  const kosten = (x, grenz = Infinity, ab = -1) => {
    const ganz = ab < 0; let c = 0; if (ganz) { ab = 0; W.fill(0); oft.fill(0); } else { c = CV[ab]; W.set(WV[ab]); oft.set(OV[ab]); }
    for (let i = ab; i < n; i++) {
      if (ganz) { CV[i] = c; WV[i].set(W); OV[i].set(oft); }
      T.fill(0); let s = 0, ueb = 0, h = false; jeTag(x[i], oft, (w, q, m) => { LW[ueb] = w; LQ[ueb] = q; LM[ueb] = m; s += m; ueb++; h ||= istHaupt[q]; for (let k = 0; k < nK; k++) T[k] += m * A[w][k]; });
      for (let k = 0; k < nK; k++) { W[k] += T[k]; if (T[k] > 11) c += 60 * (T[k] - 11); }
      if (jung) c += 2 * Math.max(0, R.satz - 4 - s); // keine fast leeren Tage
      if (darfHaupt[i] && !h) c += 120; // Der wichtigste Schwerpunkt gehört in jedes passende Training
      c += 50 * Math.max(0, s - maxSatz) + 50 * Math.max(0, ueb - maxUeb) + 40 * Math.max(0, (n > 4 ? 3 : 4) - ueb) + s * 0.25 + ueb * 0.1;
      if (c >= grenz) return Infinity; if (zuViel) c += zuViel(ueb); // so teuer, dass die Zeit gilt, solange es irgendwie geht
      if (c >= grenz) return Infinity;
    }
    for (let k = 0; k < nK; k++) { const { z, g } = Q[k], mind = zuViel ? Q[k].mind : Math.max(Q[k].mind, Q[k].gut || 0), w = W[k]; c += g * Math.max(0, z - w) + (w < mind ? 60 + 80 * (mind - w) : 0) + 1.2 * Math.max(0, w - z - 1) + 60 * Math.max(0, w - R.deckel); }
    return c;
  };
  // Von mehreren groben Startplänen aus Schritt für Schritt verbessern, bis keine Änderung mehr hilft. Der beste gewinnt.
  const F = muster.flatMap((_, i) => K.flatMap((k, q) => darf(i, k) ? [[i, q]] : [])), runter = v => v === 2 ? 0 : v - 1, hoch = v => v ? v + 1 : 2;
  const start = (teil, rest) => muster.map((_, i) => K.map((k, q) => !darf(i, k) ? 0 : fokus.includes(k) ? Math.min(8, Math.max(2, Math.round(Q[q].z * teil / muster.filter((_, j) => darf(j, k)).length))) : rest(i, q)));
  const suche = (x = null, c = Infinity) => {
    for (const y of [start(1, (i, q) => i % 2 === q % 2 || n < 3 ? 2 : 0), start(0.6, () => 2), start(0.8, (i, q) => (i + q) % 3 ? 0 : 3)]) {
      let yc = kosten(y);
      for (let r = 0; r < 120; r++) {
        let b = null, bc = yc - 1e-6; const pruef = (ab, l) => { const k = kosten(y, bc, ab); if (k < bc) { bc = k; b = l; } };
        for (const [i, q] of F) { const a = y[i][q]; for (const v of [0, 2, 3, 4, 5, 6, 7, 8, 9]) if (v !== a) { y[i][q] = v; pruef(i, [[i, q, v]]); } y[i][q] = a; }
        if (!b) for (const [i, q] of F) if (y[i][q]) { const a = y[i][q]; y[i][q] = runter(a); for (const [j, m] of F) if ((i !== j || q !== m) && y[j][m] < 9) { const d = y[j][m]; y[j][m] = hoch(d); pruef(Math.min(i, j), [[i, q, runter(a)], [j, m, hoch(d)]]); y[j][m] = d; } y[i][q] = a; }
        if (!b) break; for (const [i, q, v] of b) y[i][q] = v; yc = bc; kosten(y);
      }
      if (yc < c) { c = yc; x = y; }
    }
    return x;
  };
  const baue = (x, oft = new Uint8Array(alle.length)) => x.map(t => { const l = []; jeTag(t, oft, (w, q, s) => l.push({ id: alle[w], k: K[q], s })); return l; });
  const rang = p => fokus.includes(p.k) ? fokus.indexOf(p.k) : p.k === 'bauch' ? 40 : GROSS.has(p.id) ? 20 : 30, NAME = { g: 'Ganzkörper', o: 'Oberkörper', u: 'Unterkörper' };
  const plan = (x, z = {}) => baue(x).map((l, i) => {
    const r = muster[i]; z[r] = (z[r] || 0) + 1;
    return { name: `${NAME[r]}${muster.filter(m => m === r).length > 1 ? ` ${'ABCDEF'[z[r] - 1]}` : ''}`, region: r, wtag: wt[i], ueb: l.map((p, j) => ({ ...p, j })).sort((a, b) => rang(a) - rang(b) || a.j - b.j).map(({ id, s, k }) => eintrag(id, s, k)) };
  });
  // Was an Zeit übrig ist, bekommt der Rest: zuerst jeder kleine Muskel eine Übung, dann alles, was in der Woche am wenigsten hat. Bis etwa zehn Minuten unter die gewählte Zeit, ohne Zeitlimit bis etwa 45 Minuten.
  // Der Schwerpunkt behält die meisten Sätze, und niemand bekommt Sätze nur, damit die Zeit voll wird: Die Grenzen pro Tag und Woche gelten weiter.
  const auffuellen = T0 => {
    const T = T0.map(t => ({ ...t, ueb: [...t.ueb] })), ortNr = { studio: 3, zuhause: 4, ohne: 5 }[ort], grenz = zeit ? hoechst - 60 : D.grenze(90, tempo), soll = (zeit ? Math.max(20, zeit - 10) : 45) * 60 / tempo, sek = l => D.sekunden(l, U), je = jung ? R.je : 3;
    const oftW = id => T.reduce((a, t) => a + t.ueb.filter(p => p.id === id).length, 0), summe = l => l.reduce((a, p) => a + p.s, 0), teilTag = (l, k) => l.reduce((a, p) => a + p.s * anteil(U(p.id), k), 0), v = saetzeJeTeil(T, map), schwer = fokus.length ? Math.min(...fokus.map(k => v[k])) : 0;
    const kappe = fokus.length ? Math.max(R.basis, Math.min(schwer - 1, R.basis + 4)) : R.ohne + 2, platz = p => p.f ? 0 : U(p.id).prim[0] === 'ba' ? 40 : GROSS.has(p.id) ? 20 : 30;
    const passtRein = (l, dazu) => summe(l) <= maxSatz && l.length <= maxUeb && sek(l) <= grenz && K.every(k => teilTag(l, k) <= Math.max(11, teilTag(dazu, k)));
    const mit = (l, id, n) => { const p = eintrag(id, n), i = l.findLastIndex(x => platz(x) <= platz(p)) + 1, j = i && partner(l, i - 1) === i ? i + 1 : i; return [...l.slice(0, j), p, ...l.slice(j)]; };
    // Höchstens kappe Sätze pro Woche für alles ohne Schwerpunkt, auch wenn eine neue Übung nebenbei mitarbeitet
    const wocheOk = (i, l) => { const w = saetzeJeTeil(T.map((t, j) => j === i ? { ueb: l } : t), map), a = saetzeJeTeil(T, map); return K.every(k => w[k] <= Math.max(a[k], fokus.includes(k) ? R.deckel : kappe)); };
    const istKlein = p => !K.some(k => k !== 'schulter' && k !== 'po' && anteil(U(p.id), k) === 1) && Object.keys(KLEIN).some(m => U(p.id).prim.includes(m));
    const kleinDazu = m => {
      const [, reg, , ...L] = KLEIN[m], ids = L[ortNr - 3].filter(id => map.has(id) && !aus.includes(id)).sort((a, b) => oftW(a) - oftW(b)); if (!ids.length) return;
      const tage = T.map((t, i) => [i, sek(t.ueb)]).filter(([i]) => (muster[i] === 'g' || muster[i] === reg) && !T[i].ueb.some(p => U(p.id).prim.includes(m)) && T[i].ueb.filter(istKlein).length < (muster[i] === 'g' ? 2 : 3)).sort((a, b) => a[1] - b[1]);
      for (const n of je === 2 ? [2] : [3, 2]) for (const [i] of tage) { const l = mit(T[i].ueb, ids[0], n); if (passtRein(l, T[i].ueb)) { T[i].ueb = l; return; } }
      if (!['sh', 'ss', 'wa', 'ad'].includes(m)) return;
      // Der Tag ist voll: Platz schaffen, wo in der Woche genug ist. Kein großer Muskel fällt dabei unter seine Mindestmenge, der Schwerpunkt gibt höchstens zwei Sätze ab.
      const vor = saetzeJeTeil(T, map), mind = K.map((k, q) => Math.min(vor[k], fokus.includes(k) ? Math.max(Q[q].mind, Math.min(v[k], Q[q].z) - 2) : unten(q))); let best = null, wert = Infinity;
      for (const [i] of tage) {
        let stand = [[T[i].ueb, 0]]; for (let tief = 0; tief < 3; tief++) {
          const neu = []; for (const [l, c] of stand) l.forEach((p, j) => { if (p.ss || istKlein(p)) return; if (p.s > 2 && je !== 2) neu.push([l.map((x, q) => q === j ? { ...x, s: x.s - 1 } : x), c + (p.f ? 3 : 1)]); 
            // Zwei Übungen für denselben Muskel am selben Tag: Eine mit bis zu vier Sätzen reicht. Große Übungen bleiben immer.
            const k = K.find(k => anteil(U(p.id), k) === 1), q = p.f || GROSS.has(p.id) || je === 2 ? -1 : l.findIndex((x, q) => q < j && !x.ss && !x.f && K.find(k => anteil(U(x.id), k) === 1) === k); if (k && q >= 0) { const s = Math.max(l[q].s, Math.min(jung ? R.je : 4, l[q].s + p.s)); neu.push([l.filter(x => x !== p).map((x, i) => i === q ? { ...x, s } : x), c + 0.4]); } });
          stand = neu.filter(([l]) => { const w = saetzeJeTeil(T.map((t, j) => j === i ? { ueb: l } : t), map); return K.every((k, q) => w[k] >= mind[q]); });
          for (const [l, c] of stand) if (c < wert) { const x = mit(l, ids[0], 2); if (passtRein(x, T[i].ueb)) { best = [i, x]; wert = c; } }
        }
      }
      if (best) T[best[0]].ueb = best[1];
    };
    // Jeder Tag bekommt eine große Übung, zum Beispiel Kniebeugen statt nur Beinstrecker
    T.forEach((t, i) => {
      if (t.ueb.some(p => GROSS.has(p.id))) return; let best = null, wert = Infinity;
      t.ueb.forEach((p, j) => { if (p.ss) return; const k = K.find(k => k !== 'bauch' && anteil(U(p.id), k) === 1); if (!k) return; for (const id of liste[k]) if (GROSS.has(id)) for (const n of p.s > 2 && je !== 2 ? [p.s, p.s - 1] : [p.s]) { const x = { ...eintrag(id, n, k) }, l = [x, ...t.ueb.filter((_, q) => q !== j)], c = oftW(id) * 2 + (p.s - n) + (p.f ? 1.5 : 0); if (c < wert && passtRein(l, t.ueb) && (!p.f || n === p.s)) { wert = c; best = p.f || !t.ueb.some(y => y.f) ? l : t.ueb.filter(y => y !== p).flatMap((y, q, a) => q === a.filter(z => z.f).length ? [x, y] : q === a.length - 1 && a.every(z => z.f) ? [y, x] : [y]); } } });
      if (best) T[i].ueb = best;
    });
    for (let runde = 1; runde <= 2; runde++) for (const m of Object.keys(KLEIN)) if (KLEIN[m][2] >= runde && T.filter(t => t.ueb.some(p => U(p.id).prim.includes(m))).length < Math.min(runde, n)) kleinDazu(m);
    for (let r = 0; r < 60; r++) {
      const w = saetzeJeTeil(T, map); let best = null, wert = Infinity;
      T.forEach((t, i) => {
        const jetzt = sek(t.ueb); if (jetzt >= soll) return;
        for (const k of K) if (darf(i, k) && !fokus.includes(k) && w[k] < kappe) {
          const neu = liste[k].filter(id => !t.ueb.some(p => p.id === id)).sort((a, b) => oftW(a) - oftW(b))[0], l = [];
          t.ueb.forEach((p, j) => { if (!p.ss && p.s < je && anteil(U(p.id), k) === 1) l.push([t.ueb.map((x, q) => q === j ? { ...x, s: x.s + 1 } : x), 0]); });
          if (neu && t.ueb.filter(p => anteil(U(p.id), k) === 1).length < 2) for (const s of je === 2 ? [2] : [3, 2]) l.push([mit(t.ueb, neu, s), 0.5 + oftW(neu)]);
          for (const [x, extra] of l) { const c = w[k] + extra + jetzt / soll; if (c < wert && passtRein(x, t.ueb) && wocheOk(i, x)) { wert = c; best = [i, x]; } }
        }
      });
      if (!best) break; T[best[0]].ueb = best[1];
    }
    // Eine große Übung bekommt nie weniger Sätze als eine kleine am selben Tag
    if (je === 3) T.forEach((t, i) => { for (let r = 0; r < 4; r++) { const g = t.ueb.findIndex(p => !p.ss && p.s === 2 && GROSS.has(p.id)), k = t.ueb.findLastIndex(p => !p.ss && p.s === 3 && istKlein(p)); if (g < 0 || k < 0) break; const l = t.ueb.map((p, q) => q === g ? { ...p, s: 3 } : q === k ? { ...p, s: 2 } : p); if (!passtRein(l, t.ueb)) break; t.ueb = l; } });
    return T;
  };
  // Der Plan ohne Zeitlimit ist für jede Zeit derselbe. hilft() probiert mehrere Zeiten, darum bleibt der letzte gemerkt.
  const wofuer = JSON.stringify([Z, wt, stufe, ort, aus, jung]); if (ohneZeit?.map !== map || ohneZeit.wofuer !== wofuer) ohneZeit = { map, wofuer, x: suche() };
  const frei = plan(ohneZeit.x); if (!zeit) return auffuellen(frei);
  // Passt es nicht, dann in dieser Reihenfolge: Supersätze (wenn gewollt), weniger Sätze für alles ohne Schwerpunkt, kürzere Pausen. Reicht auch das nicht, fehlen Sätze, und info sagt, wo.
  const geuebt = stufe === 'geuebt', viel = saetzeJeTeil(frei, map), passt = T => T.every(t => minuten(t, map, tempo) <= zeit), einpassen = (T, kurz) => T.map(t => { const l = ss ? D.paaren(t.ueb, U, hoechst) : t.ueb; return { ...t, ueb: kurz ? D.pausenKuerzen(l, U, hoechst, geuebt) : l }; });
  const mangel = T => { const v = saetzeJeTeil(T, map); return K.reduce((a, k, q) => a + Math.max(0, Math.min(viel[k], Q[q].mind) - v[k]) + (fokus.includes(k) ? Math.max(0, Math.min(viel[k], Q[q].z) - 1 - v[k]) : 0), 0) + (passt(T) ? 0 : 100); };
  let P = einpassen(frei), pausen = false;
  if (!passt(P)) {
    zuViel = zeitRechner(false); P = einpassen(plan(suche()));
    if (mangel(P)) { zuViel = zeitRechner(true); const kurz = einpassen(plan(suche()), true); if (mangel(kurz) < mangel(P)) { P = kurz; pausen = true; } }
  }
  P = auffuellen(P);
  const v = saetzeJeTeil(P, map), zahl = T => T.reduce((a, t) => a + t.ueb.reduce((b, p) => b + p.s, 0), 0);
  // fehlt: Muskeln unter der Mindestmenge, die ohne Zeitlimit genug hätten, mit dieser Menge
  P.info = { passt: passt(P), voll: zahl(frei), saetze: zahl(P), lang: Math.max(...frei.map(t => minuten(t, map, tempo))), ss: P.reduce((a, t) => a + D.anzahlPaare(t.ueb), 0), pausen, fehlt: Object.fromEntries(K.flatMap((k, q) => v[k] < Q[q].mind && viel[k] >= Q[q].mind ? [[k, Q[q].mind]] : [])) };
  return P;
}

// Fehlt etwas wegen der Zeit (T.info.fehlt): Was würde reichen? Jede Antwort ist mit einem ganzen Plan nachgerechnet, nichts davon ist geraten.
export function hilft(T, w, map, darfSs = true) {
  const reicht = x => { const P = erstelle({ ...w, ...x }, map), v = saetzeJeTeil(P, map); return P.info.passt && Object.entries(T.info.fehlt).every(([k, m]) => v[k] >= m); }, n = w.tage.length;
  // Der freie Tag, der am weitesten von den anderen weg ist
  const weit = i => Math.min(...w.tage.map(t => Math.min((t - i + 7) % 7, (i - t + 7) % 7))), tag = [0, 1, 2, 3, 4, 5, 6].filter(i => !w.tage.includes(i)).sort((a, b) => weit(b) - weit(a) || a - b)[0];
  return { ss: darfSs && !w.ss && reicht({ ss: true }), zeit: D.ZEITEN.find(z => z > w.zeit && reicht({ zeit: z })), tag: n < (jugend(w.alter) === 2 ? TAGE : 6) && reicht({ tage: [...w.tage, tag] }) ? tag : null };
}

/* ---------- Ein vorhandenes Training kürzen ---------- */
const GRUPPEN = [...Object.entries(TEILE).map(([k, [, m]]) => [k, m]), ...['ur', 'ad', 'ab', 'wa', 'ua'].map(m => [m, [m]])];
// Nur ein Vorschlag für den Tag i, der Plan bleibt, wie er ist. Erst Supersätze (wenn gewollt), dann weniger Sätze, und zwar dort, wo es in der Woche am wenigsten fehlt, dann kürzere Pausen.
// Zwei Sätze je Übung und vier pro Muskel und Woche bleiben immer, beim Schwerpunkt zehn (für Jugendliche weniger, siehe JUNG). Ganze Übungen streicht die App nie.
export function kuerze(tage, i, { zeit, tempo = 1, ss = false, ziele = [], stufe = 'neu', alter }, U) {
  const sek = D.grenze(zeit, tempo), fokus = new Set(ziele.flatMap(z => ZIELE[z]?.[1] || [])), alt = tage[i].ueb, mind = Math.min(10, leicht(alter, stufe) ? JUNG[stufe].mind : 10);
  let l = alt.map((x, n) => ({ ...x, n })); if (ss) l = D.paaren(l, U, sek);
  const teil = (u, m) => u.prim.some(x => m.includes(x)) ? 1 : u.sek.some(x => m.includes(x)) ? 0.5 : 0, woche = m => tage.reduce((a, t, j) => a + (j === i ? l : t.ueb).reduce((b, p) => b + p.s * teil(U(p.id), m), 0), 0);
  for (let jetzt = D.sekunden(l, U); jetzt > sek; jetzt = D.sekunden(l, U)) {
    const W = GRUPPEN.map(([k, m]) => [m, woche(m), fokus.has(k)]); let best = null, wert = Infinity;
    l.forEach((x, j) => {
      const q = partner(l, j), beide = q < 0 ? [j] : [j, q]; if (q >= 0 && q < j || beide.some(k => l[k].s < 3 || U(l[k].id).art === 'cardio')) return; // Im Supersatz fällt eine ganze Runde weg
      const kurz = l.map((y, k) => beide.includes(k) ? { ...y, s: y.s - 1 } : y); let v = 0;
      for (const [m, w, f] of W) { const a = beide.reduce((s, k) => s + teil(U(l[k].id), m), 0); if (beide.some(k => teil(U(l[k].id), m) === 1) && w - a < (f ? mind : 4)) return; v += a * (f ? 4 : 1) / Math.max(1, w); }
      v /= jetzt - D.sekunden(kurz, U); if (v < wert - 1e-9) { wert = v; best = kurz; }
    });
    if (!best) break; l = best;
  }
  l = D.pausenKuerzen(l, U, sek, stufe === 'geuebt');
  return {
    ueb: l.map(({ n, ...x }) => x), vor: D.minuten(alt, U, tempo), nach: D.minuten(l, U, tempo), paare: l.flatMap((x, j) => { const q = partner(l, j); return q > j && x.ss !== alt[x.n].ss ? [[x.id, l[q].id]] : []; }),
    saetze: l.filter(x => x.s !== alt[x.n].s).map(x => [x.id, alt[x.n].s, x.s]), pausen: l.filter(x => x.p !== alt[x.n].p).map(x => [x.id, alt[x.n].p, x.p]),
  };
}

/* ---------- Kurz und ohne Geräte ---------- */
// Der ganze Körper in etwa einer halben Stunde, für Urlaub und unterwegs. Je Zeile eine Übung, von leicht nach schwer: die zuletzt gemachte, sonst die mit Stern.
// zuletzt(id) ist das Datum vom letzten Mal, rat(p) sagt 'variante' oder 'leichter', dann kommt gleich die nächste aus der Zeile.
const SCHNELL = ['*kg-knie kg-ausfall kg-bulg', 'kg-liegeknie *kg-liege kg-liegefuss', '*kg-tuer kg-tisch', '*kg-bruecke kg-bruecke1', 'kg-dipstuhl *kg-pike', '*kg-plank kg-seitplank'];
export function schnell(map, { aus = [], zuletzt = () => '', rat = () => '' } = {}) {
  return SCHNELL.map((z, i) => {
    const l = z.split(' '), alle = l.map(x => x.replace('*', '')), da = alle.filter(id => map.has(id) && !aus.includes(id)); if (!da.length) return null;
    const neu = da.map(id => [zuletzt(id) || '', id]).sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0)[0], stern = alle[l.findIndex(x => x[0] === '*')], id = neu[0] ? neu[1] : da.includes(stern) ? stern : da[0];
    const plan = id => { const u = map.get(id); return { id, s: i < 3 ? 3 : 2, von: u.von, bis: u.bis, p: 45 }; }, p = plan(id), r = neu[0] ? rat(p) : '', n = da[da.indexOf(id) + (r === 'variante' ? 1 : r === 'leichter' ? -1 : 0)];
    return n && n !== id ? plan(n) : p;
  }).filter(Boolean);
}
