import * as L from './logik.js';
import { MUSKELN, GRUPPEN } from './uebungen.js';
import { HAEUFIG } from './vorlagen.js';
import * as DB from './speicher.js';
import * as G from './geraet.js';
import * as B from './bild.js';
import * as SU from './suppl.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import { runterwischen } from './wischen.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as ET from './etappen.js';
import * as D from './dauer.js';
import * as EZ from './ersatz.js';
import * as BF from './befinden.js';
import * as PS from './pause.js';
import * as AW from './auswaerts.js';
import * as JU from './jung.js';
import * as KB from './koerper.js';
import * as O from './standort.js';
import * as MA from './mahlzeit.js';
import { iso, fmt, $, $$, esc, neuId, sym, mehrzahl, lichtAn, LEER, S, V, BL, TABS, A, I, W, H } from './zustand.js';
import { STAMM, orteDa, orteAn, ortJetzt, ortHeisst, ortRaum, UM, BLS, U, alleW, da, sichere, sichereW, loesche, spaeter, uebernimm, pausenNeu, zuruecknehmen, rueckgaengigWeg, toastWeg, toastNeu, toast, frage, kgJetzt, momentumMerken, jugend, ohneKcal } from './daten.js';
import { punkt, escN, inselSeite, einstKnopf, segment, chip, feld, klappe, MZ, mzJetzt, baby, fbild, figurBilder, figurArt, liste, zeileKnopf, stackKnopf, jungUeb } from './bausteine.js';
import { wochenstand, naechstes, phaseAm, reserveKlar, akku, reserveText, phasenMarke, vorschlagFuer, soHeute, bereichStand, meinBereich, leichteWoche, satzZahl, filtere, neueUebung, rekorde, vorabMit, istVorab, planTag, mitPaar, satzMit, ersatzPlan, alsErsatz, dauerText, ssDarf, zeitStand, ssName, ssTag, live, fokusAn, nurKoerper } from './vorschlag.js';
import { momentumJetzt, checkFaellig, abgelehnt, empfehlung, aktivStand, tagesSumme, aktAm, gut, krankPlus, zielAm, aktZeile, bonusText, serien, serienTafel, flammeNeu, essenLaden, supplJung } from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, alleZu, neuzeichnen, hinweisWeg, planSpeichern, rettung } from './zeichnen.js';
import { kfaKnopf, kfaFehlt, etappeKurz, etAngebot, etJung, etVorschau, zahlPers } from './seite-koerper.js';
import { alterTafel } from './seite-jung.js';
import { vEssen } from './seite-kalorien.js';
import { waehleListe, gescannt, kameraStopp, alsEintrag, jeText } from './lebensmittel.js';
import { halbTafel, kalorien, essen, letzteMz, tagebuch, essensplanAnsicht } from './seite-essen.js';
import { supplLage, supplBild, supplTafel, supplSpaeter, supplSichern, supplEigenes } from './seite-suppl.js';
import { coach } from './seite-coach.js';
import { rezWeg, mzabStand } from './seite-rezepte.js';
import './einfuegen.js';
import { geraete, gruppenChips } from './seite-geraete.js';
import { laufText, gesamtText, laufUhr } from './seite-planer.js';
import { uhrTakt, pauseMerken, pauseZeigen, wachbleiben, uhrEl, uhrSek, uhrHell, uhrZeigen, uhrTipp, uhrWeg } from './pausenuhr.js';
import { held, uebKurz, planAnsicht, modusName, pausenName, kalender, kannWeiter, alsLive, alsAktiv, endeVon, zyklusFrage, wochenplan, auszeitStand, auszeitKnopf } from './seite-plan.js';
import { gleich, gewaehlt, loeschFrage, ausPlan, vorabSpaet, wocheOben, teilVorschau, werteReihe, werteVomTraining, tagKarte } from './hantel.js';
import { auszeitHeld, einstiegTafel } from './seite-auszeit.js';
import { momentumKurz, vCardio, rbKarte, rbMelden, verlaufAnsicht, vMomentum, vKraft, vGewicht } from './seite-verlauf.js';
import './seite-krafttest.js';
import { trainingAnsicht, ssMenue, ssSetzen, ssDazu, gleite, wischStart, fokusPasst, uebNeu, weiterMachen } from './seite-training.js';

const VERSION = '3.2.9'; V.version = VERSION;

/* ==================== Bausteine ==================== */
inselSeite(); addEventListener('resize', inselSeite); screen.orientation?.addEventListener?.('change', inselSeite);

/* ==================== Heute ==================== */
// Bis Version 2.8.5 standen in den Plänen Hammer-Strength-Geräte mit „kg je Seite“. Viele nutzen aber das normale Gerät und haben die Zahl am Pin eingetragen.
// Einmal fragen, dann ziehen Plan, Verlauf und Einstellungen um. Die Zahlen bleiben, wie sie sind. Nicht dabei ist, was es im Plan oder Verlauf schon als normales Gerät gibt, sonst mischen sich zwei Geräte.
const pinPaare = () => {
  const plan = new Set(S.plan.tage.flatMap(t => t.ueb.map(x => x.id))), alle = new Set([...plan, ...alleW().flatMap(w => w.ueb.map(e => e.id))]), m = new Map();
  for (const id of plan) { const neu = EZ.BLOCK[id]; if (neu && !alle.has(neu) && ![...m.values()].includes(neu)) m.set(id, neu); } return m;
};
function pinFrage() {
  if (S.aktiv || S.einst.weg.pin) return ''; const l = [...pinPaare().keys()].map(id => U(id).name); if (!l.length) return '';
  return `<div class="hinweis warn" style="margin-top:12px"><b>Trainierst du an Geräten mit Pin?</b><br>In deinem Plan ${l.length === 1 ? 'steht' : 'stehen'} ${esc(l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l[0])} noch als Hammer Strength mit Scheiben je Seite. Hast du das Gewicht am Pin eingetragen, stell um. Deine Zahlen bleiben gleich.<div class="paar"><button class="knopf zwei kl" data-a="pin-ja">Ja, mit Pin</button><button class="knopf leer kl" data-a="pin-nein">Nein, Scheiben</button></div></div>`;
}
async function pinUmstellen(m) {
  const id = x => m.get(x) || x, um = l => l.map(x => m.has(x.id) ? { ...x, id: id(x.id) } : x), feld = o => { const n = { ...o }; for (const [a, b] of m) if (a in n) { n[b] ??= n[a]; delete n[a]; } return n; };
  S.plan = { ...S.plan, tage: S.plan.tage.map(t => ({ ...t, ueb: um(t.ueb) })), ...(S.plan.vorab ? { vorab: Object.fromEntries(Object.entries(S.plan.vorab).map(([k, v]) => [k, { ...v, b: [...m].reduce((b, [x, y]) => b.replaceAll(`"${x}"`, `"${y}"`), v.b), ueb: um(v.ueb) }])) } : {}) };
  for (const x of [STAMM, ...Object.values(S.orte)]) { x.gew = feld(x.gew); x.unotiz = feld(x.unotiz); } const ws = alleW().filter(w => w.ueb.some(e => m.has(e.id)) || w.ohne?.some(e => m.has(e.id))).map(w => ({ ...w, ueb: um(w.ueb), ...(w.ohne ? { ohne: um(w.ohne) } : {}) }));
  for (const w of ws) S.w.set(w.id, w); momentumMerken(null);
  // Alles in einem Zug, damit nie die Hälfte umgestellt ist
  await DB.schreibeAlle([['plan', S.plan], ['gew', STAMM.gew], ['unotiz', STAMM.unotiz], ['orte', S.orte], ...ws.map(w => [`w:${w.id}`, w])]);
}
function heute() {
  const h = iso(), st = wochenstand(L.montag(h)), dran = st.find(t => t.datum === h && !t.aus && !t.w), fertig = L.sortiert(alleW().filter(w => !w.start0 && w.datum === h)).at(-1), ph = phaseAm(h), an = S.zyk.an && S.zyk.start || ph.art === 'einstieg', pz = PS.am(S.pausen, h);
  const erster = alleW().reduce((a, w) => w.ende && !w.start0 && w.datum < a ? w.datum : a, '9999'), offen = ph.b ? [] : st.filter(t => t.datum < h && t.datum >= erster && !t.aus && !t.w), next = naechstes(dran ? L.plus(h, 1) : h), g = gewaehlt(h), karte = tagKarte(g, h, dran);
  let k;
  if (S.aktiv) k = held(S.aktiv.region, S.aktiv.ueb[Math.max(0, V.offen)]?.id, `<h1>${esc(S.aktiv.name)} ${S.aktiv.bearb ? 'bearbeiten' : 'läuft'}</h1><p class="leise">${aktivStand()}</p><p class="gzeile leise"><b id="gesamt" role="timer" aria-label="Gesamtzeit">${gesamtText()}</b><span id="lauf">${laufText()}</span></p>`, `<button class="knopf" data-a="fortsetzen">Weiter ${S.aktiv.bearb ? 'bearbeiten' : 'trainieren'}</button>${S.aktiv.bearb ? '' : `<button class="knopf zwei" style="margin-top:10px" data-a="verwerfen">${S.aktiv.wieder ? 'Änderungen verwerfen' : 'Training löschen'}</button>`}`);
  else if (pz) k = auszeitHeld(pz, h, fertig);
  else if (dran) {
    const v = dran.t.ueb.map(p => ({ p, u: U(p.id), v: vorschlagFuer(p, dran.id, h) })), sz = v.reduce((a, x) => a + x.v.saetze.length, 0);
    k = held(dran.t.region, dran.t.ueb[0]?.id, `${an ? phasenMarke(ph.art, ph.nr) : ''}<h1>${esc(dran.t.name)}</h1><p class="leise">${mehrzahl(dran.t.ueb.length, 'Übung', 'Übungen')}, ${mehrzahl(sz, 'Satz', 'Sätze')}${dauerText(v.map(x => soHeute(x.p, x.v)), ', ') || '.'}<br>${akku(ph.rir)}${reserveText(ph.rir)}<small>${reserveKlar(ph)}</small></p>`, `<button class="knopf" data-a="starten" data-id="${dran.id}">Training starten</button>
      <div class="paar">${dran.t.alt > L.wtag(h) ? `<button class="knopf zwei kl" data-a="legen" data-id="${dran.id}" data-w="${dran.t.alt}">Auf ${L.TAGE[dran.t.alt]} legen</button>` : `<button class="knopf zwei kl" data-a="verschieben" data-id="${dran.id}" data-mo="${L.montag(h)}">Verschieben</button>`}${auszeitKnopf(h)}</div>`) + uebKurz(dran, h);
  } else k = held(fertig ? 'fertig' : 'ruhe', null, `${an && !fertig ? phasenMarke(ph.art, ph.nr) : ''}<h1>${fertig ? 'Training geschafft' : 'Heute ist Ruhetag'}</h1><p class="leise">${fertig ? `${esc(fertig.name)}, ${mehrzahl(satzZahl(fertig), 'Satz', 'Sätze')}. ` : ''}${next ? '' : 'Diese Woche ist nichts mehr geplant.'}</p>`, `${next ? naechsteZeile(next, h) : ''}${kannWeiter(fertig) ? `<button class="knopf zwei kl" style="width:100%;margin-bottom:10px" data-a="training-weiter" data-id="${fertig.id}">Weiter trainieren</button>` : ''}<div class="paar"><button class="knopf zwei kl" data-a="wahltraining">${fertig ? 'Noch ein Training' : 'Trotzdem trainieren'}</button>${auszeitKnopf(h)}</div>`);
  const naechste = !S.aktiv && pz?.bis && !dran && next ? `<section class="tafel naechst">${naechsteZeile(next, h)}</section>` : '', tl = S.einst.tipps === false ? [] : tipps(h), schritte = einrichten(), eilig = ['jung', 'planer', 'ziel'].includes(schritte[0]?.[0]);
  return `<div class="kopf kopfheute"><div><p class="datumklein">${L.langDatum(h)}</p><h1>Heute</h1></div>${einstKnopf()}</div>${supplTafel(h, true)}
    ${wocheOben(h)}${rbKarte()}
    ${karte ? '' : zyklusFrage(ph) + einstiegTafel(ph)}${S.aktiv || !karte ? k : ''}${karte}${karte && gleich(g, next) ? '' : naechste}
    ${pinFrage()}${offen.length && !S.aktiv && !gleich(g, offen[0]) ? `<div class="hinweis warn" style="margin-top:12px">${esc(offen[0].t.name)} vom ${L.TAGE[L.wtag(offen[0].datum)]} ist noch offen.<div class="paar"><button class="knopf zwei kl" data-a="nachholen" data-id="${offen[0].id}">Heute nachholen</button><button class="knopf leer kl" data-a="auslassen" data-id="${offen[0].id}" data-mo="${L.montag(h)}">Auslassen</button></div></div>` : ''}
    <div class="unten">${momentumKurz()}${alterTafel(h)}${eilig ? schritteTafel(schritte) : ''}${essenKurz(h, tl)}${supplTafel(h)}${tippTafel(tl)}<div class="stand">${serienTafel(h)}</div><div class="eintr">${gewichtKurz(h)}${aktivKurz(h)}</div>${etAngebot()}${eilig ? '' : schritteTafel(schritte)}</div>${sicherungHinweis()}`;
}
const naechsteZeile = (x, h) => { const n = L.abstand(h, x.datum), u = x.t.ueb[0]; return `<button class="nzeile" data-a="naechst" data-id="${esc(x.id)}" data-w="${L.montag(x.datum)}">${u ? fbild(u.id) : `<i class="punkt" style="background:${B.regionFarbe(x.t.region)}"></i>`}<span><small>Als Nächstes: </small><b>${escN(x.t.name)}</b> ${n < 1 ? 'heute' : n === 1 ? 'morgen' : `am ${n > 6 ? L.tagMonat(x.datum) : L.TAGE[L.wtag(x.datum)]}`}</span>${sym('weiter', 's')}</button>`; };

/* ---------- Wiederholungen und Sätze wählen ---------- */
addEventListener('pagehide', () => { if (vorabSpaet) sichere('plan'); });

/* ---------- Empfehlungen ---------- */
function tipps(h) {
  if (PS.am(S.pausen, h)) return []; // in Urlaub, Krankheit und Pause mahnt nichts
  const l = [], z = zielAm(h), s = tagesSumme(h), g = L.glatt(S.kg).at(-1), p = S.einst.person;
  if (checkFaellig(h)) l.push(['gruen2', 'ziel', 'Zeit für den Wochen-Check-in', 'Die App vergleicht Essen und Gewicht und passt dein Ziel an.', '<button class="knopf kl auto" data-a="blatt" data-w="checkin">Ansehen</button>']);
  const rt = restTipp(h, z, s); if (rt) l.push(rt);
  if (baby() && z && s.kcal > 0 && new Date().getHours() >= 15 && z.e - s.e > 25) { const q = BLS.get('M713100'), r = z.e - s.e; l.push(['blau2', 'besteck', `Noch ${fmt(r)} g Eiweiß bis zum Ziel`, q ? `Zum Beispiel ${fmt(Math.min(500, Math.round(r / 2 / q.p.e * 10) * 10))}\u00a0g Magerquark${r / 2 / q.p.e * 100 <= 500 ? ', dann fehlt nur noch die Hälfte' : ''}.` : 'Quark, Skyr, Hähnchen oder Eier helfen am schnellsten.', '']); }
  if (!jugend() && !baby() && (S.kg.length ? L.abstand(g.d, h) >= 3 : z)) l.push(['gelb2', 'waage', 'Morgen früh wiegen', `${g ? `Dein letzter Eintrag ist ${L.abstand(g.d, h)} Tage alt. ` : ''}Mit drei Einträgen pro Woche treffen Ziel und Momentum genauer.`, '']);
  const m = momentumJetzt(), w = m.volumen.gruppen.filter(x => x.wert != null && x.wert < 80 && x.soll - x.ist >= 2).sort((a, b) => a.wert - b.wert)[0];
  if (w && !m.volumen.fehlt.length) l.push(['rot2', 'hantel', `${w.name}: ${fmt(w.soll - w.ist, 1)} Sätze zu wenig`, `In den letzten 7 Tagen waren es ${fmt(w.ist, 1)} von ${fmt(w.soll, 1)}.`, '']);
  const x = leichteWoche(h) ? null : m.progression.uebungen.find(y => y.steht); if (x) l.push(['gelb2', 'verlauf', `${x.name} steht seit drei Wochen still`, jugend() === 2 ? 'Das kommt vor. Probier eine andere Übung und achte auf saubere Technik.' : 'Tausch die Übung oder nimm einen Satz mehr dazu.', '']);
  if (z && p?.cm && S.kg.length) { const e = empfehlung(); if (e.modus !== S.einst.modus && !abgelehnt(e.modus)) l.push(['gruen2', 'ziel', `Passender wäre: ${modusName(e.modus)}`, e.text, `<button class="knopf kl auto" data-a="modus" data-w="${e.modus}">Jetzt wechseln</button>`]); }
  if (z && p?.cm && kfaFehlt() && S.kfa.length) l.push(['gelb2', 'figur', 'Körperfett neu schätzen', 'Deine letzte Schätzung ist über zwei Monate alt.', kfaKnopf('')]); // Das erste Mal steht unter „Noch einrichten“
  return l;
}
const tippZeile = ([f, i, t, x, k]) => `<div class="tipp" style="--f:var(--${f})"><i>${sym(i, 's')}</i><div><b>${esc(t)}</b><p>${esc(x)}</p>${k}</div></div>`;
// Zu sehen ist nur die erste, darum kommt alles zum Ziel vor den kleinen Hinweisen
const tippTafel = alle => { const l = alle.filter(x => x[1] !== 'besteck').sort((a, b) => (b[1] === 'ziel') - (a[1] === 'ziel')).slice(0, 3), n = l.length - 1; return n < 0 ? '' : `<section class="tafel" aria-label="Empfehlungen">${tippZeile(l[0])}${n ? klappe('tipps', n > 1 ? `${n} weitere Empfehlungen` : 'Eine weitere Empfehlung', l.slice(1).map(tippZeile).join('')) : ''}</section>`; };

function einrichten() {
  const w = S.einst.weg, j = jugend(), pj = S.einst.person || {}, l = [
    j && !w.jung && ['jung', 'Für dich und deine Eltern', `Was die App unter ${j === 2 ? 16 : 18} anders macht`],
    j === 2 && S.plan.tage.length > JU.TAGE ? ['planer', 'Neuen Plan machen', 'Unter 16 reichen zwei bis drei Trainings pro Woche'] : !w.planer && !S.plan.wunsch && !alleW().length && ['planer', 'Trainingsplan nach Wunsch', 'Deine Tage und Schwerpunkte, den Rest macht die App'],
    ohneKcal() ? !(pj.cm && kgJetzt()) && !w.ziel && ['ziel', 'Größe und Gewicht eintragen', 'Daraus rechnet die App, wie viel Eiweiß du brauchst'] : !(S.einst.ziel && S.einst.person?.alter && S.einst.person.schritte) && !w.ziel && ['ziel', S.einst.ziel ? S.einst.person?.alter ? 'Schritte eintragen' : 'Alter und Schritte eintragen' : 'Kalorienziel ausrechnen', S.einst.ziel ? 'Nötig für Verbrauch und den Wechsel zwischen Aufbau und Abnehmen' : 'Größe, Gewicht und Ziel eintragen'],
    !S.einst.zeit && !w.zeit && alleW().some(x => x.ende && !x.start0) && ['zeit', 'Zeit pro Training wählen', ssDarf() ? 'Zu lange Trainings kürzen, auf Wunsch mit Supersätzen' : 'Zu lange Trainings kürzen'], // wer schon vor Version 2.4 dabei war, wurde beim Einrichten nicht danach gefragt
    !S.zyk.start && S.zyk.an && !w.zyklus && ['zyklus', 'Wochenphasen festlegen', 'Drei normale Wochen, zwei schwere, dann eine leichte'],
    !Object.keys(S.gew).length && !w.gewichte && !nurKoerper() && ['gewichte', 'Gewichte der Geräte eintragen', 'Schritte und höchstes Gewicht, für genaue Vorschläge'],
    S.einst.ziel && pj.cm && kfaFehlt() && !S.kfa.length && !w.kfa && ['kfa', 'Körperfett schätzen', 'Damit weiß die App besser, wann Aufbau oder Abnehmen dran ist'],
    !S.suppl.l.length && !S.suppl.weg && !w.suppl && !supplJung() && ['suppl', 'Supplemente aussuchen', 'Zum Abhaken, falls du welche nimmst'],
    !w.alt && !alleW().some(x => x.alt || x.start0) && ['alt', 'Bisherige Daten übernehmen', 'Aus Screenshots, als Startgewichte oder als Tabelle'],
    !w.geraete && !nurKoerper() && ['geraete', 'Geräte prüfen', 'Ausblenden, was es in deinem Studio nicht gibt'],
  ].filter(Boolean);
  return l;
}
// Zu sehen ist nur der nächste Schritt, der Rest klappt auf. Sind es nur zwei, stehen beide da
function schritteTafel(l) {
  const li = ([k, t, u]) => `<li class="r"><button class="t" data-a="einrichten" data-w="${k}">${t}<span>${u}</span></button><button class="rund" data-a="weglassen" data-w="${k}" aria-label="${t} ausblenden">${sym('kreuz', 's')}</button></li>`, n = l.length < 3 ? 0 : l.length - 1;
  return !l.length ? '' : `<section class="tafel einr"><h2>Noch einrichten</h2><ul class="liste">${l.slice(0, n ? 1 : 2).map(li).join('')}</ul>${n ? klappe('einr', `${n} weitere Schritte`, `<ul class="liste">${l.slice(1).map(li).join('')}</ul><button class="still" data-a="einr-weg">Alles ausblenden</button>`) : ''}</section>`;
}
function sicherungHinweis() {
  if (alleW().filter(w => !w.start0).length < 4 || (S.einst.sicherung && L.abstand(S.einst.sicherung, iso()) <= 30)) return '';
  return `<div class="hinweis warn block">Deine Daten liegen nur auf diesem Handy. ${S.einst.sicherung ? 'Die letzte Sicherung ist über 30 Tage alt.' : 'Es gibt noch keine Sicherung.'}<button class="knopf zwei kl" data-a="sichern">Jetzt sichern</button></div>`;
}

/* ---------- Aktivitäten und Serien ---------- */
const aktivKurz = h => { const l = aktAm(h), b = gut(l); return `<section class="tafel zeile"><div><h2>Aktivität</h2><p class="leise">${l.length ? `${esc(l.map(aktZeile).join('. '))}${S.einst.ziel && b ? `. ${fmt(b)} kcal mehr zu essen` : ''}` : 'Skifahren, Laufen, Fußball und mehr'}</p></div><button class="knopf zwei kl auto" data-a="blatt" data-w="aktiv" aria-label="Aktivität eintragen">Eintragen</button></section>`; };
function essenKurz(h, tl = []) {
  const mz = mzJetzt(), alt = (S.f.get(h) || []).some(x => x.mz === mz || x.mz === 'mci') ? null : letzteMz(h, mz), ei = tl.find(x => x[1] === 'besteck');
  return `<section class="tafel esh"><div class="zeile"><h2>Essen heute</h2>${krankPlus(h) ? `<span class="marke">${K.MODI.halten.name}</span>` : ''}</div>${kalorien(tagesSumme(h), zielAm(h), h)}${bonusText(h)}<div id="resttipp">${restTafel(ei)}</div>
    ${alt ? `<button class="wie" data-a="wiegestern" data-w="${mz}"><span class="t"><b>${MZ[mz]} wie ${alt.wann}</b><small>${esc(alt.l.map(x => x.n).join(', '))}</small></span>${sym('plus')}</button>` : ''}<div class="paar"><button class="knopf zwei kl" data-a="scannen">${sym('scan', 's')}Scannen</button><button class="knopf zwei kl" data-a="suchen">${sym('lupe', 's')}Suchen</button></div>${S.einst.tipps === false ? '' : halbTafel(h)}</section>`;
}
function gewichtKurz(h) {
  if (jugend() === 2) return '';
  const g = L.glatt(S.kg).at(-1), l = L.glatt(S.kg).filter(x => L.abstand(x.d, h) <= 60).map(x => ({ d: x.d, v: x.m }));
  const zeile = `<div><h2>Körpergewicht</h2><p class="leise">${g ? `<span class="z" style="color:var(--text);font-weight:700">${fmt(g.kg, 1)} kg</span> ${L.relativ(g.d, h)}` : 'Noch nichts eingetragen'}</p></div>${l.length > 2 ? B.mini(l, 'var(--gruen2)') : ''}<button class="knopf zwei kl auto" data-a="blatt" data-w="wiegen" aria-label="Körpergewicht eintragen">Eintragen</button>`, et = etappeKurz(h);
  return et ? `<section class="tafel etkarte"><div class="zeile">${zeile}</div>${et}</section>` : `<section class="tafel zeile">${zeile}</section>`;
}

/* ---------- Mehrere Standorte ---------- */
// Die ganze Fläche stoppt, auch wenn der Finger beim Tippen verrutscht. Es zählt der Moment, in dem er aufkommt.
uhrEl.addEventListener('pointerdown', e => { if (V.uhr) V.uhr.druck = e.target.closest('.uflaeche') ? Date.now() : 0; });
uhrEl.addEventListener('pointerup', e => { if (V.uhr?.druck) uhrTipp(V.uhr.druck, e); });
uhrEl.addEventListener('cancel', e => { e.preventDefault(); uhrWeg(e); });
document.addEventListener('visibilitychange', () => { if (!V.uhr) return; if (document.hidden) clearTimeout(uhrSek); else { uhrHell(true); uhrZeigen(); } });

/* ==================== Blätter (Unterseiten) ==================== */
Object.assign(BL, {
  einstellungen() {
    const e = S.einst, F = { blau: '#0a84ff', tuerkis: '#12a5ad', gruen: '#30a14e', orange: '#ff8a1f', rot: '#e5392f', pink: '#e8438a', lila: '#8f55e8', kreide: '' }, N = { blau: 'Blau', tuerkis: 'Türkis', gruen: 'Grün', orange: 'Orange', rot: 'Rot', pink: 'Pink', lila: 'Lila', kreide: 'Schwarz-Weiß' }, ph = phaseAm(iso());
    const an = (k, text, klein, wahr) => `<label class="schalter"><span>${text}${klein ? `<br><small class="leise">${klein}</small>` : ''}</span><input type="checkbox" data-i="${k}" ${wahr ? 'checked' : ''}></label>`, gruppe = (t, ...x) => `<section class="block"><h2>${t}</h2>${x.join('')}</section>`;
    return { t: 'Einstellungen', r: `<div class="einst">${versionZeile()}${gruppe('Essen und Körper', liste([
      ...(jugend() ? [zeileKnopf('blatt', 'Für dich und deine Eltern', `Was die App unter ${jugend() === 2 ? 16 : 18} anders macht`, 'data-w="jung"')] : []),
      ohneKcal() ? zeileKnopf('blatt', 'Über dich', 'Alter, Größe und Gewicht', 'data-w="ziel"') : zeileKnopf('blatt', 'Ziel und Kalorien', e.ziel ? `${modusName(e.modus)}, ${fmt(e.ziel.kcal)} kcal, ${e.ziel.e} g Eiweiß` : 'Noch nicht festgelegt', 'data-w="ziel"'),
      e.person?.alter < ET.AB || baby() ? '' : zeileKnopf('etappe-auf', 'Wunschgewicht', e.etappen === false ? 'Ausgeblendet' : S.etappe ? `${fmt(S.etappe.ziel, 1)} kg in Etappen` : 'Den Weg in kleine Etappen teilen'),
      zeileKnopf('blatt', 'Zeiten für Mahlzeiten', mzabStand(), 'data-w="mzzeiten"'),
      zeileKnopf('suppl-auf', 'Supplemente', S.suppl.l.length ? esc(S.suppl.l.map(x => x.n).join(', ')) : 'Aussuchen und abhaken'),
    ]))}
    ${gruppe('Training', liste([
      zeileKnopf('blatt', 'Wochenphasen', S.zyk.an ? S.zyk.start ? ph.b ? `Gerade ${ph.art === 'pause' ? pausenName(ph.b) : 'Wiedereinstieg'}, danach Woche ${ph.nr}` : `Woche ${ph.nr} von ${ph.von}: ${T.PHASEN[ph.art].name}` : 'Noch nicht festgelegt' : 'Aus', 'data-w="zyklus"'),
      ...(jugend() === 2 ? [] : [zeileKnopf('blatt', 'Wiederholungen und Sätze', bereichStand(), 'data-w="bereich"')]),
      zeileKnopf('blatt', 'Zeit pro Training', zeitStand(), 'data-w="zeit"'),
      zeileKnopf('auszeit', 'Urlaub, Krankheit, Pause', auszeitStand()),
      zeileKnopf('blatt', 'Gewichte der Geräte', 'Schritte und höchstes Gewicht', 'data-w="gewichte"'),
      zeileKnopf('blatt', 'Mehrere Standorte', orteAn() ? S.einst.orte.l.map(x => esc(ortHeisst(x.id))).join(', ') : 'Aus', 'data-w="orte"'),
    ]),
      an('abfrage', 'Vorher nach Befinden fragen', 'Muskelkater und Müdigkeit passen das Training an', e.abfrage !== false),
      an('ton', `Ton ${G.VIBRIERT ? 'und Vibrieren ' : ''}am Ende der Pause`, 'Auch bei der Uhr für Plank, nur bei offener App', e.ton),
      an('wach', 'Bildschirm anlassen', 'Braucht mehr Akku', e.wach))}
    ${gruppe('Aussehen', `${segment('licht', e.licht || 'dunkel', [['dunkel', 'Dunkel'], ['hell', 'Hell'], ['auto', 'Wie iPhone']])}<p class="leise klein" style="margin:-8px 0 16px">Dunkel spart am meisten Akku.</p><div class="farben">${Object.entries(F).map(([k, c]) => `<button data-a="farbe" data-w="${k}" class="${k}" style="--c:${c}" aria-pressed="${e.farbe === k}" aria-label="${N[k]}"></button>`).join('')}</div><p class="leise klein farbname">${N[e.farbe] || N.blau}</p>`,
      an('flammen', 'Flammen zeigen', 'Wie oft du am Stück dabei warst', e.flammen !== false),
      an('tipps', 'Empfehlungen zeigen', '', e.tipps !== false))}
    ${gruppe('Deine Daten', `<p class="leise">Alle Einträge liegen nur auf diesem Gerät. ${e.sicherung ? `Letzte Sicherung <b class="wann">${punkt(L.relativ(e.sicherung))}</b>` : 'Es gibt noch keine Sicherung.'}</p><div class="stapel"><button class="knopf" data-a="sichern">Sicherung speichern</button><label class="knopf zwei">Sicherung einspielen<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label></div>`, liste([
      zeileKnopf('blatt', 'Bisherige Daten übernehmen', 'Screenshots, Tabelle oder Startgewichte', 'data-w="alt"'),
      zeileKnopf('blatt', 'Datenquellen und Lizenzen', '', 'data-w="quellen"'),
    ]), `<button class="knopf weg" data-a="alles-weg">Alle Daten löschen</button>`)}</div>` };
  },
  quellen: () => ({ t: 'Datenquellen', r: `<div class="stapel"><p><b>Lebensmittelliste:</b> Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, DOI 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.</p><p><b>Barcodes und Marken:</b> Open Food Facts, Lizenz ODbL 1.0. Freiwillige pflegen die Daten ein, deshalb können Werte falsch sein. Beim Scannen und bei der Online-Suche geht die Nummer oder das Suchwort an Open Food Facts, dazu wie bei jeder Internetseite deine IP-Adresse. Fehlen bei einem früher gescannten Produkt Werte, fragt die App dort einmal nach. Deine Einträge gehen nie mit.</p><p><b>Kalorienziel:</b> Startwert nach Mifflin-St Jeor für Erwachsene und Schofield für 10 bis 17 Jahre, dazu Schritte und Trainings. Die Formel rechnet absichtlich etwas vorsichtig, weil man beim Eintragen leicht etwas vergisst. Danach rechnet die App mit deinem Essen und deinem Gewichtstrend, 7.700 kcal je Kilogramm. Die erste Woche nach einem neuen Ziel oder dem Start mit Kreatin zählt beim Gewicht nicht mit, weil sich da vor allem Wasser ändert. Richtwert für Fett: Deutsche Zeitschrift für Sportmedizin, September 2020.</p><p><b>Unter 18:</b> Training nach der amerikanischen Fachgesellschaft NSCA (Faigenbaum und andere 2009) und den amerikanischen Kinderärzten (Stricker und andere 2020). Kein Kalorienziel unter 16 und nie ein Defizit unter 18, weil Diäten in der Jugend öfter zu Essstörungen führen (Golden und andere 2016, Pediatrics) und häufiges Wiegen vor allem Mädchen belastet (Pacanowski und andere 2015). Energie, Eiweiß und Trinken nach der Deutschen Gesellschaft für Ernährung und Desbrow und anderen 2014. Wie viele Wiederholungen übrig bleiben, ist eine vorsichtige Festlegung, dazu gibt es für Kinder keine Studie.</p><p><b>Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren:</b> Richtwerte der Deutschen Gesellschaft für Ernährung, der Weltgesundheitsorganisation, der EFSA und der EU-Verordnung 1169/2011. Mehr steht dort, wenn du einen Wert antippst.</p><p><b>Supplemente, Krankheit und Pause:</b> Die Quellen stehen direkt auf den Seiten.</p><p><b>Trainingssteuerung:</b> Maximalkraft nach Epley, Wiederholungen in Reserve zählen mit. Eine leichte Woche etwa alle fünf bis sechs Wochen ist im Kraftsport üblich (Rogerson und andere 2024, Sports Medicine Open). Mehr Muskeln durch einen Deload sind nicht belegt, eine ganze Woche Pause kostete etwas Kraft (Coleman und andere 2024, PeerJ). Dass die Reserve erst kurz vor der leichten Woche sinkt, ist eine Praxisregel. Bis zum Muskelversagen zu trainieren brachte im Schnitt nicht verlässlich mehr (American College of Sports Medicine 2026). Mehr Wiederholungen bringen ähnlich viel wie mehr Gewicht (Plotkin und andere 2022, PeerJ). Mehr als eine Minute Satzpause bringt beim Muskelaufbau einen kleinen Vorteil, ab 90 Sekunden ist kaum noch ein Unterschied messbar (Singer und andere 2024, Frontiers in Sports and Active Living). Für volle Kraft gibt die App 2 bis 3 Minuten vor. Zum Aufwärmen reichen leichte Sätze derselben Übung (Iversen und andere 2021, Sports Medicine). 40 und 80 % vom Trainingsgewicht mit je sechs Wiederholungen machten die ersten schweren Sätze etwas schneller (Ribeiro und andere 2021, Journal of Men’s Health).</p><p><b>Krafttest für neue Geräte:</b> Kein Maximalversuch, jeder Satz endet mit Reserve. Umgerechnet wird nach Epley. Solche Formeln waren an Bein- und Brustpresse mit fünf Wiederholungen am genauesten, mehr als zehn sollten es dafür nicht sein (Reynolds und andere 2006, Journal of Strength and Conditioning Research, untersucht wurde bis zum Muskelversagen). Erstes Gewicht, Schritte und Reserve im Test sind vorsichtige Festlegungen dieser App. <a href="https://www.unm.edu/~rrobergs/478RMStrengthPrediction.pdf" target="_blank" rel="noopener noreferrer">Zur Studie</a></p><p><b>Aktivitäten:</b> Compendium of Physical Activities 2024. Vom zusätzlichen Verbrauch bleiben im Schnitt nur 72 % übrig, weil der Körper anderswo spart (Careau und andere 2021, Current Biology). Die Anteile von 50 und 75 % sind eine Faustregel.</p><p><b>Phasen:</b> Aufbau mit kleinem Überschuss (Iraki und andere 2019, Sports), Abnehmen mit etwa einem halben Prozent Gewicht pro Woche. Das ist das sanfte Ende der 0,5 bis 1 % aus Helms und anderen 2014. Die Obergrenze beim Körperfett folgt Gallagher und anderen 2000 (American Journal of Clinical Nutrition), die übrigen Grenzen sind übliche Praxisregeln.</p>${K.QUELLEN.map(([t, x]) => `<p><b>${t}:</b> ${x}</p>`).join('')}<p><b>Körperfett:</b> Der erste Vorschlag kommt aus der Formel von Deurenberg und anderen 1991 (British Journal of Nutrition), sie liegt im Schnitt gut vier Prozentpunkte daneben. Die Beschreibungen und Figuren sind Anhaltspunkte. Bei den Figuren bleibt die Muskelmasse gleich, Gewicht und Bauchumfang passen zum Körperfett (Formel der US Navy, Hodgdon und Beckett 1984). Der normale Bereich folgt Gallagher und anderen 2000.</p><p><b>Figuren:</b> MakeHuman, Lizenz CC0, für diese App umgerechnet.</p><p><b>Befinden und Muskelkater:</b> Je näher am Versagen, desto mehr Ermüdung und Muskelkater (Refalo und andere 2023, Sports Medicine Open). Ab welchem Wert die App mehr Reserve lässt, ist eine Praxisregel.</p><p><b>Urlaub und Krankheit:</b> Wie lange du nach einem Infekt wartest, folgt der Deutschen Herzstiftung 2023 und dem IOC-Konsens 2022, der sanfte Anfang nach langer Pause CSCCa und NSCA 2019. Die genauen Zahlen für Sätze, Gewicht und Reserve sind daraus abgeleitet.</p><p><b>Dauer und Zeit pro Training:</b> Die Dauer ist aus Sätzen, Pausen, Wegen und Aufwärmen geschätzt und passt sich nach drei Trainings deinem Tempo an. Reicht die Zeit nicht, hält die App möglichst vier Sätze pro Muskel und Woche und kürzt Pausen nie unter 90 Sekunden (Iversen und andere 2021, Sports Medicine; Singer und andere 2024). Wird es bei einem Muskel weniger, steht das beim Plan. Supersätze sparten in 19 Studien gut ein Drittel der Zeit bei gleich vielen Wiederholungen, solange es verschiedene Muskeln waren. Sie strengen mehr an, und nur drei der Studien liefen über Wochen (Übersicht von 2025, Sports Medicine, PMC12011898).</p><p><b>Ohne Geräte:</b> Mit leichten Gewichten und vielen Wiederholungen wachsen Muskeln ähnlich gut, für die reine Kraft sind schwere besser (Lopez und andere 2021, Medicine &amp; Science in Sports &amp; Exercise). Beim Liegestütz drückst du etwa 64 % deines Gewichts, auf den Knien etwa 49 % (Ebben und andere 2011, Journal of Strength and Conditioning Research).</p><p><b>Etappen und auswärts essen:</b> Wer ein kleines Zwischenziel schaffte, schaffte eher auch das nächste (Uetake und Yang 2020, Arbeitspapier). Dass man damit am Ende mehr abnimmt, ist nicht bewiesen. Beim Essen im Restaurant kommen die Nährwerte aus der Lebensmittelliste, die Portionen sind geschätzt.</p><p><b>Plan nach Wunsch:</b> American College of Sports Medicine 2026, Pelland und andere 2026 (Sports Medicine), Remmert und andere 2025 (Vorabveröffentlichung).</p><p><b>3D-Figur und Übungstexte:</b> für diese App gemacht.</p><p><b>Barcode-Leser:</b> zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). <b>Schrift:</b> Saira (SIL OFL 1.1).</p><p>Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste eines Studios.</p></div>` }),
  waehle(p) {
    return { t: p.titel || 'Übung wählen', immer: ersatzLauf, r: `${ersatzTeil(p)}${tauscht(p) && p.emp?.length && !p.alles ? '' : `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="wsuche" value="${esc(p.q || '')}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('wgruppe', p.g || '')}${p.m ? `<div class="chips um">${chip('wmuskel', '', `Nur ${MUSKELN[p.m][0]}`, true)}</div>` : ''}</div><div id="wliste" style="margin-top:8px">${waehleListe(p)}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>`}` };
  },
// Einmal nach dem Beenden: erst die Flamme, dann baut sich der Körper auf, dann die Muskeln mit ihren Sätzen. Darunter die ganze Übersicht
  abschluss({ id }) {
    const w = S.w.get(id), p = V.blatt.at(-1), neu = !p.da; if (!w) return { t: 'Training', r: '' }; p.da = 1;
    const fl = flammeNeu(p), n = p.flamme, t = KB.trainiert(w, UM), rk = rekorde(w), da = t.haupt.length || t.hilft.length; p.flamme = 0; const rest = BL.training({ id }).r; p.flamme = n;
    return { t: `${w.name} geschafft`, r: `<div class="abschluss ${neu ? 'neu' : ''} ${fl ? '' : 'ohnef'}" style="--fest:${341 + (fl ? 104 : 0) + (rk.length ? 72 : 0) + Math.ceil(t.haupt.length / 2) * 34 + (t.hilft.length ? 12 + 20 * Math.ceil(KB.inWorten(t.hilft).length / 38) : 0) + (t.ohne.length ? 28 : 0)}px">${fl}<div class="kacheln">${werteVomTraining(w).map(([z, e]) => `<p><b>${z}</b>${e}</p>`).join('')}</div>${rk.length ? `<div class="goldig">${sym('stern')}<p><b>${rk.length === 1 ? 'Neuer Bestwert' : `${rk.length} neue Bestwerte`}</b><span>${esc(rk.join(', '))}</span></p></div>` : ''}${KB.trainingsBild(t, { ...figurArt(), tipp: 1 })}
      <p class="mutipp leise klein" aria-live="polite">${da ? 'Sätze je Muskel. Tippe auf einen für die Übungen.' : t.cardio.length && !t.ohne.length ? `Heute war Ausdauer dran: ${esc(t.cardio.join(', '))}.` : 'Zu diesem Training sind keine Muskeln eingetragen.'}</p>
      <div class="mliste">${KB.muskelSaetze(t)}${t.ohne.length ? `<p class="leise klein">Ohne Muskelangabe: ${esc(t.ohne.join(', '))}.</p>` : ''}</div>
      <button class="knopf zwei kl" data-a="alle-saetze">Alle Sätze ansehen</button></div><div class="absaetze">${rest}</div>`, f: `<div class="paar"><button class="knopf zwei" data-a="bild-teilen" data-id="${id}">Als Bild teilen</button><button class="knopf" data-a="zu">Fertig</button></div>` };
  },
  teilen: p => ({ t: 'Mit Freunden teilen', r: `${segment('teil-art', p.art, [['muskeln', 'Nur Muskeln'], ['zahlen', 'Mit Übungen']])}<div class="teilrahmen"><img class="teilbild" alt="Vorschau vom Bild zum Teilen" hidden></div>`, f: '<button class="knopf" data-a="teil-los" disabled>Teilen</button>', immer: teilVorschau }),
  uebmenue({ n }) {
    const e = S.aktiv.ueb[n], u = U(e.id);
    return { t: u.name, r: `<div class="stapel"><button class="knopf" data-a="ueb-tausch" data-n="${n}">Gerät besetzt? Anderes nehmen</button>${ssMenue(e, n)}<button class="knopf zwei" data-a="geraet" data-id="${e.id}">${sym('figur', 's')}Ausführung und Gewichte</button></div><section class="block">${feld('Deine Einstellung am Gerät', 'unotiz', S.unotiz[e.id], `data-id="${e.id}" maxlength="80" placeholder="z. B. Sitz 4, Lehne 2"`)}</section><div class="stapel block">${stackKnopf(e, n)}<div class="paar"><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="-1" ${n > 0 ? '' : 'disabled'}>Nach oben</button><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="1" ${n < S.aktiv.ueb.length - 1 ? '' : 'disabled'}>Nach unten</button></div><button class="knopf weg" data-a="ueb-raus" data-n="${n}">Übung löschen</button></div>` };
  },
  fertig() {
    const w = S.aktiv, n = satzZahl(w), g = w.ueb.reduce((a, e) => a + e.saetze.length, 0), rk = rekorde(w), to = L.tonnage(w, UM);
    return { t: w.bearb ? 'Änderungen speichern' : 'Training beenden', r: `${werteReihe([...(w.nach || w.bearb ? [] : [gesamtText(w) ? [gesamtText(w), 'Gesamtzeit'] : werteVomTraining({ ...w, ende: endeVon(w) })[0]]), [`${n}<small> von ${g}</small>`, 'Sätze'], ...(to >= 50 ? [(x => [x, x === '1' ? 'Tonne' : 'Tonnen'])(fmt(to / 1000, 1))] : [])])}${n < g ? '<p class="leise" style="margin-top:12px">Offene Sätze werden nicht gespeichert.</p>' : ''}${rk.length ? `<div class="hinweis block"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''}<button class="knopf weg" style="margin-top:28px" data-a="verwerfen">${w.bearb || w.wieder ? 'Änderungen verwerfen' : 'Training löschen'}</button>`, f: `<div class="stapel"><button class="knopf" data-a="speichern-training" ${n ? '' : 'disabled'}>Training speichern</button><button class="knopf zwei" data-a="zu">Weiter ${w.bearb ? 'bearbeiten' : 'trainieren'}</button></div>` };
  },
});

/* ---------- Vorschau für eingefügte Daten ---------- */
document.addEventListener('touchstart', () => {}, { passive: true }); // Erst damit zeigt Safari auf dem iPhone gedrückte Knöpfe (:active)

/* ==================== Zeichnen ==================== */
Object.assign(TABS, { heute: ['Heute', 'hantel', heute], plan: ['Plan', 'kalender', planAnsicht], essen: ['Essen', 'besteck', essen], verlauf: ['Verlauf', 'verlauf', verlaufAnsicht], coach: ['Coach', 'blase', coach] });

/* ==================== Sicherung ==================== */
async function sichern() {
  // Was gerade nur im Arbeitsspeicher steht, weil das Speichern nicht geklappt hat, kommt mit
  const jetzt = V.not ? [] : [...Object.keys(LEER()).map(k => [k, k in STAMM ? STAMM[k] : S[k]]), ...[...S.w.values()].map(w => [`w:${w.id}`, w]), ...[...S.f].map(([d, l]) => [`f:${d}`, l])];
  const paare = [...await DB.alles().catch(() => []), ...jetzt]; if (!paare.length) return toast('Die Daten lassen sich gerade nicht lesen. Schließ die App ganz und öffne sie neu.');
  const name = `training-sicherung-${iso()}.json`, text = JSON.stringify({ app: 'training', version: 2, datum: iso(), daten: Object.fromEntries(paare) });
  const datei = new File([text], name, { type: 'application/json' }); let ok = false;
  try {
    if (navigator.canShare?.({ files: [datei] })) { await navigator.share({ files: [datei] }); ok = true; }
  } catch (e) { if (e.name === 'AbortError') return; }
  if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  const da = `Sicherung erstellt${ok ? '' : ', sie liegt in deinen Downloads'}`; if (V.not) return toast(da); S.einst.sicherung = iso(); await sichere('einst'); neuzeichnen(); toast(da);
}
async function einspielen(datei) {
  let o; try { o = JSON.parse(await datei.text()); } catch { return toast('Diese Datei ist keine Sicherung.'); }
  if (!istStand(o)) return toast('Diese Datei ist keine Sicherung aus dieser App.'); return standDazu(o);
}
// Zeichnet jede Ansicht einmal, ohne sie zu zeigen. Klappt das, startet die App mit diesen Daten auch
const probe = () => {
  for (const d of S.f.keys()) tagesSumme(d);
  // Schaden, der sonst erst beim Öffnen eines Blattes auffällt: gemerktes Essen, alte Trainings, Plan und eigene Übungen
  for (const x of [...S.eigen, ...Object.values(S.off), ...Object.values(S.merk), ...S.mahl.flatMap(m => m.t)]) L.naehr(x.p, 1);
  for (const w of [...alleW(), ...(S.aktiv ? [S.aktiv] : [])]) { L.langDatum(w.datum); if (w.phase) phasenMarke(w.phase); if (w.form) BF.kurz(w.form); w.ueb.forEach(e => e.saetze.filter(s => s.ok)); }
  [heute, kalender, wochenplan, geraete, tagebuch, essensplanAnsicht, vMomentum, vKraft, vGewicht, vEssen, vCardio, BL.einstellungen, BL.suppl, BL.checkin, BL.startwerte, S.aktiv && trainingAnsicht, ...S.plan.tage.map(t => () => planTag(String(t.id)).name), ...S.ueig.map(u => () => BL.geraet({ id: u.id }))].forEach(f => f && f());
};
// Hat noch niemand etwas eingetragen? Nur dann reicht beim Einspielen eine einfache Frage
const unberuehrt = () => !alleW().length && !S.f.size && !S.plan.wunsch && !S.aktiv && !S.etappe && !S.einst.ziel && !S.suppl.l.length && !Object.keys(S.gut).length && !['kg', 'kfa', 'akt', 'eigen', 'mahl', 'ueig', 'pausen'].some(k => S[k].length);
const istStand = o => o?.app === 'training' && !!o.daten && typeof o.daten === 'object' && !!o.daten.plan?.tage;
async function standDazu(o) {
  const k = L.sauber(o.daten); if ('suppl' in k) k.suppl = SU.pruefe(k.suppl); if ('pausen' in k) k.pausen = PS.pruefe(k.pausen); if ('gut' in k) k.gut = JU.pruefe(k.gut); if ('halb' in k) k.halb = K.halbPruefe(k.halb, iso());
  if ('etappe' in k) k.etappe = ET.pruefe(k.etappe);
  for (const [n, v] of Object.entries(k)) if (n.startsWith('w:') && v && typeof v === 'object') v.id = n.slice(2); // sonst könnte eine fremde Datei ein eigenes Training treffen
  const n = Object.keys(k).filter(x => x.startsWith('w:')).length, t = Object.keys(k).filter(x => x.startsWith('f:')).length, wann = /^\d{4}-\d\d-\d\d$/.test(o.datum) ? `${L.tagMonat(o.datum)}${o.datum.slice(0, 4)}` : 'unbekannten Datum', inhalt = `${mehrzahl(n, 'Training', 'Trainings')} und ${mehrzahl(t, 'Tag', 'Tage')} Essen`, blind = V.not || V.nur, leer = blind || unberuehrt();
  const wie = o.art === 'uebernahme' ? await frage('Alte Daten übernehmen?', `Dabei sind ${inhalt}, dazu Plan, Kalorienziel und Gewichte der Geräte. Deine eigenen Trainings und Einträge bleiben.`, 'Übernehmen') && 'dazu'
    : leer ? await frage('Sicherung einspielen?', `Stand vom ${wann}: ${inhalt}.${blind ? ' Sie ersetzt alles, was jetzt auf dem Handy gespeichert ist.' : V.frisch ? '' : ' Dein Plan in der App wird dabei ersetzt.'}`, 'Einspielen') && 'alles'
    : { true: 'alles', zwei: 'dazu' }[await frage('Sicherung einspielen?', `Stand vom ${wann}: ${inhalt}. Ersetzen löscht, was jetzt in der App steht. Zusammenführen ergänzt nur, was fehlt.`, 'Alles ersetzen', '', 'Zusammenführen')];
  if (!wie) return; DB.nurLesen(V.nur = false);
  let alt; try {
    alt = [...await DB.alles()]; if (wie === 'alles') await DB.ersetzeAlles(Object.entries(k)); else await DB.schreibeAlle(zusammen(k, o.art === 'uebernahme'));
    uebernimm(await DB.alles()); momentumMerken(null); probe();
  } catch (e) { // Schaden fällt oft erst beim Zeichnen auf. Dann alles zurück auf den Stand davor
    console.error(e); try { if (alt) { await DB.ersetzeAlles(alt); uebernimm(new Map(alt)); momentumMerken(null); } zeichne(); } catch { return rettung(); }
    return toast('Diese Daten sind beschädigt. Auf deinem Handy ist alles wie vorher.');
  }
  V.not = V.frisch = false; alleZu(); V.tab = 'heute'; zeichne(true); toast(wie === 'alles' ? 'Sicherung eingespielt' : 'Daten übernommen');
}
// Wie viele Trainings geplant waren: Hat die Datei ältere Trainings, gelten bis zum ersten eigenen ihre Zahlen, sonst reißt die Serie an Wochen mit einem anderen Plan
function sollDazu(v, k) {
  const erstes = l => l.filter(w => w?.ende && !w.start0 && w.datum).map(w => w.datum).sort()[0] || iso(), e = erstes(alleW()), mo = L.montag(e); if (!v?.length || erstes(Object.entries(k).filter(([n]) => n.startsWith('w:')).map(x => x[1])) >= mo) return v?.length > S.soll.length ? v : S.soll;
  const da = S.soll.filter(s => s.ab > mo), jetzt = S.soll.findLast(s => s.ab <= mo) || { n: S.plan.tage.length }; return [...v.filter(s => s.ab < mo), { ...jetzt, ab: mo, seit: jetzt.seit > e ? jetzt.seit : e }, ...da];
}
// Zusammenführen: Eigene Einträge gewinnen. Bei der Übernahme aus der alten App kommen Plan, Ziel und Phasen aus der Datei.
function zusammen(k, neuAn) {
  const p = [], jeTag = (a, b) => [...a.filter(x => !b.some(y => y.d === x.d)), ...b].sort((x, y) => x.d < y.d ? -1 : 1), jeId = (a, b) => [...a.filter(x => !b.some(y => y.id === x.id)), ...b];
  for (const [n, v] of Object.entries(k)) {
    if (n.startsWith('w:')) { if (neuAn && v.id !== 'start' || !S.w.has(v.id)) p.push([n, v]); }
    else if (n.startsWith('f:')) { const d = S.f.get(n.slice(2)); if (!d?.length || d.every(x => x.q === 'alt')) p.push([n, v]); }
    else if (n === 'kg' || n === 'kfa') p.push([n, jeTag(v, S[n])]);
    else if (n === 'einst') { const e = { ...S.einst, weg: { ...(v.weg || {}), ...S.einst.weg }, person: { ...(v.person || {}), ...Object.fromEntries(Object.entries(S.einst.person || {}).filter(([, x]) => x != null)) } }; const zv = Array.isArray(v.ziele) ? K.zielePruefe(v.ziele) : K.zieleAlt(v, k.check), ze = S.einst.ziele || []; e.ziele = neuAn || !S.einst.ziel ? K.zieleZusammen(zv, ze) : K.zieleZusammen(ze, zv); if (neuAn || !S.einst.ziel) { e.heutemodus = null; for (const x of ['ziel', 'modus', 'zielSeit', 'phasen', 'ohneKcal']) if (v[x]) e[x] = v[x]; if (v.modus) { e.phasen = v.phasen || []; e.modusSeit = v.modusSeit || v.zielSeit; e.vorher = v.vorher; e.nein = null; } } if (neuAn) e.sicherung ||= v.sicherung; if (!e.zeit) { e.zeit = v.zeit; e.ss = v.ss; } e.mzab ||= v.mzab; if (v.orte) e.orte ||= v.orte; p.push([n, e]); }
    else if (n === 'orte') p.push([n, Object.fromEntries([...new Set([...Object.keys(v), ...Object.keys(S.orte)])].map(k => { const a = O.raum(v[k]), b = O.raum(S.orte[k]); return [k, { gew: { ...a.gew, ...b.gew }, unotiz: { ...a.unotiz, ...b.unotiz }, uaus: [...new Set([...a.uaus, ...b.uaus])], ersatz: { ...a.ersatz, ...b.ersatz } }]; }))]);
    else if (['ueig', 'eigen', 'mahl', 'akt'].includes(n)) p.push([n, jeId(v, S[n])]);
    else if (n === 'etappe') { if (v && !S.etappe) p.push([n, v]); } // Das eigene Wunschgewicht gewinnt
    else if (n === 'soll') p.push([n, sollDazu(v, k)]);
    else if (n === 'suppl') p.push([n, SU.dazu(v, S.suppl)]); else if (n === 'pausen') p.push([n, PS.pruefe(jeId(v, S.pausen))]); else if (n === 'gut') p.push([n, { ...v, ...S.gut }]); else if (n === 'halb') p.push([n, { ...v, ...S.halb }]);
    else if (n === 'uaus') p.push([n, [...new Set([...v, ...STAMM.uaus])]]);
    else if (['unotiz', 'gew', 'off', 'merk'].includes(n)) p.push([n, { ...v, ...(n in STAMM ? STAMM[n] : S[n]) }]);
    else if (['plan', 'zyk', 'check', 'verb'].includes(n) && neuAn) p.push([n, n === 'plan' ? pausenNeu(v) : v]);
  }
  return p;
}

/* ---------- Woche umstellen ---------- */
Object.assign(A, {
  undo: () => { zuruecknehmen?.(); toastWeg(); },
  zu: () => { const { typ } = V.blatt.at(-1) || {}; if (typ === 'planer' && V.frisch) return A['plan-spaeter'](); if (typ === 'uebneu') V.uneu = null; if (typ === 'rezept') rezWeg(); zu(); zeichne(); },
  tab: ({ w }) => { if (w === 'essen' && V.tab !== 'essen') { V.etag = iso(); V.em = null; V.estufe = 'w'; } if (w === V.tab) { if (w === 'heute' && (V.wahl || V.hm)) { V.wahl = V.hm = V.htag = null; zeichne(); } scrollTo(0, 0); return; } V.tab = w; V.vfrei = V.voff = V.pueb = null; V.supplda = ''; V.auf = {}; zeichne(true); },
  blatt: ({ w, id }) => { if (w === 'bereich') V.ber = null; if (w === 'wiegen') V.kgneu = null; if (w === 'ziel') { V.pers = null; V.zielneu = V.zielwahl = null; } if (w === 'uebneu') V.uneu = null; if (w === 'aktiv') V.akt = null; if (w === 'mzzeiten') V.mzt = null; if (w === 'planer') V.pl = null; if (w === 'startwerte') V.start = {}; if (w === 'tagplan') V.planoffen = null; oeffne(w, { id }); },
  klappe: ({ k, kurz }, el) => { const auf = el.getAttribute('aria-expanded') !== 'true'; el.setAttribute('aria-expanded', auf); (document.getElementById(el.getAttribute('aria-controls')) || el.nextElementSibling).hidden = !auf; if (kurz) V.auf[k] = auf; else { S.einst.auf = { ...(typeof S.einst.auf === 'object' ? S.einst.auf : {}), [k]: auf ? 1 : 0 }; sichere('einst'); } if (auf) figurBilder(); },
  'einr-weg': () => { const alt = { ...S.einst.weg }; einrichten().forEach(([k]) => { S.einst.weg[k] = 1; }); sichere('einst'); zeichne(); toast('Ausgeblendet. Alles davon findest du in den Einstellungen und im Plan.', () => { S.einst.weg = alt; sichere('einst'); zeichne(); }); },
  einrichten: ({ w }) => { if (w === 'geraete') { hinweisWeg('geraete'); V.tab = 'plan'; V.plan = 'geraete'; V.ggruppe = ''; zeichne(true); } else if (w === 'suppl') A['suppl-auf'](); else if (w === 'kfa') A['kfas-auf']({ w: '' }); else A.blatt({ w }); },
  weglassen: ({ w }) => { hinweisWeg(w); zeichne(); toast('Ausgeblendet', () => { delete S.einst.weg[w]; sichere('einst'); zeichne(); }); },
  licht: ({ w }) => { S.einst.licht = w; lichtAn(w); sichere('einst'); blatt(); },
  farbe: ({ w }) => { S.einst.farbe = w; document.documentElement.dataset.farbe = w; sichere('einst'); blatt(); },
  sichern,
  'alles-weg': async () => {
    if (!await frage('Alle Daten löschen?', 'Trainings, Essen, Gewicht und Plan werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen')) return;
    DB.nurLesen(V.nur = false); await DB.ersetzeAlles([]); V.not = false; uebernimm(new Map()); alleZu(); V.tab = 'heute'; zeichne(true); toast('Alles gelöscht');
  },
  gewaehlt: ({ id }) => {
    if (V.blatt.at(-1).zweck === 'ss') return ssDazu(V.blatt.at(-1).n, id);
    const p = V.blatt.at(-1), u = U(id), neu = jungUeb(meinBereich({ id, s: u.art === 'cardio' ? 1 : 3, von: u.von, bis: u.bis, p: u.pause }));
    if (p.zweck === 'ssplan') {
      if (u.art === 'cardio') return toast('Mit Cardio geht kein Supersatz.'); const l = planTag(p.tag).ueb, j = l.findIndex((x, i) => x.id === id && i !== p.n && SS.partner(l, i) < 0);
      return j < 0 ? ssPlanSetzen(p.tag, p.n, p.n + 1, neu) : ssPlanSetzen(p.tag, p.n, j);
    }
    if (p.zweck === 'plan') { planTag(p.tag).ueb.push(neu); sichere('plan'); } else if (p.zweck === 'plantausch') { const l = planTag(p.tag).ueb, a = l[p.n]; l[p.n] = { ...neu, s: a.s, p: a.p, ...SS.mit(a) }; sichere('plan'); }
    else if (p.zweck === 'dazu') {
      // Wer beim Bearbeiten eines gerade beendeten Trainings noch eine Übung dazunimmt, will weitertrainieren
      const a = S.aktiv; if (a.bearb && kannWeiter({ ...a, ende: a.endeAlt })) { alsLive(a, a.endeAlt); V.timer = V.satz = V.gestoppt = null; wachbleiben(); toast('Dein Training geht weiter'); }
      a.ueb.push(neueUebung(id)); sichere('aktiv'); alleZu(); uebNeu(S.aktiv.ueb.length - 1); return; }
    else if (p.zweck === 'tausch') { const a = S.aktiv.ueb[p.n]; S.aktiv.ueb[p.n] = neueUebung(id, { ...neu, s: a.s, p: a.p, ...SS.mit(a) }); V.offen = p.n; sichere('aktiv'); alleZu(); zeichne(); return; }
    zu(); zeichne(); toast(`${u.name} hinzugefügt`);
  },
  'ueb-menue': ({ n }) => oeffne('uebmenue', { n: Number(n) }),
  'ueb-dazu': () => oeffne('waehle', { zweck: 'dazu' }),
  'ueb-tausch': ({ n }) => { const u = U(S.aktiv.ueb[n].id); oeffne('waehle', { zweck: 'tausch', n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id }); },
  'pin-ja': async () => {
    const m = pinPaare(), zurueck = new Map([...m].map(([a, b]) => [b, a])); if (!m.size || S.aktiv) return;
    try { await pinUmstellen(m); } catch (e) { console.error(e); return toast('Speichern hat nicht geklappt. Bitte versuch es noch einmal.'); }
    hinweisWeg('pin'); zeichne(); toast('Umgestellt. Deine Gewichte sind übernommen.', async () => { if (S.aktiv) return; await pinUmstellen(zurueck); delete S.einst.weg.pin; sichere('einst'); zeichne(); });
  },
  'pin-nein': () => { hinweisWeg('pin'); zeichne(); toast('Bleibt, wie es ist. Tauschen kannst du jederzeit im Plan.'); },
  'ueb-zug': ({ n, r }) => { const j = SS.zug(S.aktiv.ueb, Number(n), Number(r)); V.offen = j; V.blatt.at(-1).n = j; sichere('aktiv'); neuzeichnen(); },
  'ueb-raus': async ({ n }) => {
    const a = S.aktiv, e = a.ueb[n], tag = live(a) && a.tag && S.plan.tage.find(t => t.id === a.tag), k = e.saetze.filter(x => x.ok).length, wie = await loeschFrage(e.id, tag, k ? `${k === 1 ? 'Der geschaffte Satz geht' : `Die ${k} geschafften Sätze gehen`} dabei verloren. ` : ''); if (!wie || S.aktiv !== a || a.ueb[n] !== e) return;
    const plan = structuredClone(S.plan), offen = V.offen; a.ueb.splice(n, 1); if (V.offen >= 0) V.offen = Math.min(V.offen, a.ueb.length - 1); if (V.offen >= 0 && live(a) && !AB.offen(a.ueb[V.offen])) V.offen = a.ueb.findIndex(AB.offen); V.satz = V.waehl = null; if (wie === 'plan') { ausPlan(tag, e.id); sichere('plan'); } sichere('aktiv'); alleZu(); zeichne();
    toast(`${U(e.id).name} ${wie === 'plan' ? 'ist aus dem Plan raus' : 'gelöscht'}`, () => { if (S.aktiv === a) { a.ueb.splice(n, 0, e); V.offen = offen; sichere('aktiv'); } if (wie === 'plan') { S.plan = plan; sichere('plan'); } zeichne(); });
  },
  beenden: () => { V.flamme = serien(iso()).training; oeffne('fertig'); KB.vorab(figurArt()); },
  'speichern-training': async () => {
    if (!S.aktiv) return; // Zweimal schnell getippt: Es ist schon gespeichert
    const a = S.aktiv, w = { ...a, ueb: a.ueb.map((e, i) => ({ id: e.id, ...(SS.partner(a.ueb, i) < 0 ? {} : SS.mit(e)), ...(e.schon ? { schon: true } : {}), ...(e.weg ? { weg: 1 } : {}), saetze: e.saetze.filter(s => s.ok).map(({ kg, w: r, rir }) => ({ kg, w: r, ...(rir == null ? {} : { rir }), ok: true })) })).filter(e => e.saetze.length), ende: a.bearb ? a.endeAlt : a.nach ? a.start + 1 : endeVon(a) }; delete w.bearb; delete w.endeAlt; delete w.letzt; delete w.pe; delete w.wieder;
    // Hat das Speichern nicht geklappt, bleibt das Training offen
    w.schaetz = a.bearb || a.nach ? 0 : Math.round(D.fertigSek(a.ueb, U, id => U(id).pause)); // siehe tempo() in dauer.js
    const davor = S.w.get(w.id); if (!await sichereW(w)) { if (davor) S.w.set(w.id, davor); else S.w.delete(w.id); return; } S.aktiv = null; V.timer = null; V.training = false; await sichere('aktiv'); alleZu(); V.tab = 'heute'; zeichne(true); wachbleiben(); oeffne(a.bearb || a.nach ? 'training' : 'abschluss', { id: w.id });
  },
// Aus Versehen gestartet: Ohne Sätze ist es gleich weg, mit Sätzen fragt die App erst. Beides lässt sich zurücknehmen.
  verwerfen: async () => {
    const alt = S.aktiv; if (!alt) return; const b = alt.bearb || alt.wieder; if (satzZahl(alt) && !await frage(b ? 'Änderungen verwerfen?' : 'Training löschen?', b ? 'Das gespeicherte Training bleibt, wie es war.' : 'Die eingetragenen Sätze gehen verloren.', b ? 'Verwerfen' : 'Löschen')) return;
    S.aktiv = null; V.timer = V.satz = V.gestoppt = null; V.training = false; sichere('aktiv'); alleZu(); zeichne(true); wachbleiben();
    if (!b) toast('Training gelöscht', () => { if (S.aktiv) return; S.aktiv = alt; V.training = true; sichere('aktiv'); zeichne(true); weiterMachen(); wachbleiben(); });
  },
  training: ({ id }) => oeffne('training', { id }),
  'alle-saetze': () => $('.absaetze').scrollIntoView({ block: 'start' }),
// Das Bild entsteht schon in der Vorschau. Das iPhone teilt nur, wenn zwischen Tipp und Teilen nichts mehr gerechnet wird.
  'bild-teilen': ({ id }) => oeffne('teilen', { id, art: 'muskeln' }),
  'teil-art': ({ w }) => { const p = V.blatt.at(-1); if (p?.typ !== 'teilen' || p.art === w) return; p.art = w; $$('[data-a=teil-art]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w)); teilVorschau(p); },
  'teil-los': async () => {
    const datei = V.teil?.datei; if (!datei) return;
    try { if (navigator.canShare?.({ files: [datei] })) return await navigator.share({ files: [datei] }); } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Das Bild liegt in deinen Downloads');
  },
  'training-weiter': ({ id }) => {
    if (S.aktiv) return toast('Es läuft schon ein Training.'); const w = S.w.get(id); if (!kannWeiter(w)) return toast('Das Training ist schon zu lange her. Du kannst es bearbeiten.');
    S.aktiv = alsLive(alsAktiv(structuredClone(w)), w.ende); V.training = true; V.offen = -1; V.timer = V.satz = V.zu = V.gestoppt = V.waehl = null; V.fauf = false; sichere('aktiv'); alleZu(); zeichne(true); wachbleiben(); oeffne('waehle', { zweck: 'dazu' });
  },
  bearbeiten: async ({ id, n }) => { if (S.aktiv && !await frage('Es läuft gerade ein Training', `${S.aktiv.name} wird verworfen, wenn du ein altes bearbeitest.`, 'Bearbeiten')) return; const w = structuredClone(S.w.get(id)); S.aktiv = { ...alsAktiv(w), bearb: true, endeAlt: w.ende, ende: undefined }; V.training = true; V.offen = Number(n) || 0; V.timer = V.satz = V.zu = V.gestoppt = null; V.fauf = false; sichere('aktiv'); alleZu(); zeichne(true); },
  'training-weg': ({ id }) => { const w = S.w.get(id); S.w.delete(id); momentumMerken(null); loesche(`w:${id}`); alleZu(); zeichne(); toast('Training gelöscht', () => { sichereW(w); zeichne(); }); },
  neuladen: () => location.reload(),
  version: versionSuchen,
  ansehen: () => { DB.nurLesen(); V.nur = true; V.not = false; uebernimm(new Map()); zeichne(true); essenLaden(); toast('Nur zum Ansehen: Was du jetzt einträgst, wird nicht gespeichert.'); },
  trotzdem: () => { sessionStorage.setItem('browser', '1'); los(); },
});

Object.assign(I, {
  etwas: (v, { k }) => { V.et[k] = zahlPers(v, k); $('#etvor').innerHTML = etVorschau(); $('#etrest').hidden = etJung(); $('[data-a=etappe-ok]').textContent = etJung() ? 'Schließen' : 'Speichern'; },
});

Object.assign(W, {
  abfrage: el => { S.einst.abfrage = el.checked; sichere('einst'); },
  flammen: el => { S.einst.flammen = el.checked; sichere('einst'); zeichne(); },
  tipps: el => { S.einst.tipps = el.checked; sichere('einst'); zeichne(); },
  einspielen: el => { const f = el.files[0]; el.value = ''; if (f) einspielen(f); },
});

/* ==================== Übung wechseln ==================== */
const tauschListe = p => p.zweck === 'plantausch' ? planTag(p.tag)?.ueb || [] : S.aktiv?.ueb || [], tauscht = p => ['tausch', 'plantausch'].includes(p.zweck);
function ersatzTeil(p) {
  if (!tauscht(p)) return ''; const l0 = tauschListe(p), alt = l0[p.n]; if (!alt) return '';
  const v = U(alt.id), war = new Map(); for (const w of L.sortiert(alleW())) for (const e of w.ueb) { const s = e.saetze.filter(x => x.ok && x.w > 0); if (s.length && !(orteDa() && O.gebunden(U(e.id)) && O.vonW(w, S.einst.orte) !== ortJetzt())) war.set(e.id, s); }
  const neuling = S.plan.wunsch?.stufe !== 'geuebt' && alleW().filter(w => w.ende && !w.start0).length < 30, { l, nebenbei } = EZ.ersatz(v, da(), { heute: l0.map(x => x.id), war, neuling, ort: l0.length > 1 && l0.every(x => EZ.ohneGeraet(U(x.id))) ? 'ohne' : EZ.ortVon(S.plan, U) }), n = l.length; // ein Training ganz ohne Geräte bleibt eins, auch wenn der Plan im Studio läuft
  p.emp = l.map(x => x.u.id); p.k = Math.min(p.k || 0, Math.max(0, n - 1)); if (p.m && !filtere(da(), '', '', p.m).some(u => u.id !== p.ausser && !p.emp.includes(u.id))) delete p.m;
  const karte = x => {
    const u = x.u, s = war.get(u.id), a = alsErsatz(u.id, alt).saetze[0], jetzt = p.zweck === 'tausch' && S.aktiv, bild = fbild(u.id, 'ebild') || `<span class="ebild leer">${sym('hantel')}</span>`;
    return `<li><button data-a="geraet" data-id="${u.id}" aria-label="Ausführung von ${esc(u.name)} ansehen">${bild}<span class="marke">${GRUPPEN[u.gruppe]}</span><i>${sym('spielen')}</i></button><h3><span class="gold">${esc(u.name)}</span></h3><p>${EZ.grund(v, x, nebenbei)}</p>${s ? `<p class="gut">${sym('haken')}Schon gemacht, zuletzt ${satzMit(u, s[0])}</p>` : ''}${jetzt?.bearb ? '' : `<p><b>${a?.kg == null ? `Zum ersten Mal: ${u.art === 'hilfe' ? 'Stell viel Hilfe ein' : 'Fang leicht an'}` : `${!s ? 'Start' : !jetzt || jetzt.nach ? 'Vorschlag' : 'Heute'}: ${satzMit(u, a)}`}</b></p>`}</li>`;
  };
  const hier = orteAn() && p.zweck === 'tausch' && !S.aktiv.bearb && (alt.fuer || planTag(S.aktiv.tag)?.ueb.some(x => x.id === alt.id)), wahl = hier || (istVorab(p.tag) ? planTag(p.tag).t.ueb.some(x => x.id === alt.id) : p.zweck === 'tausch' && !S.aktiv.bearb && planTag(S.aktiv.tag)?.ueb.some(x => x.id === alt.id)) ? segment('ers-dauer', p.immer === 'ort' ? 2 : p.immer ? 1 : 0, [[0, 'Nur heute'], ...(hier ? [[2, `In ${esc(ortHeisst())}`]] : []), ...(alt.fuer ? [] : [[1, hier ? 'Überall' : 'Immer im Plan']])]) : '';
  return `<section class="ersatz">${wahl}${n ? `<div class="zeile"><h2 class="gold">Empfohlen</h2><span class="z" role="status"></span></div>${nebenbei ? '<p class="leise">Ein zweites Gerät nur dafür gibt es hier nicht.</p>' : ''}<ul>${l.map(karte).join('')}</ul>
    <div class="eknopf">${n > 1 ? `<button class="rund voll" data-a="ers-weiter" data-r="-1" aria-label="Vorheriger Vorschlag">${sym('zurueck')}</button>` : ''}<button class="knopf" data-a="ers-nimm">Diese nehmen</button>${n > 1 ? `<button class="rund voll" data-a="ers-weiter" data-r="1" aria-label="Nächster Vorschlag">${sym('weiter')}</button>` : ''}</div>${n < 3 && !nebenbei ? '<p class="leise klein">Mehr, was wirklich passt, gibt es hier nicht.</p>' : ''}` : '<p class="leise">Dafür gibt es hier keinen guten Ersatz. In der Liste stehen alle anderen Übungen.</p>'}</section>${n && !p.alles ? '<button class="knopf zwei" style="margin-top:28px" data-a="ers-alle">Alle Geräte zeigen</button>' : '<h2 class="eandere" tabindex="-1">Alle anderen</h2>'}`;
}
// Der Streifen lässt sich mit dem Finger schieben oder mit den Pfeilen blättern. Genommen wird immer die Karte, die gerade vorn steht.
const ersatzZu = (o, i) => o.scrollTo({ left: o.children[i].offsetLeft - o.children[0].offsetLeft, behavior: 'instant' });
function ersatzLauf(p) {
  const o = $('.ersatz > ul'); if (!o) return; const n = o.children.length, weit = n > 1 ? o.children[1].offsetLeft - o.children[0].offsetLeft : 1;
  const stand = erst => { if (!o.isConnected) return; const k = Math.max(0, Math.min(n - 1, Math.round(o.scrollLeft / weit))); if (k === p.k && erst !== true) return; p.k = k; const name = esc(U(p.emp[k]).name); if (n > 1) $('.ersatz [role=status]').innerHTML = `${k + 1} von ${n}<i>, ${name}</i>`; $('[data-a=ers-nimm]').setAttribute('aria-label', `Diese nehmen: ${U(p.emp[k]).name}`); };
  if (p.k) ersatzZu(o, p.k); stand(true); o.onscroll = stand;
}
// Im laufenden Training. Geschafftes bleibt als eigene Übung stehen, nur die offenen Sätze ziehen um. Geht es zurück zur alten Übung, kommen beide Teile wieder zusammen.
function tausche(n, id, wann) {
  const immer = wann === true, a = S.aktiv, davor = a.ueb, alt = davor[n], u = U(id), v = U(alt.id), fertig = alt.saetze.filter(s => s.ok), offen = alt.saetze.length - fertig.length, tag = immer ? planTag(a.tag) : null, i = tag ? tag.ueb.findIndex(x => x.id === alt.id) : -1, planAlt = tag?.ueb[i], planNeu = i >= 0 && ersatzPlan(id, planAlt);
  if (planNeu) { tag.ueb[i] = planNeu; sichere('plan'); }
  // Nur an diesem Standort: Der Plan bleibt, gemerkt wird, was die Übung aus dem Plan hier ersetzt. Zurück zur alten Übung löscht den Ersatz.
  const wurzel = alt.fuer || alt.id, x = wann === 'ort' ? ortRaum() : null, davorE = x && { ...x.ersatz }; if (x) { if (id === wurzel) delete x.ersatz[wurzel]; else x.ersatz[wurzel] = id; sichere('orte'); }
  let text = x ? `In ${ortHeisst()} ab jetzt ${u.name}.` : planNeu ? `Ab jetzt immer ${u.name}.` : fertig.length ? 'Gewechselt.' : u.name === v.name ? `${u.name}: jetzt ${GRUPPEN[u.gruppe]}` : `${u.name} statt ${v.name}`;
  if (a.bearb) { a.ueb = davor.map(x => x === alt ? { ...alsErsatz(id, alt), saetze: alt.saetze } : x); V.offen = n; text = 'Gewechselt. Prüf noch die Gewichte.'; }
  else if (planNeu && !offen) text = `Ab dem nächsten Mal ${u.name}`;
  else {
    const e = alsErsatz(id, alt), p = alt.ss && davor[n - 1]?.ss === alt.ss ? n - 1 : n, vor = davor[p - 1], l = [...davor]; if (offen && offen < e.saetze.length) { e.saetze.splice(offen); e.s = offen; } // p: Geschafftes aus einem Supersatz steht davor, nicht dazwischen
    if (!fertig.length && vor?.id === id && vor.saetze.length && vor.saetze.every(s => s.ok)) { const z = vor.saetze.at(-1); l[n] = { ...vor, s: vor.saetze.length + e.saetze.length, ...mitPaar(alt), saetze: [...vor.saetze, ...e.saetze.map(() => ({ kg: z.kg, w: z.w, plan: z.w, ok: false }))] }; l.splice(p - 1, 1); V.offen = n - 1; }
    else { l[n] = e; if (fertig.length) { const { ss, ...x } = alt; l.splice(p, 0, { ...x, s: fertig.length, saetze: fertig }); } V.offen = n + (fertig.length ? 1 : 0); }
    if (orteDa() && id !== wurzel && (alt.fuer || x)) l[V.offen] = { ...l[V.offen], fuer: wurzel }; a.ueb = l; if (fertig.length) text = offen ? `${text} ${fertig.length === 1 ? 'Dein Satz bleibt.' : `Deine ${fertig.length} Sätze bleiben.`}` : `${u.name} kommt dazu`;
  }
  sichere('aktiv'); alleZu(); V.vor = { a: 'oeffnen', n: String(V.offen) }; zeichne(); $('.uebung.auf')?.scrollIntoView({ block: 'nearest' });
  toast(text, () => { if (x) { x.ersatz = davorE; sichere('orte'); } if (planNeu) { const j = tag.ueb.indexOf(planNeu); if (j >= 0) tag.ueb[j] = planAlt; sichere('plan'); } if (S.aktiv?.id === a.id) { S.aktiv.ueb = davor; V.offen = n; sichere('aktiv'); } zeichne(); });
}
function planTausche(tag, n, id, immer) {
  if (istVorab(tag)) {
    const t = planTag(tag), altV = t.ueb.map(x => ({ ...x })), alt = t.ueb[n], altP = t.t.ueb.map(x => ({ ...x })), i = immer ? t.t.ueb.findIndex(x => x.id === alt.id) : -1;
    t.ueb[n] = ersatzPlan(id, alt); if (i >= 0) vorabMit(t.t, () => { t.t.ueb[i] = ersatzPlan(id, t.t.ueb[i]); }); V.voff = null; sichere('plan'); zu(); zeichne();
    return toast(i >= 0 ? `Ab jetzt immer ${U(id).name}` : `${U(id).name} statt ${U(alt.id).name}`, () => { if (i >= 0) vorabMit(t.t, () => { t.t.ueb = altP; }); t.v.ueb = altV; sichere('plan'); zeichne(); });
  }
  const l = planTag(tag).ueb, alt = l[n], neu = l[n] = ersatzPlan(id, alt); sichere('plan'); zu(); zeichne();
  toast(`${U(id).name} statt ${U(alt.id).name}`, () => { const i = l.indexOf(neu); if (i >= 0) l[i] = alt; planSpeichern(); });
}
// Beim Tauschen heißt ein Tipp auf eine Übung: wechseln. Beim Hinzufügen bleibt alles, wie es war.
const hinzufuegen = A.gewaehlt;

Object.assign(A, {
  gewaehlt: d => { const p = V.blatt.at(-1); if (!tauscht(p)) hinzufuegen(d); else if (p.zweck === 'plantausch') planTausche(p.tag, p.n, d.id, p.immer); else tausche(p.n, d.id, p.immer); },
  'ers-nimm': () => { const p = V.blatt.at(-1); A.gewaehlt({ id: p.emp[p.k] }); },
  'ers-weiter': ({ r }) => { const p = V.blatt.at(-1), n = p.emp.length; ersatzZu($('.ersatz > ul'), (p.k + Number(r) + n) % n); },
  'ers-alle': () => { V.blatt.at(-1).alles = true; blatt(); const h = $('.eandere'); h?.scrollIntoView({ block: 'start' }); h?.focus({ preventScroll: true }); },
  'ers-dauer': ({ w }) => { V.blatt.at(-1).immer = w === '2' ? 'ort' : w === '1'; $$('[data-a=ers-dauer]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w)); },
});

/* ==================== Supplemente ==================== */
document.addEventListener('submit', e => { if (e.target.dataset.f === 'suppl') { e.preventDefault(); supplEigenes(); } });
// Zurück in der App: Ist inzwischen eine Uhrzeit erreicht, rückt die Tafel nach oben. Im Hintergrund läuft dafür nichts.
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (supplSpaeter) supplSichern(); } else if (V.tab === 'heute' && !(V.training && S.aktiv) && S.suppl.l.length && supplBild !== supplLage()) zeichne(); });

/* ==================== Kinder und Jugendliche ==================== */
// Wer doppelt tippt, trifft beim zweiten Mal oft, was gerade erst dort erschienen ist: unter „Fertig“ die Leiste, unter dem Kreuz die Einstellungen, neben einer Rückfrage den Rand.
// Der zweite Tipp mit dem Finger an derselben Stelle zählt nicht, wenn dort jetzt etwas anderes liegt oder ein Blatt auf- oder zugegangen ist (V.bild). Zweimal Plus oder zwei Ziffern gehen weiter.
let finger = false, erster = { t: -1e4 }; const kennung = el => JSON.stringify(el?.closest('[data-a]')?.dataset || 0);
const daneben = e => finger && erster.finger && (e.type !== 'click' || e.detail > 0) && e.timeStamp - erster.t < 350 && Math.hypot(e.clientX - erster.x, e.clientY - erster.y) < 30 && (V.bild !== erster.bild || kennung(document.elementFromPoint(erster.x, erster.y)) !== erster.k);
document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; }, true);
document.addEventListener('pointerdown', e => { if (e.target.closest?.('[data-a=scannen]')) import('./scanner.js').then(m => m.vorbereiten()).catch(() => {}); }, { capture: true, passive: true });
['mousedown', 'click'].forEach(k => document.addEventListener(k, e => { if (daneben(e)) { e.preventDefault(); e.stopImmediatePropagation(); } else if (k === 'click') erster = { finger: finger && e.detail > 0, t: e.timeStamp, x: e.clientX, y: e.clientY, bild: V.bild, k: kennung(e.target) }; }, true));
// Doppeltes Antippen trägt nicht doppelt ein und speichert nur einmal. Mit dem Finger löscht es auch nicht gleich noch das, was nachrückt, und klappt oder hakt nichts sofort wieder um.
const EINMAL = ['mport-ok', 'rez-ok', 'rest-dazu', 'eplan-essen', 'mahl-dazu', 'imp-ok', 'wiegestern', 'menge-ok', 'speichern-training', 'pl-ok', 'nachholen', 'starten']; let tipp = ['', 0, ''];
const nochmal = (el, a, k, ms, finger) => EINMAL.includes(a) ? tipp[0] === k && ms < 700 : finger && (/-weg$/.test(a) ? tipp[2] === a && ms < 450 : tipp[0] === k && ms < 350 && el.matches('[aria-pressed], [aria-expanded]'));
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!V.blatt.length) { V.knopf = el; V.vor = null; } if (!el || el.disabled) return; const { a } = el.dataset, k = kennung(el); if (nochmal(el, a, k, e.timeStamp - tipp[1], finger && e.detail > 0)) return; tipp = [k, e.timeStamp, a]; A[a]?.(el.dataset, el, e); });
document.addEventListener('input', e => { const i = e.target.dataset?.i; if (i in I) I[i](e.target.value, e.target.dataset, e.target); });
// Regler: Antippen und Ziehen an jeder Stelle, nicht nur am Knopf. k ist der halbe Knopf, u der kleinste Wert.
let regVor = null; const regler = e => { const f = e.target; if (f.type !== 'range' || !(e.type === 'pointerdown' || e.buttons) || daneben(e)) return; if (e.type === 'pointerdown') regVor = f.value; const q = f.getBoundingClientRect(), k = f.className === 'kfaregler' ? 17 : 15, u = Number(f.min), v = u + Math.round(Math.max(0, Math.min(1, (e.clientX - q.left - k) / (q.width - 2 * k))) * (Number(f.max) - u)); if (v !== Number(f.value)) { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); } };
document.addEventListener('pointerdown', regler); document.addEventListener('pointermove', regler);
document.addEventListener('pointercancel', e => { const f = e.target; if (f.type === 'range' && regVor != null && f.value !== regVor) { f.value = regVor; f.dispatchEvent(new Event('input', { bubbles: true })); } regVor = null; }); // Der Finger wollte nur scrollen

document.addEventListener('change', e => { const i = e.target.dataset?.i; if (i in W) W[i](e.target); });
document.addEventListener('focusin', e => { if (e.target.dataset?.i === 'satz') e.target.select(); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'code') { const c = (V.blatt.at(-1).code || '').replace(/\D/g, ''); if (L.eanOk(c)) { kameraStopp(); gescannt(c.length === 12 ? `0${c}` : c); } else toast('Diese Nummer ist kein gültiger Barcode. Prüf die Ziffern.'); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'search') return e.target.blur(); if (V.blatt.at(-1)?.typ !== 'menge' || $('#frage').open || e.metaKey || e.ctrlKey) return; if (/^[0-9]$/.test(e.key)) A.ziffer({ w: e.key }); else if (e.key === ',' || e.key === '.') A.ziffer({ w: ',' }); else if (e.key === 'Backspace') A.ziffer({ w: 'x' }); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') A['menge-ok'](); });
$('#blatt').addEventListener('cancel', e => { e.preventDefault(); A.zu(); });
const zeiger = e => { const d = e.target.closest?.('[data-diagramm]'); if (d && (e.type !== 'pointermove' || e.buttons || e.pointerType === 'mouse')) B.ablesen(d, e.clientX); };
document.addEventListener('pointerdown', zeiger); document.addEventListener('pointermove', zeiger);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(spaeter); if (S.aktiv) { pauseMerken(); sichere('aktiv'); } clearTimeout(uhrTakt); } else { nachladen(); pauseZeigen(); wachbleiben(); if (tagJetzt !== iso()) { tagJetzt = iso(); V.tag = V.etag = tagJetzt; V.woche = L.montag(tagJetzt); V.monat = tagJetzt.slice(0, 7); V.pwt = L.wtag(tagJetzt); neuzeichnen(); } } });
// Hat ein anderes Fenster gespeichert, hier neu laden. Sonst überschreibt dieses die Einträge mit seinem alten Stand
let veraltet = false; const nachladen = async () => { if (!veraltet || document.hidden || V.blatt.length || V.not) return; veraltet = false; try { uebernimm(await DB.alles()); zeichne(); } catch (e) { console.error(e); } };
DB.beiAenderung(() => { veraltet = true; nachladen(); }); addEventListener('focus', nachladen);
let br = innerWidth; addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; if (V.tab === 'verlauf') zeichne(); } });

/* ---------- Uhr im Kopf ---------- */
document.addEventListener('visibilitychange', laufUhr);

/* ==================== Supersatz und Wischen ==================== */
// Supersatz schon im Plan anlegen. j ist die Stelle der zweiten Übung, sie rückt direkt dahinter
function ssPlanSetzen(id, n, j, dazu) {
  const t = planTag(id), alt = t.ueb.map(x => ({ ...x })); if (dazu) t.ueb.splice(j, 0, dazu);
  const o = SS.verbinde(t.ueb, n, j, neuId()); if (istVorab(id)) { V.voff = null; sichere('plan'); alleZu(); zeichne(); toast('Supersatz steht', () => { t.v.ueb = alt; sichere('plan'); zeichne(); }); return; } V.planoffen = o; while (V.blatt.length > 1 && V.blatt.at(-1).typ !== 'tagplan') V.blatt.pop();
  sichere('plan'); zeichne(); blatt(true); toast('Supersatz steht im Plan', () => { const x = planTag(id); if (x) { x.ueb = alt; planSpeichern(); } });
}
BL.supersatz = ({ n, id }) => {
  const l0 = id ? planTag(id)?.ueb : S.aktiv.ueb; if (!l0?.[n]) return { t: 'Supersatz', r: '' };
  const e = l0[n], v = SS.vorschlaege(l0, n, U), da = id ? `data-id="${id}"` : '', q = SS.INFO.quelle, teil = (t, l) => l.length ? `<section class="block"><h2>${t}</h2>${liste(l.map(x => `<li><button class="r" data-a="ss-mit" ${da} data-n="${n}" data-w="${x.j}">${fbild(x.u.id)}<span class="t">${esc(x.u.name)}<span>${x.text || GRUPPEN[x.u.gruppe]}</span></span>${sym('plus', 's')}</button></li>`))}</section>` : '';
  return { t: 'Supersatz', r: `<p>Welche Übung machst du im Wechsel mit <b>${ssName(e)}</b>?</p>${teil('Passt gut', v.filter(x => x.w > 1))}${teil('Geht auch', v.filter(x => x.w < 2))}${v.length ? '' : `<p class="leise" style="margin-top:14px">${id ? 'Sonst passt keine Übung aus diesem Tag.' : 'Heute ist sonst keine Übung mehr offen.'} Du kannst eine andere dazunehmen.</p>`}
    <button class="knopf zwei" style="margin-top:16px" data-a="ss-andere" ${da} data-n="${n}">Andere Übung</button><p class="leise klein" style="margin-top:20px">${SS.INFO.text} ${SS.INFO.dazu}</p><p class="leise klein" style="margin-top:6px">Quelle: <a href="${q.url}" target="_blank" rel="noopener noreferrer">${q.titel}</a></p>` };
};

Object.assign(A, {
  'ss-auf': ({ n }) => oeffne('supersatz', { n: Number(n) }),
  'ss-planauf': ({ id, n }) => oeffne('supersatz', { id, n: Number(n) }),
  'ss-mit': ({ n, w, id }) => id ? ssPlanSetzen(id, Number(n), Number(w)) : ssSetzen(Number(n), Number(w)),
  'ss-andere': ({ n, id }) => oeffne('waehle', { zweck: id ? 'ssplan' : 'ss', tag: id, n: Number(n), titel: 'Zweite Übung', ausser: (id ? planTag(id) : S.aktiv).ueb[n].id }),
  'ss-weg': ({ n }) => {
    const l = S.aktiv.ueb, a = l[n], b = l[SS.partner(l, Number(n))], t = ssTag(), { ss } = a, alt = [a, b].map(e => e?.sr); if (!b) return; SS.loese(l, Number(n)); sichere('aktiv'); alleZu(); zeichne();
    toast(t && SS.stelle(t.ueb, ss) >= 0 ? 'Für heute aufgelöst. Im Plan bleibt er.' : 'Supersatz aufgelöst', () => { if (![a, b].every(e => S.aktiv?.ueb.includes(e))) return; [a, b].forEach((e, i) => { e.ss = ss; if (alt[i]) e.sr = 1; }); sichere('aktiv'); zeichne(); });
  },
// Immer so: in den Plan übernehmen oder dort wieder auflösen. Fehlt eine der beiden im Plan, kommt sie dazu.
  'ss-immer': ({ n }) => {
    const l = S.aktiv.ueb, t = ssTag(), p = SS.partner(l, Number(n)); if (!t || p < 0) return; const [a, b] = [l[n], l[p]], alt = t.ueb.map(x => ({ ...x })), da = SS.stelle(t.ueb, a.ss), neu = [];
    if (da >= 0) SS.loese(t.ueb, da); else {
      const wo = (e, nicht) => t.ueb.findIndex((x, i) => x.id === e.id && i !== nicht), rein = (e, i) => { t.ueb.splice(i, 0, { id: e.id, s: e.s || e.saetze.length, von: e.von, bis: e.bis, p: e.p }); neu.push(U(e.id).name); return i; };
      let i = wo(a), j = wo(b, i); if (i < 0) { i = rein(a, j < 0 ? t.ueb.length : j); j = wo(b, i); } if (j < 0) j = rein(b, i + 1); SS.verbinde(t.ueb, i, j, a.ss);
    }
    planSpeichern(); toast(da >= 0 ? 'Gilt jetzt nur noch heute' : `Steht jetzt im Plan${neu.length ? `, ${neu.join(' und ')} ist dazugekommen` : ''}`, () => { const x = planTag(t.id); if (x) { x.ueb = alt; planSpeichern(); } });
  },
  'ss-planweg': ({ id, n }) => { const l = planTag(id).ueb, a = l[n], ss = a.ss, b = l[SS.loese(l, Number(n))]; planSpeichern(); toast('Supersatz aufgelöst', () => { if (b) a.ss = b.ss = ss; planSpeichern(); }); },
  'wisch-ok': () => { hinweisWeg('wisch'); zeichne(); },
});
document.addEventListener('click', gleite);
wischStart();
// Nach dem Sprung zur anderen Übung liegt unter dem Finger etwas anderes. Ein doppelter Tipp darf dort nichts auslösen.
document.addEventListener('click', e => { if (V.sprung && e.timeStamp - V.sprung < 350 && e.target.closest('#inhalt')) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- Eine Übung, ein fester Platz ---------- */
addEventListener('resize', () => fokusPasst());
runterwischen($('#inhalt'), { an: () => fokusAn() && !V.blatt.length && !$('#inhalt').classList.contains('eng'), nicht: 'input', rolle: '.finfo.voll', weg: () => A['ueb-zu']() });

/* ==================== Rezepte, Rest des Tages, eigene Zeiten ==================== */
// Ab 15 Uhr und nur, wenn heute schon etwas im Tagebuch steht. In Schwangerschaft und Stillzeit bleibt der einfache Hinweis aus tipps().
function restTipp(h, z, s) {
  if (ohneKcal() || baby() || !z || !(s.kcal > 0) || new Date().getHours() < 15) return null;
  const rest = { kcal: z.kcal - s.kcal, e: z.e - s.e }, abnehmen = S.einst.modus === 'abnehmen' && !krankPlus(h), o = MA.offen(rest, z, abnehmen); if (!o) return null;
  const ab = L.plus(h, -28), haeufig = c => HAEUFIG.find(x => x.c === c);
  // Auswärtsessen (geschätzt oder als solches gemerkt) schlägt die App nicht vor
  const awn = new Set([...AW.GERICHTE.map(g => g.n), ...S.mahl.filter(m => m.aw).map(m => m.n)]);
  const eigene = MA.oftGegessen([...S.f].filter(([d]) => d >= ab && d <= h).map(([d, l]) => [d, l.filter(x => !x.ca && !awn.has(x.n))]), x => S.merk[x.q === 'bls' ? `b${x.ref}` : `${x.q === 'eigen' ? 'e' : 'o'}${x.ref}`]?.g, haeufig);
  const dazu = MA.DAZU.flatMap(([c, n]) => { const x = haeufig(c), b = BLS.get(c); return b ? [{ ...alsEintrag({ ...x, p: b.p }, x.pg * n), pn: x.pn }] : []; });
  const l = MA.vorschlaege({ rest, ziel: z, abnehmen, eigene, mahl: S.mahl.filter(m => !m.aw), dazu, heute: (S.f.get(h) || []).map(x => x.n) }); if (!l.length) return null;
  return ['blau2', 'besteck', o.e ? `Noch ${fmt(rest.e)} g Eiweiß bis zum Ziel` : 'Noch Hunger?', 'Das passt noch in deinen Tag:', '', l];
}
function restTafel(t) {
  V.rest = t?.[5] || null; if (!t) return ''; const p = `<p class="eitipp">${sym('besteck', 's')}<span>${esc(t[2])}${t[2].endsWith('?') ? '' : '.'} ${esc(t[3])}</span></p>`;
  return p + (V.rest ? `<ul class="restl">${V.rest.map((x, i) => `<li><button data-a="rest-dazu" data-n="${i}" aria-label="${esc(x.n)}, ${esc(x.text)}, ${jeText(x)}, zu ${MZ[mzJetzt()]} eintragen"><span class="t"><b>${esc(x.n)}</b><small>${esc(x.text)}</small></span><span class="w">${fmt(x.kcal)} kcal<small>${fmt(x.e)} g Eiweiß</small></span>${sym('plus', 's')}</button></li>`).join('')}</ul>` : '');
}
// Beim Öffnen ist die Lebensmittelliste noch nicht da. Danach kommen die Vorschläge dazu.
function restNeu() { const o = $('#resttipp'); if (o && S.einst.tipps !== false) o.innerHTML = restTafel(tipps(iso()).find(x => x[1] === 'besteck')); }

/* ==================== Start ==================== */
let tagJetzt = iso();
function installHinweis() {
  $('#leiste').hidden = true;
  $('#inhalt').innerHTML = `<div class="stapel" style="padding-top:6vh"><h1>Leg Training auf deinen Home-Bildschirm</h1><p class="leise">Erst danach eintragen. Der Browser und die App auf dem Home-Bildschirm haben getrennte Speicher.</p></div>${installSchritte()}<button class="knopf leer" data-a="trotzdem">Nur im Browser ansehen</button>`;
}

/* ---------- Je nach Handy: Installieren und Zurück-Taste, siehe geraet.js ---------- */
const installSchritte = () => `<ol class="schritte" style="margin-top:26px">${G.SCHRITTE.map(x => `<li>${x}</li>`).join('')}</ol>`, ortName = G.IOS ? 'Home-Bildschirm' : 'Startbildschirm';
// Nur im Browser: auf Android einmal oben auf der Startseite, sonst in den Einstellungen. In der App vom Startbildschirm kommt beides nie.
if (!G.INSTALLIERT) {
  const start = TABS.heute[2], einst = BL.einstellungen;
  TABS.heute[2] = () => (G.ANDROID && !S.einst.weg.inst && !(V.training && S.aktiv) ? `<section class="inst"><img src="icon-192.png" alt="" width="44" height="44"><p><b>Training als App</b><span class="leise">Öffnet sich wie jede andere, auch ohne Internet</span></p><button class="rund" data-a="weglassen" data-w="inst" aria-label="Hinweis schließen">${sym('kreuz', 's')}</button><button class="knopf kl" data-a="inst">Installieren</button></section>` : '') + start();
  BL.einstellungen = () => { const b = einst(); return G.ANDROID || G.IOS || G.angeboten() ? { ...b, r: `<button class="tafel zeile" style="margin-bottom:16px" data-a="inst"><span><b>Training als App</b><br><span class="leise klein">Auf den ${ortName} legen</span></span>${sym('weiter', 's')}</button>${b.r}` } : b; };
}
BL.inst = () => ({ t: 'Training als App', r: `<p>Leg Training auf deinen ${ortName}. Dann öffnet es sich wie jede andere App, auch ohne Internet.</p>${installSchritte()}<p class="leise">${G.IOS ? 'Mach vorher eine Sicherung und spiel sie danach dort ein. Der Browser und die App haben getrennte Speicher.' : 'Deine Einträge bleiben dabei erhalten.'}</p>`, f: '<button class="knopf zwei" data-a="zu">Schließen</button>' });
A.inst = () => G.angeboten() ? G.installieren() : oeffne('inst');
G.beiInstalliert(() => { hinweisWeg('inst'); navigator.storage?.persist?.().catch(() => {}); if (V.blatt.at(-1)?.typ === 'inst') zu(); neuzeichnen(); toast('Training liegt jetzt auf deinem Startbildschirm'); });
// So viele Schritte sind es mit „Zurück“ bis zur Startseite: Rückfrage, Uhr, jedes Blatt, jeder Schritt beim Einrichten, das Training oder ein anderer Bereich
const rueckfrage = $('#frage'), plWeit = () => V.blatt.at(-1)?.typ === 'planer' ? Math.max(0, $$('#blatt .plschritte .an').length - 1) : 0;
const tiefe = () => (rueckfrage.open ? 1 : 0) + (V.uhr ? 1 : 0) + V.blatt.length + plWeit() + (V.training && S.aktiv || V.tab !== 'heute' ? 1 : 0);
function schrittZurueck() {
  const d = rueckfrage.open ? rueckfrage : V.uhr ? uhrEl : null; if (d) return d.dispatchEvent(new Event('cancel', { cancelable: true }));
  if (plWeit()) A['pl-schritt']({ r: '-1' }); else if (V.blatt.length) A.zu(); else if (V.training && S.aktiv) A.pausieren(); else { V.tab = 'heute'; zeichne(true); }
}
G.zurueckTaste({ tiefe, schritt: schrittZurueck, flaechen: [$('#inhalt'), $('#blatt'), rueckfrage, uhrEl] }); G.tastatur();
// Hat der Browser das Blatt selbst geschlossen (zweimal Escape oder Zurück ohne Tipp dazwischen), kommt das Blatt darunter wieder
$('#blatt').addEventListener('close', () => { if (V.blatt.length && !$('#blatt').open) blatt(true); });
async function los() {
  try { uebernimm(await DB.alles()); zeichne(true); } catch (e) { console.error(e); return rettung(); }
  if (!S.einst.weg.start && !S.einst.weg.planer && !S.einst.ziel && !S.plan.wunsch && !S.aktiv && !alleW().length && !S.f.size && !S.kg.length) V.frisch = true; if (V.frisch) oeffne('planer'); else if (!S.einst.bereich && !S.einst.weg.bereich && S.plan.tage.length && !S.aktiv && jugend() !== 2) { S.einst.weg.bereich = 1; sichere('einst'); oeffne('bereich'); } essenLaden().then(restNeu); if (!V.blatt.length) setTimeout(rbMelden, 700); navigator.storage?.persist?.().catch(() => {});
  try { if (sessionStorage.getItem('geladen')) { sessionStorage.removeItem('geladen'); toast(`Du hast jetzt Version ${VERSION}.`); } } catch { /* ohne Bestätigung */ }
}
if (G.IOS && !G.INSTALLIERT && !sessionStorage.getItem('browser')) installHinweis(); else los();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Übernimmt eine neue Fassung, während die App offen ist, kommt der Hinweis. Beim allerersten Öffnen war vorher keine da.
  const sw = navigator.serviceWorker; if (sw.controller) sw.addEventListener('controllerchange', neueVersion); sw.register('sw.js').catch(e => console.warn(e));
}
function neueVersion() { V.neuDa = true; rueckgaengigWeg(); toastNeu('<span>Eine neue Version ist da.</span><button data-a="neuladen">Neu laden</button>', 'neu'); }
// Ganz oben in den Einstellungen: welche Version läuft, und ein fester Knopf, falls man den Hinweis verpasst hat
function versionZeile() {
  const n = V.neuDa; return `<div class="zeile versionz"><p><b class="zahl">Version ${V.version}</b>${n ? '<br><small class="leise">Eine neue ist da. Deine Einträge bleiben.</small>' : ''}</p><button class="knopf ${n ? '' : 'zwei'} kl auto" data-a="${n ? 'neuladen' : 'version'}">${n ? 'Neu laden' : 'Update suchen'}</button></div>`;
}
// Fragt beim Server nach und lädt die neue Fassung, wenn es eine gibt
async function versionSuchen(d, el) {
  const knopf = t => { if (el) { el.disabled = true; el.textContent = t; } }; knopf('Sucht …');
  try {
    const neu = /training-([\d.]+)/.exec(await (await fetch(`sw.js?${Date.now()}`, { cache: 'no-store' })).text())?.[1]; if (!neu) throw Error('keine Version');
    if (neu === V.version) { blatt(); return toast('Du hast schon die neueste Version.'); }
    knopf('Lädt …'); const a = await navigator.serviceWorker?.getRegistration(), w = a && (await a.update(), a.installing || a.waiting);
    if (w) await new Promise((ok, nein) => { const f = () => w.state === 'activated' ? ok() : w.state === 'redundant' && nein(Error('abgebrochen')); w.addEventListener('statechange', f); setTimeout(nein, 9e4, Error('zu lange')); f(); });
    if (a && !await caches.has(`training-${neu}`)) { blatt(); return toast('Die neue Version wird gerade verteilt. Versuch es in ein paar Minuten noch einmal.'); }
    try { sessionStorage.setItem('geladen', '1'); } catch { /* ohne Bestätigung */ } location.reload();
  } catch (e) { console.warn(e); blatt(); toast('Das hat nicht geklappt. Prüf dein Internet und versuch es noch einmal.'); }
}

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { nachladen });
