// Ersatz für eine Übung: Das Gerät ist besetzt, fehlt im Studio, oder es soll mal etwas anderes sein.
// Gerechnet wird nur mit den Angaben zur Übung, nicht mit festen Paaren. Neue Übungen sind darum von selbst dabei.
import { muster } from './erklaerung.js';
import { gewichte } from './steigerung.js';

// Bewegung je Muster aus erklaerung.js. Fehlt ein Muster hier, zählen nur die Muskeln.
const BEWEGUNG = Object.fromEntries(Object.entries({
  druck: 'brustpresse bankdruck bankdruckkh liegestuetz', schraeg: 'schraegpresse', tief: 'negativpresse dips', eng: 'engbank dipsitz stuhldips', flieg: 'fliegende',
  ueber: 'schulterpresse schulterstehend arnold pike', vorn: 'frontheben', seit: 'seitheben', hinten: 'reverse facepull',
  zug: 'latzug klimmzug', gestreckt: 'latarm pullover', rudern: 'rudern kabelrudern tbar lhrudern rudern1 trx tuerrudern tischrudern', heben: 'shrug',
  curl: 'curl hammer scott konz handtuchcurl', strecken: 'trizepsdruck trizepsmaschine ueberkopf french',
  beuge: 'beinpresse hack kniebeuge frontbeuge freibeuge', schritt: 'ausfall stepup', knie: 'beinstrecker', beuger: 'beinbeuger gleitbeuger', wade: 'wade',
  stoss: 'hipthrust bruecke', kick: 'kickback', auf: 'abduktion abdstehend', zu: 'adduktion', huefte: 'kreuzheben rdl swing', ruecken: 'hyper strecker superman',
  rollen: 'crunchmaschine crunch kabelcrunch', beine: 'beinheben beinliegend', halten: 'plank roller bergsteiger', drehen: 'dreh pallof', ausdauer: 'lauf stair cross rad ruder',
}).flatMap(([b, l]) => l.split(' ').map(m => [m, b])));
// Wie nah sich zwei Bewegungen sind, 1 ist gleich. Was hier nicht steht, hat fast nichts miteinander zu tun.
const NAH = new Map(`druck schraeg .85|druck tief .7|schraeg tief .5|druck flieg .5|schraeg flieg .5|tief flieg .4|druck eng .5|tief eng .85|eng strecken .55|tief strecken .45|schraeg ueber .5|druck ueber .3
ueber vorn .45|ueber seit .4|vorn seit .3|seit hinten .3|hinten rudern .35|zug gestreckt .6|zug rudern .55|gestreckt rudern .4
beuge schritt .75|beuge knie .5|schritt knie .4|beuge stoss .35|schritt stoss .45|schritt kick .45|stoss kick .65|stoss huefte .6|kick huefte .45|huefte ruecken .6|huefte beuger .5|stoss ruecken .4|stoss beuger .3|kick auf .35
rollen beine .65|rollen halten .35|beine halten .35|drehen halten .5|rollen drehen .3|beine drehen .25`.split(/[|\n]/).flatMap(z => { const [a, b, x] = z.split(' '); return [[`${a} ${b}`, +x], [`${b} ${a}`, +x]]; }));
export function bewegung(u) {
  const b = u.art === 'cardio' ? 'ausdauer' : BEWEGUNG[muster(u.wie || u.id)] || null; if (b !== 'druck') return b;
  return u.prim[0] === 'tr' ? 'eng' : [...u.prim, ...u.sek][1] === 'sv' ? 'schraeg' : b; // enge Liegestütze sind für den Trizeps, schräges Drücken trifft die vordere Schulter stärker
}
const naehe = (a, b) => !a || !b ? 0.5 : a === b ? 1 : NAH.get(`${a} ${b}`) ?? 0.1;

// Wie stark jeder Muskel arbeitet: Hauptmuskeln voll, Nebenmuskeln weniger. Der Vergleich gibt 1 für genau die gleiche Mischung.
const last = u => new Map([...u.prim.map((m, i) => [m, i ? 0.8 : 1]), ...u.sek.map((m, i) => [m, Math.max(0.15, 0.45 - i * 0.1)])]);
export function muskelnah(a, b) {
  const x = last(a), y = last(b), n = l => Math.sqrt([...l.values()].reduce((s, v) => s + v * v, 0)); if (!x.size || !y.size) return 0;
  return [...x].reduce((s, [m, v]) => s + v * (y.get(m) || 0), 0) / n(x) / n(y);
}

/* ---------- Gerät und Ort ---------- */
// Zu jedem Gerät mit Scheiben (Hammer Strength) das normale mit Gewichtsblock und Stift. Es steht beim Tauschen immer ganz oben, denn nicht jedes Studio hat beide.
export const BLOCK = Object.fromEntries('brust brust|schraeg schraeg|negativ negativ|breit brust|schulter schulter|lat lat|highrow lat|lowrow rudern|rudern rudern|tbar rudern|dips dippresse|shrug ka-shrug|presse presse|hack presse|vsquat presse|belt presse|beuger beugersitz|wade wadesitz|glute glute'.split('|').map(z => { const [a, b] = z.split(' '); return [`hs-${a}`, b.includes('-') ? b : `ma-${b}`]; }));
const GERAETE = ['hs', 'ma', 'ka', 'mp', 'lh', 'kh', 'ca', 'ei'], BRAUCHT = ['kg-klimm', 'kg-chin', 'kg-dips', 'kg-beinheben', 'kg-knieheben', 'kg-hyper', 'kg-roller', 'kg-trx', 'kg-swing'];
export const ohneGeraet = u => !!u.ohne || !GERAETE.includes(u.gruppe) && !BRAUCHT.includes(u.id);
export const passtZuOrt = (u, ort) => ort === 'studio' || u.gruppe === 'ei' || ohneGeraet(u) || ort === 'zuhause' && u.gruppe === 'kh';
// Ohne Angabe im Plan: Kommt alles darin ohne Studio aus, dann wird zu Hause trainiert
export const ortVon = (plan, U) => plan?.wunsch?.ort || (l => l.length && l.every(u => passtZuOrt(u, 'zuhause') && u.gruppe !== 'ei') ? 'zuhause' : 'studio')((plan?.tage || []).flatMap(t => t.ueb.map(p => U(p.id))));
// Was sich einen Platz teilt, hilft nicht, wenn er besetzt ist
const PLATZ = { 'ma-lat': 'latzug', 'ma-lateng': 'latzug', 'ka-lat1': 'latzug', 'ka-rudern': 'ruderzug', 'ka-ruderbreit': 'ruderzug', 'ka-ruder1': 'ruderzug' };
const platz = u => PLATZ[u.id] || (['ka', 'mp'].includes(u.gruppe) ? u.gruppe : u.id);
// Klimmzüge und Dips: Am Anfang gehen davon oft keine fünf. Kettlebell Swings brauchen erst Technik. 1 ist schwer, 0 geht auch am Anfang.
const schwer = u => u.id === 'kg-swing' ? 1 : u.art !== 'zusatz' || u.gruppe === 'ei' ? 0 : u.von < 8 ? 1 : u.von < 10 && u.bis < 16 ? 0.4 : 0, stange = u => u.gruppe === 'lh' && u.pauseAlt >= 150;
// Was man noch nie gemacht hat: Kabel und Kurzhanteln sind schnell bereit, die Langhantel braucht Scheiben und Übung, TRX oder Kettlebell hat nicht jedes Studio.
// Eine Kurzhantel vor der Brust ist für die Beine schnell zu leicht.
const NEU = { ka: 0.03, kh: 0.03, lh: -0.06, kg: -0.05 }, neuWert = u => (NEU[u.gruppe] ?? 0) - (stange(u) ? 0.06 : u.gruppe === 'kh' && bewegung(u) === 'beuge' ? 0.1 : 0.2 * schwer(u));
// Wer neu trainiert, bekommt zuerst geführte Geräte
const FREI = { ma: 0, ca: 0, ei: 0, hs: 0.05, ka: 0.05, kh: 0.1, mp: 0.1, lh: 0.3 }, neulingAbzug = u => (FREI[u.gruppe] ?? 0.12) + (stange(u) || u.art === 'hilfe' ? 0.15 : 0.5 * schwer(u));

/* ---------- Die besten zuerst ---------- */
// alt: die alte Übung, alle: was es gibt (ohne Ausgeblendetes), heute: Kennungen, die schon dran sind, war: Map Kennung → letzte Einheit
export function ersatz(alt, alle, { heute = [], war = new Map(), neuling = false, ort = 'studio', n = 5 } = {}) {
  const b = bewegung(alt), da = alle.filter(u => u.id !== alt.id && !heute.includes(u.id) && passtZuOrt(u, ort) && (u.art === 'cardio') === (alt.art === 'cardio'));
  const punkte = u => {
    const cardio = alt.art === 'cardio', m = cardio ? 1 : muskelnah(alt, u), k = naehe(b, bewegung(u)), zaehlt = x => !['zeit', 'cardio'].includes(x.art);
    return { u, m, k, p: m + 0.7 * k + (muster(u.id) && muster(u.id) === muster(alt.id) ? 0.05 : 0)
      + (war.has(u.id) ? 0.15 : neuWert(u) - (neuling ? neulingAbzug(u) : 0))
      - (cardio || u.prim[0] === alt.prim[0] ? 0 : 0.1) - (zaehlt(u) && zaehlt(alt) ? Math.min(0.08, Math.max(0, Math.abs(u.von - alt.von) - 2) * 0.015) : 0)
      - (platz(u) === platz(alt) ? 0.45 : u.gruppe === alt.gruppe ? { kh: 0.12, lh: 0.15 }[u.gruppe] ?? 0.05 : 0)
      - (ort === 'studio' && ohneGeraet(u) && !ohneGeraet(alt) ? 0.35 : 0) };
  };
  const reihe = l => { // Nicht dreimal das gleiche Gerät: Jede Art zieht ein wenig ab, wenn sie schon dabei ist
    const r = []; l = l.map(punkte);
    while (l.length && r.length < n) { const wert = x => x.p - 0.1 * r.filter(y => y.u.gruppe === x.u.gruppe).length - (r.some(y => platz(y.u) === platz(x.u)) ? 0.2 : 0), best = l.reduce((a, x) => wert(x) > wert(a) + 1e-9 ? x : a); r.push(best); l = l.filter(x => x !== best); }
    return r;
  };
  if (alt.art === 'cardio') return { l: reihe(da) };
  // gut: ersetzt die alte Übung wirklich. rest: gleicher Hauptmuskel, aber eine andere Bewegung
  const gut = [], rest = [], schwerNeu = u => (schwer(u) === 1 || stange(u)) && !war.has(u.id);
  for (const u of da) { const x = punkte(u); if (x.m < 0.55) continue; if (x.k >= 0.4 && x.p >= 0.98 && (u.prim.includes(alt.prim[0]) || alt.prim.includes(u.prim[0]))) gut.push(u); else if (x.k >= 0.25 && u.prim.includes(alt.prim[0]) && !schwerNeu(u)) rest.push(u); }
  // Der vierte und fünfte Vorschlag nur, wenn er mithalten kann. Bleibt fast nichts übrig, dann lieber eine andere Bewegung als gar kein Vorschlag.
  const l = reihe(gut).filter((x, i, a) => i < 3 || x.p >= a[0].p - 0.5); if (l.length < 2) l.push(...reihe(rest).slice(0, 3 - l.length));
  const block = ort === 'studio' && da.find(u => u.id === BLOCK[alt.id]); if (block) l.splice(0, l.length, punkte(block), ...l.filter(x => x.u !== block).slice(0, Math.max(0, n - 1)));
  if (l.length) return { l };
  // Für manche Muskeln gibt es kein zweites Gerät, zum Beispiel für die Adduktoren. Dann Übungen, die ihn wenigstens mitnehmen.
  return { l: reihe(da.filter(u => u.sek.includes(alt.prim[0]))).slice(0, 3), nebenbei: true };
}

/* ---------- Kurzer Grund und vorsichtiges Gewicht ---------- */
const WO = { ka: 'am Kabel', mp: 'an der Multipresse', lh: 'mit der Langhantel', kh: 'mit der Kurzhantel', ei: 'an deinem eigenen Gerät' }, MASCHINE = ['ma', 'hs'];
const wo = (alt, u) => platz(u) === platz(alt) ? 'am selben Gerät' : MASCHINE.includes(u.gruppe) ? MASCHINE.includes(alt.gruppe) ? 'an einer anderen Maschine' : 'an der Maschine' : u.art === 'sz' ? 'mit der SZ-Stange' : ohneGeraet(u) ? ohneGeraet(alt) ? '' : 'ohne Gerät' : WO[u.gruppe] || '';
export function grund(alt, x, nebenbei) {
  if (x.u.art === 'cardio') return 'Auch gut für die Ausdauer';
  if ((x.u.wie || x.u.id) === (alt.wie || alt.id)) return 'Dieselbe Maschine in einem anderen Studio';
  const w = wo(alt, x.u); return [nebenbei ? 'Der Muskel arbeitet hier mit' : x.k === 1 ? 'Gleiche Bewegung' : x.k < 0.6 ? 'Gleicher Muskel, andere Bewegung' : 'Gleicher Muskel', w].filter(Boolean).join(', ');
}
// Ein Startgewicht nur, wenn die Zahlen vergleichbar sind: gleiche Hantel, gleicher Hauptmuskel, gleiche Bewegung. Maschinen und Kabel übersetzen jede anders.
// Höchstens drei Viertel der alten Kraft und drei Wiederholungen Luft, dann abgerundet auf ein Gewicht, das es gibt.
export function startwert(alt, u, saetze, g = {}) {
  if (!['kh', 'lh', 'mp'].includes(u.gruppe) || alt.gruppe !== u.gruppe || alt.art !== u.art || alt.prim[0] !== u.prim[0] || naehe(bewegung(alt), bewegung(u)) < 0.85) return null;
  const kraft = Math.max(0, ...(saetze || []).filter(s => s.kg > 0 && s.w > 0).map(s => s.kg * (1 + Math.min(s.w, 15) / 30))), ziel = kraft * 0.75 / (1 + (u.bis + 3) / 30), G = gewichte(u, g);
  let kg = G.min; if (!(kg > 0) || kg > ziel) return null;
  for (let i = 0; i < 400; i++) { const x = G.mehr(kg); if (x == null || x > ziel) break; kg = x; }
  return kg;
}
