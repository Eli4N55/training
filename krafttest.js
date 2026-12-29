// Krafttest für neue Geräte: in höchstens vier kurzen Sätzen zum passenden Startgewicht. Reine Rechnung ohne Anzeige.
// Kein Maximalversuch: Jeder Satz endet mit Reserve. Umgerechnet wird nur mit steigerung.js (Epley), und nur auf Gewichte, die es am Gerät gibt.
// Bis 10 Wiederholungen schätzt so eine Rechnung an Bein- und Brustpresse brauchbar, mit 5 am genauesten (Reynolds und andere 2006). Darum sind die Sätze kurz.
// Startgewicht, Sprünge und Reserve im Test sind vorsichtige Festlegungen dieser App, dazu gibt es keine Studie.
import { last, umrechnen } from './steigerung.js';
import { stufe } from './jung.js';
import { bewegung } from './ersatz.js';

export const SAETZE = 4;
// Antworten auf „Wie viele hättest du noch geschafft?“. Gerechnet wird mit der kleinsten Zahl der Antwort.
export const ANTWORTEN = [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4 bis 6'], [7, '7 bis 12'], [13, 'Viel mehr, das war ganz leicht']];
const LUFT = 7, LEICHT = 13, WENIG = 5, klemme = (x, a, b) => Math.min(b, Math.max(a, x));

// Körpergewicht und Hilfe ohne bekanntes Körpergewicht lassen sich so nicht testen, Zeit und Cardio auch nicht
export const kann = (u, G, koerper) => ['ges', 'seite', 'hantel', 'stange', 'sz', 'hilfe'].includes(u.art) && (G.schritt > 0 || !!G.liste) && (u.art !== 'hilfe' || koerper > 0);

// Wer testen darf und wie. null: kein Test. halt: so viele bleiben im Testsatz übrig, rir: so viele beim Ergebnis mindestens.
// Schwanger und Stillzeit: kein Herantasten an unbekannte Gewichte. Deload, Pause und Wiedereinstieg: Da soll es leicht bleiben. Kaputt oder starker Muskelkater: Das Ergebnis wäre falsch.
export function regel({ alter, baby, phase, kaputt, schon }) {
  if (baby || kaputt || ['deload', 'pause', 'einstieg'].includes(phase)) return null;
  return stufe(alter) || alter >= 60 || schon ? { sanft: true, halt: 3, rir: 3 } : { sanft: false, halt: 2, rir: 1 };
}

// So viele Wiederholungen bis zum Ende passen zur Mitte des Bereichs und zur Reserve. Daraus folgt, wie lang ein Testsatz ist.
const zielT = (p, rir, R) => (p.von + p.bis) / 2 + Math.max(rir, R.rir);
export const wdhTest = (p, rir, R) => klemme(Math.ceil(zielT(p, rir, R) - 4), 5, 10);

// Vom Gewicht kg aus das schwerste, mit dem noch mindestens ziel Wiederholungen gehen. unter: Last, die sicher zu schwer war.
function schwerstes(u, G, kg, t, ziel, koerper, unter = Infinity) {
  const L = x => last(u, x, koerper), geht = x => L(x) > 0 && L(x) < unter - 1e-6 && umrechnen(t, L(kg), L(x)) >= ziel - 1e-6; let x = kg;
  for (let i = 0; i < 1000 && !geht(x); i++) { const y = G.leichter(x); if (y == null || !(L(y) > 0)) break; x = y; }
  for (let i = 0; i < 1000 && geht(x); i++) { const y = G.schwerer(x); if (y == null || !geht(y)) break; x = y; }
  return x;
}

// Vorsichtiges erstes Gewicht als Teil vom Körpergewicht: etwa die Hälfte von dem, was am Anfang üblich ist
const ANTEIL = { druck: 0.25, schraeg: 0.2, tief: 0.28, eng: 0.2, flieg: 0.15, ueber: 0.15, vorn: 0.05, seit: 0.07, hinten: 0.1, zug: 0.28, gestreckt: 0.14, rudern: 0.28, heben: 0.3, curl: 0.13, strecken: 0.13, beuge: 0.45, schritt: 0.12, knie: 0.2, beuger: 0.18, wade: 0.35, stoss: 0.35, kick: 0.08, auf: 0.2, zu: 0.2, huefte: 0.3, ruecken: 0.2, rollen: 0.15, beine: 0.1, halten: 0.1, drehen: 0.1 };
export function start(u, G, { koerper, frau, alter, rat } = {}) {
  const unten = u.prim.some(m => ['qu', 'bb', 'ge', 'ad', 'ab', 'wa'].includes(m)), k = klemme(koerper || 60, 40, 100);
  let ziel = k * (ANTEIL[bewegung(u)] ?? (unten ? 0.2 : 0.1)) * (frau ? unten ? 0.75 : 0.6 : 1) * (stufe(alter) === 2 || alter >= 60 ? 0.7 : 1.15) * (['seite', 'hantel'].includes(u.art) ? 0.5 : 1);
  if (u.art === 'hilfe') { ziel = koerper * (frau ? 0.3 : 0.4); let x = G.min; for (let i = 0; i < 1000 && last(u, x, koerper) > ziel; i++) { const y = G.mehr(x); if (y == null) break; x = y; } return x; }
  if (rat > 0) ziel = Math.min(ziel, rat * 0.8);
  let x = G.min > 0 ? G.min : G.mehr(0) ?? 0; for (let i = 0; i < 1000; i++) { const y = G.mehr(x); if (y == null || y > ziel) break; x = y; }
  return x;
}

// Arbeitssatz mit kg nach dem letzten Testsatz: t Wiederholungen bis zum Ende, w davon mit der geplanten Reserve
const bisZum = (u, kg, koerper, x) => umrechnen(x.w + Math.min(x.r, LUFT), last(u, x.kg, koerper), last(u, kg, koerper));
export const satz = (u, p, rir, koerper, x, kg) => { const t = bisZum(u, kg, koerper, x); return { t, w: klemme(Math.floor(t - rir + 0.05), 1, p.bis) }; };

// saetze: [{ kg, w, r }], w geschaffte Wiederholungen, r die Antwort. Zurück kommt entweder { kg } für den nächsten Testsatz
// oder { fertig, kg, art }. art sagt, warum es das ist: passt, luft (noch viel Luft), sprung (das nächste wäre ein zu großer Schritt), voll (höchstes Gewicht), min (leichtestes Gewicht), schwer (auch das leichteste geht nicht).
export function weiter({ u, G, p, rir, R, koerper, saetze }) {
  const x = saetze.at(-1), L = kg => last(u, kg, koerper), t = x.w + Math.min(x.r, LUFT), soll = wdhTest(p, rir, R), T = zielT(p, rir, R);
  const unter = Math.min(Infinity, ...saetze.filter(s => s.w < Math.min(WENIG, soll)).map(s => L(s.kg))), voll = saetze.length >= SAETZE;
  const raus = (kg, art) => ({ fertig: true, art: bisZum(u, kg, koerper, x) < WENIG ? 'schwer' : art, kg });
  if (x.r >= LUFT && x.w >= soll) {
    const hoch = G.schwerer(x.kg); if (hoch == null) return raus(x.kg, 'voll');
    if (!voll) {
      const leicht = x.r >= LEICHT, kg = schwerstes(u, G, x.kg, x.w + x.r, (R.sanft ? 8 : 5) - (leicht ? 2 : 0), koerper, unter); if (L(kg) > L(x.kg)) return { kg };
      // Bei kleinen Gewichten ist der nächste Schritt immer groß. Scheiben zählen je Seite, der Arm der Maschine wiegt selbst schon etwas.
      if (L(hoch) < unter - 1e-6 && L(hoch) <= L(x.kg) * (R.sanft ? leicht ? 2 : 1.25 : leicht || u.art === 'seite' ? 2 : 1.5) + 1e-6) return { kg: hoch };
      return raus(x.kg, 'sprung');
    }
  }
  let kg = schwerstes(u, G, x.kg, t, T, koerper, unter);
  // Viel zu schwer erwischt: Aus so wenigen Wiederholungen wird das Ergebnis ungenau, darum das leichtere Gewicht erst noch einmal prüfen
  if (x.w < Math.min(WENIG, soll)) { if (!voll && L(kg) < L(x.kg)) return { kg }; const y = G.leichter(kg); if (y != null && L(y) > 0) kg = y; }
  return raus(kg, umrechnen(t, L(x.kg), L(kg)) < T - 1e-6 && G.leichter(kg) == null ? 'min' : x.r >= LUFT ? 'luft' : 'passt');
}
