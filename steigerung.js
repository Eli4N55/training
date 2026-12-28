// Trainingssteuerung: Wochenphasen, verfügbare Gewichte und der Vorschlag für den nächsten Satz.
// Grundidee: Wiederholungen + Reserve = Wiederholungen bis zum Muskelversagen. Daraus lässt sich
// mit der Epley-Formel umrechnen, was bei anderem Gewicht und anderer Reserve möglich ist.
import { montag, plus, abstand, fmt } from './logik.js';

export const PHASEN = {
  normal: { name: 'Normale Woche', kurz: 'Normal', rir: 2, info: 'Aufbauen: jede Woche eine Wiederholung oder etwas Gewicht mehr.' },
  over: { name: 'Overreaching', kurz: 'Overreaching', rir: 1, info: 'Näher ans Limit: nur noch eine Wiederholung in Reserve.' },
  peak: { name: 'Peak Week', kurz: 'Peak', rir: 0, info: 'Alles geben: keine Wiederholung in Reserve, aber sauber.' },
  deload: { name: 'Deload', kurz: 'Deload', rir: 4, info: 'Erholen: weniger Sätze, leichter, viel in Reserve.' },
};
export const ZYKLUS0 = { an: true, start: null, normal: 3, rir: { normal: 2, over: 1, peak: 0, deload: 4 } };
const folge = z => [...Array(Math.max(1, z.normal)).fill('normal'), 'over', 'peak', 'deload'];

export function phase(z, datum) {
  const mo = montag(datum), r = { ...ZYKLUS0.rir, ...(z?.rir || {}) };
  if (!z?.an || !z.start) return { art: 'normal', rir: r.normal, nr: 1, von: 1, mo, fest: true };
  const f = folge(z), n = Math.round(abstand(z.start, mo) / 7), i = ((n % f.length) + f.length) % f.length;
  return { art: f[i], rir: r[f[i]], nr: i + 1, von: f.length, mo };
}
export const phasenFolge = (z, ab, n) => Array.from({ length: n }, (_, i) => phase(z, plus(montag(ab), i * 7)));
// Zyklus so legen, dass die Woche von "datum" an Stelle i steht (0 = erste normale Woche)
export const zyklusAb = (z, datum, i) => ({ ...z, an: true, start: plus(montag(datum), -7 * i) });

/* ---------- Gewichte am Gerät ---------- */
// g: { schritt, min, max, liste, start }. Ohne Angaben gilt der Schritt der Übung.
export function gewichte(u, g = {}) {
  const hilfe = u.art === 'hilfe', ohne = u.art === 'zeit' || u.art === 'cardio';
  const s = g.schritt > 0 ? g.schritt : u.schritt || 0, liste = g.liste?.length ? [...new Set(g.liste)].sort((a, b) => a - b) : null;
  const min = liste ? liste[0] : g.min ?? (['zusatz', 'hilfe'].includes(u.art) ? 0 : u.art === 'stange' ? 20 : u.art === 'sz' ? 10 : s), max = liste ? liste[liste.length - 1] : g.max > 0 || g.max === 0 && u.art === 'zusatz' ? g.max : null;
  const r2 = x => Math.round(x * 100) / 100;
  const mehr = kg => liste ? liste.find(x => x > kg + 1e-6) ?? null : !s || (max != null && kg >= max - 1e-6) ? null : max != null ? Math.min(max, r2(kg + s)) : r2(kg + s);
  const wenig = kg => liste ? liste.findLast(x => x < kg - 1e-6) ?? null : !s || kg <= min + 1e-6 ? null : Math.max(min, r2(kg - s));
  return {
    schritt: s, min, max, liste, ohne,
    schwerer: hilfe ? wenig : mehr, leichter: hilfe ? mehr : wenig, mehr, wenig,
    voll: kg => !ohne && s > 0 && (hilfe ? wenig(kg) : mehr(kg)) == null,
  };
}

/* ---------- Leistung umrechnen ---------- */
export const last = (u, kg, koerper) => u.art === 'zusatz' ? (koerper || 75) + (kg || 0) : u.art === 'hilfe' ? Math.max(5, (koerper || 75) - (kg || 0)) : kg || 0;
export const bisEnde = s => s.w + (s.rir ?? 0);
// Wiederholungen bis zum Ende bei anderer Last
export const umrechnen = (t, von, nach) => nach > 0 ? 30 * (von * (1 + t / 30) / nach - 1) : 0;

const mittel = l => l.reduce((a, b) => a + b, 0) / l.length, klemme = (x, a, b) => Math.min(b, Math.max(a, x));
export const DECKEL = 20;

/* ---------- Bezug: womit wird verglichen? ---------- */
// Gleicher Trainingstag zuerst (Reihenfolge und Müdigkeit sind dann ähnlich), sonst die letzte Einheit. Deloads zählen nicht.
// Mit Muskelkater oder müde trainierte Einheiten auch nicht, solange sie frisch sind.
const FRISCH = 14, SCHON = 10;
export function bezug(ws, id, tag, datum, ohne) {
  let egal = null, start = null, neu = null;
  const l = [...ws].filter(w => w.ende && w.id !== ohne && w.datum <= datum).sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : (b.start || 0) - (a.start || 0));
  for (const w of l) {
    const e = w.ueb.find(x => x.id === id), s = e?.saetze.filter(x => x.ok && x.w > 0); if (!s?.length) continue;
    const r = { datum: w.datum, saetze: s, tag: w.tag, id: w.id, start: !!w.start0 };
    if (w.start0) { start ||= r; continue; }
    neu ||= r; if (w.phase === 'deload' || e.schon && abstand(w.datum, datum) <= SCHON) continue;
    egal ||= r;
    if (tag && w.tag === tag) return abstand(w.datum, datum) <= FRISCH ? r : egal;
  }
  return egal || neu || start;
}

/* ---------- Vorschlag ---------- */
export function vorschlag({ u, p, ref, ph, g, koerper }) {
  const T = ph.rir, G = gewichte(u, g), wdh = u.art === 'zeit' ? 'Sekunden' : 'Wiederholungen', deload = ph.art === 'deload';
  let basis = null; const n = deload ? Math.max(1, Math.round(p.s * 0.6)) : p.s, alle = (kg, w) => Array.from({ length: n }, () => ({ kg, w }));
  const raus = (saetze, art, text) => ({ saetze, rir: T, art, text, basis: art === 'neu' || G.ohne ? null : basis });
  if (!ref) {
    let kg = g?.start ?? (u.art === 'zusatz' ? 0 : null); if (deload && kg) { const x = G.leichter(kg); if (x) kg = x; }
    return raus(alle(kg, p.von), 'neu', G.ohne ? '' : kg == null || u.art === 'zusatz' && !kg ? `Erstes Mal: Wähl so, dass nach ${p.von} bis ${p.bis} noch ${T} gehen.` : `Startgewicht ${fmt(kg, 2)} kg. Pass es an, wenn es zu leicht oder zu schwer ist.`);
  }
  const s = ref.saetze, je = i => s[Math.min(i, s.length - 1)];
  if (u.art === 'cardio') return raus(Array.from({ length: p.s }, (_, i) => ({ kg: je(i).kg, w: je(i).w })), 'halten', '');
  if (u.art === 'zeit') {
    const auf = !deload && s.length >= p.s && s.every(x => x.w >= p.von) ? 5 : 0;
    return raus(Array.from({ length: n }, (_, i) => ({ kg: je(i).kg || 0, w: Math.max(5, Math.round((deload ? 0.6 : 1) * je(i).w) + auf) })), auf ? 'wdh' : 'halten', auf ? 'Fünf Sekunden länger als letztes Mal.' : '');
  }
  // Hauptgewicht der letzten Einheit, alle Sätze darauf umgerechnet
  const zahl = new Map(); s.forEach(x => zahl.set(x.kg || 0, (zahl.get(x.kg || 0) || 0) + 1));
  const K = [...zahl].sort((a, b) => b[1] - a[1] || last(u, b[0], koerper) - last(u, a[0], koerper))[0][0], L = kg => last(u, kg, koerper);
  // Ohne gemeldete Reserve: so rechnen, als hätte sie zum Ziel gepasst
  const alt = ref.start || deload ? 2 : ph.basis ?? T, t = s.map(x => umrechnen(x.w + (x.rir ?? alt), L(x.kg || 0), L(K)));
  const tt = Array.from({ length: n }, (_, i) => t[Math.min(i, t.length - 1)]), rirAlt = mittel(s.map(x => x.rir ?? alt));
  basis = { kg: K, t: tt };
  const kgT = kg => u.art === 'zusatz' ? (kg ? `${fmt(kg, 2)} kg Zusatz` : 'nur Körpergewicht') : u.art === 'hilfe' ? `${fmt(kg, 2)} kg Hilfe` : `${fmt(kg, 2)} kg`;
  const bei = (kg, min) => tt.map(x => Math.max(min, Math.floor(umrechnen(x, L(K), L(kg)) - T + 0.05)));

  if (deload) {
    let kg = K; for (let i = 0; i < 20; i++) { const x = G.leichter(kg); if (x == null || L(x) < L(K) * 0.8) break; kg = x; if (L(kg) <= L(K) * 0.92) break; }
    return raus(bei(kg, 1).map(w => ({ kg, w: klemme(w, Math.max(5, p.von - 2), p.bis) })), 'deload', `Deload: weniger Sätze${kg !== K ? `, ${kgT(kg)} statt ${kgT(K)}` : ''}, etwa ${T} in Reserve lassen.`);
  }
  const r0 = tt.map(x => x - T), g1 = Math.abs(rirAlt - T) < 0.5 && !ref.start ? 1 : 0, oben = mittel(r0) >= p.bis - 0.34 && Math.min(...r0) >= p.bis - 1.05;
  const gleich = (max, plus = g1) => r0.map(x => ({ kg: K, w: Math.round(klemme(Math.floor(x + 0.05) + plus, 1, max)) }));
  if (oben) {
    const hoch = G.schwerer(K);
    if (hoch == null) {
      const x = gleich(DECKEL, g1), voll = x.every(y => y.w >= DECKEL);
      const wo = u.art === 'zusatz' && !K ? 'Ohne Zusatzgewicht' : 'Höchstes Gewicht erreicht'; return raus(x, 'limit', voll ? `${wo}${K ? '' : ' ist hier Schluss'}. Lass jetzt drei Sekunden lang ab oder mach einen Satz mehr.` : `${wo}, darum mehr ${wdh}.`);
    }
    const q = bei(hoch, 0);
    if (mittel(q) + 1 >= p.von) return raus(q.map(w => ({ kg: hoch, w: klemme(w, p.von, p.bis) })), 'mehr', `Bereich geschafft: heute ${kgT(hoch)} statt ${kgT(K)}.`);
    const braucht = Math.ceil(umrechnen(p.von - 1 + T, L(hoch), L(K)) - T);
    return raus(gleich(DECKEL, Math.max(1, g1)), 'stufe', `${kgT(hoch)} wäre noch zu schwer. Geh mit ${kgT(K)} erst auf ${Math.min(DECKEL, Math.max(p.bis + 1, braucht))} ${wdh}.`);
  }
  if (mittel(r0) + g1 < p.von - 0.25) {
    const tief = G.leichter(K);
    // Bei großen Schritten ist das kleinere Gewicht oft viel zu leicht. Dann lieber eine Wiederholung unter dem Bereich bleiben.
    const q = tief == null ? [] : bei(tief, 1), zuLeicht = mittel(q) > p.bis + 1.5 && mittel(r0) >= p.von - 2;
    if (tief != null && !zuLeicht) { return raus(q.map(w => ({ kg: tief, w: klemme(w, p.von, DECKEL) })), 'weniger', `Etwas leichter, damit du mit ${T} in Reserve in deinem Bereich bleibst.`); }
  }
  const x = gleich(p.bis), mehrT = x.reduce((a, y, i) => a + y.w - (je(i)?.w ?? y.w), 0);
  return raus(x.map(y => ({ ...y, w: Math.max(y.w, 1) })), mehrT > 0 ? 'wdh' : 'halten', mehrT > 0 ? (rirAlt - T >= 0.5 ? `Gleiches Gewicht, aber nur noch ${T} in Reserve.` : `Gleiches Gewicht, eine Wiederholung mehr.`) : rirAlt < T ? `Wieder ${T} in Reserve, darum etwas weniger ${wdh}.` : 'Wie letztes Mal.');
}

// Von Hand anderes Gewicht gewählt: passende Wiederholungen für Satz i
export function wdhBei(u, basis, kg, i, T, koerper, p) {
  if (!basis?.t?.length || kg == null) return p?.von ?? 8;
  const t = umrechnen(basis.t[Math.min(i, basis.t.length - 1)], last(u, basis.kg, koerper), last(u, kg, koerper)); return Math.round(klemme(Math.floor(t - T + 0.05), 1, Math.max(DECKEL, p?.bis || 0)));
}

/* ---------- Während des Trainings nachregeln ---------- */
// Nach Satz j: Restliche Sätze an die gemeldete Reserve anpassen. Von Hand geänderte Sätze bleiben.
export function nachregeln(saetze, j, T) {
  const x = saetze[j]; if (!x?.ok || x.rir == null) return 0;
  const t = x.w + x.rir; let n = 0;
  saetze.forEach((y, i) => {
    if (i <= j || y.ok || y.hand || y.kg !== x.kg) return;
    const ziel = Math.max(1, Math.min(y.plan ?? y.w, t - T) + Math.max(0, x.rir - T - 1)); if (ziel !== y.w) { y.w = ziel; n++; }
  });
  return n;
}
