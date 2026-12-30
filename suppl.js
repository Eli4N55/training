// Supplemente: was es gibt, was heute dran ist, was noch offen ist und der Verlauf. Reine Rechenlogik ohne Oberfläche, auch für die Tests.
import { iso, vonIso, plus, wtag, fmt, KURZ } from './logik.js';

/* ---------- Bekannte Supplemente ---------- */
// Mengen gelten für gesunde Erwachsene, hoechst ist der Richtwert der Behörden. Geprüft im Dezember 2026. Dazu je nach Mittel: je = worauf sich die Menge
// bezieht, bedarf = nur an Trainingstagen und ohne Uhrzeit, offen = keine Menge vorschlagen, jung = Kurztext für unter 18, ab und mehr = Hinweis über dem Richtwert, satz = Mengensatz
// DATEN-ANFANG
const QUELLEN = [
  { titel: 'DGE, Arbeitsgruppe Sporternährung: Sicherheit von Nahrungsergänzung im Sport (2020)', url: 'https://www.dge.de/fileadmin/dok/gesunde-ernaehrung/gezielte-ernaehrung/sportler-innen/EU02_2020_M90_M98.pdf' },
  { titel: 'EU-Verordnung 432/2012: zugelassene Aussagen, geprüft von der EFSA', url: 'https://eur-lex.europa.eu/legal-content/DE/TXT/HTML/?uri=CELEX:02012R0432-20250820' },
  { titel: 'ISSN: Positionspapier zu Kreatin (2017)', url: 'https://jissn.biomedcentral.com/articles/10.1186/s12970-017-0173-z' },
  { titel: 'BfR: Fragen und Antworten zu Omega-3-Fettsäuren (2026)', url: 'https://www.bfr.bund.de/fragen-und-antworten/thema/omega-3-fettsaeuren-wichtig-aber-in-massen/' },
  { titel: 'BfR: Omega-3-Präparate und Vorhofflimmern (2023)', url: 'https://www.bfr.bund.de/cm/343/praeparate-mit-omega-3-fettsaeuren-koennen-bei-herzpatienten-das-risiko-fuer-vorhofflimmern-erhoehen.pdf' },
  { titel: 'EMA: Sicherheitshinweis zu Omega-3-Arzneimitteln (2023)', url: 'https://www.ema.europa.eu/system/files/documents/dhpc/direct-healthcare-professional-communication-dhpc-omega-3-acid-ethyl-ester-medicines-dose-dependent_en.pdf' },
  { titel: 'BfR: Tabelle der Höchstmengen für Nahrungsergänzungsmittel', url: 'https://www.bfr.bund.de/cm/343/hoechstmengenempfehlungen-des-bfr.pdf' },
  { titel: 'AIS (Australisches Sportinstitut): Eisen richtig einnehmen', url: 'https://www.ausport.gov.au/ais/nutrition/supplements/group_a/medical-supplements2/iron/how-and-when-do-i-use-it' },
  { titel: 'BfR: Stellungnahme 006/2024 zu den neuen Höchstmengen', url: 'https://www.bfr.bund.de/cm/343/aktualisierte-hoechstmengenvorschlaege-fuer-vitamine-und-mineralstoffe-in-nahrungsergaenzungsmitteln-und-angereicherten-lebensmitteln-2024.pdf' },
  { titel: 'BfR: Höchstmengenvorschläge für Zink', url: 'https://www.bfr.bund.de/cm/343/hoechstmengenvorschlaege-fuer-zink-in-lebensmitteln-inklusive-nahrungsergaenzungsmitteln.pdf' },
];
export const ARTEN = [
  { id: 'kreatin', name: 'Kreatin', menge: 3, einheit: 'g', von: 3, bis: 5, hoechst: 3, zeit: '06:00', beleg: 'gut', ab18: true, mehr: 'Behörden nennen 3 g am Tag, Sportstudien nutzen 3 bis 5 g.', quellen: [0, 1, 2].map(i => QUELLEN[i]),
    wofuer: 'Etwas mehr Leistung bei kurzen, harten Sätzen und Sprints. Wirkt nur mit regelmäßigem Training und nicht bei jedem gleich gut.',
    einnahme: 'Jeden Tag, auch ohne Training, mit viel Wasser. Die Uhrzeit ist egal. Voll wirkt es nach etwa 4 Wochen, Ladephase unnötig.',
    vorsicht: 'Nur mit Arzt bei Nierenproblemen, in Schwangerschaft und Stillzeit und unter 18. Behörden nennen 3 g am Tag, Sportstudien 3 bis 5 g.' },
  { id: 'omega3', name: 'Omega-3 (EPA und DHA)', menge: 250, einheit: 'mg', von: 250, bis: 1000, hoechst: 1500, zeit: '12:30', beleg: 'mittel', ab18: true, quellen: [3, 4, 5, 1].map(i => QUELLEN[i]),
    wofuer: 'Kann sinnvoll sein, wenn du kaum Fisch isst. Gesunde, die ein- bis zweimal pro Woche fetten Fisch essen, brauchen es laut BfR nicht.',
    einnahme: 'Zu einer Mahlzeit. Zähle EPA und DHA zusammen, nicht die ganze Ölmenge. In den höchstens 1.500 mg am Tag ist Fisch schon drin.',
    vorsicht: 'Bei Herzkrankheit oder Blutverdünnern nur mit Arzt. Ab etwa 1,8 g am Tag kann bei Herzkranken Vorhofflimmern häufiger werden.' },
  { id: 'magnesium', name: 'Magnesium', menge: 200, einheit: 'mg', von: 100, bis: 250, hoechst: 250, zeit: '20:30', beleg: 'nur bei Mangel', ab18: false, quellen: [6, 0].map(i => QUELLEN[i]),
    wofuer: 'Bringt vor allem etwas, wenn du zu wenig mit dem Essen aufnimmst. Vollkorn, Nüsse und Hülsenfrüchte liefern viel davon.',
    einnahme: 'Auf zwei Portionen am Tag verteilen, zum Beispiel morgens und abends. Zum Essen verträgt es der Magen meist besser.',
    vorsicht: 'Ab etwa 300 mg extra am Tag droht Durchfall. Nur mit Arzt bei kranken Nieren und unter 15. Abstand zu manchen Antibiotika.' },
  { id: 'calcium', name: 'Calcium', menge: 500, einheit: 'mg', von: 250, bis: 500, hoechst: 500, zeit: '12:30', beleg: 'nur bei Mangel', ab18: false, jung: 'Nur sinnvoll, wenn du kaum Milchprodukte, grünes Gemüse und calciumreiches Mineralwasser zu dir nimmst.', quellen: [6, 0, 7].map(i => QUELLEN[i]),
    wofuer: 'Nur sinnvoll, wenn du die 1.000 mg am Tag nicht mit Milchprodukten, grünem Gemüse und Mineralwasser schaffst.',
    einnahme: 'Zu einer Mahlzeit. Halte mindestens eine Stunde Abstand zu Eisen, denn Calcium bremst die Aufnahme von Eisen.',
    vorsicht: 'Nur mit Arzt bei Nierensteinen, kranken Nieren und unter 15. Zu Schilddrüsentabletten mindestens 2, besser 4 Stunden Abstand, auch zu manchen Antibiotika.' },
  { id: 'eisen', name: 'Eisen', menge: 6, einheit: 'mg', von: 3, bis: 6, hoechst: 6, zeit: '06:30', beleg: 'nur bei Mangel', ab18: true, offen: true, mehr: 'So viel nur, wenn dein Arzt es verordnet hat.', quellen: [6, 7, 0].map(i => QUELLEN[i]),
    wofuer: 'Nur bei nachgewiesenem Mangel, das zeigt der Blutwert Ferritin. Ohne Mangel bringt es dir nichts und kann sogar schaden.',
    einnahme: 'Morgens mit Vitamin C, zum Beispiel Orangensaft. Eine Stunde davor und danach kein Kaffee, kein Tee, keine Milch, kein Calcium.',
    vorsicht: 'Nur mit Blutwert und Arzt, besonders Männer, Schwangere, Frauen nach den Wechseljahren und unter 18. Der Arzt legt die Dosis fest. Zu Schilddrüsentabletten mindestens 2, besser 4 Stunden Abstand.' },
  { id: 'vitamind', name: 'Vitamin D3', menge: 20, einheit: 'µg', von: 10, bis: 20, hoechst: 20, zeit: '07:30', beleg: 'nur bei Mangel', ab18: false, quellen: [6, 0].map(i => QUELLEN[i]),
    wofuer: 'Sinnvoll, wenn du wenig in die Sonne kommst, vor allem im Winter. Sonst bildet deine Haut das meiste selbst.',
    einnahme: 'Zu einer Mahlzeit mit etwas Fett. 20 µg sind 800 I.E., so steht es oft auf der Packung.',
    vorsicht: 'Hohe Dosen nur mit Blutwert und Arzt. Vorsicht bei Nierensteinen oder kranken Nieren. Unter 15 nur mit Arzt.' },
  { id: 'zink', name: 'Zink', menge: 5, einheit: 'mg', von: 5, bis: 6.5, hoechst: 6.5, zeit: '18:30', beleg: 'nur bei Mangel', ab18: true, quellen: [6, 9, 0].map(i => QUELLEN[i]),
    wofuer: 'Nur sinnvoll, wenn dir Zink fehlt, etwa bei sehr einseitigem Essen. Fleisch, Käse, Haferflocken und Nüsse liefern es auch.',
    einnahme: 'Zum Abendessen, denn auf leeren Magen wird manchen davon übel. Nicht zusammen mit Eisen nehmen.',
    vorsicht: 'Unter 18 nur mit Arzt, denn Jungen bekommen oft schon viel mit dem Essen. Dauerhaft zu viel stört den Kupferhaushalt. Bei Antibiotika vorher in der Apotheke fragen.' },
  { id: 'vitaminb12', name: 'Vitamin B12', menge: 10, einheit: 'µg', von: 4, bis: 25, hoechst: 25, zeit: '07:30', beleg: 'nur bei Mangel', ab18: false, quellen: [6].map(i => QUELLEN[i]),
    wofuer: 'Wichtig, wenn du vegan isst, denn Pflanzen liefern kaum B12. Mit Fleisch, Fisch, Milch und Eiern brauchst du es meist nicht.',
    einnahme: 'Die Uhrzeit ist egal. Am einfachsten jeden Tag zum Frühstück, dann vergisst du es nicht.',
    vorsicht: 'Müde oder Kribbeln? Erst den Blutwert prüfen lassen. Metformin und Säureblocker können B12 senken. Unter 15 nur mit Arzt.' },
  { id: 'vitaminc', name: 'Vitamin C', menge: 100, einheit: 'mg', von: 50, bis: 200, hoechst: 250, zeit: '06:30', beleg: 'nur bei Mangel', ab18: false, quellen: [6, 0, 7].map(i => QUELLEN[i]),
    wofuer: 'Meist unnötig, weil Obst und Gemüse genug liefern. Es hilft deinem Körper aber, Eisen besser aufzunehmen.',
    einnahme: 'Passt gut zur Eisentablette am Morgen. Ohne Eisen ist die Uhrzeit egal.',
    vorsicht: 'Nur mit Arzt bei Nierensteinen und unter 15. Ab etwa 3 g am Tag drohen Bauchweh und Durchfall. Viel könnte Trainingseffekte bremsen.' },
  { id: 'folsaeure', name: 'Folsäure', menge: 400, einheit: 'µg', von: 200, bis: 400, hoechst: 400, zeit: '07:30', beleg: 'gut', ab18: true, offen: true, ab: 200, satz: '400 µg am Tag nur bei Kinderwunsch und am Anfang der Schwangerschaft, sonst höchstens 200 µg.', mehr: 'Über 200 µg am Tag nur bei Kinderwunsch und am Anfang der Schwangerschaft.', quellen: [6, 8].map(i => QUELLEN[i]),
    wofuer: 'Empfohlen für Frauen mit Kinderwunsch und im ersten Drittel der Schwangerschaft. Für alle anderen meist unnötig.',
    einnahme: 'Die 400 µg am Tag gelten bei Kinderwunsch und am Anfang der Schwangerschaft. Für alle anderen nennt das BfR höchstens 200 µg.',
    vorsicht: 'Mit der Frauenärztin absprechen. Viel Folsäure kann einen B12-Mangel verdecken. Bei Epilepsie- oder Rheumamitteln Arzt fragen.' },
  { id: 'jod', name: 'Jod', menge: 100, einheit: 'µg', von: 50, bis: 100, hoechst: 100, zeit: '07:30', beleg: 'nur bei Mangel', ab18: false, quellen: [6, 3].map(i => QUELLEN[i]),
    wofuer: 'Sinnvoll, wenn du kein Jodsalz nutzt und kaum Fisch und Milch isst. Sonst reicht meist Jodsalz in der Küche.',
    einnahme: 'Die Uhrzeit ist egal, am einfachsten zum Frühstück. Steckt Jod schon in deinem Multivitamin, rechne es mit. In Schwangerschaft und Stillzeit nennt das BfR 150 µg am Tag.',
    vorsicht: 'Nur mit Arzt bei Schilddrüsenkrankheit, in der Schwangerschaft und unter 15. Keine Algen ohne Jodangabe, ihr Gehalt schwankt stark.' },
  { id: 'koffein', name: 'Koffein', menge: 100, einheit: 'mg', von: 100, bis: 200, hoechst: 200, zeit: '09:00', beleg: 'gut', ab18: true, je: 'auf einmal', bedarf: true, quellen: [0].map(i => QUELLEN[i]),
    wofuer: 'Macht wach und kann dir vor allem bei Ausdauer etwas mehr Leistung geben. Nur bei Bedarf, nicht jeden Tag nötig.',
    einnahme: 'Etwa eine Stunde vor dem Training, nicht am Abend, sonst schläfst du schlecht. Höchstens 200 mg auf einmal und 400 mg am Tag.',
    vorsicht: 'Kaffee und Energydrinks zählen mit. Nichts für unter 18. In der Schwangerschaft, bei Herzproblemen und hohem Blutdruck Arzt fragen.' },
  { id: 'multivitamin', name: 'Multivitamin', menge: 1, einheit: 'Tablette', von: 1, bis: 1, hoechst: null, zeit: '07:30', beleg: 'nur bei Mangel', ab18: true, quellen: [6, 0].map(i => QUELLEN[i]),
    wofuer: 'Wer abwechslungsreich isst, braucht es meist nicht. Es kann Lücken füllen, ersetzt aber kein gutes Essen.',
    einnahme: 'Zum Frühstück, nie mehr als auf der Packung steht. Rechne einzelne Präparate mit demselben Stoff dazu.',
    vorsicht: 'Nur mit Arzt bei Blutverdünnern (Vitamin K) und in der Schwangerschaft (Vitamin A). Mit Zink oder Eisen drin nichts für unter 18.' },
  { id: 'elektrolyte', name: 'Elektrolyte (Natrium)', menge: 500, einheit: 'mg', von: 460, bis: 1150, hoechst: null, zeit: '17:00', beleg: 'gut', ab18: false, je: 'Natrium pro Liter Getränk', bedarf: true, quellen: [1, 6, 0].map(i => QUELLEN[i]),
    wofuer: 'Nützlich bei langem Ausdauersport mit viel Schweiß, am besten mit Kohlenhydraten im Getränk. Bei kurzem Training unnötig.',
    einnahme: 'Die Menge meint Natrium pro Liter Getränk, in Schlucken beim Sport. 500 mg Natrium stecken in etwa 1,3 g Salz.',
    vorsicht: 'Zählt beim Salz mit. Nur mit Arzt bei hohem Blutdruck, Herz- oder Nierenkrankheit und wenn du Wassertabletten nimmst.' },
];
// DATEN-ENDE
export const art = id => ARTEN.find(a => a.id === id);
export const EINHEITEN = ['g', 'mg', 'µg', 'Tablette', 'Kapsel', 'Tropfen', 'ml', 'I.E.'];
const MEHRZAHL = { Kapsel: 'Kapseln', Tablette: 'Tabletten' };
export const HOECHSTENS = 30, VERLAUFTAGE = 400;
// Eisen nur bei nachgewiesenem Mangel, auch wenn jemand es selbst anlegt
export const istEisen = e => e.art === 'eisen' || e.art === 'eigen' && /eisen|ferr[oui]|\biron\b/i.test(e.n);
// Für Jugendliche fallen Sätze mit einer Menge weg. kurz: der erste Satz reicht für die Liste
const saetze = t => t.split(/\. (?=[A-ZÄÖÜ])/).map(s => s.replace(/\.$/, '')), MENGE = /\d\s*(g|mg|µg|ml|I\.E)\b/;
export const text = (t, jung) => saetze(t).filter(s => !jung || !MENGE.test(s)).map(s => `${s}.`).join(' ');
export const kurz = (a, jung) => jung && a.jung || `${saetze(a.wofuer)[0]}.`;
export const ueblich = (a, jung) => jung || !(a.bis > 0) ? '' : a.satz || `Üblich ${a.von && a.von < a.bis ? `${fmt(a.von, 2)} bis ` : ''}${mengeText({ m: a.bis, e: a.einheit })} ${a.je || 'am Tag'}.`;

/* ---------- Einträge ---------- */
// S.suppl: l = ausgewählt, ab = abgehakt je Tag, weg = Tafel zum Aussuchen ausgeblendet
export const leer = () => ({ l: [], ab: {} });
// v: Die Menge ist ein Vorschlag der App, unter 18 zeigt sie keinen. seit: ab wann ausgewählt, damit nichts davor als vergessen zählt
export const neu = (id, seit, training = []) => { const a = art(id), m = !a.offen && a.menge || null, t = [...new Set(training)].sort(); return { id: a.id, art: a.id, n: a.name, m, e: a.einheit, zeit: a.bedarf ? '' : a.zeit || '', tage: a.bedarf && t.length && t.length < 7 ? t : null, seit, ...(m ? { v: 1 } : {}) }; };
export const eigenes = (id, n, seit) => ({ id: `e-${id}`, art: 'eigen', n: sauber(n), m: null, e: 'Kapsel', zeit: '08:00', tage: null, seit });
export const sauber = n => typeof n === 'string' ? [...n.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 40).join('').trim() : '';

export const menge = (e, jung) => e.v && jung ? null : e.m;
export const mengeText = (e, jung) => { const m = menge(e, jung); return m > 0 ? `${fmt(m, 2)} ${m !== 1 && MEHRZAHL[e.e] || e.e}` : ''; };
export const tageText = e => !e.tage ? 'täglich' : e.tage.map(i => KURZ[i]).join(', ');
export const nachZeit = (a, b) => (a.zeit || '99').localeCompare(b.zeit || '99');

/* ---------- Heute ---------- */
export const dran = (e, d) => !e.tage || e.tage.includes(wtag(d));
export const hat = (s, id, d) => !!s.ab[d]?.[id];
// Was beim Auswählen schon vorbei war, zählt am ersten Tag nicht
const gilt = (e, d) => `${d}T${e.zeit || '99'}` >= (e.seit || '');
// Alles für einen Tag, nach Uhrzeit. offenSeit: Uhrzeit erreicht und noch nicht abgehakt
export const amTag = (s, d, uhr) => s.l.filter(e => dran(e, d) || hat(s, e.id, d)).map(e => { const an = hat(s, e.id, d); return { ...e, an, offenSeit: !an && e.zeit && uhr >= e.zeit && dran(e, d) && gilt(e, d) ? e.zeit : null }; }).sort(nachZeit);
// Der nächste Tag, an dem etwas dran ist
export const naechster = (s, d) => { for (let i = 1; i < 8; i++) { const t = plus(d, i); if (s.l.some(e => dran(e, t))) return t; } return null; };
export function haken(s, id, d, heute = iso()) {
  const { [id]: an, ...rest } = s.ab[d] || {}, tag = an ? rest : { ...rest, [id]: 1 }, alt = plus(heute, -VERLAUFTAGE);
  return { ...s, ab: Object.fromEntries([...Object.entries(s.ab).filter(([t]) => t !== d && t > alt), ...(Object.keys(tag).length ? [[d, tag]] : [])]) };
}
// Letzte sieben Tage und wie oft in den letzten 30. Heute zählt erst, wenn es abgehakt ist.
export function verlauf(s, e, heute) {
  const l = Array.from({ length: 30 }, (_, i) => { const d = plus(heute, -i); return { d, an: hat(s, e.id, d), dran: dran(e, d) && (!i || gilt(e, d)) }; }), z = l.filter((x, i) => x.an || x.dran && i);
  return { woche: l.slice(0, 7).reverse(), an: z.filter(x => x.an).length, von: z.length };
}

/* ---------- Höchstmenge ---------- */
const MIKRO = { g: 1e6, mg: 1e3, 'µg': 1 };
const mikro = (m, e, id) => MIKRO[e] ? m * MIKRO[e] : e === 'I.E.' && id === 'vitamind' ? m / 40 : null;
// 0: passt oder lässt sich nicht vergleichen, 1: über dem Richtwert, aber noch im üblichen Bereich, 2: darüber. Gesperrt wird nie.
// baby: schwanger oder stillend. Das BfR nennt dann bei Jod 150 µg am Tag statt 100.
export const richtwert = (a, baby) => baby && a?.id === 'jod' ? { ...a, hoechst: 150, bis: 150 } : a;
export function zuViel(e, baby = false) {
  const a = richtwert(art(e.art), baby), ab = a?.ab || a?.hoechst; if (!(ab > 0 && e.m > 0)) return 0;
  const m = e.e === a.einheit ? e.m : mikro(e.m, e.e, a.id) / mikro(1, a.einheit, a.id); return m > Math.max(a.hoechst, a.bis || 0) * 1.0001 ? 2 : m > ab * 1.0001 ? 1 : 0;
}

/* ---------- Coach und Sicherung ---------- */
export const coachZeile = (s, jung) => [...s.l].sort(nachZeit).map(e => [e.n, mengeText(e, jung), tageText(e), e.zeit && `um ${e.zeit} Uhr`].filter(Boolean).join(' ')).join('; ');
const UHR = /^([01]\d|2[0-3]):[0-5]\d$/, echt = d => /^\d{4}-\d\d-\d\d$/.test(d) && iso(vonIso(d)) === d;
// Aus einer Sicherung kommt nur durch, was genau passt: bekannte Arten, kurze Namen, echte Tage, begrenzte Anzahl
export function pruefe(v, heute = iso()) {
  const o = v && typeof v === 'object' ? v : {}, l = [], da = new Set(), ab = {}, alt = plus(heute, -VERLAUFTAGE), morgen = plus(heute, 1);
  for (const x of Array.isArray(o.l) ? o.l.slice(0, 200) : []) {
    const a = art(x?.art), id = a ? a.id : /^e-[a-z0-9]{1,24}$/.test(x?.id) ? x.id : '', n = a ? a.name : sauber(x?.n); if (!id || !n || da.has(id) || l.length >= HOECHSTENS) continue;
    const t = Array.isArray(x.tage) ? [0, 1, 2, 3, 4, 5, 6].filter(i => x.tage.includes(i)) : [], [d, z] = typeof x.seit === 'string' ? x.seit.split('T') : [], m = typeof x.m === 'number' && x.m > 0 && x.m <= 1e5 ? x.m : null; da.add(id);
    l.push({ id, art: a ? a.id : 'eigen', n, m, e: EINHEITEN.includes(x.e) ? x.e : a?.einheit || 'Kapsel', zeit: UHR.test(x.zeit) ? x.zeit : '', tage: t.length && t.length < 7 ? t : null, seit: echt(d) && UHR.test(z) && d <= morgen ? `${d}T${z}` : '', ...(m && x.v ? { v: 1 } : {}) });
  }
  const ids = [...new Set([...da, ...ARTEN.map(a => a.id)])];
  if (o.ab && typeof o.ab === 'object') for (const d of Object.keys(o.ab)) { const t = o.ab[d]; if (!echt(d) || d <= alt || d > morgen || !t || typeof t !== 'object') continue; const an = ids.filter(i => Object.hasOwn(t, i) && t[i]); if (an.length) ab[d] = Object.fromEntries(an.map(i => [i, 1])); }
  return { l, ab, ...(o.weg ? { weg: 1 } : {}) };
}
// Zusammenführen: Eigene Einträge gewinnen, Haken aus beiden bleiben
export const dazu = (n, s) => ({ ...s, l: [...s.l, ...n.l.filter(x => !s.l.some(y => y.id === x.id))].slice(0, HOECHSTENS), ab: Object.fromEntries([...new Set([...Object.keys(n.ab), ...Object.keys(s.ab)])].map(d => [d, { ...n.ab[d], ...s.ab[d] }])) });
