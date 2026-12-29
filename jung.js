// Kinder und Jugendliche: Was unter 16 und unter 18 anders ist, steht hier an einer Stelle.
// Fehlt das Alter, gilt alles wie für Erwachsene. Die Quellen stehen unten und auf der Seite „Für dich und deine Eltern“.
import { abstand } from './logik.js';

// 0: erwachsen oder Alter unbekannt, 1: 16 und 17 Jahre, 2: unter 16
export const stufe = alter => !(alter > 0) || alter >= 18 ? 0 : alter >= 16 ? 1 : 2;

/* ---------- Training ---------- */
// NSCA 2009: am Anfang 1 bis 2 Sätze mit 10 bis 15 Wiederholungen, nach ein paar Monaten 2 bis 3 Sätze mit 8 bis 12.
// Zwei bis drei Tage in der Woche, dazwischen 48 bis 72 Stunden Pause, immer mit einem Erwachsenen, der sich auskennt.
// Eine genaue Reserve steht in keiner Leitlinie. Festgelegt ist hier: unter 16 immer 3, mit 16 und 17 mindestens 1.
export const TAGE = 3, SAETZE = 3, RESERVE = [0, 1, 3];
// Den leichten Plan bekommen alle unter 16, dazu Neulinge mit 16 und 17. Wer geübt ist, trainiert ab 16 wie Erwachsene.
export const leicht = (alter, erfahrung) => stufe(alter) === 2 || stufe(alter) === 1 && erfahrung === 'neu';
export const BEREICH = { neu: [10, 15], geuebt: [8, 12] };
export function uebung(p, u, geuebt) {
  if (u.art === 'cardio') return p; const [a, b] = u.art === 'zeit' ? [p.von, p.bis] : BEREICH[geuebt ? 'geuebt' : 'neu'], s = Math.min(p.s, SAETZE), von = Math.max(p.von, a), bis = Math.max(p.bis, b);
  return s === p.s && von === p.von && bis === p.bis ? p : { ...p, s, von, bis };
}
export function plan(pl, U) {
  const g = pl.wunsch?.stufe === 'geuebt', tage = pl.tage.map(t => { const l = t.ueb.map(p => uebung(p, U(p.id), g)); return l.some((p, i) => p !== t.ueb[i]) ? { ...t, ueb: l } : t; });
  return tage.some((t, i) => t !== pl.tage[i]) ? { ...pl, tage } : pl;
}
// Unter 16 keine Wochenphasen, mit 16 und 17 bleibt auch in der Peak Week eine Wiederholung übrig. jung merkt sich, was vorher eingestellt war.
export function zyklus(z, alter) {
  const s = stufe(alter), { jung: j, ...r } = z, vor = j ? { ...r, an: j.an ?? r.an, rir: { ...r.rir, peak: r.rir.peak === RESERVE[1] ? j.peak : r.rir.peak } } : z, min = x => Math.max(RESERVE[1], x);
  if (!s) return vor; if (s === 2) return vor.an ? { ...vor, an: false, jung: { an: true, peak: vor.rir.peak } } : vor;
  return Math.min(vor.rir.von, vor.rir.bis, vor.rir.peak) >= RESERVE[1] ? vor : { ...vor, rir: { ...vor.rir, von: min(vor.rir.von), bis: min(vor.rir.bis), peak: min(vor.rir.peak) }, jung: { peak: vor.rir.peak } };
}

/* ---------- Essen ---------- */
// Unter 16 gibt es kein Kalorienziel, mit 16 und 17 lässt es sich abschalten. Diäten führen bei Jugendlichen öfter zu Essstörungen und eher zu mehr Gewicht, und ein festes Ziel ist beim Wachsen schnell zu niedrig (AAP 2016).
export const ohneKcal = e => { const s = stufe(e.person?.alter); return s === 2 || s === 1 && !!e.ohneKcal; };
export function einst(e, heute) {
  const s = stufe(e.person?.alter), n = { ...e }; if (s && n.modus === 'abnehmen') n.modus = 'halten';
  if (ohneKcal(e)) { if (n.ziel) { n.zielVor = { d: heute, z: n.ziel }; n.ziel = null; } } else if (n.zielVor) { if (!n.ziel && abstand(n.zielVor.d, heute) < 60) n.ziel = n.zielVor.z; delete n.zielVor; }
  if (s && !n.person.alterD) n.person = { ...n.person, alterD: heute }; return n;
}
// Eiweiß: Die DGE nennt 0,8 bis 0,9 g je kg, sportliche Jugendliche kommen mit 1,3 bis 1,8 g gut hin (Desbrow und andere 2014). Bei viel Gewicht zählt höchstens das zur Größe.
export const EIWEISS = 1.5, eiweiss = (kg, cm) => kg > 0 ? Math.round(EIWEISS * Math.min(kg, cm > 0 ? 22 * (cm / 100) ** 2 : kg) / 5) * 5 : 0;
// Trinken nach den Richtwerten der DGE: 1.170, 1.330 und 1.530 ml am Tag, in Gläsern mit 200 ml
export const HAENDE = 5, glaeser = alter => alter < 13 ? 6 : alter < 15 ? 7 : 8;
// Gezählt wird nur für den Tag: { '2026-12-29': { g: Gemüse und Obst } }, nach 60 Tagen fällt es weg
export const zaehle = (gut, d, k, r) => { const x = gut[d] || {}, n = Math.min(20, Math.max(0, (x[k] || 0) + r)); return Object.fromEntries(Object.entries({ ...gut, [d]: { ...x, [k]: n } }).filter(([t]) => abstand(t, d) < 60)); };
export const pruefe = gut => gut && typeof gut === 'object' && !Array.isArray(gut) ? Object.fromEntries(Object.entries(gut).filter(([d, x]) => /^\d{4}-\d\d-\d\d$/.test(d) && x && typeof x === 'object').map(([d, x]) => [d, Object.fromEntries(['g'].filter(k => Number.isFinite(x[k])).map(k => [k, Math.min(20, Math.max(0, Math.round(x[k])))]))])) : {};

/* ---------- Alter ---------- */
// Gespeichert ist nur das Alter, kein Geburtstag. Darum fragt die App unter 18 jedes halbe Jahr nach.
export const alterFragen = (p, heute) => stufe(p?.alter) > 0 && !!p.alterD && abstand(p.alterD, heute) >= 183;

/* ---------- Texte ---------- */
// Kurztexte der Phasen unter 18: Gewicht halten oder Fett senken ist beim Wachsen kein Ziel
export const KURZ = { reko: 'Stärker werden und ganz normal weiterwachsen', aufbau: 'Etwas mehr essen, etwa 1 kg im Monat', halten: 'Genug essen, ohne Extra', abnehmen: 'Plant die App erst ab 18' };
export const RUHIG = { zuerst: 'Erst 5 bis 10 Minuten locker aufwärmen. Technik geht vor Gewicht.', dabei: 'Trainier mit jemandem, der sich auskennt.' };
export const coach = alter => { const s = stufe(alter); return !s ? '' : `Ich bin ${Math.floor(alter)} Jahre alt und wachse noch. ${s === 2 ? 'Technik geht vor Gewicht: 8 bis 15 Wiederholungen, immer etwa drei in Reserve, höchstens drei Sätze je Übung und drei Trainings pro Woche, keine Maximalversuche. Nenn mir kein Kalorienziel.' : 'Lass mich immer mindestens eine Wiederholung in Reserve behalten.'} Schlag mir keine Diät, kein Kaloriendefizit und keine Supplemente vor. Geht es um Schmerzen, Gewicht oder Essen, rate mir, mit meinen Eltern oder einer Ärztin zu sprechen.`; };
export const QUELLEN = [
  { titel: 'NSCA: Krafttraining für Kinder und Jugendliche (Faigenbaum und andere 2009)', url: 'https://pubmed.ncbi.nlm.nih.gov/19620931/' },
  { titel: 'AAP: Krafttraining für Kinder und Jugendliche (Stricker und andere 2020)', url: 'https://healthychildren.org/English/news/Pages/Guidance-on-Resistance-Training-for-Children.aspx' },
  { titel: 'AAP: Übergewicht und Essstörungen bei Jugendlichen vorbeugen (Golden und andere 2016)', url: 'https://renaissance.stonybrookmedicine.edu/sites/default/files/Preventing%20Obesity%20and%20Eathing%20Disorders%202016.pdf' },
  { titel: 'Häufiges Wiegen in der Jugend (Pacanowski und andere 2015)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4644499' },
  { titel: 'Essen im Jugendsport (Desbrow und andere 2014)', url: 'https://pubmed.ncbi.nlm.nih.gov/24668620/' },
  { titel: 'DGE: Referenzwerte für Energie', url: 'https://www.dge.de/wissenschaft/referenzwerte/energie/' },
  { titel: 'DGE: Referenzwerte für Protein', url: 'https://www.dge.de/wissenschaft/referenzwerte/protein/' },
  { titel: 'DGE: Referenzwerte für Wasser', url: 'https://www.dge.de/wissenschaft/referenzwerte/wasser/' },
];
