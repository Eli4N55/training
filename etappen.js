// Etappen beim Körpergewicht: Der Weg zum Wunschgewicht in kleinen Stücken. Reine Logik ohne Oberfläche.
// Gespeichert wird nur { ziel, start, ab, da, alt }: Wunschgewicht, von wo und seit wann gezählt wird, geschaffte Etappen von diesem Weg (da) und von früheren Wegen (alt) als { kg, d }.
// Was seit ab geschafft ist, rechnet die App immer neu aus den Gewichten. So verschwindet auch eine Etappe, die nur durch einen Tippfehler da war.
// Kein Termin und kein Countdown. Kalorien und Phase bleiben, wie sie sind.
import { glatt, abstand, fmt, iso, vonIso, langDatum } from './logik.js';
import { zielgewicht } from './kalorien.js';

export const AB = 18, ALT = 14; // Ab diesem Alter, und nach so vielen Tagen ohne Wiegen ist der letzte Wert zu alt
const klemme = (x, a, b) => Math.min(b, Math.max(a, x)), r1 = x => Math.round(x * 10) / 10;

/* ---------- Grenzen nach Größe und Alter ---------- */
// Unten: BMI 18,5, ab 65 Jahren 23, weil darunter das Risiko steigt (Winter und andere 2014). Leicht und schwer sind dieselben Grenzen wie in kalorien.js.
export function grenzen({ cm, alter }) {
  const q = (cm / 100) ** 2, alt = alter >= 65; return { unten: (alt ? 23 : 18.5) * q, leicht: (alt ? 23 : 20) * q, schwer: Math.floor((alt ? 28 : 25) * q), oben: Math.floor(30 * q) };
}
export const zuLeicht = (ziel, p) => ziel < grenzen(p).unten - 1e-9;
// Wo die Phasen in kalorien.js vor dem Wunschgewicht enden können. Das steht gleich dabei, damit sich beides nie widerspricht.
export function dazu(ziel, auf, p) {
  const g = grenzen(p), alt = p.alter >= 65, z = auf ? null : zielgewicht(p), ende = !z ? 0 : alt ? Math.floor(27 * (p.cm / 100) ** 2) : Math.round((z.von + z.bis) / 2);
  return !auf && ziel < g.leicht ? `Unter ${fmt(Math.ceil(g.leicht))} kg plant die App kein Defizit mehr, weil du dann für deine Größe schon leicht bist.` : ziel < ende ? alt ? `Ab etwa ${fmt(ende)} kg rät die App vom Abnehmen ab, weil dabei leichter Muskeln verloren gehen.` : `Ab etwa ${fmt(ende)} kg entscheidet dein Körperfett, ob das Abnehmen weitergeht.` : auf && ziel > g.schwer ? `Ab etwa ${fmt(g.schwer)} kg entscheidet dein Körperfett, ob der Aufbau weitergeht.` : '';
}
// Passt das Wunschgewicht? nein ist der Grund, warum nicht, dazu ein ruhiger Hinweis. kg ist das Mittel von heute.
export function pruefeZiel(ziel, { kg, cm, alter, g: mw }) {
  if (!(ziel >= 25 && ziel <= 300)) return { nein: 'Trag dein Wunschgewicht in Kilogramm ein.' };
  const g = grenzen({ cm, alter }), auf = ziel > kg;
  if (ziel < g.unten - 1e-9) return { nein: `Für deine Größe wäre das zu leicht. Nimm mindestens ${fmt(Math.ceil(g.unten - 1e-9))} kg.` };
  if (Math.abs(ziel - kg) < 1) return { nein: 'Das ist fast dein Gewicht von heute. Zum Halten brauchst du keine Etappen.' };
  if (!auf && kg < g.leicht) return { nein: 'Für deine Größe bist du schon leicht. Abnehmen plant die App darum nicht.' };
  if (auf && ziel > g.oben) return { nein: `Zum Zunehmen plant die App bei deiner Größe höchstens ${fmt(g.oben)} kg.` };
  return { dazu: dazu(ziel, auf, { cm, alter, g: mw }) };
}

/* ---------- Den Weg einteilen ---------- */
// Beim Abnehmen 1, 2 oder 3 kg, das sind höchstens etwa 3 % vom Körpergewicht. Beim Zunehmen immer 1 kg.
export const schritt = (kg, r) => r > 0 || kg < 70 ? 1 : kg < 120 ? 2 : 3;
// Die Etappen liegen auf ganzen Kilogramm, die letzte ist das Wunschgewicht. Die erste ist nie winzig und nie zu groß.
export function stufen(von, ziel) {
  const r = ziel < von ? -1 : 1, l = []; let w = von;
  for (let i = 0; i < 300; i++) {
    const s = schritt(w, r); let n = r < 0 ? Math.ceil(w - 1e-9) - s : Math.floor(w + 1e-9) + s; if (Math.abs(n - w) < 0.5 - 1e-9) n += r;
    if (r * (ziel - n) < 0.5 - 1e-9) { if (Math.abs(ziel - w) > Math.min(w * 0.03, s * 1.5)) l.push(Math.round(w + ziel) / 2); break; } // Der Rest danach wäre winzig: gleich bis zum Ziel. Ist das zu weit, liegt eine halbe Strecke dazwischen.
    l.push(w = n);
  }
  return [...l, ziel];
}

/* ---------- Wo stehe ich? ---------- */
// Gezählt wird das Mittel der letzten 7 Tage. Stehen darin weniger als drei Werte, muss es das Wiegen davor auch schon gezeigt haben. So reicht ein einzelner Ausreißer nie.
export function stand(e, gewichte, heute = iso()) {
  const r = e.ziel < e.start ? -1 : 1, weg = stufen(e.start, e.ziel), g = glatt(gewichte).filter(x => x.d <= heute), neu = [], fehlt = (x, kg) => r * (kg - x.m), drin = (x, kg) => fehlt(x, kg) < 0.05; let i = 0;
  for (let j = 0, k = 0; j < g.length; j++) {
    while (abstand(g[k].d, g[j].d) > 6) k++; if (g[j].d < e.ab) continue;
    while (i < weg.length && drin(g[j], weg[i]) && (j - k > 1 || j > 0 && drin(g[j - 1], weg[i]))) neu.push({ kg: weg[i++], d: g[j].d });
  }
  const z = g.at(-1), m = z ? z.m : e.start, vor = neu.at(-1)?.kg ?? e.start, offen = weg.slice(i), da = [...e.da, ...neu], ziel = offen[0], hinten = r * (vor - m), klein = hinten > 1 && offen.length ? stufen(m, e.ziel)[0] : null;
  return {
    r, m, da, neu, offen, vor, weg: m - e.ziel, nr: da.length + 1, von: da.length + offen.length, fertig: !offen.length, am: da.at(-1)?.d || null, heute: neu.filter(x => x.d === heute),
    naechste: ziel ?? null, fehlt: offen.length ? Math.max(0, r * (ziel - m)) : 0, fast: !!offen.length && r * (ziel - m) < 0.05, anteil: offen.length ? klemme((m - vor) / (ziel - vor), 0, 1) : 1,
    // Mehr als 1 kg hinter der letzten Etappe: dann hilft ein kleiner Schritt mehr als der Blick auf die nächste große
    hinten: hinten > 1 ? hinten : 0, klein: klein != null && r * (ziel - klein) > 0.05 ? klein : null, tage: z ? abstand(z.d, heute) : null,
  };
}
// Neues oder geändertes Wunschgewicht. m ist das Mittel von heute. Geht es in dieselbe Richtung weiter, bleiben geschaffte Etappen im Weg, sonst beginnt ein neuer.
export function setze(e, ziel, { m, gewichte, heute = iso() }) {
  m = r1(m); const r = ziel < m ? -1 : 1; if (!e) return { ziel, start: m, ab: heute, da: [], alt: [] };
  const s = stand(e, gewichte, heute); if (s.r !== r || s.fertig) return { ziel, start: m, ab: heute, da: [], alt: [...e.alt, ...s.da].slice(-MAX) };
  const nah = r * (ziel - s.vor) >= 0.5 && r * (s.vor - m) <= 1; // Von der letzten Etappe aus weiter, außer das Gewicht liegt weiter weg
  return { ziel, start: nah ? s.vor : m, ab: heute, da: s.da.slice(-MAX), alt: e.alt };
}

/* ---------- Tempo ---------- */
// Prozent pro Woche über etwa so viele Tage, aus den Mittelwerten. Größer als 0 heißt abnehmen.
export function tempo(gewichte, tage, heute = iso()) {
  const g = glatt(gewichte).filter(x => x.d <= heute), b = g.at(-1); if (!b || abstand(b.d, heute) > 7) return null; let a = null;
  for (const x of g) { const n = Math.abs(abstand(x.d, b.d) - tage); if (n <= 3 && (!a || n < Math.abs(abstand(a.d, b.d) - tage))) a = x; }
  return a ? (a.m - b.m) / a.m * 700 / abstand(a.d, b.d) : null;
}
// Mehr als 1 % pro Woche über drei Wochen, und auch zuletzt noch. In der ersten Woche geht oft nur Wasser weg, das zählt darum nicht allein.
export const zuSchnell = (gewichte, heute = iso()) => gewichte.filter(x => x.d <= heute && abstand(x.d, heute) <= 28).length >= 4 && tempo(gewichte, 21, heute) > 1 && tempo(gewichte, 10, heute) > 1;

// gewollt: Abnehmen ist gerade das Ziel. check: Der Wochen-Check-in läuft.
export const schnellText = ({ jung, gewollt, check }) => jung ? 'Dein Gewicht sinkt gerade schnell. Du wächst noch, iss dich satt und sprich mit deinen Eltern oder einem Arzt darüber.'
  : gewollt ? `Du nimmst gerade mehr als 1 % pro Woche ab. Langsamer ist besser, so bleiben dir mehr Muskeln.${check ? ' Der Wochen-Check-in passt dein Kalorienziel an.' : ''}`
  : 'Dein Gewicht sinkt gerade um mehr als 1 % pro Woche, obwohl Abnehmen nicht dein Ziel ist. Hat das keinen Grund, sprich mit einem Arzt.';

/* ---------- Ein ruhiger Satz dazu ---------- */
const wann = (d, heute) => d === heute ? 'heute' : `am ${langDatum(d).split(', ')[1]}${d.slice(0, 4) !== heute.slice(0, 4) ? ` ${d.slice(0, 4)}` : ''}`;
export const datum = wann;
// Passt die Phase zur Richtung? Ohne Kalorienziel gibt es noch keine Phase, dann passt es immer.
export const passt = (r, phase) => !phase || phase === (r < 0 ? 'abnehmen' : 'aufbau');
export const PHASENSATZ = {
  reko: 'In der Rekomposition bleibt dein Gewicht etwa gleich. Fortschritt siehst du jetzt besser an Körperfett und Kraft.',
  halten: 'Du hältst gerade dein Gewicht. Fortschritt siehst du jetzt besser an Körperfett und Kraft.',
  aufbau: 'Du baust gerade auf, da steigt dein Gewicht. Die Etappen warten, bis du wieder abnimmst.',
  abnehmen: 'Du nimmst gerade ab. Die Etappen warten bis zum nächsten Aufbau.',
};
// k: phase (null ohne Kalorienziel), vorschlag (Name der Phase, die die App gerade vorschlägt), pause („im Urlaub“, „krank“), unten (Untergrenze, falls das Wunschgewicht darunter liegt), leicht, schnell (Satz aus schnellText).
// ruht heißt: Der Weg wartet und wird nur im Verlauf gezeigt.
export function lage(s, k = {}, heute = iso()) {
  const z = `${fmt(s.naechste, 1)} kg`, x = (art, text, ruht = false) => ({ art, text, ruht });
  if (k.unten) return x('zuleicht', `Dein Wunschgewicht ist für deine Größe zu leicht. Nimm mindestens ${fmt(k.unten)} kg.`, true);
  if (s.fertig) return x('fertig', `${s.heute.length ? 'Du hast dein Wunschgewicht erreicht. Stark!' : `Dein Wunschgewicht hast du ${wann(s.am, heute)} erreicht.`}${k.phase && passt(s.r, k.phase) ? ` Dein Kalorienziel steht noch auf ${s.r < 0 ? 'Abnehmen' : 'Aufbau'}. Willst du das Gewicht jetzt halten, wechsle zu Halten.` : Math.abs(s.weg) > 2 ? ` Gerade liegst du ${fmt(Math.abs(s.weg), 1)} kg ${s.weg > 0 ? 'darüber' : 'darunter'}. Willst du wieder hin, teil den Weg neu ein.` : ''}`);
  if (k.pause) return x('pause', `Du bist gerade ${k.pause}. Deine Etappen laufen nicht weg.`, true);
  if (s.r < 0 && k.leicht) return x('leicht', 'Für deine Größe bist du schon leicht. Das ist ein guter Punkt, um dein Gewicht zu halten.');
  if (!passt(s.r, k.phase)) return x('phase', PHASENSATZ[k.phase] || PHASENSATZ.halten, true);
  if (s.heute.length) return x('heute', `${s.heute.length > 1 ? `${s.heute.length} Etappen auf einmal geschafft. ` : ''}${s.r < 0 && k.schnell || `Weiter geht es in deinem Tempo bis ${z}.`}`);
  if (k.vorschlag) return x('vorschlag', `Die App schlägt dir gerade ${k.vorschlag} vor. Deine Etappen laufen nicht weg.`);
  if (s.r < 0 && k.schnell) return x('schnell', k.schnell);
  if (s.tage > ALT) return x('alt', 'Sobald du dich wieder wiegst, geht es hier weiter.');
  if (s.hinten) return x('hinten', `Dein Gewicht liegt gerade ${fmt(s.hinten, 1)} kg ${s.r < 0 ? 'über' : 'unter'} ${s.neu.length ? 'deiner letzten Etappe' : 'deinem Start'}. Das kommt vor. Nächster kleiner Schritt: ${s.klein != null ? `${fmt(s.klein, 1)} kg` : z}.`);
  if (s.fast) return x('fast', `${z} sind fast geschafft. Zeigt das nächste Wiegen das auch, zählt die Etappe.`);
  return x('laeuft', `Noch ${fmt(s.fehlt, 1)} kg bis ${z} im Mittel.`);
}
// Einmal eine kurze Freude, wenn beim Wiegen etwas dazugekommen ist
export const freude = (vorher, s) => { const n = s.da.length - vorher; return n < 1 ? '' : s.fertig ? `Wunschgewicht erreicht: ${fmt(s.da.at(-1).kg, 1)} kg. Stark!` : `${n > 1 ? `${n} Etappen` : 'Etappe'} geschafft: ${fmt(s.da.at(-1).kg, 1)} kg`; };

/* ---------- Bild ---------- */
// Was noch kommt. Liegt das Gewicht weiter weg, steht der kleine Schritt davor.
export const vorne = s => s.klein != null ? [s.klein, ...s.offen] : s.offen;
// Höchstens sechs Punkte: die letzte geschaffte Etappe, die aktuelle, die nächsten und das Wunschgewicht. luecke heißt, dass dazwischen Etappen fehlen.
export function punkte(s, max = 6) {
  const l = [...s.da.map(x => ({ kg: x.kg, art: 'da' })), ...vorne(s).map((kg, i) => ({ kg, art: i ? 'kommt' : 'jetzt' }))]; if (l.length) l.at(-1).ziel = true;
  if (l.length <= max) return l; const a = klemme(s.da.length - 1, 0, l.length - max), r = l.slice(a, a + max - 1), z = l.at(-1); return [...r, { ...z, ...(a + max < l.length ? { luecke: true } : {}) }];
}

/* ---------- Sicherung ---------- */
const MAX = 80, echt = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && d >= '2000-01-01' && d < '2100-01-01' && iso(vonIso(d)) === d, kgOk = x => typeof x === 'number' && x >= 25 && x <= 300;
const reihe = l => (Array.isArray(l) ? l : []).filter(x => x && typeof x === 'object' && kgOk(x.kg) && echt(x.d)).map(x => ({ kg: x.kg, d: x.d })).slice(-MAX);
// Lässt nur gültige Angaben durch, auch aus einer kaputten Sicherung
export function pruefe(e) {
  if (!e || typeof e !== 'object' || !kgOk(e.ziel) || !kgOk(e.start) || !echt(e.ab) || Math.abs(e.ziel - e.start) < 1e-9) return null;
  return { ziel: e.ziel, start: e.start, ab: e.ab, da: reihe(e.da), alt: reihe(e.alt) };
}

/* ---------- Was belegt ist ---------- */
export const BELEG = 'Daten von rund 36.000 Nutzern einer Kalorien-App zeigen: Wer ein kurzfristiges Ziel schaffte, schaffte eher auch das nächste. Ob man mit Etappen am Ende mehr abnimmt, ist damit nicht bewiesen.';
export const QUELLEN = [
  { titel: 'Uetake und Yang 2020: Kleine Ziele in einer Kalorien-App (Arbeitspapier, Bericht der Yale School of Management)', url: 'https://insights.som.yale.edu/insights/to-reach-weight-loss-targets-start-with-small-goals' },
  { titel: 'Winter und andere 2014: Ab 65 Jahren ist ein BMI unter 23 ungünstig (American Journal of Clinical Nutrition)', url: 'https://pubmed.ncbi.nlm.nih.gov/24452240/' },
  { titel: 'Helms und andere 2014: Abnehmen mit 0,5 bis 1 % Gewicht pro Woche' },
];
