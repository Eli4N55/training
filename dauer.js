// Wie lange dauert ein Training? Reine Rechnung ohne Anzeige, die einzige in der App: für Plan, Planer, Startseite und die Uhr im Training.
// Es bleibt eine Schätzung aus Sätzen, Pausen, dem Weg zum nächsten Gerät und dem Aufwärmen. Aus fertigen Trainings lernt die App dein Tempo dazu.
// l ist eine Übungsliste aus dem Plan: { id, s, von, bis, p, ss }, U(id) liefert die Übung. Alles in Sekunden, erst minuten() rundet.
import { UEBUNGEN } from './uebungen.js';
import { seiten } from './stoppuhr.js';
import * as SS from './supersatz.js';

const alle = new Map(UEBUNGEN.map(u => [u.id, u])), UNBEKANNT = { art: 'ges', prim: [], sek: [], pause: 120 }, uebung = id => alle.get(id) || { ...UNBEKANNT, id, name: '' };

// Eine Wiederholung dauert in ruhigem Tempo 2 bis 4 Sekunden (Iversen und andere 2021). Alles andere ist ein Erfahrungswert, den dein gelerntes Tempo ausgleicht:
// griff: hinsetzen, Gewicht nehmen und ablegen. weg: im Supersatz zur zweiten Übung. wechsel: nächstes Gerät einstellen, zusätzlich zur Pause.
// warm: zwei leichte Sätze vor der ersten Übung für einen Muskel. start: ankommen und das erste Gerät einstellen.
export const SEK = { wdh: 3, griff: 10, weg: 15, wechsel: 45, warm: 75, start: 120 };
// Hier kommt erst die eine, dann die andere Seite dran. Gezählt wird je Seite, der Satz dauert also doppelt so lange.
export const EINZELN = new Set(['hs-beuger', 'ma-kick', 'ma-abdsteh', 'ma-dreh', 'ka-ruder1', 'ka-lat1', 'ka-pallof', 'ka-kick', 'ka-abd', 'mp-ausfall', 'kh-rudern1', 'kh-konz', 'kh-bulg', 'kh-ausfall', 'kh-step', 'kg-ausfall', 'kg-bulg', 'kg-bruecke1']);
// w: Wiederholungen, bei Plank und Seitstütz Sekunden, bei Cardio Minuten
export const satzSek = (u, w) => u.art === 'cardio' ? w * 60 : (u.art === 'zeit' ? w : w * SEK.wdh) * (EINZELN.has(u.id) || seiten(u) === 2 ? 2 : 1) + SEK.griff;
export const mitte = p => p.w ?? ((p.von + p.bis) / 2 || 10);

// Aufgewärmt wird mit Gewicht, und nur, wenn der Muskel vorher noch nicht dran war. So steht es auch im Training.
export const mitLast = u => ['ges', 'seite', 'hantel', 'stange', 'sz'].includes(u.art) && u.prim[0] !== 'ba';
// Warm ist eine Übung erst, wenn jeder ihrer Hauptmuskeln schon dran war. Nach der Beinpresse ist der Beinbeuger noch kalt.
export const warm = (u, vorher) => { const da = new Set(vorher.flatMap(v => [...v.prim, ...v.sek])); return u.prim.length > 0 && u.prim.every(m => da.has(m)); };
const kalt = (l, i, U) => { const u = U(l[i].id); return mitLast(u) && !warm(u, l.slice(0, i).map(x => U(x.id))); };
// Nach dem allerletzten Satz braucht es keine Pause mehr
const letztePause = l => { const i = l.length - 1, a = l[i], b = l[SS.partner(l, i)]; return !b || a.s > b.s ? a.p || 0 : b.s > a.s ? b.p || 0 : Math.max(a.p || 0, b.p || 0); };

export function sekunden(l, U = uebung) {
  if (!l.length) return 0;
  return l.reduce((t, p, i) => {
    const q = SS.partner(l, i);
    return t + p.s * satzSek(U(p.id), mitte(p)) + (i ? SEK.wechsel : 0) + (kalt(l, i, U) ? SEK.warm : 0) + (q > i ? Math.min(p.s, l[q].s) * SEK.weg : 0);
  }, SEK.start + SS.pausenzeit(l) - letztePause(l));
}
// Auf 5 Minuten gerundet, genauer geht es ehrlich nicht
export const runden = sek => sek > 0 ? Math.max(5, Math.round(sek / 300) * 5) : 0;
export const minuten = (l, U, tempo = 1) => runden(sekunden(l, U) * tempo);

/* ---------- Dein eigenes Tempo ---------- */
// Echte Dauer geteilt durch die geschätzte. Der mittlere Wert der letzten acht Trainings zählt, erst ab drei. Bei Vergessenem, Nachgetragenem, Bearbeitetem und Daten
// aus der alten App stimmt die Uhr nicht, die zählen nicht mit. schaetz steht seit Version 2.4.0 am fertigen Training, 0 heißt: nicht mitzählen.
// Für ältere Trainings rechnet die App mit pause(id, w), der Pause aus dem Plan.
export const TEMPO = { ab: 3, letzte: 8, von: 0.7, bis: 1.5 };
const geschafft = (e, p) => { const s = e.saetze.filter(x => x.ok); return { id: e.id, s: s.length, p, w: s.reduce((a, x) => a + (x.w || 0), 0) / (s.length || 1), ...SS.mit(e) }; };
export const fertigSek = (ueb, U, pause) => sekunden(ueb.map(e => geschafft(e, e.p ?? pause(e.id))).filter(p => p.s), U);
export function tempoWerte(ws, U = uebung, pause = id => U(id).pause) {
  const l = ws.filter(w => w.ende - w.start >= 6e5 && !w.start0 && !w.alt && !w.nach && w.schaetz !== 0).sort((a, b) => b.start - a.start), q = [];
  for (const w of l) {
    if (q.length >= TEMPO.letzte) break; if (w.ueb.reduce((a, e) => a + e.saetze.filter(s => s.ok).length, 0) < 5) continue;
    const x = (w.ende - w.start) / 1000 / (w.schaetz || fertigSek(w.ueb, U, id => pause(id, w))); if (x > 0.4 && x < 2.5) q.push(x);
  }
  return q.sort((a, b) => a - b);
}
export function tempo(...x) {
  const q = tempoWerte(...x), m = q.length >> 1; if (q.length < TEMPO.ab) return 1;
  return Math.min(TEMPO.bis, Math.max(TEMPO.von, q.length % 2 ? q[m] : (q[m - 1] + q[m]) / 2));
}

/* ---------- Uhr im laufenden Training ---------- */
// Was die offenen Sätze noch brauchen, ohne die Pause, die gerade läuft
export function offenSek(ueb, U = uebung) {
  const l = ueb.map((e, i) => ({ e, i, o: e.saetze.filter(s => !s.ok) })).filter(x => x.o.length); if (!l.length) return 0;
  const p = l.map(({ e, o }) => ({ id: e.id, s: o.length, p: e.p || 0, ...SS.mit(e) }));
  return l.reduce((t, { e, i, o }, j) => {
    const u = U(e.id), q = SS.partner(p, j);
    return t + o.reduce((a, s) => a + satzSek(u, s.w ?? mitte(e)), 0) + (j ? SEK.wechsel : 0) + (o.length === e.saetze.length && kalt(ueb, i, U) ? SEK.warm : 0) + (q > j ? Math.min(p[j].s, p[q].s) * SEK.weg : 0);
  }, SS.pausenzeit(p) - letztePause(p));
}

/* ---------- Zeit, die du hast ---------- */
export const ZEITEN = [30, 45, 60, 75, 90];
export const zeitOk = z => ZEITEN.includes(Number(z)) ? Number(z) : 0; // 0: egal
// So viele Sekunden darf ein Training dauern, wenn es in die gewählte Zeit passen soll. Zwei Minuten mehr stören niemanden und stehen gerundet auch nicht da.
export const grenze = (zeit, tempo = 1) => (zeit * 60 + 120) / tempo;
// Deutlich zu lang, dann lohnt sich ein Hinweis
export const zuLang = (min, zeit) => zeit > 0 && min >= zeit + 10;

// Kürzer als hier werden Pausen nie vorgeschlagen: Ab 90 Sekunden ist beim Muskelaufbau kaum noch ein Unterschied messbar (Singer und andere 2024).
// Geübte brauchen bei großen Übungen zwei Minuten, am Anfang reichen ein bis zwei (Iversen und andere 2021). Große Übungen haben in der Liste 2,5 Minuten oder mehr.
export const PAUSE = { kurz: 90, gross: 120 };
export const boden = (u, geuebt) => geuebt && u.pause >= 150 ? PAUSE.gross : PAUSE.kurz;
const kuerzer = (l, U, geuebt, weg) => l.map(p => { const b = Math.min(p.p || 0, boden(U(p.id), geuebt)), x = Math.max(b, (p.p || 0) - weg); return x === p.p || !p.p ? p : { ...p, p: x }; });
// Nur so viel kürzer wie nötig, alle Übungen gleich viel, in Schritten von 15 Sekunden
export function pausenKuerzen(l, U, sek, geuebt) {
  let x = l; for (let w = 15; sekunden(x, U) > sek && w <= 90; w += 15) x = kuerzer(l, U, geuebt, w); return x;
}
// Supersätze, bis es passt: zuerst Gegenmuskeln (2), dann andere Muskeln (1), nie ein gemeinsamer (0). Übungen für den Schwerpunkt (f) bleiben möglichst einzeln.
// Die ganz schweren mit der Langhantel, zum Beispiel Kniebeugen und Bankdrücken, nimmt die App nie von sich aus dazu.
const schwer = u => u.gruppe === 'lh' && u.pause >= 180;
export const paarWert = (u, v) => schwer(u) || schwer(v) ? 0 : { gut: 2, geht: 1 }[SS.guete(u, v)] || 0;
// spart: Sekunden durch das Paar aus s1 und s2 Sätzen mit den Pausen p1 und p2. rang: Welches Paar kommt zuerst? Gut passend, kein Schwerpunkt, gleich viele Sätze, viel gespart.
export const spart = (s1, p1, s2, p2) => Math.min(s1, s2) * (Math.min(p1, p2) - SEK.weg);
export const rang = (wert, fokus, gleich, sek) => wert * 1e5 + (fokus ? 0 : 1e4) + (gleich ? 2e3 : 0) + sek;
export function paaren(l, U, sek) {
  const x = l.map(p => ({ ...p })); let nr = 1;
  while (sekunden(x, U) > sek) {
    let best = null, wert = 0;
    x.forEach((a, i) => x.forEach((b, j) => {
      if (j <= i || SS.partner(x, i) >= 0 || SS.partner(x, j) >= 0) return; const sek = spart(a.s, a.p || 0, b.s, b.p || 0), g = sek < 60 ? 0 : paarWert(U(a.id), U(b.id)); if (!g) return;
      const w = rang(g, a.f || b.f, a.s === b.s, sek) - (j - i); if (w > wert) { wert = w; best = [i, j]; }
    }));
    if (!best) break; while (x.some(p => p.ss === `z${nr}`)) nr++; SS.verbinde(x, ...best, `z${nr}`);
  }
  return x;
}
export const anzahlPaare = l => l.filter((p, i) => SS.partner(l, i) > i).length;
