// Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren: Richtwerte, Texte und Anzeige.
// Ein fehlender Wert ist nicht 0. Die Summen aus logik.js merken sich darum in `ohne`, wie viele kcal keine Angabe haben.
import { MEHR, addiere, naehr, fmt } from './logik.js';

/* ---------- Richtwerte ---------- */
// Hier ändern, wenn es neue Empfehlungen gibt. fest: Gramm am Tag, jeKcal: Gramm je 1.000 kcal, jung: andere Werte bis einschließlich diesem Alter.
export const RICHT = {
  b: {
    name: 'Ballaststoffe', art: 'mindestens', regel: { fest: 30 }, jung: [{ bis: 5, fest: 15 }, { bis: 9, fest: 21 }, { bis: 17, fest: 25 }],
    was: 'Ballaststoffe sind Pflanzenfasern, die dein Darm kaum verdauen kann. Sie machen länger satt.',
    kurz: 'Mindestens so viel am Tag tut deiner Verdauung gut, etwas mehr ist völlig in Ordnung.',
    tipp: 'Greif zu Vollkorn, Bohnen, Gemüse und Obst, steigere dich langsam und trink genug dazu.',
    woher: '30 g für Erwachsene empfiehlt die Deutsche Gesellschaft für Ernährung. Die Werte für Kinder und Jugendliche kommen von der Weltgesundheitsorganisation.',
    quellen: [
      { titel: 'Max Rubner-Institut: Wissenschaftliche Einordnung Ballaststoffe, mit dem DGE-Wert (Juni 2026)', url: 'https://www.mri.bund.de/fileadmin/MRI/Veroeffentlichungen/Wissenschaftliche_Einordnung/2026-06-Ballaststoffe_Einordnung_bfrei.pdf' },
      { titel: 'WHO: Leitlinien zu Fetten und Kohlenhydraten, mit Werten für Kinder (17.07.2023)', url: 'https://www.who.int/news/item/17-07-2023-who-updates-guidelines-on-fats-and-carbohydrates' },
    ],
  },
  z: {
    name: 'Zucker', art: 'hoechstens', regel: { fest: 50 }, jung: [{ bis: 17, jeKcal: 25, max: 50 }],
    was: 'Zucker gehört zu den Kohlenhydraten und ist dort schon mitgezählt.',
    kurz: 'Zucker aus purem Obst, Gemüse und Milchprodukten ohne Zusatz zählt hier nicht mit.',
    tipp: 'Am meisten sparst du bei Süßigkeiten, Saft und Limo, ganzes Obst darf gern bleiben.',
    woher: 'Die Weltgesundheitsorganisation empfiehlt weniger als 10 % der Kalorien aus zugesetztem Zucker, Honig und Saft, bei 2.000 kcal sind das 50 g. Noch besser wären unter 25 g. Bei Fertigprodukten steht nur der gesamte Zucker auf der Packung, darum kann die App dort nur schätzen. Die Angabe an einem einzelnen Lebensmittel zeigt immer den gesamten Zucker.',
    unter18: 'Unter 18 rechnet die App 10 % deiner Kalorien, höchstens 50 g.',
    quellen: [
      { titel: 'WHO: Leitlinie zur Zuckerzufuhr für Erwachsene und Kinder (2015)', url: 'https://www.who.int/publications/i/item/9789241549028' },
      { titel: 'DAG, DDG und DGE: Konsensuspapier zur Zuckerzufuhr in Deutschland (2018)', url: 'https://www.dge.de/fileadmin/dok/wissenschaft/stellungnahmen/Konsensuspapier_Zucker_DAG_DDG_DGE_2018.pdf' },
    ],
  },
  gf: {
    name: 'Gesättigte Fettsäuren', art: 'hoechstens', regel: { jeKcal: 11.1 }, jung: null,
    was: 'Das ist der Teil vom Fett, der vor allem in Butter, Sahne, Käse, Wurst, Gebäck und Kokosfett steckt. Beim Fett ist er schon mitgezählt.',
    kurz: 'Höchstens ein Zehntel deiner Kalorien sollte aus gesättigten, meist tierischen Fetten kommen.',
    tipp: 'Nimm öfter Rapsöl statt Butter und Nüsse oder Hülsenfrüchte statt Wurst.',
    woher: 'Höchstens 10 % der Kalorien empfehlen die Deutsche Gesellschaft für Ernährung und die Weltgesundheitsorganisation.',
    quellen: [
      { titel: 'DGE: Fragen und Antworten zur Fettleitlinie, 2. Version', url: 'https://www.dge.de/gesunde-ernaehrung/faq/fettleitline/' },
      { titel: 'WHO: Leitlinien zu Fetten und Kohlenhydraten (17.07.2023)', url: 'https://www.who.int/news/item/17-07-2023-who-updates-guidelines-on-fats-and-carbohydrates' },
    ],
  },
  s: {
    name: 'Salz', art: 'hoechstens', regel: { fest: 6 }, jung: [{ bis: 3, fest: 2.8 }, { bis: 6, fest: 3.3 }, { bis: 10, fest: 4.3 }, { bis: 17, fest: 5 }],
    was: 'Dein Körper braucht etwas Salz. Zu viel davon kann auf Dauer den Blutdruck erhöhen.',
    kurz: 'Gemeint ist das ganze Salz am Tag, auch das versteckte in Brot, Wurst, Käse und Fertigessen.',
    tipp: 'Am meisten bringt weniger Wurst und Fertigessen, dazu Kräuter und beim Salzen Jodsalz.',
    woher: '6 g für Erwachsene empfiehlt die Deutsche Gesellschaft für Ernährung. Die Werte für Kinder und Jugendliche kommen von der europäischen Lebensmittelbehörde EFSA.',
    quellen: [
      { titel: 'DGE: Fragen und Antworten zu Speisesalz', url: 'https://www.dge.de/gesunde-ernaehrung/faq/speisesalz/' },
      { titel: 'EFSA: Referenzwerte für Natrium, mit Werten für Kinder und Jugendliche (2019)', url: 'https://www.efsa.europa.eu/en/efsajournal/pub/5778' },
    ],
  },
};
export const FOLGE = Object.keys(RICHT);
const KURZ = { b: 'Ballaststoffe', z: 'Zucker', gf: 'gesättigtes Fett', s: 'Salz' }, OHNE_ZIEL = 2000, glatt = w => w >= 50 ? Math.round(w / 5) * 5 : w < 10 ? Math.round(w * 10) / 10 : Math.round(w);
// Ohne Kalorienziel gilt der übliche Bezug von 2.000 kcal
export function richtwerte({ kcal, alter, g } = {}) { // g (m oder w) macht bisher keinen Unterschied
  const E = kcal > 0 ? kcal : OHNE_ZIEL;
  return Object.fromEntries(FOLGE.map(k => {
    const R = RICHT[k], r = alter > 0 && R.jung?.find(x => Math.floor(alter) <= x.bis) || R.regel, w = Math.min(r.fest ?? r.jeKcal * E / 1000, r.max ?? Infinity);
    return [k, { art: R.art, wert: glatt(w), jeKcal: r.jeKcal, kcal: E, standard: !(kcal > 0), bis: r.bis }];
  }));
}

/* ---------- Werte eines Lebensmittels ---------- */
// Was gespeichert wird: die vier Hauptwerte immer, die anderen nur, wenn sie bekannt sind
export const fuerEintrag = p => ({ kcal: p.kcal || 0, e: p.e || 0, k: p.k || 0, f: p.f || 0, ...Object.fromEntries(MEHR.filter(k => p[k] >= 0 && p[k] != null).map(k => [k, p[k]])) });
// Fehlende Werte aus derselben Quelle dazunehmen, aber nur, wenn es noch dasselbe Produkt ist
export function ergaenzt(p, q) {
  if (!q || MEHR.every(k => p[k] != null) || Math.abs((p.kcal || 0) - (q.kcal || 0)) > 3 || ['e', 'k', 'f'].some(k => Math.abs((p[k] || 0) - (q[k] || 0)) > 0.6)) return p;
  return { ...p, ...Object.fromEntries(MEHR.filter(k => p[k] == null && q[k] != null).map(k => [k, q[k]])) };
}
// Freiwillige Angaben von Hand prüfen. Leer bleibt unbekannt.
export function pruefe(p, einheit = 'g') {
  const r = {};
  for (const k of FOLGE) {
    const v = p[k]; if (v == null) continue;
    if (!(v >= 0 && v <= 100)) return { fehler: `Prüf die Angabe für ${RICHT[k].name}. Gemeint sind Gramm je 100 ${einheit}. Weißt du sie nicht, lass das Feld leer.` };
    if (k === 'z' && v > p.k) return { fehler: 'Zucker gehört zu den Kohlenhydraten und kann nicht mehr sein als sie.' };
    if (k === 'gf' && v > p.f) return { fehler: 'Gesättigte Fettsäuren gehören zum Fett und können nicht mehr sein als das ganze Fett.' };
    r[k] = v;
  }
  return { p: r };
}

/* ---------- Zucker, der nicht zur Grenze zählt ---------- */
// Gemeint ist freier Zucker. Aus der Liste zählen Obst (F), Gemüse (G) und Milchprodukte (M) ohne Zusatz nicht mit.
// Bei Marken und eigenen Einträgen ist es eine Schätzung: Milchprodukt ohne Geschmack und höchstens 6 g Zucker je 100 g.
const ZUSATZ = /(?<!un)ge(süßt|zuckert)|saft|nektar|sirup|soße|grütze|riegel|schnitte|chips|kandiert|konfitüre/i;
const MILCH_ZUSATZ = /(?<!un)ge(süßt|zuckert)|zucker|frucht|schoko|kakao|vanille|aromat|honig|pudding|karamell|erdbeer|himbeer|kirsch|pfirsich|banane|mango|stracciatella|müsli/i;
const MILCH = /milch|joghurt|jogurt|skyr|quark|kefir|buttermilch|körniger frischkäse|hüttenkäse/i;
const OHNE_MILCH = /hafer|soja|mandel|reis|kokos|schokolade|eis\b/i;
export function ohneNatur(p, name = '', code = '') {
  const g = code[0];
  const natur = g === 'F' || g === 'G' ? !ZUSATZ.test(name) : g === 'M' ? !MILCH_ZUSATZ.test(name)
    : !code && p.z <= 6 && MILCH.test(name) && !MILCH_ZUSATZ.test(name) && !OHNE_MILCH.test(name);
  return natur ? { ...p, z: 0 } : p;
}

/* ---------- Anzeige ---------- */
const TEIL = 0.1; // ab diesem Anteil ohne Angabe steht „mindestens“ dabei
const rund = (k, v) => { const f = v < 1 && k === 's' ? 100 : v < 10 ? 10 : 1; return Math.round(v * f) / f; };
export const gramm = (k, v) => `${fmt(rund(k, v), 2)} g`;
export const luecke = (s, k) => s.kcal > 0 ? s.ohne[k] / s.kcal : 0;
// art: genau, mindestens (ein spürbarer Teil fehlt) oder leer (keine brauchbare Angabe)
export function anzeige(k, s, r) {
  const v = rund(k, s[k]), l = luecke(s, k), art = l > 0.999 || l > TEIL && !v ? 'leer' : l > TEIL ? 'mindestens' : 'genau', hoch = r.art === 'hoechstens', voll = art !== 'leer' && (hoch ? v > r.wert : v >= r.wert);
  return { art, v, hoch, ueber: hoch && voll, da: !hoch && voll, rest: rund(k, Math.abs(r.wert - v)), breit: art === 'leer' ? 0 : Math.min(100, Math.round(v / r.wert * 100)), text: art === 'leer' ? '–' : gramm(k, v), ziel: `${hoch ? 'bis ' : ''}${fmt(r.wert, 1)} g`, farbe: hoch ? voll ? 'var(--gelb2)' : 'var(--stahl)' : 'var(--gruen2)' };
}
// Ein freundlicher Satz zum Stand. tag: ein einzelner Tag, sonst der Schnitt
export function satz(a, tag) {
  const n = `${fmt(a.rest, 2)} g`, offen = a.art === 'mindestens';
  if (a.art === 'leer') return tag ? 'Dazu fehlt bei deinen Einträgen die Angabe.' : 'Dafür fehlen noch zu viele Angaben.';
  if (a.hoch) return a.ueber ? `${n} über dem Richtwert.${tag ? ' Ein einzelner Tag macht nichts, auf den Schnitt kommt es an. Für deine Flammen zählt nur, dass du einträgst.' : ''}` : offen ? 'Bis jetzt unter dem Richtwert, ein Teil ist aber unbekannt.' : a.rest ? `Passt, bis zum Richtwert ist noch Platz für ${n}.` : 'Passt, genau am Richtwert.';
  return a.da ? 'Geschafft, das Ziel ist erreicht.' : `Noch ${n} bis zum Ziel.${offen ? ' Vielleicht auch weniger, denn ein Teil ist unbekannt.' : ''}`;
}
// Eine Zeile für alle vier: nur, was über dem Richtwert liegt
export function kurz(s, richt) {
  const l = FOLGE.map(k => ({ k, ...anzeige(k, s, richt[k]) })), hoch = l.filter(a => a.ueber);
  return hoch.length ? hoch.map(a => `<span class="hoch">${RICHT[a.k].name} ${a.text}, Richtwert ${a.ziel}</span>`).join('') : l.some(a => a.art !== 'genau') ? 'Soweit bekannt, nichts zu viel' : 'Nichts zu viel';
}
const wert = a => `${a.art === 'mindestens' ? '<small>mind.</small> ' : ''}${a.text}`;
export const spur = a => `<span class="spur"><i style="width:${a.breit}%;background:${a.farbe}"></i></span>`;
// Vier Felder zum Antippen. d: der Tag oder leer für den Schnitt
export const felder = (s, richt, d = '') => `<div class="nwerte">${FOLGE.map(k => { const a = anzeige(k, s, richt[k]); return `<button data-a="naehrwert" data-k="${k}" data-d="${d}" aria-label="${RICHT[k].name}, ${a.art === 'leer' ? 'keine Angabe' : `${a.art === 'mindestens' ? 'mindestens ' : ''}${a.text}`}. Richtwert ${a.hoch ? 'höchstens' : 'mindestens'} ${fmt(richt[k].wert, 1)} g. Mehr dazu"><span class="n">${RICHT[k].name}</span>${spur(a)}<span class="w"><b>${wert(a)}</b><span>${a.ziel}</span></span></button>`; }).join('')}</div>`;
// Zweite Reihe unter kcal, Eiweiß, Kohlenhydraten und Fett. Nimmt eine Portion oder eine Summe.
export const zeile = n => ['z', 'gf', 'b', 's'].map(k => { const l = n.ohne ? luecke(n, k) : n[k] == null ? 1 : 0; return `<div class="nk">${l > 0.999 ? '<span role="img" aria-label="keine Angabe">–</span>' : `${l > TEIL ? '<i>mind.</i> ' : ''}${fmt(rund(k, n[k]), 2)}`}<small>${KURZ[k]}</small></div>`; }).join('');

/* ---------- Auswerten ---------- */
export const reicht = (s, k) => s.kcal > 0 && luecke(s, k) <= TEIL;
// Einträge { n, g, p } nach ihrem Beitrag am Tag, gleiche Lebensmittel zusammengezählt
export function beitraege(l, k, tage = 1) {
  const m = new Map(), fehlt = new Map();
  for (const e of l) {
    const x = naehr(e.p, e.g), s = `${e.n}|${e.marke || ''}`; if (x[k] == null) { if (x.kcal > 0) fehlt.set(s, e.n); continue; }
    const a = m.get(s) || { n: e.n, eh: e.eh || 'g', g: 0, v: 0 }; a.g += e.g; a.v += x[k] / tage; m.set(s, a);
  }
  return { top: [...m.values()].filter(a => rund(k, a.v) > 0).sort((a, b) => b.v - a.v).slice(0, 3), fehlt: [...fehlt.values()] };
}
// Schnitt über mehrere Tage. Zählt nur Tage, an denen die Angabe fast vollständig ist, und erst ab drei davon.
export function schnitt(tage, mind = 3) {
  const r = { kcal: tage.length ? addiere(tage).kcal / tage.length : 0, ohne: {}, tage: {} };
  for (const k of MEHR) { const t = tage.filter(x => reicht(x, k)), da = t.length >= mind; r.tage[k] = t.length; r[k] = da ? t.reduce((a, x) => a + x[k], 0) / t.length : 0; r.ohne[k] = da ? 0 : r.kcal; }
  return r;
}

/* ---------- Getränke in ml oder Gramm ---------- */
// Trinkbar ist, was je 100 ml angegeben ist, und Milch, Saft und Getränke aus der Lebensmittelliste. tr merkt sich das am Eintrag, wenn die Einheit gewechselt wurde.
const FLUESSIG = /^(milch |vollmilch |h-(voll)?milch |rohmilch|buttermilch$|buttermilch |kefir |sahnekefir |süßmolke|sauermolke|(schaf|ziegen|stuten)milch( |$)|milchmischgetränk|milchshake|molkegetränk)|(saft|nektar|drink|getränk|schorle)\b/i, FEST = /^(?!.*\(getränk\)).*(pulver|konzentrat|extrakt|bohne|blätter|geröstet|teeblatt)/i, VORN = n => (n || '').split(/,| mit | aus | im | in /)[0];
export const trinkbar = x => !!x && (x.tr === 1 || x.einheit === 'ml' || !!x.c && !FEST.test(x.n || '') && (/^[NP]/.test(x.c) || FLUESSIG.test(VORN(x.n)) && !/salat|käse|camembert|getränkt/i.test(x.n)));
// Gramm je ml aus den Nährwerten: Zucker und Eiweiß machen schwerer, Fett und Alkohol leichter. Milch kommt so auf 1,03, Cola auf 1,04, Öl auf 0,92.
export function dichte(p = {}) {
  const k = p.k || 0, e = p.e || 0, f = p.f || 0; if (f > 80) return 0.92;
  const alk = Math.max(0, ((p.kcal || 0) - 4 * k - 4 * e - 9 * f) / 7), milch = e > 0.8 && k > 1 ? 0.004 : 0;
  return Math.round(Math.min(1.4, Math.max(0.78, 1 + 0.0039 * k + 0.0027 * e - 0.0008 * f - (alk > 1 ? 0.0017 * alk : 0) + milch)) * 1000) / 1000;
}
// Dasselbe Getränk mit Angaben je 100 g statt je 100 ml und umgekehrt. Menge, Portion und Packung gehen mit.
export function inEinheit(x, eh) {
  const von = x.einheit || 'g'; if (von === eh || !trinkbar(x)) return x;
  const d = dichte(x.p), je = eh === 'g' ? 1 / d : d, menge = eh === 'g' ? d : 1 / d, rund = (v, n) => Math.round(v * 10 ** n) / 10 ** n;
  return { ...x, einheit: eh, tr: 1, p: Object.fromEntries(Object.entries(x.p).map(([k, v]) => [k, typeof v === 'number' ? rund(v * je, 3) : v])), ...(x.pg > 0 ? { pg: rund(x.pg * menge, 0) } : {}), ...(x.ganz > 0 ? { ganz: rund(x.ganz * menge, 0) } : {}) };
}
export const mengeIn = (g, x, eh) => { const von = x.einheit || 'g'; return von === eh ? g : Math.round(g * (eh === 'g' ? dichte(x.p) : 1 / dichte(x.p))); };
