// Trainingsplan nach Wunsch: aus Schwerpunkten, Wochentagen, Erfahrung und Ort.
// Grundlagen: Menge zählt für Wachstum (Pelland und andere 2026, Sports Medicine; ACSM 2026: ab etwa 10 Sätzen pro Muskel und Woche),
// weniger als 4 Sätze bringen kaum etwas Messbares. Pro Training und Muskel lohnen sich bis etwa 11 Sätze (Remmert und andere 2025).
// Was zuerst kommt, wird stärker (ACSM 2026). Für das Wachstum ist die Reihenfolge egal.
export const ZIELE = {
  ruecken: ['Rücken', ['ruecken']], brust: ['Brust', ['brust']], schulter: ['Schultern', ['schulter']], arme: ['Arme', ['bizeps', 'trizeps']],
  bauch: ['Bauch', ['bauch']], po: ['Po', ['po']], beine: ['Beine', ['quads', 'beinbeuger']],
};
export const TEILE = {
  ruecken: ['Rücken', ['la', 'or'], 'o'], brust: ['Brust', ['br'], 'o'], schulter: ['Schultern', ['sv', 'ss', 'sh'], 'o'], bizeps: ['Bizeps', ['bi'], 'o'], trizeps: ['Trizeps', ['tr'], 'o'],
  quads: ['Beine vorn', ['qu'], 'u'], beinbeuger: ['Beine hinten', ['bb'], 'u'], po: ['Po', ['ge'], 'u'], bauch: ['Bauch', ['ba'], 'g'],
};
const AUSWAHL = {
  studio: {
    ruecken: ['ma-lat', 'ka-rudern', 'ma-lateng', 'ma-rudern', 'ka-latarm'], brust: ['ma-brust', 'ma-butterfly', 'kh-schraeg', 'ka-cross'], schulter: ['ma-seit', 'ma-schulter', 'ma-reverse', 'ka-seit'],
    bizeps: ['ka-curl', 'ma-bizeps', 'ka-hammer'], trizeps: ['ka-seil', 'ka-ueberkopf', 'ma-trizeps'], bauch: ['ma-bauch', 'ka-crunch', 'ma-dreh', 'kg-plank'],
    quads: ['ma-presse', 'ma-beinstrecker', 'kh-goblet', 'mp-knie'], beinbeuger: ['ma-beugersitz', 'kh-rdl', 'ma-beugerliegend'], po: ['hs-glute', 'ma-kick', 'kh-bulg', 'ka-kick'],
  },
  zuhause: {
    ruecken: ['kh-rudern1', 'kh-ruderbank'], brust: ['kh-bank', 'kh-schraeg', 'kh-flys', 'kg-liege'], schulter: ['kh-seit', 'kh-schulter', 'kh-hinten'],
    bizeps: ['kh-curl', 'kh-hammer', 'kh-konz'], trizeps: ['kh-trizeps'], bauch: ['kg-crunch', 'kg-plank', 'kg-seitplank'],
    quads: ['kh-goblet', 'kh-ausfall', 'kh-step'], beinbeuger: ['kh-rdl'], po: ['kh-bulg', 'kh-step', 'kh-ausfall'],
  },
};
// Mehrgelenkige Übungen kommen nach dem Schwerpunkt zuerst dran
const GROSS = new Set(['ma-presse', 'mp-knie', 'kh-goblet', 'kh-bulg', 'kh-ausfall', 'kh-step', 'kh-rdl', 'hs-glute', 'ma-lat', 'ma-lateng', 'ka-rudern', 'ma-rudern', 'kh-rudern1', 'kh-ruderbank', 'ma-brust', 'kh-bank', 'kh-schraeg', 'kg-liege', 'ma-schulter', 'kh-schulter']);
// satz: höchstens so viele Sätze pro Training, ziel: Sätze pro Woche für den ersten, zweiten und dritten Schwerpunkt, basis: für den Rest
const STUFE = {
  neu: { satz: 16, uebungen: 7, ohne: 8, basis: 6, ziel: [13, 11, 10], deckel: 18 },
  geuebt: { satz: 22, uebungen: 8, ohne: 11, basis: 8, ziel: [17, 14, 12], deckel: 22 },
};
const teileSaetze = n => n <= 4 ? [Math.max(2, n)] : n <= 8 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [Math.ceil(n / 3), Math.ceil((n - 1) / 3), Math.floor(n / 3)];
export const anteil = (u, teil) => u.prim.some(m => TEILE[teil][1].includes(m)) ? 1 : u.sek.some(m => TEILE[teil][1].includes(m)) ? 0.5 : 0;

export function saetzeJeTeil(tage, map) {
  const v = Object.fromEntries(Object.keys(TEILE).map(k => [k, 0]));
  for (const t of tage) for (const p of t.ueb) for (const k in v) v[k] += p.s * anteil(map.get(p.id), k);
  return v;
}
export const minuten = t => Math.round((t.ueb.reduce((a, p) => a + p.s * (40 + p.p), 0) + t.ueb.length * 60 + 300) / 300) * 5;

// Bei einem Trainingstag passt nur ein Schwerpunkt hinein, bei zwei Tagen zwei
export const nebeneinander = tage => tage.length > 1 && tage.some(t => tage.includes((t + 1) % 7));
export const hoechstens = n => Math.min(3, Math.max(1, n));
// ziele: Schlüssel aus ZIELE in der Reihenfolge der Wichtigkeit, tage: Wochentage 0 bis 6
export function erstelle({ ziele = [], tage, stufe = 'neu', ort = 'studio', aus = [] }, map) {
  const n = tage.length, R = STUFE[stufe], wt = [...tage].sort((a, b) => a - b), Z = [...new Set(ziele)].slice(0, hoechstens(n)), fokus = Z.flatMap(z => ZIELE[z][1]), K = Object.keys(TEILE);
  const liste = Object.fromEntries(K.map(k => { const a = AUSWAHL[ort][k].filter(id => map.has(id)), b = a.filter(id => !aus.includes(id)); return [k, b.length ? b : [...map.values()].filter(u => !aus.includes(u.id) && anteil(u, k) === 1 && !['zeit', 'cardio'].includes(u.art) && (ort === 'studio' || u.gruppe === 'kh')).map(u => u.id).slice(0, 3)]; })); // Ausgeblendetes nie, dann lieber ein anderes Gerät oder keins
  // Bis drei Tage ganzer Körper, ab vier Tagen geteilt. So ist jeder Muskel möglichst zweimal pro Woche dran.
  const zuerst = fokus.map(k => TEILE[k][2]).find(r => r !== 'g') || 'o', andere = zuerst === 'o' ? 'u' : 'o';
  const muster = n <= 3 || !['o', 'u'].every(r => K.some(k => TEILE[k][2] === r && liste[k].length)) ? Array(n).fill('g') : Array.from({ length: n }, (_, i) => n === 5 && i === 4 ? 'g' : i % 2 ? andere : zuerst);
  const darf = (i, k) => muster[i] === 'g' || TEILE[k][2] === 'g' || TEILE[k][2] === muster[i], maxSatz = R.satz + (n === 1 ? 4 : 0), maxUeb = R.uebungen + (n === 1 ? 2 : 0);
  // Ab hier mit Nummern statt Namen, das rechnet schnell genug fürs Handy
  const reihe = [...fokus, ...K.filter(k => !fokus.includes(k))].map(k => K.indexOf(k)), alle = [...new Set(K.flatMap(k => liste[k]))], wahl = K.map(k => liste[k].map(id => alle.indexOf(id))), A = alle.map(id => K.map(k => anteil(map.get(id), k))), nK = K.length;
  // x[Tag][Muskel] = Sätze, daraus die Übungen. Über die Woche wechseln sie sich ab.
  const TEIL = Array.from({ length: 10 }, (_, s) => s ? teileSaetze(s) : []);
  const da = new Uint8Array(alle.length), jeTag = (t, oft, tu) => { da.fill(0); for (const q of reihe) for (const s of TEIL[t[q]]) { let w = -1; for (const c of wahl[q]) if (!da[c] && (w < 0 || oft[c] < oft[w])) w = c; if (w >= 0) { da[w] = 1; oft[w]++; tu(w, q, s); } } };
  const istHaupt = K.map(k => !!Z.length && ZIELE[Z[0]][1].includes(k)), darfHaupt = muster.map((_, i) => K.some((k, q) => istHaupt[q] && darf(i, k)));
  const Q = K.map(k => { const z = Z.findIndex(y => ZIELE[y][1].includes(k)); return z >= 0 ? { z: n === 1 ? 6 : R.ziel[z], g: 12 - z * 2, mind: n === 1 ? 4 : n === 2 && z ? 8 : 10 } : { z: n === 1 ? 4 : Z.length ? R.basis : R.ohne, g: 1.5, mind: n === 1 ? 2 : 4 }; });
  const kosten = x => {
    const W = new Float64Array(nK), T = new Float64Array(nK), oft = new Uint8Array(alle.length); let c = 0;
    for (let i = 0; i < n; i++) {
      T.fill(0); let s = 0, ueb = 0, h = false; jeTag(x[i], oft, (w, q, m) => { s += m; ueb++; h ||= istHaupt[q]; for (let k = 0; k < nK; k++) T[k] += m * A[w][k]; });
      for (let k = 0; k < nK; k++) { W[k] += T[k]; if (T[k] > 11) c += 60 * (T[k] - 11); }
      if (darfHaupt[i] && !h) c += 120; // Der wichtigste Schwerpunkt gehört in jedes passende Training
      c += 50 * Math.max(0, s - maxSatz) + 50 * Math.max(0, ueb - maxUeb) + 40 * Math.max(0, (n > 4 ? 3 : 4) - ueb) + s * 0.25 + ueb * 0.1;
    }
    for (let k = 0; k < nK; k++) { const { z, g, mind } = Q[k], w = W[k]; c += g * Math.max(0, z - w) + (w < mind ? 60 + 80 * (mind - w) : 0) + 1.2 * Math.max(0, w - z - 1) + 60 * Math.max(0, w - R.deckel); }
    return c;
  };
  // Von mehreren groben Startplänen aus Schritt für Schritt verbessern, bis keine Änderung mehr hilft. Der beste gewinnt.
  const F = muster.flatMap((_, i) => K.flatMap((k, q) => darf(i, k) ? [[i, q]] : [])), runter = v => v === 2 ? 0 : v - 1, hoch = v => v ? v + 1 : 2;
  const start = (teil, rest) => muster.map((_, i) => K.map((k, q) => !darf(i, k) ? 0 : fokus.includes(k) ? Math.min(8, Math.max(2, Math.round(Q[q].z * teil / muster.filter((_, j) => darf(j, k)).length))) : rest(i, q)));
  let x = null, c = Infinity;
  for (const y of [start(1, (i, q) => i % 2 === q % 2 || n < 3 ? 2 : 0), start(0.6, () => 2), start(0.8, (i, q) => (i + q) % 3 ? 0 : 3)]) {
    let yc = kosten(y);
    for (let r = 0; r < 120; r++) {
      let b = null, bc = yc - 1e-6; const pruef = l => { const k = kosten(y); if (k < bc) { bc = k; b = l; } };
      for (const [i, q] of F) { const a = y[i][q]; for (const v of [0, 2, 3, 4, 5, 6, 7, 8, 9]) if (v !== a) { y[i][q] = v; pruef([[i, q, v]]); } y[i][q] = a; }
      if (!b) for (const [i, q] of F) if (y[i][q]) { const a = y[i][q]; y[i][q] = runter(a); for (const [j, m] of F) if ((i !== j || q !== m) && y[j][m] < 9) { const d = y[j][m]; y[j][m] = hoch(d); pruef([[i, q, runter(a)], [j, m, hoch(d)]]); y[j][m] = d; } y[i][q] = a; }
      if (!b) break; for (const [i, q, v] of b) y[i][q] = v; yc = bc;
    }
    if (yc < c) { c = yc; x = y; }
  }
  const oft = new Uint8Array(alle.length), baue = x => x.map(t => { const l = []; jeTag(t, oft, (w, q, s) => l.push({ id: alle[w], k: K[q], s })); return l; });
  const rang = p => fokus.includes(p.k) ? fokus.indexOf(p.k) : p.k === 'bauch' ? 40 : GROSS.has(p.id) ? 20 : 30, z = {}, NAME = { g: 'Ganzkörper', o: 'Oberkörper', u: 'Unterkörper' };
  return baue(x).map((l, i) => {
    const r = muster[i]; z[r] = (z[r] || 0) + 1;
    return { name: `${NAME[r]}${muster.filter(m => m === r).length > 1 ? ` ${'ABCDEF'[z[r] - 1]}` : ''}`, region: r, wtag: wt[i], ueb: l.map((p, j) => ({ ...p, j })).sort((a, b) => rang(a) - rang(b) || a.j - b.j).map(({ id, s, k }) => { const u = map.get(id); return { id, s, von: u.von, bis: u.bis, p: u.pause, ...(fokus.includes(k) ? { f: 1 } : {}) }; }) };
  });
}
