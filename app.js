import * as L from './logik.js';
import { UEBUNGEN, MUSKELN, REGIONEN, GRUPPEN, ARTEN, NAMENSHILFE } from './uebungen.js';
import { START_PLAN, HAEUFIG, MAHLZEITEN, STUECK } from './vorlagen.js';
import * as DB from './speicher.js';
import * as G from './geraet.js';
import * as B from './bild.js';
import * as C from './coach.js';
import * as SU from './suppl.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import { wischen, wegwischen, runterwischen, ziehen, uebergang, greifen } from './wischen.js';
import * as T from './steigerung.js';
import * as M from './momentum.js';
import * as K from './kalorien.js';
import * as ET from './etappen.js';
import * as AK from './aktiv.js';
import * as PL from './planer.js';
import * as D from './dauer.js';
import * as EZ from './ersatz.js';
import * as BF from './befinden.js';
import * as SZ from './stoppuhr.js';
import * as NW from './naehrwerte.js';
import * as PS from './pause.js';
import * as AW from './auswaerts.js';
import * as JU from './jung.js';
import * as KT from './krafttest.js';
import { erklaerung } from './erklaerung.js';
import * as KB from './koerper.js';
import * as TB from './teilbild.js';
import * as O from './standort.js';
import * as RB from './rueckblick.js';
import * as MA from './mahlzeit.js';

const VERSION = '3.2.9';
const { iso, fmt, zahl } = L;
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const neuId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sym = B.symbol, mehrzahl = (n, e, m) => `${fmt(n, 1)} ${n === 1 ? e : m}`;
const tonnen = (kg, x = '') => { const t = fmt(kg / 1000, 1); return kg >= 50 ? `, <span class="ganz">${t} ${t === '1' ? 'Tonne' : 'Tonnen'}</span>${x}` : ''; };

/* ==================== Zustand und Speicher ==================== */
// Dunkel, hell oder wie das iPhone. Die Wahl liegt auch im localStorage, damit es beim Öffnen nicht erst schwarz aufblitzt.
const hellSys = matchMedia('(prefers-color-scheme: light)');
function lichtAn(w) {
  const hell = w === 'hell' || w === 'auto' && hellSys.matches, d = document.documentElement.dataset; if (hell) d.licht = 'hell'; else delete d.licht; $('meta[name=theme-color]').content = hell ? '#f2f2f7' : '#000000';
  try { localStorage.setItem('licht', w); } catch { /* dann eben ohne */ }
}
try { lichtAn(localStorage.getItem('licht') || 'dunkel'); } catch { /* dunkel */ }
hellSys.addEventListener('change', () => lichtAn(S.einst.licht || 'dunkel'));
const LEER = () => ({
  einst: { farbe: 'blau', ton: true, wach: false, ziel: null, modus: null, auto: true, person: null, sicherung: null, weg: {}, zeit: 0, ss: false }, // zeit: Minuten je Training, 0 heißt egal
  etappe: null, // Wunschgewicht mit Etappen, siehe etappen.js
  plan: null, versch: {}, kg: [], eigen: [], off: {}, mahl: [], eplan: null, ueig: [], unotiz: {}, uaus: [], aktiv: null, merk: {},
  suppl: SU.leer(), pausen: [], gut: {}, halb: {}, // halb: Antworten auf „Hast du alles eingetragen?“, siehe kalorien.js
  akt: [], soll: [], zyk: { ...T.ZYKLUS0 }, orte: {}, gew: {}, kfa: [], check: null, verb: null,
});
const S = { ...LEER(), w: new Map(), f: new Map() };
const V = { tab: 'heute', plan: 'kalender', monat: iso().slice(0, 7), tag: iso(), essen: 'tagebuch', etag: iso(), pwt: L.wtag(iso()), verlauf: 'momentum', spanne: '3m', woche: L.montag(iso()), offen: null, training: false, blatt: [], timer: null, gsuche: '', ggruppe: 'plan', auf: {}, bild: 0 };
// Mehrere Standorte: S.gew, S.unotiz und S.uaus zeigen immer den Standort, um den es gerade geht. Die vom Stamm liegen in STAMM, die anderen in S.orte.
const STAMM = { gew: S.gew, unotiz: S.unotiz, uaus: S.uaus }, orteDa = () => S.einst.orte?.l.length > 1, orteAn = () => orteDa() && S.einst.orte.an;
const ortJetzt = () => { const o = S.einst.orte; return !orteDa() ? null : V.ortX ?? (S.aktiv ? O.vonW(S.aktiv, o) : o.an ? o.jetzt : O.stamm(o)); }, ortHeisst = (id = ortJetzt()) => O.name(S.einst.orte, id);
const fremd = () => { const x = ortJetzt(); return x && x !== O.stamm(S.einst.orte) ? S.orte[x] ||= O.raum() : null; };
for (const k of Object.keys(STAMM)) Object.defineProperty(S, k, { enumerable: true, configurable: true, get: () => (fremd() || STAMM)[k], set: v => { (fremd() || STAMM)[k] = v; } });
const mitOrt = (ort, f) => { const alt = V.ortX; V.ortX = ort; try { return f(); } finally { V.ortX = alt; } };
// Nur Trainings, mit denen diese Übung verglichen werden darf
const ortW = (id, ort = ortJetzt()) => orteDa() ? O.nur(alleW(), U(id), ort, S.einst.orte) : alleW();
const ortRaum = (id = ortJetzt()) => S.orte[id] ||= O.raum();
let UM = new Map(), BLS = new Map(), IDX = null; const suchIndex = () => IDX ||= L.index([...BLS.values()]); // wird erst bei der ersten Suche gebaut

function uebungenNeu() { UM = new Map([...UEBUNGEN, ...S.ueig].map(u => [u.id, u])); }
// Ein kopiertes Gerät merkt sich in „wie“, von welcher Übung es kommt. Figur und Ausführung sind dann die vom Original.
const vorbild = id0 => { const id = O.teile(id0)[0], w = UM.get(id)?.wie; return w && UEBUNGEN.some(u => u.id === w) ? w : id; };
const U = id => UM.get(id) || (String(id).includes('@') && (([a, o]) => UM.has(a) && { ...UM.get(a), id, name: `${UM.get(a).name} (${ortHeisst(o)})` })(O.teile(id))) || { id, name: 'Unbekannte Übung', gruppe: 'ei', art: 'ges', prim: [], sek: [], schritt: 2.5, von: 8, bis: 12, pause: 120, hinweis: '' };
const voll = u => `${u.name} (${GRUPPEN[u.gruppe]})`;
const finde = n => n ? L.uebungFinden(n, [...UM.values()], NAMENSHILFE, voll) : null;
const alleW = () => [...S.w.values()];
const da = () => [...UM.values()].filter(u => !S.uaus.includes(u.id));

// Ändert sich das Ziel, kommt es mit Datum in S.einst.ziele. Nur hier, egal ob es vom Check-in, von Hand, vom Alter oder über „Rückgängig“ kommt.
function zielMerken() { const e = S.einst, l = Array.isArray(e.ziele) ? e.ziele : K.zieleAlt(e, S.check); e.ziele = e.ziel ? K.zieleDazu(l, e.ziel, e.modus, iso()) : l; }
async function sichere(k, v = S[k]) {
  if (k === 'einst') zielMerken();
  if (k !== 'aktiv') mSpeicher = null; if (k in STAMM && fremd()) { k = 'orte'; v = S.orte; }
  try { await DB.schreibe(k, v); return true; } catch (e) { console.error(e); toast('Speichern hat nicht geklappt. Ist der Handyspeicher voll? Mach gleich eine Sicherung in den Einstellungen.'); return false; }
}
const sichereW = w => { S.w.set(w.id, w); return sichere(`w:${w.id}`, w); };
const sichereF = d => { const t = S.f.get(d); if (t?.length) return sichere(`f:${d}`, t); S.f.delete(d); return loesche(`f:${d}`); };
const loesche = k => DB.loesche(k).catch(e => { console.error(e); toast('Löschen hat nicht geklappt. Schließ die App ganz und versuch es noch einmal.'); });
let spaeter; const aktivBald = () => { clearTimeout(spaeter); spaeter = setTimeout(() => sichere('aktiv'), 350); };

function uebernimm(m) {
  V.ortX = null; Object.assign(S, { einst: {}, aktiv: null }); Object.assign(S, LEER(), { w: new Map(), f: new Map() });
  for (const [k, v] of m) {
    if (k.startsWith('w:')) S.w.set(v.id, v); else if (k.startsWith('f:')) S.f.set(k.slice(2), v);
    else if (k === 'einst') S.einst = { ...S.einst, ...v, weg: { ...(v.weg || {}) } }; else if (k in STAMM) STAMM[k] = v; else if (k in S) S[k] = v;
  }
  S.suppl = SU.pruefe(S.suppl); S.pausen = PS.pruefe(S.pausen); S.einst.orte = O.pruefe(S.einst.orte); S.orte = Object.fromEntries(Object.entries(S.orte || {}).map(([k, v]) => [k, O.raum(v)]));
  S.einst.zeit = D.zeitOk(S.einst.zeit); S.einst.ss = S.einst.ss === true;
  S.etappe = ET.pruefe(S.etappe); S.mahl = MA.mahlPruefe(S.mahl); S.einst.mzab = MA.zeitenPruefe(S.einst.mzab);
  uebungenNeu();
  // Bis Version 2.2 hatte der Zyklus eine eigene Woche Overreaching
  { const alt = !(S.zyk?.v >= 3); S.zyk = T.zyklusNeu(S.zyk); if (alt && m.size) sichere('zyk'); }
  // Aus Version 1: neues Farbschema und Ziel als Modus
  if (!(S.einst.v >= 2)) { if (S.einst.farbe === 'kreide') S.einst.farbe = 'bunt'; S.einst.modus ||= { mehr: 'aufbau', halten: 'halten', weniger: 'abnehmen' }[S.einst.person?.ziel] || 'reko'; S.einst.v = 2; if (m.size) sichere('einst'); }
  S.einst.ziele = Array.isArray(S.einst.ziele) ? K.zielePruefe(S.einst.ziele) : K.zieleAlt(S.einst, S.check);
  // Auch aus einer Sicherung: unter 18 kein Abnehmen, kein Ziel unter dem Minimum
  { const e = S.einst, z = e.ziel, p = e.person && { ...e.person, kg: kgJetzt() }, g = L.umsatzTeile(p || {})?.grund, n = g && Math.ceil((L.istBaby(p) ? K.mindestens(p) : Math.min(g, K.mindestens(p))) / 10) * 10; if ((p?.alter < 18 || L.istBaby(p)) && e.modus === 'abnehmen') e.modus = 'halten'; if (z?.kcal < n) e.ziel = { ...z, kcal: n, k: z.k + Math.round((n - z.kcal) / 4) }; }
  // Bis Version 2.0 gab es statt der Schritte drei grobe Stufen
  if (S.einst.person?.alltag) { const { alltag, ...p } = S.einst.person; S.einst.person = { ...(alltag === 'gemischt' ? { schritte: 9500 } : alltag === 'schwer' ? { hart: true } : {}), ...p }; }
  V.frisch = !m.size;
  if (!S.plan) { S.plan = { seit: iso(), tage: START_PLAN.tage.map(t => ({ ...t, ueb: t.ueb.map(([id, s]) => { const u = U(id); return { id, s, von: u.von, bis: u.bis, p: u.pause }; }) })) }; sichere('plan'); }
  // Bis Version 2.1.0 waren die Satzpausen kürzer
  if (!(S.einst.v >= 3)) { S.plan = pausenNeu(S.plan); S.einst.v = 3; if (m.size) { sichere('plan'); sichere('einst'); } }
  if (!(S.einst.v >= 4)) { if (S.einst.farbe === 'bunt') S.einst.farbe = 'blau'; S.einst.v = 4; if (m.size) sichere('einst'); }
  if (!(S.einst.v >= 5)) { S.einst.farbe = { gelb: 'orange', bunt: 'blau' }[S.einst.farbe] || S.einst.farbe; S.einst.v = 5; if (m.size) sichere('einst'); } // Seit 3.2.0 gibt es acht Farben, jede in Abstufungen
  S.gut = JU.pruefe(S.gut); S.halb = K.halbPruefe(S.halb, iso()); alterAnwenden(!!m.size);
  document.documentElement.dataset.farbe = S.einst.farbe; lichtAn(S.einst.licht || 'dunkel');
}
// Hebt nur Pausen an, die noch auf dem früheren Vorgabewert stehen. Von Hand geänderte bleiben.
const pausenNeu = plan => ({ ...plan, tage: plan.tage.map(t => ({ ...t, ueb: t.ueb.map(x => x.p > 0 && x.p === U(x.id).pauseAlt ? { ...x, p: U(x.id).pause } : x) })) });

/* ==================== Meldungen und Rückfragen ==================== */
let toastUhr, toastSeit = 0, tippSeit = 0, zuruecknehmen = null; const toastEl = $('#toast');
const toastZeigen = () => { const o = $('#blatt').open ? $('#blatt') : document.body; if (toastEl.parentNode !== o || toastEl !== o.lastElementChild) o.append(toastEl); toastEl.style.setProperty('--fuss', `${$('#blatt > footer')?.offsetHeight || 0}px`); };
const toastWeg = () => { clearTimeout(toastUhr); zuruecknehmen = null; toastEl.hidden = true; };
function toastNeu(html, art = '') { const el = toastEl; clearTimeout(toastUhr); el.className = art; el.style.transform = el.style.opacity = ''; el.innerHTML = html; el.hidden = false; toastSeit = performance.now(); toastZeigen(); }
function toast(t, undo) {
  zuruecknehmen = undo || null; toastNeu(`<span>${esc(t)}</span>${undo ? '<button data-a="undo">Rückgängig</button>' : ''}`);
  toastUhr = setTimeout(toastWeg, undo ? 6000 : 3500);
}
// Wer weitergeht, braucht die Meldung von eben nicht mehr. Sonst liegt sie im nächsten Blatt genau auf dem Knopf, den man dort sucht.
// Eine, die derselbe Tipp gerade erst ausgelöst hat, bleibt. Der Hinweis auf eine neue Version auch, der wartet nur, bis das Blatt wieder zu ist.
const toastAlt = () => { if (!toastEl.hidden && toastSeit < tippSeit && !toastEl.classList.contains('neu')) toastWeg(); };
['pointerdown', 'click', 'keydown'].forEach(k => document.addEventListener(k, () => { tippSeit = performance.now(); }, true));
wegwischen(toastEl, () => { clearTimeout(toastUhr); zuruecknehmen = null; toastUhr = setTimeout(toastWeg, 220); });
function frage(titel, text, ja, art = '', zwei = '') { // Antwort: true, false oder 'zwei' für den zweiten Weg
  if (/lösch|verwerf|ersetz/i.test(ja)) art += ' rot';
  return new Promise(ok => {
    const d = $('#frage');
    d.innerHTML = `<h2 id="frage-titel">${esc(titel)}</h2><p>${esc(text)}</p>${zwei ? `<div class="stapel"><button class="knopf ${art}" data-ja>${esc(ja)}</button><button class="knopf zwei" data-zwei>${esc(zwei)}</button><button class="knopf leer" data-nein>Abbrechen</button></div>` : `<div class="paar"><button class="knopf zwei" data-nein>Abbrechen</button><button class="knopf ${art}" data-ja>${esc(ja)}</button></div>`}`;
    const zu = v => { d.onclick = d.oncancel = null; if (d.open) d.close(); V.bild++; ok(v); };
    d.onclick = e => { if (e.target.closest('[data-ja]')) zu(true); else if (e.target.closest('[data-zwei]')) zu('zwei'); else if (e.target.closest('[data-nein]') || e.target === d) zu(false); };
    d.oncancel = e => { e.preventDefault(); zu(false); };
    d.showModal(); V.bild++;
  });
}

/* ==================== Bausteine ==================== */
const punkt = t => t.endsWith('.') ? t : `${t}.`, escN = t => esc(t).replace(/(^| )([^\s<>]{1,12} \S{1,2})$/, '$1<span class="ganz">$2</span>'); // „Oberkörper A“ bricht nicht vor dem A um
// Handy quer: gleiche Bedingung wie in style.css. Dann stehen Diagramme in einer von zwei Spalten und die Leiste im Training rechts statt unten.
const quer = matchMedia('(orientation: landscape) and (min-width: 600px) and (max-width: 1000px) and (max-height: 500px)');
const breite = () => { if (!quer.matches) return Math.max(260, Math.min(innerWidth, 560) - 32); const c = getComputedStyle($('#inhalt')), b = innerWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); return Math.max(260, V.blatt.length ? Math.min(b, 560) : Math.floor((b - 16) / 2)); };
// iPhones melden quer auf beiden Seiten gleich viel Rand, die Kamera ist aber nur auf einer: bei 90 Grad links, bei 270 (-90) rechts. Auf der anderen reicht weniger. Ist der Winkel unbekannt, bleibt der volle Rand.
const inselSeite = () => { const w = screen.orientation?.angle ?? window.orientation; document.documentElement.dataset.insel = w === 90 ? 'links' : w === 270 || w === -90 ? 'rechts' : ''; };
inselSeite(); addEventListener('resize', inselSeite); screen.orientation?.addEventListener?.('change', inselSeite);
const leisteOben = () => quer.matches ? innerHeight : $('#pause').getBoundingClientRect().top;
// Steht in allen fünf Bereichen oben rechts
const einstKnopf = () => `<button class="rund voll einstk" data-a="blatt" data-w="einstellungen" aria-label="Einstellungen">${sym('regler')}</button>`;
const segment = (a, w, l) => `<div class="segment">${l.map(([k, t]) => `<button data-a="${a}" data-w="${k}" aria-pressed="${k === w}">${t}</button>`).join('')}</div>`;
const chip = (a, w, t, an, x = '') => `<button class="chip" data-a="${a}" data-w="${esc(w)}" aria-pressed="${!!an}" ${x}>${t}</button>`;
const feld = (t, i, w, x = '') => `<label class="feld"><span>${t}</span><input data-i="${i}" value="${esc(w ?? '')}" ${x}></label>`;
const zahlfeld = (t, i, w, x = '') => feld(t, i, w == null ? '' : fmt(w, 2).replace(/\./g, ''), `inputmode="decimal" autocomplete="off" ${x}`);
// Aufklapper: Der Knopf bleibt stehen, darunter kommt der Inhalt dazu. In einst.auf steht, was jemand lieber offen oder zu hat. kurz: gilt nur, solange man auf der Seite bleibt.
const klappe = (k, titel, inhalt, { kurz = false, art = '' } = {}) => { const auf = !!(kurz ? V.auf : S.einst.auf)?.[k]; return `<button class="klappe ${art}" data-a="klappe" data-k="${k}" ${kurz ? 'data-kurz="1"' : ''} aria-expanded="${auf}" aria-controls="kl-${k}"><span class="t">${titel}</span>${sym('runter', 's')}</button><div id="kl-${k}" ${auf ? '' : 'hidden'}>${inhalt}</div>`; };
// Kleines Fragezeichen neben einem Begriff. Ein Tipp zeigt darunter einen Satz, was er heißt. Der Satz muss direkt hinter dem Knopf stehen.
const was = (k, name, satz, text = '') => { const auf = !!V.auf[`was${k}`]; return `<button class="was" data-a="klappe" data-k="was${k}" data-kurz="1" aria-expanded="${auf}" aria-controls="kl-was${k}" ${text ? '' : `aria-label="Was ist ${name}?"`}><i>?</i>${text}</button><p id="kl-was${k}" class="wastext" ${auf ? '' : 'hidden'}>${satz}</p>`; };
const wasSs = k => was(k, 'ein Supersatz', 'Zwei Übungen direkt hintereinander, erst danach kommt die Pause. Das spart Zeit.', 'Was ist ein Supersatz?');
const muskelText = u => u.prim.map(m => MUSKELN[m][0]).join(', ');
const ohneRir = u => ['zeit', 'cardio'].includes(u.art);
const uhrzeit = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const satzText = (u, s) => u.art === 'cardio' ? `${s.w} Min.${s.kg ? `, ${fmt(s.kg, 2)} km` : ''}` : u.art === 'zeit' ? `${s.w} s${s.kg ? ` mit ${fmt(s.kg, 2)} kg` : ''}` : u.art === 'zusatz' && !s.kg ? `${s.w} Wdh.` : `${fmt(s.kg || 0, 2)} × ${s.w}`;
const uebZeile = (u, a, x = '') => `<li><button class="r" data-a="${a}" data-id="${u.id}">${fbild(u.id)}<span class="t">${esc(u.name)}<span>${GRUPPEN[u.gruppe]}${u.prim.length ? `, ${muskelText(u)}` : ''}</span></span>${x || sym('weiter', 's')}</button></li>`;
const balken = (t, w, z, f) => `<div><div class="kopfz"><span>${t}</span><span class="z">${fmt(w)}${z ? ` von ${fmt(z)}` : ''} g</span></div><div class="spur"><i style="width:${z ? Math.min(100, w / z * 100) : 0}%;background:${f}"></i></div></div>`;
const MZ = { frueh: 'Frühstück', mittag: 'Mittagessen', abend: 'Abendessen', snack: 'Snacks' };
// Übliche Aufteilung des Tagesziels, nur als Orientierung
const MZANTEIL = { frueh: 0.25, mittag: 0.3, abend: 0.3, snack: 0.15 }, MZSYM = { frueh: 'sonnenauf', mittag: 'sonne', abend: 'mond', snack: 'apfel' };
const mzJetzt = () => { const d = new Date(); return MA.mzUm(d.getHours() * 60 + d.getMinutes(), S.einst.mzab); }; // Zeiten einstellbar, siehe mahlzeit.js

/* ==================== Heute ==================== */
function wochenstand(mo) {
  const ws = alleW();
  // Was in Urlaub, Krankheit oder Pause fällt, ist frei. Wer trotzdem trainiert, hat es geschafft. Tage, an denen es den Plan noch nicht gab, sind nicht verpasst.
  return L.termine(S.plan, S.versch, mo).map(t => { const w = L.erledigt(ws, t.id, mo), frei = !w && !!PS.am(S.pausen, t.datum); return { ...t, ...(w ? {} : { t: mitVorab(t.t, mo) }), w, frei, aus: t.aus || frei }; }).filter(t => t.w || (!S.plan.seit || t.datum >= S.plan.seit) && !(t.t.seit > t.datum));
}
function naechstes(ab) {
  for (let i = 0, mo = L.montag(ab); i < 3; i++, mo = L.plus(mo, 7)) { const t = wochenstand(mo).find(x => !x.aus && !x.w && x.datum >= ab); if (t) return t; }
  return null;
}
// Vor dem Start des Zyklus gab es noch keine Phasen, nachgetragene Trainings zählen dort normal
// Der Zyklus mit den Pausen darin: Freie Wochen zählen nicht mit, danach kommt der Wiedereinstieg
let pzSpeicher = null; // Neu gerechnet wird nur, wenn sich Pausen, Trainingstage, Plan oder der Tag geändert haben
const pausenBloecke = () => { if (!S.pausen.length) return []; const trainiert = alleW().filter(w => w.ende && !w.start0).map(w => w.datum), n = S.plan.tage.length, k = `${trainiert}|${n}|${iso()}`; if (pzSpeicher?.p !== S.pausen || pzSpeicher.k !== k) pzSpeicher = { p: S.pausen, k, b: PS.bloecke(S.pausen, { trainiert, n }) }; return pzSpeicher.b; }, zykMit = () => ({ ...S.zyk, pausen: pausenBloecke() });
// Schwangerschaft und Stillzeit: kein Defizit, kein Körperfettziel, kein Check-in, immer mindestens drei in Reserve
const baby = () => L.istBaby(S.einst.person), BABYPAUSE = 'In Schwangerschaft und Stillzeit ändert die App dein Ziel nicht.';
// Neu dabei oder ab 60: In der Peak Week bleibt eine Wiederholung in Reserve, außer jemand hat die Zahl selbst gewählt
const sachtPeak = () => !S.zyk.peakHand && T.sacht({ alter: S.einst.person?.alter, stufe: S.plan?.wunsch?.stufe, tage: S.plan?.seit ? L.abstand(S.plan.seit, iso()) : 0 });
// In Schwangerschaft und Stillzeit geht niemand ans Limit. Die beiden schweren Wochen heißen dann auch normal
const sanft = a => baby() && (a === 'over' || a === 'peak') ? 'normal' : a, folgeSicht = () => T.folge(S.zyk).map(sanft), engName = a => T.PHASEN[a].eng || T.PHASEN[a].kurz;
const phaseAm = d => { const ph = jungPhase(T.phase(S.zyk.start && L.montag(d) < S.zyk.start ? { an: false, pausen: pausenBloecke() } : zykMit(), d)); ph.art = sanft(ph.art); return T.mindReserve(ph, baby() ? 3 : ph.art === 'peak' && sachtPeak() ? 1 : 0); }, kgJetzt = () => L.glatt(S.kg).at(-1)?.m ?? S.einst.person?.kg;
// Auf der Startkarte steht klein unter dem Begriff, was er heißt: in den ersten zwölf Trainings immer, danach nur in besonderen Wochen
const reserveKlar = ph => ph.art === 'normal' && alleW().filter(w => w.ende && !w.start0).length > 11 ? '' : ph.art === 'deload' ? 'Leichte Woche zum Erholen' : ph.rir === 0 ? 'Gib alles, aber sauber' : `Hör auf, wenn noch ${ph.rir === 1 ? 'eine ginge' : `${ph.rir} gingen`}`;
// Kleine Batterie: so viel bleibt in Reserve. Leer heißt nichts mehr drin, voll heißt vier oder mehr
const akku = r => r == null ? '' : `<i class="akku a${Math.max(0, Math.min(4, Math.round(r)))}" aria-hidden="true"></i>`;
const reserveZiel = r => r === 1 ? 'ist eine Wiederholung in Reserve' : `sind ${r || 'keine'} Wiederholungen in Reserve`, reserveText = r => r === 0 ? 'Keine Wiederholung in Reserve' : `${r} in Reserve lassen`, phasenMarke = (art, nr) => `<span class="phase ${art}">${nr && !['einstieg', 'pause'].includes(art) ? `Woche ${nr}, ` : ''}${T.PHASEN[art].kurz}</span>`;
// Vorschlag für eine Übung aus dem Plan, passend zu Wochenphase, letzter Einheit und Gewichten am Gerät
const phaseFuer = (d, u) => { const ph = phaseAm(d); return ph.art === 'peak' && !S.zyk.peakHand && T.freieStange(u) ? T.mindReserve(ph, 1) : ph; };
// Weniger oder mehr Reserve muss man an den Zahlen sehen: v gilt heute, v0 wäre es sonst gewesen, n ist der Unterschied in der Reserve
function mitBefinden(u, v, v0, n, p) {
  if (ohneRir(u) || v0.art === 'neu' || v.art === 'neu') return; const last = x => T.last(u, x.kg, kgJetzt());
  v.saetze.forEach((x, i) => {
    const y = v0.saetze[Math.min(i, v0.saetze.length - 1)]; if (x.kg == null || y.kg == null) return;
    if (n > 0 && last(x) > last(y)) { x.kg = y.kg; x.w = Math.min(y.w - n, T.wdhBei(u, v.basis, y.kg, i, v.rir, kgJetzt(), p)); } else if (x.kg === y.kg && (n > 0 ? x.w >= y.w : x.w <= y.w)) x.w = y.w - n;
    x.w = Math.min(Math.max(T.DECKEL, p.bis), Math.max(1, x.w));
    const vor = v.saetze[i - 1]; if (n > 0 && vor?.kg === x.kg) x.w = Math.min(x.w, vor.w); // Müde wird es von Satz zu Satz nicht mehr
  });
}
// Und der Satz dazu: was heute gilt und was es sonst gewesen wäre
const statt = (u, v0, v, ref) => { const a = v0.saetze[0], b = v.saetze[0], nur = u.art === 'zusatz' && !b.kg, kg = v.art === 'weniger' ? ` Nimm ${nur ? 'nur dein Körpergewicht' : `${fmt(b.kg, 2)} kg${u.art === 'hilfe' ? ' Hilfe' : ''}`}${a.kg === b.kg ? '' : ` statt ${fmt(a.kg, 2)} kg`}.` : ''; return a.kg === b.kg ? a.w === b.w ? kg : `${kg} Darum ${b.w} statt ${a.w} Wiederholungen.` : v.rir > v0.rir && !kg ? ` ${ref.saetze.some(x => (x.kg || 0) === b.kg) ? 'Bleib bei' : 'Nimm heute'} ${nur ? 'deinem Körpergewicht' : `${fmt(b.kg, 2)} kg${u.art === 'hilfe' ? ' Hilfe' : ''}`}, die Steigerung kommt beim nächsten Mal.` : kg || ` ${v.text}`; };
const staerke = u => x => T.last(u, x.kg, kgJetzt()) * (1 + T.bisEnde(x) / 30); // damit bezug() überall dieselbe Einheit findet
function vorschlagFuer(p, tag, datum = iso(), ohne, form) {
  const u = U(p.id), ph = phaseFuer(datum, u), f = BF.anpassen(ph, u, form), weg = f.weg && p.s > 2 ? 1 : 0, ort = ortJetzt(), ws = ortW(p.id, ort); let ref = T.bezug(ws, p.id, tag, datum, ohne, staerke(u)), erst = null;
  // Andere Maschine am anderen Standort: Beim ersten Mal vorsichtig aus dem anderen Studio geschätzt, danach zählt nur noch, was hier geschafft wurde
  if (ort && O.gebunden(u)) {
    const wann = O.zuletzt(alleW(), p.id, datum, ohne);
    if (ref && !ref.start) { ref = { ...ref, tage: Math.min(ref.tage, wann ? L.abstand(wann, datum) : 999), plus: O.zuwachs(alleW(), u, ort, S.einst.orte, ref.datum, datum, kgJetzt()) }; }
    else if (!ref && !(S.gew[p.id]?.start > 0)) { erst = T.bezug(alleW(), p.id, null, datum, ohne); if (erst) { const x = S.gew[p.id]?.schritt || u.schritt || 2.5; ref = { ...erst, start: true, saetze: erst.saetze.map(y => ({ ...y, kg: u.art === 'hilfe' ? Math.ceil(y.kg * 1.15 / x) * x : Math.max(Math.min(y.kg, x), Math.floor(y.kg * 0.85 / x) * x) })) }; } }
  }
  const rechne = rir => T.vorschlag({ u, p: weg ? { ...p, s: p.s - 1 } : p, ref, ph: { ...ph, rir, basis: ph.rir }, g: S.gew[p.id], koerper: kgJetzt() }), v0 = form && f.rir !== ph.rir ? rechne(ph.rir) : null, v1 = rechne(f.rir), v = v0?.rir === v1.rir ? structuredClone(v0) : v1, warum = form ? BF.grund({ ...f, rir: v0 ? v.rir : f.rir }, { ...ph, rir: v0 ? v0.rir : ph.rir }, form, weg) : '';
  if (v0 && v.rir !== v0.rir) mitBefinden(u, v, v0, v.rir - v0.rir, p);
  if (weg) v.weg = 1; // Den Satz hat die App gestrichen, er fehlt im Momentum nicht
  if (v.art === 'variante' && nochZuSchwer(u, datum)) { v.art = 'limit'; v.text = `${v.text.split('. ')[0]}. Lass jetzt drei Sekunden lang ab, dann klappt bald auch die schwerere Übung.`; }
  // Zwei Wochen lang keine Wiederholung mehr bei gleichem Gewicht: Hinweis statt der üblichen Zeile. Nach der leichten Woche sind weniger gewollt, dann nicht.
  if (!warum && !p.hand && ref && !erst && !(ref.plus > 0) && ['wdh', 'halten'].includes(v.art) && !['zeit', 'cardio'].includes(u.art) && !['deload', 'einstieg'].includes(ph.art) && jugend() !== 2 && !baby() && !((S.w.get(ref.id)?.rir ?? ph.rir) < ph.rir)) {
    const n = T.stehtSeit(ws, p.id, ref, datum, ohne), k = Math.min(v.saetze.length, ref.saetze.length), plus = v.saetze.slice(0, k).reduce((a, x, i) => a + ((x.kg || 0) === (ref.saetze[i].kg || 0) ? x.w - ref.saetze[i].w : 0), 0);
    if (n) { v.steht = n; v.text = `Seit ${n} Wochen keine Steigerung. ${plus > 0 ? v.saetze.slice(0, k).some((x, i) => x.w - ref.saetze[i].w > 1) ? 'Mach heute ein paar Wiederholungen mehr.' : 'Mach heute eine Wiederholung mehr.' : plus === 0 ? 'Versuch im ersten Satz eine mehr.' : 'Achte auf Schlaf, Essen und Pausen.'}`; }
  }
  // Bei Muskelkater oder müde: erst der Grund, dann was sich ändert
  if (warum) { v.tf = 1; if (f.rir > ph.rir) v.schon = true; v.text = `${warum}${!ref ? '' : v0 && v.art !== 'neu' && v0.art !== 'neu' && !ohneRir(u) ? statt(u, v0, v, ref) : ` ${v.text}`}`; if (v.schon && v.art === 'wdh') v.art = 'halten'; }
  if (v.art === 'neu' && !ohneRir(u) && p.bis > p.von) for (const x of v.saetze) x.wb = p.bis; // Ohne Verlauf kennt die App die Wiederholungen nicht, dann steht überall der Bereich statt einer Zahl
  if (erst) { v.art = 'neu'; v.geschaetzt = 1; v.text = `Erstes Mal in ${ortHeisst(ort)}: vorsichtig geschätzt. Pass das Gewicht an, wenn es nicht passt.`; }
  if (p.hand) { // Vor dem Start selbst eingestellt: Das Gewicht bleibt, der Rest geht mit dem Befinden mit
    const n = warum && !ohneRir(u) ? f.rir - ph.rir : 0; v.saetze = p.hand.map(x => ({ ...x, ...(n && x.w > 0 ? { w: Math.max(1, x.w - n) } : {}) })); v.art = 'halten'; const h0 = p.hand[0]?.kg, hl = kg => T.last(u, kg, kgJetzt()); v.basis = !ohneRir(u) && p.hand.every(x => x.kg != null && x.w > 0 && hl(x.kg) > 0) ? { kg: h0, t: p.hand.map(x => T.umrechnen(x.w + ph.rir, hl(x.kg), hl(h0))) } : null; if (weg && v.saetze.length > 2) v.saetze.pop(); else delete v.weg; if (!(n > 0)) delete v.schon;
    v.text = n ? `${BF.grund(f, ph, form, v.weg)} Darum ${Math.abs(n) === 1 ? 'eine Wiederholung' : `${Math.abs(n)} Wiederholungen`} ${n > 0 ? 'weniger' : 'mehr'}, als du eingestellt hast.` : `${warum ? `${warum} Sonst wie` : 'So hast'} ${warum ? 'du es eingestellt hast' : 'du es vor dem Start eingestellt'}.`;
  }
  return v;
}
const wbVon = x => x.wb && !x.ok && !x.hand && x.w === (x.plan ?? x.w) ? x.wb : x.w;
function vorgabe(u, l) {
  const a = l[0]; if (!a) return ''; if (!(a.w > 0)) return '–'; if (ohneRir(u)) { const w = l.map(x => x.w).filter(x => x > 0), x = Math.min(...w), y = Math.max(...w), eins = l.every(z => (z.kg || 0) === (a.kg || 0)); return x === y && eins ? satzText(u, a) : satzText(u, { w: x === y ? x : `${x}–${y}`, kg: eins && u.art === 'zeit' ? a.kg : 0 }); } if (a.kg == null) return mehrzahl(l.length, 'Satz', 'Sätze');
  const g = l.filter(x => x.kg != null && x.w > 0), k0 = Math.min(...g.map(x => x.kg)), k1 = Math.max(...g.map(x => x.kg)), von = Math.min(...g.map(x => x.w)), bis = Math.max(...g.map(wbVon)), t = von === bis ? `${von}` : `${von}–${bis}`; return u.art === 'zusatz' && !k1 ? `${t} Wdh.` : `${k0 === k1 ? fmt(k0, 2) : `${fmt(k0, 2)}–${fmt(k1, 2)}`} × ${t}`;
}
const RICHTUNG = { mehr: 'auf', variante: 'auf', leichter: 'ab', stufe: 'auf', limit: 'auf', wdh: 'auf', weniger: 'ab', deload: 'ab' };
// 3D-Vorschaubild, wird erst gezeichnet, wenn es zu sehen ist
// Der arbeitende Muskel leuchtet in der gewählten Farbe. Bei Schwarz-Weiß ist er weiß, im hellen Modus schwarz
const WAHLTON = { blau: '#4f9dff', tuerkis: '#2fd0d6', gruen: '#3ed285', orange: '#ff9a3d', rot: '#ff6259', pink: '#ff6fae', lila: '#b07cff', kreide: '#ffffff' }, wahlTon = () => S.einst.farbe === 'kreide' && document.documentElement.dataset.licht === 'hell' ? '#1c1c1e' : WAHLTON[S.einst.farbe] || WAHLTON.blau, figurTon = u => wahlTon(u) || B.FIGURTON[regionVon(u)];
const fbild = (id0, k = 'fbild', ton0 = '', id = vorbild(id0), ton = ton0 || (String(id).startsWith('ei-') ? '' : wahlTon(U(id)))) => String(id).startsWith('ei-') ? (k === 'fbild' ? `<span class="fbild leer">${sym('hantel')}</span>` : '') : `<img class="${k}" data-figur="${id}" data-ton="${ton}" style="--f:${B.regionFarbe(regionVon(U(id)))}" alt="" src="${bildCache.get(`${id}|${k}|${ton}`) || LEERBILD}">`;
const LEERBILD = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', bildCache = new Map(); let figurModul = null, beobachter = null, film = null;
const figuren = () => figurModul ||= import('./figur.js').catch(e => { figurModul = null; throw e; });
function figurBilder() {
  beobachter ||= new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; beobachter.unobserve(e.target); figurBild(e.target); }), { rootMargin: '150px' });
  $$(`img[data-figur][src="${LEERBILD}"]`).forEach(i => beobachter.observe(i));
}
async function figurBild(i) {
  const { figur: id, ton } = i.dataset, k = `${id}|${i.className}|${ton}`; let q = bildCache.get(k);
  try {
    if (!q) { // Einmal gezeichnet liegt das Bild im Speicher dieser Version. So braucht nicht jeder Start das 3D-Modul und die Grafikkarte
      const v = Math.min(3, devicePixelRatio || 1), b = Math.round(i.clientWidth * v), h = Math.round(i.clientHeight * v), ort = `bild/${encodeURIComponent(k)}/${b}x${h}`, lager = await window.caches?.open(`training-${VERSION}`).catch(() => null); q = await (await lager?.match(ort))?.text();
      if (!q) { const F = await figuren(), u = U(id); q = F.vorschaubild(id, u, ton || B.FIGURTON[regionVon(u)], b, h); if (q) lager?.put(ort, new Response(q)).catch(() => {}); }
      if (q) bildCache.set(k, q);
    }
    if (q && i.isConnected) i.src = q;
  } catch (e) { console.warn(e); }
}
function filmStopp() { film?.stopp(); film = null; }
async function filmStart(id0) {
  const id = vorbild(id0);
  const c = $('.buehne canvas'); if (!c || c.dataset.an) return; c.dataset.an = 1; const u = U(id), E = erklaerung(id);
  try { const F = await figuren(); if (!c.isConnected) return; filmStopp(); film = F.abspielen(c, id, u, figurTon(u), { beiTeil: (t, rund) => { const w = $('.buehne .wort'); if (w && E) w.textContent = rund ? E.hin : [E.hin, 'Kurz halten', E.zurueck, 'Kurz halten'][t]; }, beiEnde: () => { const k = $('[data-a=film-an]'); if (k) k.innerHTML = sym('spielen', 's'); } }); } catch (e) { console.warn(e); film = null; }
  if (!film) c.closest('.buehne').outerHTML = koerperKlein(u); else $('[data-a=film-an]').innerHTML = sym(film.spielt() ? 'pause' : 'spielen', 's');
}
const koerperKlein = u => { const v = Object.fromEntries([...u.prim.map(m => [m, 6]), ...u.sek.map(m => [m, 1.5])]); return `<div class="koerper">${KB.koerperBild(v, {}, figurArt())}</div>`; }, figurArt = () => ({ w: S.einst.person?.g === 'w' });
// Für die Dauer zählt, was heute wirklich dran ist. So steht auf der Startkarte dasselbe wie im Training.
const soHeute = (p, v) => ({ ...p, s: v.saetze.length, w: v.saetze.reduce((a, x) => a + (x.w || 0), 0) / v.saetze.length || undefined });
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
  for (const w of ws) S.w.set(w.id, w); mSpeicher = null;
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
const held = (art, id, text, unten) => `<section class="held ${{ r: 'g' }[art] || art}">${id ? fbild(id, 'heldbild', '') : ''}<div class="heldtext">${text.replace(/(<h1>(?:[^<]* )?)([^\s<>]{1,12} [^\s<>]{1,2})(?=( [a-zäöü]+)?<\/h1>)/, '$1<span class="ganz">$2</span>').replace(/\d+ (?:Übung|S[aä]tz)[a-zäöü]*/g, '<span class="ganz">$&</span>')}</div>${unten}</section>`; // „Unterkörper A“ und „21 Sätze“ brechen nicht mittendrin um

/* ---------- Hantel: Woche und Training wählen ---------- */
// V.wahl = { mo, id, d, a }: gezeigte Woche und gewählte Scheibe. Gilt nur an dem Tag, an dem getippt wurde, und nur bis ein Training beginnt oder endet.
const wahlJetzt = h => V.wahl?.d === h && V.wahl.a === (S.aktiv?.id || '') ? V.wahl : (V.wahl = null);
const LAGE = { fertig: 'geschafft', laeuft: 'läuft gerade', aus: 'ausgelassen', frei: 'frei', heute: 'heute dran', geplant: 'geplant', offen: 'noch offen', nicht: 'nicht gemacht' };
const gleich = (a, b) => !!a && !!b && a.id === b.id && a.datum === b.datum;
const ersterTag = (h, passt = () => true) => alleW().reduce((a, w) => w.ende && !w.start0 && w.datum < a && passt(w) ? w.datum : a, h);
// Was in der Woche auf der Stange steckt: die Tage aus dem Plan und alles, was sonst noch trainiert wurde.
// Alte Wochen liefen vielleicht nach einem anderen Plan. Dort zählt nur, was wirklich trainiert wurde.
function scheibenVon(mo, h) {
  const diese = L.montag(h), so = L.plus(mo, 6), a = S.aktiv; let st = wochenstand(mo);
  if (mo < diese) { const ab = S.plan.seit || ersterTag(h, w => planTag(w.tag)); st = AK.sollAm(S.soll, mo) === S.plan.tage.length ? st.filter(t => t.w || t.datum >= ab) : []; }
  const drin = new Set(st.map(t => t.w?.id)), extra = L.sortiert(alleW().filter(w => !w.start0 && w.datum >= mo && w.datum <= so && !drin.has(w.id))).map(w => ({ id: w.id, w }));
  return [...st, ...extra].map(x => {
    const d = x.w?.datum || x.datum, lauf = a && (x.w ? x.w.id === a.id : x.id === a.tag && a.datum >= mo && a.datum <= so);
    return { ...x, d, mo, name: x.w?.name || x.t.name, region: x.w ? x.w.region : x.t.region, lage: lauf ? 'laeuft' : x.w ? 'fertig' : x.frei ? 'frei' : x.aus ? 'aus' : d === h ? 'heute' : d > h ? 'geplant' : mo < diese ? 'nicht' : 'offen' };
  }).sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : 0);
}
const gewaehlt = h => { const v = wahlJetzt(h); return v?.id ? scheibenVon(v.mo, h).find(x => x.id === v.id) : null; };
const wochenDatum = (mo, h) => { const a = L.vonIso(mo), b = L.vonIso(L.plus(mo, 6)), m = d => L.MONATE[d.getMonth()]; return `${a.getDate()}.${a.getMonth() === b.getMonth() ? '' : ` ${m(a)}`} bis ${b.getDate()}. ${m(b)}${L.abstand(mo, h) > 300 ? ` ${b.getFullYear()}` : ''}`; };
// Steht klein über der Hantel. Gezählt wird gegen den Plan: Was frei ist, fehlt nicht, und was dazukam, steht extra. Alte Wochen mit einem anderen Plan zählen gegen die Zahl von damals.
function wochenText(l, mo, h) {
  const alles = l.filter(x => x.t), p = alles.filter(x => !x.frei), frei = alles.length - p.length, extra = l.length - alles.length, soll = mo < L.montag(h) && !frei ? AK.sollAm(S.soll, mo) : 0, von = (n, m) => `${n} von ${m} ${m === 1 ? 'Training' : 'Trainings'}`;
  if (mo > h) { const n = p.filter(x => !x.aus).length; return n ? `${n} geplant` : frei ? 'frei' : 'nichts geplant'; }
  if (p.length) return `${von(p.filter(x => x.w).length, p.length)}${extra ? `, ${extra} extra` : ''}`;
  return !extra ? frei ? 'frei' : 'kein Training' : extra <= soll ? von(extra, soll) : mehrzahl(extra, 'Training', 'Trainings');
}
// Auf „Heute“ steht nur eine kleine Zeile. Die ganze Liste mit „Ändern“ liegt unter Plan, Training.
const vorKey = (x, h) => `v|${x.mo || L.montag(x.datum || h)}|${x.id}`;
function uebKurz(x, h) {
  const l = x.t.ueb, t = S.plan.tage.find(t => t.id === x.id), v = vorabVon(x.mo || L.montag(x.datum || h), t), neu = vorabAnders(v, t) || v?.ueb.some(p => p.hand); if (!l.length) return '';
  return `<button class="ukurz" data-a="uebhin" data-id="${esc(vorKey(x, h))}"><span class="ubilder">${l.slice(0, 3).map(p => fbild(p.id)).join('')}</span><span class="t"><b>Übungen</b><small>${neu ? 'Für dieses Mal geändert' : 'Ansehen oder ändern'}</small></span>${sym('weiter', 's')}</button>`;
}
// Oben unter Plan, Training: das nächste Training, oder das, von dem man auf „Heute“ kommt. Zugeklappt ist es eine Zeile.
function uebPlan() {
  const h = iso(), [, mo, ...i] = (V.pueb || '').split('|'); let x;
  if (V.pueb) { x = wochenstand(mo).find(t => t.id === i.join('|')); if (x) x = { ...x, mo }; } else if (!S.aktiv && !PS.am(S.pausen, h)) x = naechstes(h);
  if (!x || x.w || !x.t.ueb.length) return '';
  if (x.datum < h) x = { ...x, lage: 'offen' };
  const n = L.abstand(h, x.datum), wann = x.lage === 'offen' ? 'Noch offen' : n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n > 6 ? L.langDatum(x.datum) : L.TAGE[L.wtag(x.datum)], auf = !!V.pueb && V.pauf !== false;
  return `<section class="upl${auf ? ' auf' : ''}"><button class="ukurz" data-a="uebauf" data-id="${esc(vorKey(x, h))}" aria-expanded="${auf}"><span class="ubilder">${x.t.ueb.slice(0, 3).map(p => fbild(p.id)).join('')}</span><span class="t"><b>${esc(x.t.name)}</b><small>${wann}, ${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}</small></span>${sym('runter', 's')}</button>${auf ? uebVor(x, h) : ''}</section>`;
}
// Die Übungen eines Trainings: antippen klappt auf, wischen oder der Doppelpfeil ändert. Gilt nur für dieses eine Training.
function uebVor(x, h) {
  const mo = x.mo || L.montag(x.datum || h), k = `v|${mo}|${x.id}`, d = x.lage === 'offen' ? h : x.d || x.datum, l = x.t.ueb, rir = phaseAm(d).rir, neu = vorabVon(mo, S.plan.tage.find(t => t.id === x.id)), frei = V.vfrei === k; // frei: Erst „Ändern“ schaltet Wechseln, Wischen und Zahlen frei, damit auf der Startseite nichts aus Versehen passiert
  return `<section class="vor${frei ? '' : ' vfest'}"><div class="zeile"><p class="leise klein">${frei ? 'Gilt nur für dieses eine Training.' : neu ? 'Für dieses Mal geändert.' : 'Antippen zeigt die Sätze.'}</p><button class="knopf ${frei ? '' : 'zwei'} kl" data-a="vfrei" data-id="${esc(k)}" aria-pressed="${frei}">${frei ? 'Fertig' : 'Ändern'}</button></div>${l.some(p => p.ss) ? wasSs('v') : ''}<div class="uebungen">${l.map((p, n) => {
    const u = U(p.id), v = vorschlagFuer(p, x.id, d), auf = V.voff === `${k}|${n}`, D = `data-id="${esc(k)}" data-n="${n}"`, A2 = ARTEN[u.art];
    return `<div class="uebung${auf ? ' offen' : ''} ${ssKlasse(l, n)}" ${frei ? `data-v="${esc(k)}"` : ''} data-n="${n}">${ssMarke(l, n)}<div class="vzeile"><button class="uzeile" data-a="vauf" ${D} aria-expanded="${auf}">${fbild(p.id)}<span class="t">${esc(u.name)}<br><small class="leise">${mehrzahl(v.saetze.length, 'Satz', 'Sätze')}, <span class="vsum">${vorgabe(u, v.saetze)}</span>${ohneRir(u) ? '' : ` <span class="ganz">${akku(v.rir ?? rir)}${v.rir ?? rir}</span>`}</small></span>${sym('runter', 's')}</button>${frei ? `<button class="rund voll" data-a="plantausch" ${D} aria-label="${esc(u.name)} wechseln">${sym('tausch')}</button>${l.length > 1 ? `<button class="rund voll" data-a="vweg" ${D} aria-label="${esc(u.name)} löschen">${sym('tonne')}</button>` : ''}` : ''}</div>${auf && !frei ? `<div class="tinhalt">${v.saetze.map((s, j) => `<p><span>Satz ${j + 1}</span><b>${(y => s.kg == null && !ohneRir(u) ? `${y.w} Wdh.` : satzMit(u, y))(wbVon(s) > s.w ? { ...s, w: `${s.w}–${s.wb}` } : s)}</b>${ohneRir(u) ? '' : `<span class="ganz">${akku(v.rir ?? rir)}${v.rir ?? rir}</span>`}</p>`).join('')}${ohneRir(u) ? '' : `<p class="leise klein">${v.art === 'neu' && v.text ? esc(v.text) : `${akku(v.rir ?? rir)}${reserveText(v.rir ?? rir)}`}</p>`}<div class="chips um"><button class="chip" data-a="geraet" data-id="${p.id}">Ausführung</button></div></div>` : auf ? `<div class="vinhalt">${mitBereich(p) ? `<p class="leise klein">Wiederholungen</p>${bereichWahl('vber', p, D)}` : ''}${u.art === 'cardio' ? '' : `<p class="leise klein">Sätze</p><div class="bwahl">${satzWahl('vber', p.s, D)}</div>`}${(q => q && (q.s !== p.s || q.von !== p.von || q.bis !== p.bis) ? `<button class="knopf zwei kl" data-a="vimmer" ${D}>Immer so im Plan</button>` : '')(S.plan.tage.find(t => t.id === x.id)?.ueb.find(y => y.id === p.id))}
      <div class="vsatz vkopf"><span></span><span>${A2.kg}</span><span>${A2.wdh || 'Wdh.'}</span></div>${v.saetze.map((s, j) => `<div class="vsatz"><span>Satz ${j + 1}</span>${['kg', 'w'].map(f => `<input data-i="vsatz" ${D} data-j="${j}" data-k="${f}" inputmode="${f === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" placeholder="–" value="${s[f] == null ? '' : fmt(s[f], 2).replace(/\./g, '')}" aria-label="${f === 'kg' ? A2.kg : A2.wdh || 'Wiederholungen'}, Satz ${j + 1}">`).join('')}</div>`).join('')}
      ${ohneRir(u) ? '' : `<p class="leise klein">${v.art === 'neu' && v.text ? esc(v.text) : `${akku(v.rir ?? rir)}${reserveText(v.rir ?? rir)}`}</p>`}<div class="chips um"><button class="chip" data-a="vsatzzahl" ${D} data-r="1">Satz dazu</button>${v.saetze.length > 1 ? `<button class="chip" data-a="vsatzzahl" ${D} data-r="-1">Satz weg</button>` : ''}<button class="chip" data-a="geraet" data-id="${p.id}">Ausführung</button>${ssPlanChip({ id: esc(k), ueb: l }, n)}</div></div>` : ''}</div>`; }).join('')}</div>
    ${frei ? `<div class="paar"><button class="knopf zwei kl" data-a="plandazu" data-id="${esc(k)}">Übung dazu</button>${neu ? `<button class="knopf leer kl" data-a="vorab-weg" data-id="${esc(k)}">Wie im Plan</button>` : ''}</div><p class="leise klein">Nach links wischen wechselt, nach rechts macht einen Supersatz.</p>` : ''}${vorabAnders(neu, S.plan.tage.find(t => t.id === x.id)) ? `<div class="bleibt"><p><b>Gilt nur dieses Mal</b><small>Dein Plan ist noch wie vorher.</small></p><button class="knopf zwei kl" data-a="vorab-immer" data-id="${esc(k)}">Immer so</button></div>` : ''}</section>`;
}
// Zum ersten Ändern werden die vorgeschlagenen Sätze übernommen, danach zählen die eigenen Zahlen
function handSaetze(id, n) {
  const t = planTag(id), p = t.ueb[n], mo = id.split('|')[1], x = wochenstand(mo).find(y => y.id === t.t.id), h = iso(), d = x && x.datum > h ? x.datum : h;
  p.hand ||= vorschlagFuer(p, t.t.id, d).saetze.map(s => ({ kg: s.kg ?? null, w: s.w })); return p;
}
// Löschen fragt immer nach: nur dieses Mal, oder auch im Plan. Gibt 'heute', 'plan' oder nichts zurück.
const imPlan = (id, t) => t && t.ueb.length > 1 && t.ueb.some(x => x.id === id);
async function loeschFrage(id, t, dazu = '') {
  const w = await frage(`${U(id).name} löschen?`, `${dazu}${imPlan(id, t) ? 'Soll die Übung nur dieses Mal wegfallen oder für immer aus deinem Plan?' : 'Die Übung fällt nur dieses Mal weg.'}`, imPlan(id, t) ? 'Nur dieses Mal löschen' : 'Löschen', '', imPlan(id, t) ? 'Auch aus dem Plan löschen' : ''); return w === 'zwei' ? 'plan' : w ? 'heute' : '';
}
const ausPlan = (t, id) => vorabMit(t, () => { const i = t.ueb.findIndex(x => x.id === id); if (i >= 0) { SS.loese(t.ueb, i); t.ueb.splice(i, 1); } });
/* ---------- Wiederholungen und Sätze wählen ---------- */
// Der Bereich gilt für alles, was sich mit Gewicht steuern lässt. Halten, Cardio und reine Körperübungen bleiben, wie sie sind.
const BEREICHE = [[5, 8, 'Schwer, mehr Kraft'], [8, 12, ''], [15, 20, 'Leichter, mehr Ausdauer']], bereiche = (j = jugend() || baby()) => j ? BEREICHE.slice(1) : BEREICHE;
const mitBereich = p => { const u = U(p.id); return !ohneRir(u) && !(u.ohne && !(S.gew[p.id]?.start > 0)); };
// Beim Tauschen und Hinzufügen gilt der selbst gewählte Bereich weiter, die Zahl der Sätze bleibt
const bereichStand = () => { const b = S.einst.bereich; return b?.von ? `${nurKoerper() ? 'Je nach Übung' : `${b.von} bis ${b.bis} Wiederholungen`}, ${b.s ? mehrzahl(b.s, 'Satz', 'Sätze') : 'Sätze wie im Plan'}` : 'Wie im Plan'; };
const meinBereich = p => { const b = S.einst.bereich; return b?.von && b.bis && mitBereich(p) ? { ...p, von: b.von, bis: b.bis } : p; };
const bereichAuf = (l, b) => l.map(p => { const { hand, ...x } = p; if (mitBereich(p)) { x.von = b.von; x.bis = b.bis; } if (b.s && U(p.id).art !== 'cardio') x.s = b.s; return x; });
function bereichWahl(a, b, D = '', j) {
  return `<div class="bwahl">${bereiche(j).map(([v, z, t]) => `<button data-a="${a}" ${D} data-k="b" data-w="${v}" aria-pressed="${b.von === v && b.bis === z}"><b>${v}–${z}</b><small ${v === 8 ? 'class="gold"' : ''}>${v === 8 ? 'Empfohlen' : t}</small></button>`).join('')}</div>`;
}
const satzWahl = (a, w, D = '') => [1, 2, 3].map(n => `<button data-a="${a}" ${D} data-k="s" data-w="${n}" aria-pressed="${w === n}"><b>${n}</b><small>${n === 1 ? 'Satz' : 'Sätze'}</small></button>`).join('');
let vorabSpaet; const vorabBald = () => { clearTimeout(vorabSpaet); vorabSpaet = setTimeout(() => { vorabSpaet = 0; sichere('plan'); }, 120); };
addEventListener('pagehide', () => { if (vorabSpaet) sichere('plan'); });
// Zeigt unter den Feldern, mit welchen Gewichten die App wirklich rechnet
function gewSchau(id) {
  const g = S.gew[id] || {}, G = T.gewichte(U(id), g), l = []; if (g.min > g.max) return 'Das kleinste Gewicht ist größer als das höchste. Bitte prüfen.';
  for (let k = G.min; k != null && l.length < 200; k = G.mehr(k)) l.push(fmt(k, 2)); const t = G.max == null ? `${l.slice(0, 3).join(', ')} und so weiter` : l.length > 6 ? `${l.slice(0, 3).join(', ')} … ${l.slice(-2).join(', ')}` : l.join(', ');
  return `Die App rechnet mit: ${t} kg.${G.liste ? ' Deine Liste zählt vor den Feldern oben.' : G.dazu.length ? ` Dazu kommen ${G.dazu.map(x => fmt(x, 2)).join(' und ')} kg.` : ''}`;
}
const stufen = (a, an, l) => `<div class="stufen" role="group" aria-label="Ansicht">${l.map(([k, t]) => `<button data-a="${a}" data-w="${k}" aria-pressed="${k === an}">${t}</button>`).join('')}</div>`;
const monatPlus = (m, r) => { const [j, k] = m.split('-').map(Number); return iso(new Date(j, k - 1 + Number(r), 1, 12)).slice(0, 7); };
function monatOben(h) {
  const x = gewaehlt(h), m = V.hm, [j, k] = m.split('-').map(Number), an = x?.d || V.htag || h, g = monatsGitter(m, an, 'htag');
  return `<div class="ziehbar" data-zieh="h"><div class="zeile"><h2>${L.MONATE[k - 1]} ${j}</h2>${V.wahl || V.htag ? '<button class="knopf zwei kl" data-a="hheute">Heute</button>' : ''}<button class="rund" data-a="hmonat" data-w="-1" aria-label="Voriger Monat">${sym('zurueck')}</button><button class="rund" data-a="hmonat" data-w="1" aria-label="Nächster Monat">${sym('weiter')}</button></div>
    <div class="monat">${L.KURZ.map(t => `<span>${t}</span>`).join('')}${g.z.join('')}</div>${stufen('hstufe', 'm', [['w', 'Woche'], ['m', 'Monat']])}</div>${V.htag ? tagDetail(V.htag) : ''}${wahlJetzt(h) && !x && !S.aktiv || V.htag ? '<h2 class="wheute tag">Für heute</h2>' : ''}`;
}
function wocheOben(h) {
  if (V.hm) return monatOben(h);
  const v = wahlJetzt(h), diese = L.montag(h), mo = v?.mo || diese, l = scheibenVon(mo, h);
  const pfeil = (w, t, geht) => `<button class="rund" data-a="hwoche" data-w="${w}" aria-label="${t}" aria-describedby="wstand" ${geht ? '' : 'disabled'}>${sym(w < 0 ? 'zurueck' : 'weiter')}</button>`;
  // Am Ruhetag ist die Hantel nur halb so hoch, dann steht das Wichtige weiter oben. Beim Blättern bleibt sie so, damit nichts springt.
  const ruhe = !S.aktiv && !alleW().some(w => w.ende && !w.start0 && w.datum === h) && !wochenstand(diese).some(t => t.datum === h && !t.aus && !t.w);
  return `<div class="ziehbar wochekarte" data-zieh="h"><div class="hkopf"><p id="wstand" tabindex="-1"><b>${mo === diese ? 'Diese Woche' : `${L.tagMonat(mo)} bis ${L.tagMonat(L.plus(mo, 6))}`}</b><small>${wochenText(l, mo, h)}</small></p>${v ? '<button class="knopf zwei kl" data-a="hheute">Heute</button>' : ''}${pfeil(-1, 'Woche zurück', mo > L.montag(ersterTag(h)))}${pfeil(1, 'Woche vor', mo < L.plus(diese, 364))}</div>
    ${B.wochenhantel(l.map(x => ({ id: esc(x.id), kurz: L.KURZ[L.wtag(x.d)], region: x.region, lage: x.lage, an: x.id === v?.id, name: esc(`${mo === diese ? L.TAGE[L.wtag(x.d)] : L.langDatum(x.d)}, ${x.name}, ${LAGE[x.lage]}`) })))}${stufen('hstufe', 'w', [['w', 'Woche'], ['m', 'Monat']])}</div>${mo !== diese && !gewaehlt(h) && !S.aktiv ? '<h2 class="wheute tag">Für heute</h2>' : ''}`;
}
// Minuten, Sätze und Tonnen als Zahl und Wort. Unter 50 kg fehlt das Gewicht, nachgetragene Trainings haben keine Dauer.
// Es zeigt nur das Training, kein Körpergewicht und kein Essen. Die Figur ist für alle gleich.
async function teilVorschau(p) {
  const w = S.w.get(p.id), nr = V.teilNr = (V.teilNr || 0) + 1; if (!w) return; if (V.teil) URL.revokeObjectURL(V.teil.url); V.teil = null; $('[data-a=teil-los]').disabled = true;
  await document.fonts?.ready; const l = TB.zeichne({ art: p.art, titel: w.name, tag: `${L.langDatum(w.datum)} ${w.datum.slice(0, 4)}`, dauer: w.nach || w.alt ? '' : dauer(w), farbe: S.einst.farbe === 'kreide' ? '#f2f2f7' : WAHLTON[S.einst.farbe] || WAHLTON.blau, koerper: KB.wege(), ...KB.fuerFreunde(KB.trainiert(w, UM)), werte: werteVomTraining(w), best: rekorde(w), ueb: w.ueb.filter(e => e.saetze.some(s => s.ok)).map(e => [U(e.id).name, alleSaetze(U(e.id), e.saetze.filter(s => s.ok))]) });
  const b = l && await new Promise(ok => l.toBlob(ok, 'image/png')), z = $('.teilbild'); if (nr !== V.teilNr || !z) return; if (!b) return toast('Das Bild ließ sich nicht zeichnen.');
  V.teil = { url: URL.createObjectURL(b), datei: new File([b], `training-${w.datum}.png`, { type: 'image/png' }) }; z.src = V.teil.url; z.hidden = false; $('[data-a=teil-los]').disabled = false;
}
const werteReihe = l => `<div class="ewerte">${l.map(([z, t]) => `<p><b>${z}</b><span>${t}</span></p>`).join('')}</div>`;
const werteVomTraining = w => { const min = Math.max(1, Math.round((w.ende - w.start) / 6e4)), n = satzZahl(w), kg = L.tonnage(w, UM), t = fmt(kg / 1000, 1); return [!w.nach && !w.alt && (min < 60 ? [fmt(min), min === 1 ? 'Minute' : 'Minuten'] : [`${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`, 'Stunden']), [fmt(n), n === 1 ? 'Satz' : 'Sätze'], kg >= 50 && [t, t === '1' ? 'Tonne' : 'Tonnen']].filter(Boolean); };
// Alle geschafften Sätze, so wie sie waren. Bei gleichem Gewicht steht es nur einmal, ein anderes kommt hinter einen Strich: „80 × 11 / 85 × 8, 8, 9“
const alleSaetze = (u, l) => {
  if (ohneRir(u)) return l.map(s => satzText(u, s)).join(', '); const g = []; for (const s of l) { const v = g.at(-1); if (v && v.kg === (s.kg || 0)) v.w.push(s.w); else g.push({ kg: s.kg || 0, w: [s.w] }); }
  return g.map(x => u.art === 'zusatz' && !x.kg ? `${x.w.join(', ')} Wdh.` : `${fmt(x.kg, 2)} × ${x.w.join(', ')}`).join(' / ');
};
const besterSatz = (w, e) => { const u = U(e.id), s = L.verlauf([w], u, S.kg)[0]?.satz || L.staerkster(u, L.uebIn(w, e.id).saetze); return s ? satzText(u, s) : ''; };
// Die große Karte zur gewählten Scheibe. Für das laufende Training und das, was heute dran ist, gibt es sie schon.
function tagKarte(x, h, dran) {
  if (!x || x.lage === 'laeuft' || x.id === dran?.id && x.lage === 'heute' && !S.aktiv) return '';
  const nb = t => t.replace(/(\d\.?) /g, '$1&nbsp;'), tag = `<b>${nb(L.langDatum(x.d))}</b>`, marke = (t, y = '') => `<span class="phase stand">${y}${t}</span>`, knopf = (a, t, z = '', mehr = '') => `<button class="knopf ${z}" data-a="${a}" data-id="${esc(x.id)}" data-mo="${x.mo}" ${mehr}>${t}</button>`, start = (...k) => S.aktiv ? '' : knopf(...k);
  const zeilen = l => `<ul class="uebersicht">${l.map(([u, t]) => `<li><span>${esc(u.name)}</span><span class="z">${t}</span></li>`).join('')}</ul>`;
  if (x.w) {
    const w = x.w, to = L.tonnage(w, UM), l = w.ueb.filter((e, i, a) => a.findIndex(y => y.id === e.id) === i).map(e => [U(e.id), besterSatz(w, e)]).filter(y => y[1]);
    return held(x.region, w.ueb[0]?.id, `${marke('geschafft', sym('haken', 's'))}<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${nb(`${w.nach || w.alt ? '' : `${dauer(w)}, `}${mehrzahl(satzZahl(w), 'Satz', 'Sätze')}.`)}${to ? `<br>${fmt(to)}&nbsp;kg bewegt.` : ''}</p>`, `<button class="knopf" data-a="training" data-id="${esc(w.id)}">Ansehen</button>${l.length ? `<h3>Beste Sätze</h3>${zeilen(l)}` : ''}`);
  }
  if (x.lage === 'frei') { const p = PS.am(S.pausen, x.d); return held('ruhe', null, `<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>Frei, du ${x.d < h ? 'warst' : 'bist'} ${PS.ARTEN[p.art].war}.</p>`, `<button class="knopf zwei" data-a="auszeit" data-id="${p.id}">${PS.ARTEN[p.art].als} ändern</button>${x.d < h ? start('starten', 'Nachtragen', 'zwei', `data-d="${x.d}"`) : start('starten', 'Trotzdem trainieren', 'zwei')}`); }
  if (x.lage === 'nicht' || x.lage === 'aus') return held('ruhe', null, `<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${x.lage === 'aus' ? 'Ausgelassen.' : 'Nicht gemacht.'}</p>`, x.mo < L.montag(h) ? start('starten', 'Nachtragen', 'zwei', `data-d="${x.d}"`) : knopf('verschieben', 'Wieder einplanen', 'zwei'));
  const offen = x.lage === 'offen', bald = x.mo > h, d = offen ? h : x.d, ph = phaseAm(d), v = x.t.ueb.map(p => [U(p.id), vorschlagFuer(p, x.id, d)]);
  return held(x.region, x.t.ueb[0]?.id, `${S.zyk.an && S.zyk.start || ph.b ? phasenMarke(ph.art, ph.nr) : ''}${offen ? marke('noch offen') : ''}<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${nb(`${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}, ${mehrzahl(v.reduce((a, y) => a + y[1].saetze.length, 0), 'Satz', 'Sätze')}`)}${dauerText(x.t.ueb.map((p, i) => soHeute(p, v[i][1])), ', ') || '.'}<br>${akku(ph.rir)}${reserveText(ph.rir)}</p>`,
    `${offen ? start('nachholen', 'Heute nachholen') + knopf('auslassen', 'Auslassen', 'zwei') : start('starten', x.d === h ? 'Training starten' : 'Jetzt starten') + knopf('verschieben', 'Verschieben', 'zwei')}${bald && !S.aktiv ? '<p class="leise klein">Startest du es heute, zählt es für diese Woche.</p>' : ''}`) + uebKurz(x, h);
}
// Nach dem Zeichnen bleibt der Fokus, wo er war, damit Vorleser nicht an den Anfang springen
function waehle(mo, id, fokus) {
  V.wahl = id || mo !== L.montag(iso()) ? { mo, id, d: iso(), a: S.aktiv?.id || '' } : null; zeichne();
  const e = $$('.wochenhantel button, .wzeile > *').find(e => fokus(e) && !e.disabled); e?.focus({ preventScroll: true }); if (e?.closest('.viele')) e.scrollIntoView({ block: 'nearest', inline: 'center' });
}

/* ---------- Momentum ---------- */
let mSpeicher = null;
// Modus an dem Tag und wann er begonnen hat
const mDamals = d => ({ modus: modusAm(d), seit: K.wechselTage(S.einst).filter(x => x <= d).sort().at(-1) });
const mKontext = (datum = iso()) => ({ getrennt: orteDa() ? O.getrennt(alleW(), UM, S.einst.orte) : {}, ws: alleW(), plan: S.plan, map: UM, zyklus: zykMit(), versch: S.versch, gewichte: S.kg, ...mDamals(datum), damals: mDamals, datum, heuteOffen: datum === iso(), jung: jugend(), baby: baby(), geuebt: geuebt() });
const momentumJetzt = () => { const k = iso(); if (mSpeicher?.k !== k) mSpeicher = { k, m: M.momentum(mKontext()) }; return mSpeicher.m; };
const MWORT = { gruen: 'Läuft richtig gut', gelb: 'Guter Weg, da geht mehr', rot: 'Hier fehlt noch einiges' };
const AMPELWORT = { gruen: 'stark', gelb: 'geht noch mehr', rot: 'zu wenig', grau: 'noch keine Daten' };
function momentumKurz() {
  const m = momentumJetzt(); if (m.volumen.wert == null && m.progression.wert == null) return '';
  const l = [['Volumen', m.volumen.wert], ['Progression', m.progression.wert], ['Gewicht', m.gewicht.wert]].filter(x => x[1] != null), auf = !!V.auf.moz;
  return `<section class="tafel momo"><button class="moz" data-a="klappe" data-k="moz" data-kurz="1" aria-expanded="${auf}" aria-controls="kl-moz">${B.ring(m.wert, { g: 58, s: 7, f: B.AMPEL[M.ampel(m.wert)], mitte: m.wert })}<span class="t"><b>Momentum</b><small>${m.wert == null ? 'Wie gut es läuft' : `${m.wert} von 100. ${MWORT[M.ampel(m.wert)]}.`}</small></span>${sym('runter', 's')}</button>${was('mo', 'Momentum', 'Momentum zeigt von 0 bis 100, wie gut Trainingsmenge, Kraft und Gewicht gerade zu deinem Plan passen.')}
    <div id="kl-moz" ${auf ? '' : 'hidden'}>${l.map(([n, w]) => `<p class="mzeile"><span>${n}</span><i style="--w:${w}%;--f:${B.AMPEL[M.ampel(w)]}"></i><b>${w}</b></p>`).join('')}<button class="knopf zwei" data-a="momentum">Im Verlauf ansehen</button></div></section>`;
}

/* ---------- Empfehlungen ---------- */
const checkErster = () => S.einst.zielSeit || [...S.f.keys()].sort()[0], checkFaellig = h => S.einst.auto !== false && !baby() && S.einst.ziel && [...S.f.keys()].filter(d => d < h).length >= 5 && PS.checkAb(S.pausen, h) == null && K.checkinFaellig(S.check, h, checkErster());
// Im Deload, im Wiedereinstieg, in Schwangerschaft und Stillzeit rät die App nie zu mehr Sätzen
const leichteWoche = h => baby() || ['deload', 'einstieg'].includes(phaseAm(h).art);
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
const kgAm = d => { const g = L.glatt(S.kg), n = g.length ? g.reduce((a, b) => Math.abs(L.abstand(b.d, d)) < Math.abs(L.abstand(a.d, d)) ? b : a) : null; return n && Math.abs(L.abstand(n.d, d)) <= 14 ? n.m : null; };
const kfaJetzt = () => K.kfaHeute(S.kfa, iso(), kgJetzt(), kgAm, S.einst.person?.g), phaseSeit = () => S.einst.modusSeit || S.einst.zielSeit;
const phasenWochen = () => phaseSeit() ? Math.floor(L.abstand(phaseSeit(), iso()) / 7) : 0;
// Einen abgelehnten Wechsel schlägt die App erst nach vier Wochen wieder vor. Wer beim Halten bleiben will, wird nicht mehr gefragt.
const abgelehnt = m => S.einst.nein?.m === m && (S.einst.nein.immer || L.abstand(S.einst.nein.d, iso()) < 28);
const bauchJetzt = () => { const p = S.einst.person || {}; return p.bauch && L.abstand(p.bauchD || '2000-01-01', iso()) < 120 ? p.bauch : null; };
const empfehlung = () => { const p = S.einst.person || {}, m = momentumJetzt(); if (baby()) return { modus: S.einst.modus, text: BABYPAUSE }; return K.empfehleModus({ modus: S.einst.modus, vorher: S.einst.vorher, kg: kgJetzt(), cm: p.cm, alter: p.alter, g: p.g, bauch: bauchJetzt(), kfa: kfaJetzt(), wochen: phasenWochen(), progression: m.progression.streng, ...etWunsch() }); };

const satzZahl = w => w.ueb.reduce((a, e) => a + e.saetze.filter(s => s.ok).length, 0);
function aktivStand() { const a = S.aktiv, g = a.ueb.reduce((x, e) => x + e.saetze.length, 0); return `<b class="zahl">${satzZahl(a)} von ${g}</b> Sätzen erledigt`; }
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
// Fehlt einem Eintrag ein Wert, hilft die Quelle aus, aus der er stammt. Gespeichert wird das nicht.
const werteVon = e => NW.ergaenzt(e.p, e.q === 'bls' ? BLS.get(e.ref)?.p : e.q === 'off' ? S.off[e.ref]?.p : e.q === 'eigen' ? S.eigen.find(x => x.id === e.ref || x.code && x.code === e.ref)?.p : null);
// Für Summen: Zucker aus purem Obst, Gemüse und Milch zählt nicht zur Grenze. Gespeichert bleibt immer der volle Wert.
const zaehlWerte = e => NW.ohneNatur(werteVon(e), (e.q === 'bls' && BLS.get(e.ref)?.n) || e.n || '', e.q === 'bls' ? e.ref || '' : '');
const tagesSumme = d => L.addiere((S.f.get(d) || []).map(e => L.naehr(zaehlWerte(e), e.g)));
/* ---------- Aktivitäten und Serien ---------- */
const aktAm = d => AK.amTag(d, { akt: S.akt, ws: alleW(), kg: kgJetzt(), modus: modusAm(d), alter: S.einst.person?.alter }), gut = (l, d = iso()) => l.length ? AK.gutschrift(l, K.sportFrei(S.einst.person && persVoll({ ...S.einst.person, kg: kgJetzt(), kfa: kfaJetzt()?.v }), grundZiel(d)?.kcal)) : 0, bonus = d => gut(aktAm(d), d);
// Vergangene Tage vergleicht die App mit dem Ziel und der Phase von damals, heute und später mit denen von jetzt. Unter 18 gilt auch dort das Minimum.
const damals = d => S.einst.ziel && d < iso() ? K.zielDamals(S.einst.ziele, d) : null, grundZiel = d => { const x = damals(d); return x ? jungGenug({ person: S.einst.person, ziel: x }).ziel : S.einst.ziel; }, modusAm = d => damals(d)?.modus || S.einst.modus;
// Wer richtig krank ist, bekommt kein Defizit: Dann gilt der Verbrauch als Ziel, danach wieder das alte
const krankPlus = d => { const z = grundZiel(d); if (!z || modusAm(d) !== 'abnehmen' || !PS.am(S.pausen, d)?.schwer) return 0; const v = startKcal({ ...S.einst.person, kg: kgJetzt() }) || K.verbrauchAus(z.kcal, 'abnehmen', S.einst.person?.alter); return Math.max(0, Math.round((v - z.kcal) / 10) * 10); };
const zielAm = d => AK.zielMit(AK.zielMit(grundZiel(d), krankPlus(d)), bonus(d));
const aktZeile = a => `${AK.ARTEN[a.art][0]}, ${mehrzahl(a.min, 'Minute', 'Minuten')}`;
const bonusText = d => { const l = aktAm(d), b = gut(l, d); return (krankPlus(d) ? `<p class="bonus">${sym('fieber', 's')}<span>${PS.REGELN.essen.schwer}</span></p>` : '') + (S.einst.ziel && b ? `<p class="bonus">${sym('berg', 's')}<span>${fmt(b)} kcal mehr durch ${esc(l.map(a => AK.ARTEN[a.art][0]).join(', '))}</span></p>` : ''); };
// Merkt sich, ab wann wie viele Trainings geplant waren
function sollMerken(h = iso()) { const s = AK.sollNeu(S.soll, S.plan, h, !alleW().some(w => w.ende && !w.start0)); if (s !== S.soll) { S.soll = s; sichere('soll'); } }
function serien(h) {
  sollMerken(h);
  // Freie Trainings dieser Woche. Hatte die Woche einen anderen Plan, wird nach Tagen gerechnet.
  const frei = m => { if (!S.pausen.length) return 0; const n = AK.sollAm(S.soll, m), t = L.termine(S.plan, S.versch, m); return t.length === n ? t.filter(x => PS.am(S.pausen, x.datum)).length : Math.ceil(n * PS.freieTage(S.pausen, m, L.plus(m, 6)) / 7); };
  return { essen: AK.essenSerie(d => !!S.f.get(d)?.length, h, d => !!PS.am(S.pausen, d)), training: AK.trainingSerie(alleW(), S.soll, h, S.akt, frei) };
}
const flamme = (n, e, m, text, k = '') => `<div class="serie ${n ? 'an' : ''} ${n > 99 ? 'lang' : ''} ${k}">${n ? B.flamme() : sym('flamme')}<div><b><i>${fmt(n)}</i> ${n === 1 ? e : m}</b><small>${text}</small></div></div>`;
function serienTafel(h) {
  const { essen: e, training: n } = serien(h), pz = PS.am(S.pausen, h), offen = !S.f.get(h)?.length && !pz;
  if (S.einst.flammen === false || jugend() === 2 && !n) return ''; // gezählt wird weiter. Unter 16 gibt es fürs Eintragen von Essen keine Serie.
  return `<section class="tafel serien" aria-label="Am Stück geschafft">${jugend() === 2 ? '' : flamme(e, e ? 'Tag Essen' : 'Tag', e ? 'Tage Essen' : 'Tage', !e ? pz ? 'Essen eingetragen' : 'Trag heute Essen ein' : offen ? 'heute noch offen' : e > 1 ? 'am&nbsp;Stück eingetragen' : 'eingetragen', 'essen')}${flamme(n, 'Training', 'Trainings', !n ? 'Das nächste zählt sofort' : n > 1 ? 'am&nbsp;Stück geschafft' : 'geschafft')}</section>`;
}
// Nach dem Beenden steht oben im Blatt einmal die neue Zahl, wenn das Training die Flamme größer gemacht hat
function flammeNeu(p = V.blatt.at(-1)) {
  if (V.flamme != null) { const n = serien(iso()).training; p.flamme = n > V.flamme ? n : 0; V.flamme = null; }
  return p.flamme && S.einst.flammen !== false ? flamme(p.flamme, 'Training', 'Trainings', p.flamme > 1 ? 'am Stück geschafft' : 'geschafft, deine Flamme brennt', 'neu') : '';
}
const aktivKurz = h => { const l = aktAm(h), b = gut(l); return `<section class="tafel zeile"><div><h2>Aktivität</h2><p class="leise">${l.length ? `${esc(l.map(aktZeile).join('. '))}${S.einst.ziel && b ? `. ${fmt(b)} kcal mehr zu essen` : ''}` : 'Skifahren, Laufen, Fußball und mehr'}</p></div><button class="knopf zwei kl auto" data-a="blatt" data-w="aktiv" aria-label="Aktivität eintragen">Eintragen</button></section>`; };
function vCardio() {
  const h = iso(), wo = Array.from({ length: 8 }, (_, i) => { const mo = L.plus(L.montag(h), -7 * i); return { mo, l: Array.from({ length: 7 }, (_, j) => aktAm(L.plus(mo, j))).flat() }; }), w = wo[0].l, m = AK.whoMinuten(w), jung = S.einst.person?.alter < 18, alt = wo.flatMap(x => x.l).sort((a, b) => a.d < b.d ? 1 : -1), max = Math.max(150, ...wo.map(x => AK.whoMinuten(x.l)));
  return `<section class="tafel"><div class="mitring">${B.ring(jung ? 0 : m / 150 * 100, { g: 84, s: 9, f: 'var(--gruen2)', mitte: `${fmt(m)}<small>Min.</small>` })}<div class="t"><b class="raum">Diese Woche</b><p class="leise klein">${jung ? 'Unter 18 empfiehlt die WHO im Schnitt eine Stunde Bewegung am Tag, Schule und Wege zählen mit.' : `${m >= 150 ? 'Geschafft: ' : ''}Die WHO empfiehlt 150 Minuten Ausdauer pro Woche. Anstrengende Minuten zählen doppelt.`}</p></div></div></section>
    <button class="knopf" style="margin:14px 0" data-a="blatt" data-w="aktiv">Aktivität eintragen</button>
    ${alt.length ? `<section class="block"><h2>Letzte acht Wochen</h2>${[...wo].reverse().map(x => { const v = AK.whoMinuten(x.l); return `<div class="cwoche kurz"><span>${L.tagMonat(x.mo)}</span><div class="spur"><i style="width:${v / max * 100}%;background:var(--gruen2)"></i></div><span class="z">${fmt(v)} Min.</span></div>`; }).join('')}</section>
    <section class="block"><h2>Einträge</h2><ul class="liste">${alt.slice(0, 30).map(a => `<li class="r"><span class="t">${esc(AK.ARTEN[a.art][0])}<span><b class="wann">${L.langDatum(a.d)}</b>, ${fmt(a.min)} Min.${a.auto ? ', aus dem Training' : ''}</span></span>${ohneKcal() ? '' : `<span class="w">${fmt(a.kcal)}<small>kcal</small></span>`}${a.auto ? '' : `<button class="rund" data-a="akt-weg" data-id="${a.id}" aria-label="${esc(AK.ARTEN[a.art][0])} löschen">${sym('kreuz', 's')}</button>`}</li>`).join('')}</ul></section>` : '<p class="leise">Hier landet alles neben dem Krafttraining. Cardiogeräte aus deinem Trainingsplan zählen von selbst mit.</p>'}`;
}
function essenKurz(h, tl = []) {
  const mz = mzJetzt(), alt = (S.f.get(h) || []).some(x => x.mz === mz || x.mz === 'mci') ? null : letzteMz(h, mz), ei = tl.find(x => x[1] === 'besteck');
  return `<section class="tafel esh"><div class="zeile"><h2>Essen heute</h2>${krankPlus(h) ? `<span class="marke">${K.MODI.halten.name}</span>` : ''}</div>${kalorien(tagesSumme(h), zielAm(h), h)}${bonusText(h)}<div id="resttipp">${restTafel(ei)}</div>
    ${alt ? `<button class="wie" data-a="wiegestern" data-w="${mz}"><span class="t"><b>${MZ[mz]} wie ${alt.wann}</b><small>${esc(alt.l.map(x => x.n).join(', '))}</small></span>${sym('plus')}</button>` : ''}<div class="paar"><button class="knopf zwei kl" data-a="scannen">${sym('scan', 's')}Scannen</button><button class="knopf zwei kl" data-a="suchen">${sym('lupe', 's')}Suchen</button></div>${S.einst.tipps === false ? '' : halbTafel(h)}</section>`;
}
// Liegt ein Tag deutlich unter dem Üblichen, fragt die App einmal nach. tag: nur für diesen Tag im Tagebuch, sonst für Heute.
const halbFrage = h => ohneKcal() || baby() || PS.am(S.pausen, h) ? null : K.halberTag({ tage: Array.from({ length: 28 }, (_, i) => { const d = L.plus(h, -1 - i); return { d, kcal: tagesSumme(d).kcal }; }), heute: h, ok: S.halb, frei: d => !!PS.am(S.pausen, d), ziel: d => zielAm(d)?.kcal || 0 });
const fehltWas = d => K.zaehltNicht(S.halb, d, tagesSumme(d).kcal);
function halbTafel(h, tag) {
  const q = halbFrage(h), kasten = (t, u, a, b) => `<div class="hinweis halb"><b>${t}</b><p class="leise klein">${u}</p><div class="paar">${a}${b}</div></div>`, kn = (w, d, t) => `<button class="knopf zwei kl" data-a="halb" data-w="${w}" data-id="${d}">${t}</button>`, wann = d => d === L.plus(h, -1) ? 'gestern' : `am ${L.TAGE[L.wtag(d)]}`;
  if (q && (!tag || tag === q.d)) return kasten(`Hast du ${wann(q.d)} alles eingetragen?`, `Es sind ${fmt(q.kcal)} kcal, weniger als sonst. Beides ist in Ordnung. Fehlt etwas, zählt der Tag nicht für deinen Verbrauch.`, kn('ja', q.d, 'Ja, das war alles'), kn('nein', q.d, 'Nein, da fehlt etwas'));
  if (ohneKcal() || baby()) return ''; const d = tag || V.halb; if (!d || !fehltWas(d)) return '';
  return tag ? `<div class="hinweis halb"><b>Hier fehlt noch etwas</b><p class="leise klein">Darum zählt der Tag nicht für deinen Verbrauch. Du kannst es nachtragen, auch grob geschätzt.</p>${kn('doch', d, 'Doch, das war alles')}</div>`
    : kasten('Weißt du noch, was fehlt?', `Du kannst es ${wann(d) === 'gestern' ? 'für gestern' : `für ${L.TAGE[L.wtag(d)]}`} nachtragen, auch grob geschätzt.`, `<button class="knopf zwei kl" data-a="halb-tag" data-id="${d}">Nachtragen</button>`, '<button class="knopf leer kl" data-a="halb-lass">Nicht nötig</button>');
}
function kalorien(s, z, d) {
  if (ohneKcal()) return gutTafel(s, d);
  const r = z ? z.kcal - Math.round(s.kcal) : 0, zuviel = z && s.kcal > z.kcal * 1.1 && !jugend(); // Wer wächst, darf mehr essen
  return `<div class="energie">${B.ring(z ? s.kcal / z.kcal * 100 : 0, { g: 124, s: 12, f: zuviel ? 'var(--eg2)' : 'var(--eg)', mitte: `${z ? fmt(Math.abs(r)) : fmt(s.kcal)}<small>kcal ${z ? (r >= 0 ? 'übrig' : 'darüber') : 'gegessen'}</small>` })}
    <div class="balken">${balken('Eiweiß', s.e, z?.e, 'var(--blau)')}${balken('Kohlenhydrate', s.k, z?.k, 'var(--gelb)')}${balken('Fett', s.f, z?.f, 'var(--rot)')}</div></div>${z ? `<p class="leise klein gegessen">${fmt(s.kcal)} von ${fmt(z.kcal)} kcal gegessen</p>` : ''}`;
}
function gewichtKurz(h) {
  if (jugend() === 2) return '';
  const g = L.glatt(S.kg).at(-1), l = L.glatt(S.kg).filter(x => L.abstand(x.d, h) <= 60).map(x => ({ d: x.d, v: x.m }));
  const zeile = `<div><h2>Körpergewicht</h2><p class="leise">${g ? `<span class="z" style="color:var(--text);font-weight:700">${fmt(g.kg, 1)} kg</span> ${L.relativ(g.d, h)}` : 'Noch nichts eingetragen'}</p></div>${l.length > 2 ? B.mini(l, 'var(--gruen2)') : ''}<button class="knopf zwei kl auto" data-a="blatt" data-w="wiegen" aria-label="Körpergewicht eintragen">Eintragen</button>`, et = etappeKurz(h);
  return et ? `<section class="tafel etkarte"><div class="zeile">${zeile}</div>${et}</section>` : `<section class="tafel zeile">${zeile}</section>`;
}

/* ==================== Plan ==================== */
function planAnsicht() {
  sollMerken();
  return `<div class="kopf"><h1>Plan</h1>${V.plan !== 'geraete' && S.plan.tage.length ? `<button class="knopf zwei kl auto" data-a="schieben">${sym('tausch', 's')}Verschieben</button>` : ''}${einstKnopf()}</div>${segment('planteil', V.plan, [['kalender', 'Kalender'], ['wochenplan', 'Training'], ['geraete', 'Geräte']])}${{ kalender, wochenplan, geraete }[V.plan]()}`;
}
const modusName = m => m === 'aufbau' ? 'Aufbau (Kalorien)' : K.MODI[m]?.name || '';
const PHASENFARBE = { normal: 'var(--ru)', over: 'var(--orange2)', peak: 'var(--ac2)', deload: 'var(--leise)', einstieg: 'var(--leise)', pause: 'var(--leise)' };
const pausenName = b => b.krank ? 'Krank' : PS.ARTEN[b.teile.at(-1).art].name;
// Was gilt in der Woche überwiegend?
const wochenPhase = mo => { if (!S.pausen.length) return phaseAm(mo); const l = [0, 1, 2, 3, 4, 5, 6].map(i => phaseAm(L.plus(mo, i))), p = l.filter(x => x.art === 'pause'); return p.length > 3 ? p[0] : l.find(x => x.art === 'einstieg') || l.find(x => x.art !== 'pause'); };
function monatsGitter(monat, an, akt) {
  const [j, m] = monat.split('-').map(Number), erster = `${monat}-01`, h = iso(), ws = alleW().filter(w => w.ende && !w.start0);
  let d = L.montag(erster), peak = false; const letzter = iso(new Date(j, m, 0, 12)), z = [], farben = new Set();
  const jeTag = new Map(); for (const w of ws) (jeTag.get(w.datum) || jeTag.set(w.datum, []).get(w.datum)).push(w);
  while (d <= letzter) {
    const st = wochenstand(d), { art: a, nr, fest, b } = wochenPhase(d); if (!b && !fest && ['over', 'peak', 'deload'].includes(a) && !baby()) peak = true; if (b || !fest) z.push(`<span class="wphase" style="--p:${PHASENFARBE[a]}">${a === 'pause' ? pausenName(b) : b ? T.PHASEN[a].kurz : `Woche ${nr}, ${T.PHASEN[a].kurz}`}</span>`);
    for (let i = 0; i < 7; i++) {
      const t = L.plus(d, i), pz = PS.am(S.pausen, t, h), g = [...(jeTag.get(t) || []).map(w => [w.region, 1]), ...(t >= h ? st.filter(x => x.datum === t && !x.aus && !x.w).map(x => [x.t.region, 0]) : [])]; g.forEach(x => farben.add(x[0]));
      z.push(`<button data-a="${akt}" data-w="${t}" class="${t.slice(0, 7) !== monat ? 'fern' : ''} ${t === h ? 'heute' : ''} ${pz ? `frei ${pz.art}` : ''}" aria-pressed="${t === an}" aria-label="${L.langDatum(t)}${pz ? `, ${PS.ARTEN[pz.art].name}` : ''}${g.length ? `, ${g.some(x => x[1]) ? 'trainiert' : 'geplant'}` : ''}">${Number(t.slice(8))}<i>${g.slice(0, 3).map(([r, f]) => `<b class="${f ? 'ja' : ''}" style="--c:${B.regionFarbe(r)}"></b>`).join('')}</i></button>`);
    }
    d = L.plus(d, 7);
  }
  return { z, farben, peak };
}
function kalender() {
  const [j, m] = V.monat.split('-').map(Number), { z, farben, peak } = monatsGitter(V.monat, V.tag, 'tag');
  return `<div class="zeile"><h2>${L.MONATE[m - 1]} ${j}</h2><button class="rund" data-a="monat" data-w="-1" aria-label="Voriger Monat">${sym('zurueck')}</button><button class="rund" data-a="monat" data-w="1" aria-label="Nächster Monat">${sym('weiter')}</button></div>
    <div class="monat">${L.KURZ.map(t => `<span>${t}</span>`).join('')}${z.join('')}</div>${farben.size ? `${farbNamen([...farben], { ...REGIONEN, g: 'Ganzer Körper' })}<p class="leise klein" style="margin:4px 2px 0">Ausgefüllt heißt trainiert, leer heißt geplant.${peak ? ' Beim Overreaching wird es schwerer, Peak ist die schwerste Woche, Deload die leichte zum Erholen.' : ''}</p>` : ''}${tagDetail(V.tag)}`;
}
function tagDetail(t) {
  const h = iso(), mo = L.montag(t), fertig = alleW().filter(w => w.ende && !w.start0 && w.datum === t), geplant = wochenstand(mo).filter(x => x.datum === t && !x.w && !x.aus), pz = PS.am(S.pausen, t);
  return `<section class="block"><h2 class="tag">${L.langDatum(t)}</h2><ul class="liste">${pz ? `<li class="r"><i class="pbild ${pz.art}">${sym(PS.ARTEN[pz.art].sym, 's')}</i><span class="t">${PS.ARTEN[pz.art].name}<span>${PS.zeitraum(pz)}</span></span><button class="knopf zwei kl" data-a="auszeit" data-id="${pz.id}">Ändern</button></li>` : ''}${fertig.map(w => `<li><button class="r" data-a="training" data-id="${w.id}"><i class="punkt" style="background:${B.regionFarbe(w.region)}"></i><span class="t">${esc(w.name)}<span>${mehrzahl(satzZahl(w), 'Satz', 'Sätze')}${w.nach || w.alt ? '' : `, ${dauer(w)}`}</span></span>${sym('weiter', 's')}</button></li>`).join('')}
    ${geplant.map(x => `<li class="r"><i class="punkt" style="box-shadow:inset 0 0 0 2px ${B.regionFarbe(x.t.region)}"></i><span class="t">${esc(x.t.name)}<span>${t < h ? 'nicht trainiert' : `geplant, ${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}${dauerText(x.t.ueb.map(p => soHeute(p, vorschlagFuer(p, x.id, t))), ', ')}`}</span></span>${L.plus(mo, 6) < h ? '' : `<button class="knopf zwei kl" data-a="${t === h ? 'starten' : 'verschieben'}" data-id="${x.id}" data-mo="${mo}">${t === h ? 'Starten' : 'Verschieben'}</button>`}</li>`).join('')}
    ${!fertig.length && !geplant.length && !pz ? '<li class="r leise">Ruhetag</li>' : ''}</ul><div class="knopfreihe">${t <= h ? `<button class="knopf leer kl" data-a="wahltraining" data-w="${t}">${t === h ? 'Anderes Training starten' : 'Training nachtragen'}</button>` : ''}${pz ? '' : `<button class="knopf leer kl" data-a="auszeit" data-w="${t}">Urlaub oder krank?</button>`}</div></section>`;
}
// Wer das Beenden vergisst: Ist der letzte Satz länger als 45 Minuten her, endet das Training kurz danach
// Ein gerade beendetes Training kann drei Stunden lang weitergehen, mit Pausen und allem. Die Zeit dazwischen zählt nicht mit, darum rückt der Start nach.
// Das gespeicherte Training bleibt liegen, bis das weitergeführte es beim Beenden ersetzt.
const kannWeiter = w => !!w && !w.nach && !w.alt && !w.start0 && w.ende > w.start && Date.now() - w.ende < 108e5;
const alsLive = (a, ende) => { const jetzt = Date.now(); a.start += Math.max(0, jetzt - ende); a.letzt = jetzt; a.wieder = ende; delete a.bearb; delete a.endeAlt; delete a.ende; delete a.pe; return a; };
const alsAktiv = w => ({ ...w, ueb: w.ueb.map(e => { const u = U(e.id), p = S.plan.tage.find(t => t.id === w.tag)?.ueb.find(x => x.id === e.id); return { s: e.saetze.length, von: p?.von ?? u.von, bis: p?.bis ?? u.bis, p: u.pause, rir: w.rir, ...e }; }) });
const endeVon = a => a.letzt > a.start && Date.now() - a.letzt > 27e5 ? a.letzt + 6e4 : Date.now();
const dauer = w => { const m = Math.max(1, Math.round((w.ende - w.start) / 6e4)), h = Math.floor(m / 60), r = m % 60; return `${h ? `${h} Std.` : ''}${h && r ? ' ' : ''}${r ? `${r} Min.` : ''}`; };
function zyklusBand() {
  const z = S.zyk, ph = phaseAm(iso());
  if (ph.b) return auszeitBand(ph); if (jugend() === 2) return jungBand();
  if (!z.an || !z.start) return `<section class="tafel" style="margin-bottom:16px"><h2>Wochenphasen</h2><p class="leise">${z.an ? 'Sag der App, in welcher Woche du gerade bist. Dann steuert sie Reserve, Gewicht und Deload.' : 'Die Wochenphasen sind aus. Jede Woche läuft gleich.'}</p><button class="knopf kl auto" style="margin-top:12px" data-a="blatt" data-w="zyklus">${z.an ? 'Festlegen' : 'Einschalten'}</button></section>`;
  return `<section class="tafel" style="margin-bottom:16px">${wochenKarte(ph, '<button class="knopf zwei kl auto" data-a="blatt" data-w="zyklus">Ändern</button>')}</section>`;
}
// Wie eine Woche im Satz heißt, und ab wann sie das nächste Mal dran ist. Geplante Pausen schieben alles nach hinten
const WOCHENART = { normal: 'eine normale Woche', over: 'die Overreaching-Woche', peak: 'die Peak Week', deload: 'der Deload' };
function wochenAb() {
  const m = new Map(), n = folgeSicht().length; for (let k = 1; k < 40 && m.size < n; k++) { const d = L.plus(L.montag(iso()), 7 * k), p = phaseAm(d); if (!p.b && !m.has(p.nr)) m.set(p.nr, d); } return m;
}
function wocheDanach(ph) { const f = folgeSicht(), x = [...wochenAb()].filter(([nr]) => f[nr - 1] !== ph.art).sort((a, b) => a[1] < b[1] ? -1 : 1)[0]; return x ? ` Ab ${L.tagMonat(x[1])} kommt ${WOCHENART[f[x[0] - 1]]}.` : ''; }
const wochenKarte = (ph, knopf = '') => `<div class="zeile"><h2>Du bist in Woche ${ph.nr}</h2>${knopf}</div><p><b class="wann">${T.PHASEN[ph.art].name}:</b> ${reserveText(ph.rir)}.</p>${zyklusReihe(ph)}<p class="leise klein">${baby() && ph.art === 'normal' ? 'Ans Limit gehst du in dieser Zeit nicht. Es bleiben immer mindestens 3 Wiederholungen in Reserve.' : jugend() && ph.art === 'peak' ? 'Die schwerste Woche. Eine Wiederholung bleibt trotzdem übrig, damit die Technik sauber bleibt.' : ph.art === 'peak' && ph.rir ? `Fast alles geben: ${ph.rir === 1 ? 'nur noch eine Wiederholung' : `${ph.rir} Wiederholungen`} in Reserve, und jede sauber.` : T.PHASEN[ph.art].info}${wocheDanach(ph)}</p>`;
// Unter jeder Woche steht, wie viel dort in Reserve bleibt. So sieht man auf einen Blick, wann es schwerer wird.
const zyklusReihe = ph => { const z = zykSicht(), l = folgeSicht().map((a, i) => [a, T.reserve(z, i)]); return `<div class="zyklus" role="img" aria-label="Woche ${ph.nr} von ${ph.von}. In Reserve je Woche: ${l.map(x => x[1]).join(', ')}">${l.map(([a, n], i) => `<i class="${a}${i === ph.nr - 1 ? ' jetzt' : ''}">${a === 'normal' ? i + 1 : engName(a)}<small>${n}</small></i>`).join('')}</div><p class="leise klein" style="margin:-4px 0 10px">Kleine Zahl: so viele Wiederholungen bleiben in Reserve.</p>`; };
// Nach dem Umstieg auf den neuen Zyklus einmal nachfragen, ob die Woche stimmt
const zyklusFrage = ph => !S.zyk.frage || !S.zyk.an || S.aktiv || ph.b ? '' : `<section class="tafel" style="margin-bottom:12px"><h2>In welcher Woche bist du?</h2><p>Der Zyklus läuft so: ${S.zyk.auf === 4 ? 'drei normale Wochen' : mehrzahl(S.zyk.auf - 1, 'normale Woche', 'normale Wochen')}, dann Overreaching, Peak Week und Deload. In der Peak Week ${jugend() ? 'wird es am schwersten' : 'gibst du alles'}, im Deload trainierst du leicht und erholst dich.</p><p style="margin-top:8px">Bisher rechnet die App mit Woche ${ph.nr}. Tippe auf deine Woche, auch wenn das schon stimmt.</p><div class="wochenwahl">${folgeSicht().map((a, i) => `<button data-a="zyk-woche" data-w="${i}" aria-pressed="${i === ph.nr - 1}"><b>${i + 1}</b><span>${engName(a)}</span></button>`).join('')}</div></section>`;
function wochenplan() {
  const v = L.volumenPlan(S.plan, UM), n = Object.values(S.plan.tage).reduce((a, t) => a + t.ueb.reduce((b, p) => b + p.s, 0), 0);
  return `${uebPlan()}${zyklusBand()}<h2 class="planh">Dein Plan</h2><ul class="liste">${[...S.plan.tage].sort((a, b) => a.wtag - b.wtag).map(t => `<li><button class="r" data-a="blatt" data-w="tagplan" data-id="${t.id}"><i class="punkt" style="background:${B.regionFarbe(t.region)}"></i><span class="t">${esc(t.name)}<span><b class="wann">${L.TAGE[t.wtag]}${t.alt != null ? ` oder ${L.TAGE[t.alt]}` : ''}</b>, <span class="ganz">${mehrzahl(t.ueb.length, 'Übung', 'Übungen')}</span>${listeZuLang(t) ? '' : dauerText(t.ueb, ', ')}</span></span>${sym('weiter', 's')}</button>${zeitHinweis(t)}</li>`).join('')}</ul>
    <div class="stapel" style="margin-top:14px"><button class="knopf zwei" data-a="tagneu">Trainingstag hinzufügen</button><button class="knopf zwei" data-a="blatt" data-w="planer">Plan nach Wunsch erstellen</button>${jugend() === 2 ? '' : `<button class="knopf zwei" data-a="blatt" data-w="bereich">Wiederholungen und Sätze</button>`}<button class="knopf zwei" data-a="blatt" data-w="zeit">Zeit pro Training${S.einst.zeit ? `: ${S.einst.zeit} Minuten` : ''}</button><button class="knopf zwei" data-a="auszeit">Urlaub, Krankheit oder Pause</button></div>
    <section class="block"><h2>Geplante Sätze pro Woche</h2><p class="leise" style="margin-bottom:10px">${n} Sätze insgesamt. Nebenmuskeln zählen halb.</p>${klappe('planm', 'Jeden Muskel einzeln', muskelListe(v, v, true))}</section>`;
}
function geraete() {
  return `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="gsuche" value="${esc(V.gsuche)}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('ggruppe', V.ggruppe, chip('ggruppe', 'plan', 'Mein Plan', V.ggruppe === 'plan'))}</div><button class="tafel zeile" style="margin:12px 0 4px" data-a="blatt" data-w="gewichte"><span><b>Gewichte der Geräte</b><br><span class="leise klein">Schritte und höchstes Gewicht eintragen</span></span>${sym('stapel')}</button><div id="gliste">${geraeteListe()}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>`;
}
const gruppenChips = (a, w, vorn = '') => `<div class="chips">${vorn}${chip(a, '', 'Alle', !w)}${chip(a, 'ohne', 'Ohne Geräte', w === 'ohne')}${Object.entries(GRUPPEN).filter(([k]) => k !== 'ei' || S.ueig.length).map(([k, t]) => chip(a, k, t, w === k)).join('')}</div>`;
// Die Suche kennt auch Namen, die viele im Studio sagen: Preacher Curls, Kabelturm, Lat Pulldown
let rufSpeicher = null; const rufnamen = u => `${(rufSpeicher ||= Object.entries(NAMENSHILFE).reduce((m, [n, id]) => m.set(id, `${m.get(id) || ''} ${n}`), new Map())).get(u.id) || ''} ${u.gruppe === 'ka' ? 'Kabelturm' : ''}`;
function filtere(l, q, g, m) {
  const t = L.norm(q).split(' ').filter(Boolean);
  return l.filter(u => (!g || (g === 'ohne' ? u.ohne : u.gruppe === g)) && (!m || u.prim.includes(m)) && t.every(x => L.norm(`${voll(u)} ${[...u.prim, ...u.sek].map(y => MUSKELN[y][0]).join(' ')} ${rufnamen(u)}`).includes(x)));
}
function geraeteListe() {
  // „Mein Plan“ zeigt nur die eigenen Geräte. Wer sucht, findet trotzdem alles.
  const meins = V.ggruppe === 'plan', plan = new Set(meins && !V.gsuche.trim() ? S.plan.tage.flatMap(t => t.ueb.map(p => p.id)) : []), l = filtere([...UM.values()], V.gsuche, meins ? '' : V.ggruppe).filter(u => !plan.size || plan.has(u.id)), an = l.filter(u => !S.uaus.includes(u.id)), aus = l.filter(u => S.uaus.includes(u.id));
  return `<p class="leise" style="margin:6px 0 10px">${plan.size ? `${mehrzahl(an.length, 'Übung', 'Übungen')} aus deinem Plan` : `${mehrzahl(an.length, 'Eintrag', 'Einträge')}${meins ? ' in allen Geräten' : ''}`}</p><ul class="liste">${an.map(u => uebZeile(u, 'geraet')).join('') || '<li class="r leise">Nichts gefunden</li>'}</ul>${aus.length ? `<h3 style="margin:22px 0 8px">Ausgeblendet</h3><ul class="liste">${aus.map(u => uebZeile(u, 'geraet')).join('')}</ul>` : ''}`;
}

/* ==================== Training läuft ==================== */
function neueUebung(id, p) {
  const u = U(id), a = S.aktiv; p = jungUeb(p || meinBereich({ id, s: u.art === 'cardio' ? 1 : 3, von: u.von, bis: u.bis, p: u.pause }));
  const v = vorschlagFuer(p, a?.tag, a?.datum, a?.id, a?.form), null0 = ['zusatz', 'zeit', 'cardio'].includes(u.art);
  return { id, s: p.s, von: p.von, bis: p.bis, p: p.p, ...SS.mit(p), rir: v.rir, ...(v.schon ? { schon: true } : {}), ...(v.weg ? { weg: 1 } : {}), ...(v.tf ? { tf: 1 } : {}), ...(v.mind ? { mind: v.mind } : {}), ...(p.hand ? { hand: p.hand } : {}), art: v.art, text: v.text, basis: v.basis, ...(v.geschaetzt ? { kgs: v.saetze[0].kg } : {}), saetze: v.saetze.map(x => ({ kg: x.kg ?? (null0 ? 0 : null), w: x.w, plan: x.w, ...(x.wb ? { wb: x.wb } : {}), ok: false })) };
}
/* ---------- Mehrere Standorte ---------- */
const bisherige = () => alleW().filter(w => w.ende && !w.start0).sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : (b.start || 0) - (a.start || 0));
const ortVerteilung = () => S.einst.orte.l.map(x => [ortHeisst(x.id), bisherige().filter(w => O.vonW(w, S.einst.orte) === x.id).length]).filter(([, n]) => n).map(([t, n]) => `${esc(t)}: ${n}`).join(', ');
const ortFertig = () => { mSpeicher = null; return Promise.all([sichere('einst'), sichere('orte')]); };
// Vor dem Training fragen, wo man ist. Wer noch nie gesagt hat, wo die alten Trainings waren, sagt erst das.
function mitOrtFrage(weiter, p = {}) {
  if (!orteAn()) return weiter(); V.ortWeiter = weiter; oeffne('ort', p); if (!S.einst.orte.gefragt && bisherige().length) oeffne('ortbisher');
}
// Was es am Standort nicht gibt, ersetzt die App: erst die eigene Wahl, sonst der beste Vorschlag. Im Plan selbst ändert sich nichts.
function ortPlan(l) {
  const x = orteDa() ? ortRaum() : null; if (!x) return l; const heim = ortJetzt() === O.stamm(S.einst.orte), da0 = l.map(p => p.id);
  return l.map(p => {
    let id = x.ersatz[p.id]; if (id && (!UM.has(id) || S.uaus.includes(id))) id = null;
    if (!id && !heim && S.uaus.includes(p.id)) id = EZ.ersatz(U(p.id), da(), { heute: da0, ort: EZ.ortVon(S.plan, U) }).l[0]?.u.id;
    return id && id !== p.id && !da0.includes(id) ? { ...ersatzPlan(id, p), fuer: p.id } : p;
  });
}
const ortUebung = p => ({ ...neueUebung(p.id, p), ...(p.fuer ? { fuer: p.fuer } : {}) });
function ortWechsel(id) {
  const a = S.aktiv; if (!a || O.vonW(a, S.einst.orte) === id) return; a.ort = id;
  if (!a.bearb) { S.einst.orte.jetzt = id; const l = a.ueb.map(e => e.saetze.some(s => s.ok) ? null : { id: e.fuer || e.id, s: e.s, von: e.von, bis: e.bis, p: e.p, ...(e.hand && !O.gebunden(U(e.fuer || e.id)) ? { hand: e.hand } : {}), ...SS.mit(e) }), neu = ortPlan(l.filter(Boolean)); a.ueb = a.ueb.map((e, i) => l[i] ? ortUebung(neu.shift()) : e); V.satz = null; sichere('einst'); }
  sichere('aktiv'); zeichne(true); toast(`Du trainierst jetzt in ${ortHeisst(id)}`);
}
const ortKnopf = (id, x = '') => `<button class="chip ortchip" data-a="ort-auf" ${x}>${esc(ortHeisst(id))}${sym('runter', 's')}</button>`;
async function starte(tagId, datum = iso(), form, kurz) {
  if (S.aktiv && !await frage('Es läuft schon ein Training', `${S.aktiv.name} wird verworfen, wenn du ein neues startest.`, 'Neu starten')) return;
  const t = kurz || startTag(tagId, datum);
  S.aktiv = { id: neuId(), tag: t?.id || null, name: t?.name || 'Freies Training', region: t?.region || 'g', datum, start: Date.now(), nach: datum !== iso(), phase: phaseAm(datum).art, rir: phaseAm(datum).rir, ...(orteDa() ? { ort: orteAn() ? S.einst.orte.jetzt : O.stamm(S.einst.orte) } : {}), ...(form ? { form } : {}), ueb: [] };
  S.aktiv.ueb = ortPlan(t?.ueb || []).map(ortUebung);
  V.vfrei = V.voff = null; V.training = true; V.offen = 0; V.timer = V.satz = V.zu = V.gestoppt = null; V.fauf = false; V.blatt = []; blatt(); await sichere('aktiv'); weiterMachen(); wachbleiben();
}
function trainingAnsicht() {
  if (fokusAn()) return fokusAnsicht(S.aktiv, V.offen);
  const a = S.aktiv, g = a.ueb.reduce((x, e) => x + e.saetze.length, 0);
  return `<div class="kopf"><div><h1>${escN(a.name)}</h1><p class="leise" id="stand">${a.nach || a.bearb ? `<b class="wann">${L.langDatum(a.datum)}.</b> ` : ''}${aktivStand()}</p><p class="leise gzeile"><b id="gesamt" role="timer" aria-label="Gesamtzeit">${gesamtText()}</b><span id="lauf">${laufText()}</span></p></div>${a.bearb ? '' : `<button class="rund voll loeschen" data-a="verwerfen" aria-label="${a.wieder ? 'Änderungen verwerfen' : 'Training löschen'}">${sym('tonne')}</button>`}<button class="rund voll" data-a="pausieren" aria-label="Zur Übersicht">${sym('runter')}</button></div>
    <div class="fort" aria-hidden="true"><i style="width:${g ? satzZahl(a) / g * 100 : 0}%"></i></div>
    <div class="phasen">${orteAn() ? ortKnopf(ortJetzt(), 'data-w="laeuft"') : ''}${a.phase && !a.bearb ? `<button class="phasenzeile" data-a="blatt" data-w="zyklus">${S.zyk.an && S.zyk.start && a.phase !== 'pause' ? phasenMarke(a.phase) : ''}<span>${akku(a.rir)}${reserveText(a.rir)}</span>${sym('weiter', 's')}</button>` : ''}${a.form && !a.bearb ? `<button class="phasenzeile form" data-a="form-auf" aria-label="Befinden: ${esc(BF.kurz(a.form))}">${sym('figur', 's')}<span>${esc(BF.kurz(a.form).replace(', kein Muskelkater', ''))}</span>${sym('weiter', 's')}</button>` : ''}</div>
    ${jugend() === 2 && !a.nach && !a.bearb ? `<p class="leise klein jungsatz">${JU.RUHIG.zuerst} ${JU.RUHIG.dabei}</p>` : ''}<div class="uebungen">${besetztTipp(a)}${uebungsListe(a.ueb, live(a) ? '' : wischTipp(a))}</div>
    <div class="stapel" style="margin-top:16px"><button class="knopf zwei" data-a="ueb-dazu">Übung hinzufügen</button>${a.ueb.length && !a.ueb.some(AB.offen) ? '' : `<button class="knopf leer" data-a="beenden">${a.bearb ? 'Änderungen speichern' : 'Training beenden'}</button>`}</div>`; // ist alles geschafft, steht es groß unten in der Leiste
}
function uebungZu(e, i) {
  const u = U(e.id), n = e.saetze.filter(s => s.ok).length, f = n && n === e.saetze.length;
  return `<div class="uebung${V.waehl === e && live(S.aktiv) ? ' gewaehlt' : ''}"><button class="uzeile" data-a="oeffnen" data-n="${i}" aria-expanded="${V.waehl === e && live(S.aktiv)}">${fbild(e.id)}<span class="t">${esc(u.name)}<br><small class="leise">${n ? e.saetze.filter(s => s.ok).map(s => satzText(u, s)).join(', ') : `${mehrzahl(e.saetze.length, 'Satz', 'Sätze')}${e.saetze[0]?.kg == null ? '' : `, ${vorgabe(u, e.saetze)}`}${ohneRir(u) || e.rir == null || S.aktiv.bearb ? '' : ` <span class="ganz">${akku(e.rir)}${e.rir}</span>`}`}</small></span>${f ? sym('haken', 'fertig') : n ? `<span class="z leise">${n}/${e.saetze.length}</span>` : ''}${sym('runter', 's')}</button>${V.waehl === e && live(S.aktiv) ? `<div class="ulos"><button class="knopf" data-a="ueb-los" data-n="${i}">${f ? 'Ansehen' : n ? 'Hier weitermachen' : 'Jetzt starten'}</button><button class="rund voll" data-a="ueb-raus" data-n="${i}" aria-label="${esc(u.name)} löschen">${sym('tonne')}</button></div>` : ''}</div>`;
}
const RATSYM = { mehr: 'auf', variante: 'auf', leichter: 'ab', stufe: 'auf', limit: 'stapel', wdh: 'auf', weniger: 'ab', deload: 'ab', einstieg: 'ab', halten: 'gleich', neu: 'ziel' };
function uebungOffen(e, i) {
  const u = U(e.id), A = ARTEN[u.art], l = T.bezug(ortW(e.id), e.id, S.aktiv.tag, S.aktiv.datum, S.aktiv.id, staerke(u)), zuletzt = l && !l.start && L.letztes(ortW(e.id), e.id, S.aktiv.id)?.datum === l.datum, s = e.saetze[AB.satzDran(e)] || e.saetze.at(-1);
  return `<div class="uebung auf"><div class="zeile"><div><button data-a="oeffnen" data-n="${i}" aria-expanded="true"><h2>${esc(u.name)}</h2><p class="leise klein">${GRUPPEN[u.gruppe]}${u.art === 'cardio' ? '' : `, Ziel ${e.von} bis ${e.bis} ${A.wdh || 'Wdh.'}`}</p></button><p class="leise klein">${l ? `${l.start ? 'Startwert' : `${zuletzt ? 'Letztes Mal' : 'Zum Vergleich'} ${L.relativ(l.datum)}`}: <b class="wann">${l.saetze.map(x => `<span class="ganz">${satzText(u, x)}</span>`).join(', ')}</b>` : esc(u.hinweis)}</p></div><button class="filmknopf" data-a="geraet" data-id="${e.id}" aria-label="Ausführung von ${esc(u.name)} ansehen">${fbild(e.id)}<i>${sym('spielen')}</i></button><button class="rund" data-a="ueb-menue" data-n="${i}" aria-label="Mehr zu ${esc(u.name)}">${sym('punkte')}</button>${wechselKnopf(i)}</div>
    ${S.unotiz[e.id] ? `<p class="klein" style="margin-top:6px"><span class="marke">Einstellung</span> ${esc(S.unotiz[e.id])}</p>` : ''}
    ${ktKarte(e, i)}${e.text ? `<div class="rat ${e.art === 'limit' ? 'voll' : ''}">${sym(RATSYM[e.art] || 'ziel', 's')}<span>${esc(e.text)}</span></div>` : ''}${stufenKnopf(e, i)}
    ${aufwaermZeile(e, i, u, s)}
    <div class="saetze">${e.saetze.map((x, j) => satzTeil(u, e, x, i, j) + uhrZeile(u, e, i, j)).join('')}</div>
    <div class="sfuss"><button data-a="satz-dazu" data-n="${i}">${sym('plus', 's')}Satz hinzufügen</button>${mitKgKnopf(u, e, i)}</div></div>`;
}
// Vor der ersten Übung für einen Muskel zwei leichte Sätze. Nur ein Hinweis, gespeichert und gezählt wird nichts. Er bleibt bis zum letzten Satz stehen, sonst rutschen beim Abhaken alle Zeilen hoch.
function aufwaermZeile(e, i, u, s) {
  const a = S.aktiv; if (a.nach || a.bearb || a.phase === 'deload' || !AB.offen(e) || u.prim[0] === 'ba' || D.warm(u, a.ueb.slice(0, i).map(y => U(y.id)))) return '';
  const l = T.aufwaermen(u, s?.kg, S.gew[e.id]); return l.length ? `<p class="leise klein" style="margin-top:6px">Zum Aufwärmen: ${l.map(([kg, w]) => satzText(u, { kg, w })).join(', dann ')}. Nicht eintragen.</p>` : '';
}
// Neues Gewicht für Satz j: Die offenen Sätze danach gehen mit, die Wiederholungen werden passend umgerechnet. Zurück beim ersten Gewicht steht wieder der erste Vorschlag (v0).
function kgSetzen(e, j, kg) {
  const x = e.saetze[j], alt = x.kg ?? x.kv, u = U(e.id); delete x.kv;
  e.saetze.forEach((y, i) => {
    if (i < j || i > j && y.ok) return; const war = i > j ? y.kg : alt; if (i === j || war === alt || war == null) { y.kg = kg; if (!x.ok) y.kgh = 1 + e.saetze.findLastIndex(s => s.ok); } if (y.ok || y.kg !== kg || y.hand || y.folgt && x.hand || !e.basis) return; delete y.folgt;
    y.v0 ??= { kg: y.kg0 ?? war, w: y.plan ?? y.w }; delete y.kg0; const r = y.rir ?? zielRir(e); y.w = kg === y.v0.kg ? y.v0.w : T.wdhBei(u, e.basis, kg, i, r, kgJetzt(), e); y.w = y.plan = T.hoechstens(u, e.saetze.findLast((s, h) => h < i && s.ok && s.w > 0 && s.kg != null), kg, y.w, r, kgJetzt());
    const vor = e.saetze[i - 1]; if (vor?.kg === kg && vor.w > 0 && y.w > vor.w && (y.rir ?? 0) === (vor.rir ?? 0)) y.w = y.plan = vor.w; // Mit neuem Gewicht nie von Satz zu Satz mehr
  });
}

// Selbst eingetragene Wiederholungen gelten auch für alle offenen Sätze danach mit demselben Gewicht, solange dazwischen kein geschaffter liegt. Sätze davor und geschaffte bleiben. Das gilt auch, wenn man weniger schafft als geplant (folgt). Erst ein anderes Gewicht in einem noch nicht selbst eingetragenen Satz rechnet sie neu.
function wdhWeiter(e, j) { const w = e.saetze[j].w; e.saetze.forEach((y, i) => { if (i === j) y.hand = true; else if (i > j && !y.ok && (y.kg ?? null) === (e.saetze[j].kg ?? null) && !e.saetze.slice(j + 1, i).some(s => s.ok)) { y.w = y.plan = w; y.folgt = 1; delete y.hand; delete y.wb; delete y.v0; } }); }

// Genauso die Reserve. Wer mit Abstand zum Limit trainieren soll (unter 18, schwanger, Stillzeit), bekommt nie weniger als das Ziel vorgegeben.
function rirWeiter(e, j) { const r = Math.max(e.saetze[j].rir, jugend() || baby() ? zielRir(e) : 0); e.saetze.forEach((y, i) => { if (i > j && !y.ok) y.rir = Math.min(4, r); }); }

/* Pausenuhr: rechnet mit der Uhrzeit, läuft also auch nach dem Sperren richtig weiter */
let uhrTakt, ton, tonUhr;
// Ein offener Ton-Kontext weckt das Gerät ständig, auch wenn nichts zu hören ist. Darum läuft er nur kurz beim Antippen (Freigabe auf dem iPhone) und beim Piepen.
const tonAn = (ms, f) => { clearTimeout(tonUhr); ton.resume().then(() => { f?.(); clearTimeout(tonUhr); tonUhr = setTimeout(() => ton?.suspend().catch(() => {}), ms); }).catch(() => {}); };
const pauseStart = s => { if (s && !S.aktiv.nach && !S.aktiv.bearb) pauseAb(Date.now() + s * 1000); };
// Lädt das iPhone die App in der Pause neu, läuft sie danach richtig weiter. Darum steht ihr Ende beim laufenden Training (pe).
const pauseMerken = () => { const a = S.aktiv, z = V.timer; if (!a) return; if (z && !z.um) a.pe = z.ende; else delete a.pe; };
function pauseAb(ende) {
  V.timer = { ende }; if (S.einst.ton) { try { ton ||= new (window.AudioContext || window.webkitAudioContext)(); tonAn(300); } catch { ton = null; } }
  pauseZeigen();
}
function pauseZeigen() {
  const el = $('#pause'); clearTimeout(uhrTakt); if (!V.training || !S.aktiv) { el.hidden = true; return; } if (!S.aktiv.ueb.some(AB.offen)) V.timer = null; const z = V.timer;
  const rest = z ? z.ende - Date.now() : 0, r = Math.ceil(rest / 1000);
  if (z && r <= 0 && !z.um) { z.um = true; z.weg = Date.now() + 15000; z.spaet = r > -3 ? 0 : -r; if (r > -3) { piep(); sag(`Pause vorbei. ${dranText()}`); } }
  if (z?.um && (Date.now() >= z.weg || r < -900)) V.timer = null;
  leisteZeigen(el, V.timer ? z.um ? 'um' : 'laeuft' : '', r);
  // Nur aufwachen, wenn sich die Anzeige ändert: zur nächsten Sekunde, am Ende einmal zum Ausblenden. Ohne Pause läuft hier nichts.
  if (V.timer && !document.hidden) uhrTakt = setTimeout(pauseZeigen, z.um ? z.weg - Date.now() : rest - (r - 1) * 1000);
}
function piep(l) { // Ohne Angabe ist es das Ende der Pause: Dann vibriert das Handy auch, wenn es das kann
  if (!S.einst.ton) return; if (!l) G.vibriere(); if (!ton) return;
  tonAn(1200, () => (l || [0, 0.22, 0.44]).forEach(t => { const o = ton.createOscillator(), g = ton.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.35, ton.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ton.currentTime + t + 0.18); o.connect(g).connect(ton.destination); o.start(ton.currentTime + t); o.stop(ton.currentTime + t + 0.2); }));
}
let sperre = null;
async function wachbleiben() { if (sperre?.released) sperre = null; try { if (S.einst.wach && V.training && S.aktiv && !document.hidden) sperre ||= await navigator.wakeLock?.request('screen'); else { await sperre?.release(); sperre = null; } } catch { sperre = null; } }

/* Uhr für Übungen in Sekunden (Plank, Seitstütz). Sie lebt nur im Speicher: Nach dem Neuladen ist sie weg und der Satz noch offen. */
const uhrEl = $('#uhr'); let uhrSek, uhrLicht = null, uhrStumm = 0;
// Der Satz, zu dem die Uhr gehört. Gibt es ihn nicht mehr oder ist er schon abgehakt, endet die Uhr, ohne etwas einzutragen.
const uhrSatz = u => { const a = V.training && S.aktiv, e = a && a.id === u.aid && a.ueb[u.n], x = e && e.id === u.id && e.saetze[u.j]; return x && !x.ok ? x : null; };
// Was die Uhr für diesen Satz gemessen hat, solange niemand die Zahl von Hand geändert hat
const uhrWert = x => { const g = V.gestoppt; return g?.x === x && SZ.ABZUG.some(k => x.w === SZ.abgezogen(g.w, k)) ? g : null; };
// Unter dem gerade gestoppten Satz steht die Frage, ob der Tipp zu spät kam. Gestartet wird die Uhr unten in der Leiste.
function uhrZeile(u, e, i, j) {
  if (u.art !== 'zeit' || S.aktiv.nach || S.aktiv.bearb) return ''; const x = e.saetze[j], g = x.ok && uhrWert(x); if (!g) return '';
  return `<div class="reserve uhrhilfe"><p>${g.s.length > 1 ? `Seite 1: ${g.s[0]} s, Seite 2: ${g.s[1]} s. ${g.s[0] === g.s[1] ? '' : 'Die kürzere zählt.'}<br>` : ''}Zu spät gestoppt? Dann zieh etwas ab.</p><div>${SZ.ABZUG.map(k => `<button data-a="uhr-abzug" data-n="${i}" data-j="${j}" data-w="${k}" aria-pressed="${x.w === SZ.abgezogen(g.w, k)}" aria-label="${k ? `${k} Sekunden abziehen` : `Passt, ${g.w} Sekunden`}">${k ? `−${k} s` : 'Passt'}</button>`).join('')}</div></div>`;
}
// Eigene Sperre für den Bildschirm, auch wenn „Bildschirm anlassen“ aus ist: Beim Halten kann man nicht tippen. Sie endet mit der Uhr.
const uhrHell = an => { uhrLicht?.then(l => l?.release()).catch(() => {}); uhrLicht = an ? Promise.resolve(navigator.wakeLock?.request('screen')).catch(() => null) : null; };
// Der Tipp, der stoppt, und ein zittriger zweiter danach sollen auf der Seite darunter nichts auslösen, auch keine Tastatur. Beim ersten Tipp nach 0,6 Sekunden hängt sich das selbst wieder ab.
const uhrStill = e => { uhrStumm = e.timeStamp + 600; ['touchend', 'click'].forEach(k => document.addEventListener(k, uhrSchluckt, { capture: true, passive: false })); };
function uhrSchluckt(e) { if (e.timeStamp >= uhrStumm) return ['touchend', 'click'].forEach(k => document.removeEventListener(k, uhrSchluckt, true)); if (e.cancelable) e.preventDefault(); if (e.type === 'click') e.stopPropagation(); }
function uhrAn(u) { V.timer = null; pauseMerken(); pauseZeigen(); V.uhr = u; uhrHell(true); uhrZeigen(); }
function uhrAus() { clearTimeout(uhrSek); V.uhr = null; uhrHell(false); if (uhrEl.open) uhrEl.close(); }
function uhrStart({ n, j }) {
  const a = S.aktiv, e = a?.ueb[n], x = e?.saetze[j]; if (!x || x.ok || V.uhr) return;
  if (S.einst.ton) { try { ton ||= new (window.AudioContext || window.webkitAudioContext)(); tonAn(300); } catch { ton = null; } }
  const u = SZ.neu(uhrWert(x)?.ziel || x.w || e.von, SZ.seiten(U(e.id)), Date.now()); V.gestoppt = null; // noch einmal gemessen: Das Ziel bleibt das alte
  uhrAn({ ...u, soll: u.ziel, aid: a.id, n: Number(n), j: Number(j), id: e.id });
}
function uhrZeigen() {
  clearTimeout(uhrSek); const u = V.uhr; if (!u) return;
  const z = SZ.stand(u, Date.now()), x = uhrSatz(u), lauf = z.art === 'lauf', art = z.da ? 'da' : z.art, zwei = u.seiten > 1;
  if (!x || z.art === 'aus') { uhrAus(); if (x) toast('Die Uhr lief zu lange und ist jetzt aus. Trag die Sekunden selbst ein.'); return; }
  if (V.timer) { V.timer = null; pauseMerken(); pauseZeigen(); }
  if (!uhrEl.open) {
    uhrEl.innerHTML = `<button class="uflaeche" data-a="uhr-tipp"></button><header><h2 id="uhr-titel" tabindex="-1"><span>${esc(U(u.id).name)}</span><small>Satz ${u.j + 1} von ${S.aktiv.ueb[u.n].saetze.length}${zwei ? ', beide Seiten' : ''}</small></h2><button class="knopf leer kl" data-a="uhr-weg">Abbrechen</button></header>
      <div class="uring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="46" pathLength="100" transform="rotate(-90 50 50)"/></svg><div><span class="uzahl" role="timer"></span><span class="uziel"></span></div></div><p class="uruf" role="status"></p><p class="ustopp" aria-hidden="true"><b></b>Tippe irgendwo</p>`;
    u.bild = ''; uhrEl.showModal(); $('#uhr-titel').focus({ preventScroll: true });
  }
  // Nur beim Wechsel der Phase ändern sich Farbe, Text und Ton. Vorgelesen wird auch nur dann, nicht jede Sekunde.
  if (u.bild !== art + z.seite) {
    const f = $('.uflaeche', uhrEl), was = zwei && z.seite < 2 ? 'Seite wechseln' : 'Stopp', gerade = art === 'da' ? z.zahl - u.ziel < 3 : z.zahl < 3; u.bild = art + z.seite; uhrEl.dataset.art = art;
    $('.uruf', uhrEl).textContent = { vor: 'Geh in Position', wechsel: 'Seite wechseln', da: 'Ziel geschafft', lauf: zwei ? `Seite ${z.seite} halten` : 'Durchhalten' }[art];
    $('.uziel', uhrEl).textContent = lauf ? u.ziel ? `Ziel ${u.ziel} s` : '' : z.seite > 1 ? 'bis Seite 2' : 'bis zum Start'; $('.ustopp b', uhrEl).textContent = was; f.setAttribute('aria-label', was);
    f.disabled = !lauf; if (lauf) f.focus({ preventScroll: true });
    if (lauf && gerade) piep(art === 'da' ? [0, 0.25] : [0]);
  }
  $('.uzahl', uhrEl).textContent = z.zahl; $$('circle', uhrEl)[1].setAttribute('stroke-dasharray', z.teil < 1 ? `${z.teil * 100} 100` : 'none');
  if (!document.hidden) uhrSek = setTimeout(uhrZeigen, z.in + 15);
}
function uhrTipp(wann, e) {
  const u = V.uhr; if (!u) return; const x = uhrSatz(u), t = x && SZ.tipp(u, wann); if (x && !t) return;
  if (t && t.fertig == null) { V.uhr = t; return uhrZeigen(); }
  uhrStill(e); uhrAus(); if (!x) return; x.w = t.fertig; x.hand = true; x.kg ??= 0; V.gestoppt = { x, w: t.fertig, s: t.s, ziel: u.soll }; A['satz-ok']({ n: u.n, j: u.j });
  ($(`[data-a=satz-ok][data-n="${u.n}"][data-j="${u.j}"]`) || $('#pause .vor'))?.focus({ preventScroll: true });
}
// Aus Versehen abgebrochen: Sie rechnet mit der Uhrzeit und läuft nach „Rückgängig“ weiter, als wäre nichts gewesen
function uhrWeg(e) { const u = V.uhr; if (!u) return; uhrStill(e); uhrAus(); toast('Uhr aus, nichts eingetragen', () => { if (!V.uhr && uhrSatz(u)) uhrAn(u); }); }
function uhrAbzug({ n, j, w }) { const g = V.gestoppt, x = S.aktiv.ueb[n]?.saetze[j]; if (!x || g?.x !== x) return; x.w = SZ.abgezogen(g.w, Number(w)); sichere('aktiv'); zeichne(); $(`[data-a=uhr-abzug][data-w="${w}"]`)?.focus({ preventScroll: true }); }
// Die ganze Fläche stoppt, auch wenn der Finger beim Tippen verrutscht. Es zählt der Moment, in dem er aufkommt.
uhrEl.addEventListener('pointerdown', e => { if (V.uhr) V.uhr.druck = e.target.closest('.uflaeche') ? Date.now() : 0; });
uhrEl.addEventListener('pointerup', e => { if (V.uhr?.druck) uhrTipp(V.uhr.druck, e); });
uhrEl.addEventListener('cancel', e => { e.preventDefault(); uhrWeg(e); });
document.addEventListener('visibilitychange', () => { if (!V.uhr) return; if (document.hidden) clearTimeout(uhrSek); else { uhrHell(true); uhrZeigen(); } });

function rekorde(w) {
  const l = [];
  for (const id of new Set(w.ueb.map(e => e.id))) {
    const u = U(id); if (['cardio'].includes(u.art)) continue;
    if (['deload', 'einstieg'].includes(w.phase)) continue;
    const alle = L.verlauf(ortW(id, orteDa() ? O.vonW(w, S.einst.orte) : null).filter(x => x.id !== w.id && (x.datum < w.datum || x.datum === w.datum && (x.start || 0) < (w.start || 0))), u, S.kg), vor = alle.filter(x => !x.leicht), jetzt = L.verlauf([{ ...w, ende: w.ende || 1 }], u, S.kg)[0];
    if (vor.length && jetzt && jetzt.e === vor[0].e && !alle.some(x => x.saetze.some(s => L.stark(u, s, jetzt.satz))) && (u.ohne && jetzt.e === 'Wdh.' ? mehrWdh(vor, jetzt) : jetzt.v > Math.max(...vor.map(x => x.v)) + 0.01)) l.push(`${u.name}: ${satzText(u, jetzt.satz)}`);
  }
  return l;
}

/* ==================== Essen ==================== */
function essen() {
  return `<div class="kopf"><h1>Essen</h1>${einstKnopf()}</div>${ohneKcal() ? tagebuch() : `${segment('essenteil', V.essen, [['tagebuch', 'Tagebuch'], ['plan', 'Essensplan']])}${V.essen === 'plan' ? essensplanAnsicht() : tagebuch()}`}`;
}
// Wann ist der nächste Check-in? Ohne Automatik gibt es keinen festen Termin.
const checkTermin = h => { const am = L.plus([S.check?.letzter, checkErster()].filter(Boolean).sort().at(-1) || h, 7), ab = PS.checkAb(S.pausen, h) || h; return am < ab ? ab : am; };
function checkinTafel(h) {
  if (!S.einst.ziel || S.einst.auto === false) return '';
  if (baby() || PS.checkAb(S.pausen, h) === '' || PS.krank(S.pausen, h)) return `<section class="tafel mitring">${B.ring(0, { g: 58, s: 6, mitte: sym('pause', 's') })}<div class="t"><b>Der Check-in macht Pause</b><p class="leise klein">${baby() ? BABYPAUSE : 'Solange du krank bist, ändert die App dein Ziel nicht.'}</p></div></section>`;
  const am = checkTermin(h), n = L.abstand(h, am), da = checkFaellig(h), t = [...S.f.keys()].filter(d => d < h).length;
  return `<button class="tafel mitring" data-a="blatt" data-w="checkin">${B.ring(da ? 100 : n ? (7 - n) / 7 * 100 : t * 20, { g: 58, s: 6, f: 'var(--gruen2)', mitte: da || !n ? sym('ziel', 's') : `${n}<small>${n === 1 ? 'Tag' : 'Tage'}</small>` })}<span class="t"><b>${da ? 'Check-in ist fällig' : 'Nächster Check-in'}</b><br><span class="leise klein">${da ? 'Tippe hier, dann passt die App dein Ziel an.' : n > 0 ? `<b class="wann">${L.langDatum(am)}.</b> ${K.MODI[S.einst.modus].name}, ${fmt(S.einst.ziel.kcal)} kcal` : `Dafür braucht die App fünf Tage mit Essen, ${t} ${t === 1 ? 'ist' : 'sind'} schon da.`}</span></span>${sym('weiter', 's')}</button>`;
}
// Stufen zum Auswählen, mit einem Vorschlag aus den letzten Werten oder aus Größe, Gewicht und Alter
const kfasDa = k => k.alter > 0 && k.cm > 120 && k.kg > 25;
function kfaListe() {
  const k = V.kfas; if (!kfasDa(k)) return '<p class="leise">Trag zuerst Alter, Größe und Gewicht ein. Daraus macht die App dir einen Vorschlag.</p>';
  if (k.alter < 18) return '<p>Unter 18 sagt der Körperfettanteil wenig aus, weil sich dein Körper noch verändert. Die App plant darum ohne diesen Wert.</p>';
  const alt = kfaJetzt(), frisch = alt && alt.tage <= 365, vor = frisch ? alt.v : K.kfaFormel(k), l = K.KFASTUFEN[k.g === 'w' ? 'w' : 'm'], von = l[0][0], bis = l.at(-1)[1], rein = x => Math.min(bis, Math.max(von, Math.round(x))), n = K.kfaNormal(k.g, k.alter), ort = x => (x - von) / (bis - von) * 100, i0 = K.kfaStufe(k.g, vor);
  k.vor = rein(vor); k.wert = rein(k.wert ?? vor);
  return `<div class="menschplatz"><p class="leise">Figur wird geladen …</p></div>${segment('mensch-seite', k.seite || 0, [[0, 'Vorn'], [1, 'Seite'], [2, 'Rücken']])}
    <div class="kfawert"><output class="gross"></output><span class="leise"></span><button class="knopf zwei kl" data-a="kfas-vor">Vorschlag ${k.vor} %</button></div><p class="kfatext"></p>
    <input class="kfaregler" type="range" min="${von}" max="${bis}" step="1" value="${k.wert}" data-i="kfaregler" aria-label="Körperfett in Prozent"><div class="kfaskala" aria-hidden="true"><b style="left:${ort(n[0])}%;width:${ort(n[1]) - ort(n[0])}%"></b>${[...new Set([von, ...[10, 15, 20, 25, 30, 35, 40, 45].filter(x => x > von + 2 && x < bis - 2), bis])].map(x => `<i style="left:${ort(x)}%">${x}</i>`).join('')}</div>
    <p class="leise klein"><i class="strich"></i>Normaler Bereich in deinem Alter: ${n[0]} bis ${n[1]} %</p>
    <p style="margin-top:16px">Nach ${frisch ? 'deinen letzten Werten und deinem Gewicht' : 'Größe, Gewicht und Alter'} liegst du etwa bei <b>${Math.round(vor)} %</b>.${frisch ? '' : ' Mit viel Muskeln ist es eher weniger.'}</p><p class="leise" style="margin-top:6px">Schau morgens in den Spiegel, ohne anzuspannen, und schieb den Regler, bis es am besten passt.</p>
    <details class="kfabereiche"><summary>Alle Bereiche als Liste</summary>${l.map(([a, b, t], i) => `<button class="wahl" data-a="kfas-wahl" data-w="${i}" aria-pressed="false"><span><b>${a} bis ${b} %</b><small>${t}</small></span>${i === i0 ? '<i class="marke fok">Vorschlag</i>' : ''}</button>`).join('')}</details>
    <p class="leise klein" style="margin-top:14px">Das ist grob geschätzt, vier Punkte daneben sind normal. Schätz immer gleich, dann stimmt die Richtung.</p>`;
}
// Regler, Text, Liste und Figur auf den gewählten Wert bringen, ohne das Blatt neu zu bauen
function kfaZeigen() {
  const o = $('#kfaliste'), r = $('.kfaregler', o), k = V.kfas; if (!r) return; const i = K.kfaStufe(k.g, k.wert), [a, b, t] = K.KFASTUFEN[k.g === 'w' ? 'w' : 'm'][i];
  $('.kfawert output', o).textContent = `${k.wert} %`; $('.kfawert .leise', o).textContent = `${a} bis ${b} %`; $('.kfatext', o).textContent = t + (t.endsWith('.') ? '' : '.'); r.value = k.wert; r.style.setProperty('--w', `${(k.wert - r.min) / (r.max - r.min) * 100}%`); r.setAttribute('aria-valuetext', `${k.wert} Prozent, ${t}`);
  $$('[data-a=kfas-wahl]').forEach((x, j) => x.setAttribute('aria-pressed', j === i)); $('[data-a=kfas-vor]', o).hidden = k.wert === k.vor; if (mensch) { mensch.el.setAttribute('aria-label', `Figur: ${k.g === 'w' ? 'Frau' : 'Mann'} mit ${k.wert} Prozent Körperfett`); mensch.f?.wert(k.wert); }
}
let menschModul, mensch = null; const menschen = () => menschModul ||= import('./mensch.js').catch(e => { menschModul = null; throw e; }), menschWeg = () => { mensch?.f?.ende(); mensch = null; }, SEITEN = [0, 1.2, Math.PI];
// Die Figur bleibt beim Neuzeichnen des Blatts bestehen, nur ein anderes Geschlecht lädt neu. Beim Schließen gibt sie den Speicher frei.
async function menschZeigen() {
  const o = $('#blatt .menschplatz'), k = V.kfas; if (!o) return; const g = k.g === 'w' ? 'w' : 'm';
  if (mensch?.g === g) { if (mensch.da) o.replaceChildren(mensch.el); else o.append(mensch.el); return; }
  menschWeg(); const x = mensch = { g, el: document.createElement('canvas') }; x.el.setAttribute('role', 'img'); o.append(x.el);
  x.el.addEventListener('gedreht', () => { const w = x.f.winkel(), i = SEITEN.findIndex(y => Math.abs(Math.atan2(Math.sin(w - y), Math.cos(w - y))) < 0.25); $$('[data-a=mensch-seite]').forEach((b, j) => b.setAttribute('aria-pressed', i === j)); });
  try {
    const M = await menschen(); if (mensch !== x) return; if (!M.geht() || !(x.f = M.figur(x.el))) throw new Error('kein WebGL 2');
    await x.f.person(g, k.wert); if (mensch !== x) return; x.da = true; x.f.seite(SEITEN[k.seite || 0]); $('#blatt .menschplatz')?.replaceChildren(x.el); kfaZeigen();
  } catch (e) { console.warn(e); if (mensch !== x) return; const p = $('#blatt .menschplatz'); if (p) { p.classList.add('ohne'); p.innerHTML = '<p class="leise">Die Figur lässt sich hier nicht zeigen. Wähl nach der Beschreibung.</p>'; $('.kfabereiche').open = true; } }
}
const kfaKnopf = (w, x = '') => S.einst.person?.alter < 18 || baby() ? '' : `<button class="knopf zwei kl auto" ${x} data-a="kfas-auf" data-w="${w}">Körperfett schätzen</button>`, kfaFehlt = () => S.einst.person?.alter >= 18 && !baby() && (!S.kfa.length || L.abstand(S.kfa.at(-1).d, iso()) > 60);
// Was die Angaben für die Übungen heute bedeuten
function formWirkung(ueb) {
  const ph = phaseAm(iso()), f = V.form, l = ueb.map(e => { const u = U(e.id), p = phaseFuer(iso(), u); return { n: u.name, r: BF.anpassen(p, u, f), s: e.s, rir: p.rir }; }).filter(x => x.r.rir !== x.rir || x.r.weg && x.s > 2), stark = Object.values(f.k).some(x => x >= 9);
  const g = new Map(); for (const x of l) { const t = `${x.r.rir === x.rir ? '' : `${x.r.rir} statt ${x.rir} in Reserve`}${x.r.weg && x.s > 2 ? `${x.r.rir === x.rir ? 'Ein' : ', ein'} Satz weniger` : ''}`; g.set(t, [...(g.get(t) || []), x.n]); }
  return `<section class="tafel">${ph.art === 'deload' ? '<p>Diese Woche ist Deload, das Training ist schon leicht.</p>' : ph.art === 'einstieg' && !l.length ? '<p>Du steigst gerade sanft wieder ein, das Training ist schon angepasst.</p>' : l.length ? [...g].map(([t, n]) => `<p><b>${t}</b><br><span class="leise">${esc(n.length === ueb.length && n.length > 2 ? 'Bei allen Übungen' : n.join(', '))}</span></p>`).join('') : `<p>Training wie geplant, ${reserveText(ph.rir).replace(' lassen', '').replace('Keine', 'keine')}.</p>`}${stark ? '<p class="leise klein">Bei so starkem Muskelkater ist ein Tag Pause oft besser. Sticht es in Gelenk oder Sehne, lass die Übung weg.</p>' : ''}</section>`;
}
const aktRechnen = a => { if (ohneKcal()) return ''; const kg = kgJetzt() || 70, k = a.hand > 0 ? a.hand : a.min > 0 ? AK.verbrannt({ ...a, kg }) : 0, q = AK.quote(modusAm(a.d), S.einst.person?.alter), l = aktAm(a.d), b = gut([...l, { kcal: k, q }], a.d) - gut(l, a.d), mehr = b > k * q + 10; return k ? `<section class="tafel"><p><span class="gross">${fmt(k)}</span> <span class="leise">kcal zusätzlich verbrannt</span></p>${S.einst.ziel ? `<p style="margin-top:6px"><b>${fmt(b)} kcal</b> davon kannst du an dem Tag mehr essen, das sind ${mehr ? Math.round(b / k * 100) : q * 100} %.${mehr ? ' Das ist mehr als sonst, damit nach so viel Sport genug Energie für deinen Körper übrig bleibt.' : ''}</p>` : ''}<p class="leise klein" style="margin-top:8px">${jugend() ? 'Unter 18 zählt alles, denn dein Körper wächst noch.' : 'Nicht alles, weil Uhren und Formeln oft danebenliegen und der Körper einen Teil an anderer Stelle wieder spart.'}${kgJetzt() ? '' : ' Dein Gewicht fehlt noch, darum rechnet die App mit 70 kg.'}</p></section>` : ''; };
/* ---------- Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren ---------- */
const richtAm = d => NW.richtwerte({ kcal: ohneKcal() ? K.formel(persVoll({ ...S.einst.person, kg: kgJetzt() })) : d ? zielAm(d)?.kcal : (l => S.einst.ziel && l.length ? l.reduce((a, t) => a + zielAm(t).kcal, 0) / l.length : S.einst.ziel?.kcal)(essenTage()), alter: S.einst.person?.alter, g: S.einst.person?.g });
// Die Lebensmittelliste lädt beim Start von selbst. Ist sie noch unterwegs, kommen fehlende Werte nach.
const mitListe = (id, f) => { if (!BLS.size) laden?.then(() => { const o = $(`#${id}`); if (o && BLS.size) o.innerHTML = f(); }); return `<div id="${id}">${f()}</div>`; };
function naehrFelder(d) {
  if (!S.f.get(d)?.length) return ''; const s = tagesSumme(d);
  return L.MEHR.every(k => NW.luecke(s, k) > 0.999) ? '<p class="leise klein nwleer">Zu Zucker, Ballaststoffen, Salz und gesättigten Fettsäuren gibt es an diesem Tag keine Angaben.</p>' : klappe('nw', `<b>Zucker, Salz und mehr</b><small>${NW.kurz(s, richtAm(d))}</small>`, NW.felder(s, richtAm(d), d));
}
// Die letzten 14 Tage mit Essen. Heute zählt erst mit, wenn es sonst nichts gibt.
const essenTage = () => { const h = iso(), da = Array.from({ length: 14 }, (_, i) => L.plus(h, i - 13)).filter(d => tagesSumme(d).kcal > 0), voll = da.filter(d => d !== h); return voll.length ? voll : da; };
function naehrSchnitt() {
  const s = NW.schnitt(essenTage().map(tagesSumme));
  return `<h3 style="margin-top:24px">Weitere Nährwerte im Schnitt</h3>${L.MEHR.some(k => !s.ohne[k]) ? `${NW.felder(s, richtAm(''))}<p class="leise klein" style="margin-top:14px">Es zählen nur Tage, an denen fast alle Angaben da sind.</p>` : '<p class="leise" style="margin-top:8px">Für Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren braucht die App drei Tage, an denen fast alle Angaben da sind.</p>'}`;
}
const essW = (d, h) => { const o = ohneKcal(); return L.essWoche(d, h, t => S.f.get(t)?.length ? o ? 1 : tagesSumme(t).kcal : null, t => o ? 0 : zielAm(t)?.kcal); };
const essHilfe = '<p class="leise klein">Kräftig: höchstens 10&nbsp;% vom Ziel entfernt. Blass: weiter&nbsp;weg.</p>', ESTUFEN = [['w', 'Woche'], ['m', 'Monat'], ['j', 'Jahr']];
const essMitte = l => { const v = l.filter(x => x.kcal > 0), m = k => v.reduce((a, x) => a + x[k], 0) / v.length; return v.length ? { n: v.length, kcal: m('kcal'), ziel: v.every(x => x.ziel) ? m('ziel') : 0, gut: v.filter(x => x.art === 'gut').length } : null; };
function essMonatTage(m, h) { const l = []; let d = L.montag(`${m}-01`); while (d.slice(0, 7) <= m) { l.push(essW(d, h)); d = L.plus(d, 7); } return l; }
function essKopf(t, k, wort, vor) { return `<div class="wkopf"><p><b>${t}</b>${k ? `<small>${k}</small>` : ''}</p><button class="rund" data-a="emonat" data-w="-1" aria-label="${wort} zurück">${sym('zurueck')}</button><button class="rund" data-a="emonat" data-w="1" aria-label="${wort} vor" ${vor ? '' : 'disabled'}>${sym('weiter')}</button></div>`; }
function essMonat(d, h) {
  const m = V.em || d.slice(0, 7), [j, k] = m.split('-').map(Number), o = ohneKcal(), w = essMonatTage(m, h), s = essMitte(w.flatMap(x => x.tage).filter(x => x.d.slice(0, 7) === m && (x.d < h || o && x.d === h)));
  return `${essKopf(`${L.MONATE[k - 1]} ${j}`, !s ? '' : o ? `${mehrzahl(s.n, 'Tag', 'Tage')} eingetragen` : `Schnitt ${fmt(s.kcal)}${s.ziel ? `, ${s.gut} von ${mehrzahl(s.n, 'Tag', 'Tagen')} im Ziel` : ' kcal'}`, 'Monat', m < h.slice(0, 7))}<div class="emonat">${w.map(x => B.wochenleiste(x, d, h, o, m)).join('')}</div>${s && !o ? essHilfe : ''}`;
}
function essJahr(d, h) {
  const j = (V.em || d).slice(0, 4), o = ohneKcal(), l = L.MONATE.map((t, i) => { const m = `${j}-${String(i + 1).padStart(2, '0')}`; return { t, m, s: m > h.slice(0, 7) ? null : (t => !o && essMitte(t.filter(x => x.d < h)) || essMitte(t))(essMonatTage(m, h).flatMap(x => x.tage).filter(x => x.d.slice(0, 7) === m && x.d <= h)) }; }), max = Math.max(1, ...l.map(x => x.s?.kcal || 0));
  return `${essKopf(j, o ? 'Tage mit Einträgen' : 'Schnitt pro Tag in kcal', 'Jahr', j < h.slice(0, 4))}<div class="ejahr">${l.map(({ t, m, s }) => { const v = !s ? 0 : o ? s.n / 31 : s.ziel ? Math.min(1, s.kcal / s.ziel / L.SAEULE_BIS) : s.kcal / max, art = !s ? '' : s.ziel ? Math.abs(s.kcal - s.ziel) <= s.ziel * 0.1 ? 'gut' : 'daneben' : 'ohne'; return `<button class="${art}${m === h.slice(0, 7) ? ' heute' : ''}" data-a="ejmonat" data-w="${m}" ${m > h.slice(0, 7) ? 'disabled' : ''} aria-label="${t}, ${!s ? 'nichts eingetragen' : o ? mehrzahl(s.n, 'Tag', 'Tage') : `im Schnitt ${fmt(s.kcal)} kcal`}"><i>${s ? `<b style="height:${Math.max(6, v * 100).toFixed(1)}%"></b>` : ''}</i><span>${t.slice(0, 3)}</span><small>${!s ? '–' : fmt(o ? s.n : s.kcal)}</small></button>`; }).join('')}</div>`;
}
// Oben im Tagebuch: Woche, Monat oder Jahr. Runterziehen zeigt mehr, hochziehen wieder weniger.
function essLeiste(d, h) {
  const o = ohneKcal(), n = L.abstand(L.montag(h), L.montag(d)) / 7, stufe = V.estufe || 'w'; let kern;
  if (stufe === 'w') {
    const w = essW(d, h), s = o ? null : w.schnitt, pfeil = (r, t, i) => `<button class="rund" data-a="ewoche" data-w="${r}" aria-label="${t}" ${L.wocheWeiter(d, r, h) ? '' : 'disabled'}>${sym(i)}</button>`;
    kern = `<div class="wkopf"><p><b>${{ 0: 'Diese Woche', '-1': 'Letzte Woche', 1: 'Nächste Woche' }[n] || `${L.tagMonat(w.mo)} bis ${L.tagMonat(w.so)}${w.mo.slice(0, 4) === h.slice(0, 4) ? '' : w.so.slice(0, 4)}`}</b>${s ? `<small>Schnitt ${fmt(s.kcal)}${s.ziel ? ` von ${fmt(s.ziel)}` : ''} kcal</small>` : ''}</p>${pfeil(-1, 'Woche zurück', 'zurueck')}${pfeil(1, 'Woche vor', 'weiter')}</div>${B.wochenleiste(w, d, h, o)}${w.tage.some(x => ['gut', 'daneben'].includes(x.art)) ? essHilfe : ''}`;
  } else kern = stufe === 'm' ? essMonat(d, h) : essJahr(d, h);
  return `<section class="wleiste ziehbar" data-zieh="e" aria-label="${{ w: 'Woche', m: 'Monat', j: 'Jahr' }[stufe]}">${kern}${stufen('estufe', stufe, ESTUFEN)}</section>
    <div class="zeile wtagname"><h2 class="tag">${d === h ? 'Heute' : d === L.plus(h, -1) ? 'Gestern' : L.langDatum(d).replace(/\d.*/, '<span>$&</span>')}</h2>${n || stufe !== 'w' && d !== h ? `<button class="knopf zwei kl" data-a="etag" data-w="${h}">Heute</button>` : ''}</div>`;
}
// Mahlzeiten, die heute schon vorbei sind, stehen in einer Zeile. Was gerade dran ist oder eben geändert wurde, bleibt offen.
const mzListe = (d, k, e, ul) => d === iso() && k !== mzJetzt() ? klappe(`mz-${d}-${k}`, esc(e.map(x => x.n).join(', ')), ul, { kurz: true, art: 'eine' }) : ul;
// Dieselbe Mahlzeit vom letzten Tag, an dem sie eingetragen ist, höchstens sechs Tage zurück
const letzteMz = (d, k) => { for (let i = 1; i < 7; i++) { const t = L.plus(d, -i), l = (S.f.get(t) || []).filter(x => x.mz === k); if (l.length) return { l, wann: t === L.plus(iso(), -1) ? 'gestern' : `am ${L.TAGE[L.wtag(t)]}` }; } return null; };
function tagebuch() {
  const d = V.etag, h = iso(), zt = zielAm(d), l = S.f.get(d) || [];
  return `${essLeiste(d, h)}
    <section class="tafel">${kalorien(tagesSumme(d), zielAm(d), d)}${bonusText(d)}${mitListe('naehrfelder', () => naehrFelder(V.etag))}</section>${S.einst.ziel || ohneKcal() ? '' : '<button class="knopf leer kl" style="margin-top:12px" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button>'}${d < h ? halbTafel(h, d) : ''}
    <div class="paar" style="margin-top:18px"><button class="knopf" data-a="scannen">${sym('scan')}Scannen</button><button class="knopf zwei" data-a="suchen">${sym('lupe')}Suchen</button></div><button class="awlink" data-a="auswaerts">Auswärts gegessen?</button>${d === h && (checkFaellig(h) || PS.krank(S.pausen, h) || baby()) ? checkinTafel(h) : ''}
    ${l.filter(x => x.mz === 'mci').map(x => `<section class="tafel mahl"><div class="zeile"><div><h3>Aus der alten App</h3><p class="leise">${fmt(x.p.kcal)} kcal, ${fmt(x.p.e)} g Eiweiß, ${fmt(x.p.k)} g Kohlenhydrate, ${fmt(x.p.f)} g Fett</p></div><button class="rund" data-a="alt-weg" data-id="${x.id}" aria-label="Summe aus der alten App löschen">${sym('kreuz', 's')}</button></div></section>`).join('')}
    ${Object.entries(MZ).map(([k, t]) => {
      const e = l.filter(x => x.mz === k), s = L.addiere(e.map(x => L.naehr(x.p, x.g))), alt = letzteMz(d, k), ge = alt?.l || [], soll = zt ? Math.round(zt.kcal * MZANTEIL[k] / 10) * 10 : 0;
      return `<section class="tafel mahl"><div class="mitring">${B.ring(soll ? s.kcal / soll * 100 : 0, { g: 52, s: 5, f: soll && s.kcal > soll * 1.25 ? 'var(--eg2)' : 'var(--eg)', mitte: sym(MZSYM[k], 's') })}<div class="t"><h3>${t}</h3><p class="leise klein">${ohneKcal() ? e.length ? `${fmt(s.e)} g Eiweiß` : 'Noch nichts eingetragen' : `${soll ? `${fmt(s.kcal)} von etwa ${fmt(soll)} kcal` : `${fmt(s.kcal)} kcal`}${e.length ? `<br>${fmt(s.e)} g Eiweiß` : ''}`}</p></div>${e.length ? `<button class="rund" data-a="mzmenue" data-w="${k}" aria-label="Mehr zu ${t}">${sym('punkte')}</button>` : ''}<button class="rund voll" data-a="suchen" data-w="${k}" aria-label="Zu ${t} hinzufügen">${sym('plus')}</button></div>
        ${e.length ? mzListe(d, k, e, `<ul class="liste">${e.map(x => `<li><button class="r" data-a="eintrag" data-id="${x.id}"><span class="t">${esc(x.n)}<span>${fmt(x.g, 1)} ${x.eh || 'g'}${x.marke ? `, ${esc(x.marke)}` : ''}${x.ca ? ', geschätzt' : ''}</span></span><span class="w">${ohneKcal() ? `${fmt((x.p.e || 0) * x.g / 100)}<small>g Eiweiß</small>` : `${fmt(x.p.kcal * x.g / 100)}<small>${fmt((x.p.e || 0) * x.g / 100)} g Eiweiß</small>`}</span></button></li>`).join('')}</ul>`) : ge.length ? `<button class="wie" data-a="wiegestern" data-w="${k}"><span class="t"><b>Wie ${alt.wann}: </b><small>${esc(ge.map(x => x.n).join(', '))}</small></span>${sym('plus')}</button>` : ''}</section>`;
    }).join('')}`;
}
function essensplanAnsicht() {
  if (!S.einst.ziel) return '<div class="stapel"><p>Der Essensplan richtet sich nach deinem Kalorienziel. Rechne es zuerst aus.</p><button class="knopf" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button></div>';
  if (!S.eplan) return `<div class="stapel"><p>Sieben Tage mit einfachen Gerichten, die Mengen passend zu ${fmt(S.einst.ziel.kcal)} kcal. Beim Eiweiß kann es an manchen Tagen mehr oder weniger als dein Ziel von ${S.einst.ziel.e} g sein. Was nicht passt, tauschst du aus.</p><button class="knopf" data-a="eplan-neu">Essensplan erstellen</button><button class="knopf zwei" data-a="coach" data-w="essensplan">Mit Claude nach deinen Wünschen</button></div>`;
  const t = S.eplan.tage[V.pwt], s = L.addiere(t.flatMap(m => m.t.map(x => L.naehr(x.p, x.g))));
  return `<div class="wt" style="margin-bottom:16px">${L.KURZ.map((k, i) => `<button data-a="pwt" data-w="${i}" aria-pressed="${i === V.pwt}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div>
    <p class="leise">Zusammen <b class="z" style="color:var(--text)">${fmt(s.kcal)} kcal</b>, ${fmt(s.e)} g Eiweiß, ${fmt(s.k)} g Kohlenhydrate, ${fmt(s.f)} g Fett</p>
    ${t.map((m, i) => { const x = L.addiere(m.t.map(y => L.naehr(y.p, y.g))); return `<section class="mahlzeit"><div class="zeile"><h3>${esc(m.n)}</h3><span class="z leise">${fmt(x.kcal)} kcal</span></div><p class="leise" style="margin:2px 0 8px"><b class="wann">${MZ[m.mz]}:</b> ${m.t.map(y => `<span class="ganz">${fmt(y.g, y.g < 20 ? 1 : 0)} g</span> ${esc(y.n)}`).join(', ')}</p><div class="zeile"><button class="knopf zwei kl" data-a="eplan-essen" data-n="${i}">Heute eintragen</button>${S.eplan.art === 'vorlage' ? `<button class="knopf leer kl" data-a="eplan-tausch" data-n="${i}">${sym('tausch', 's')}Tauschen</button>` : ''}</div></section>`; }).join('') || '<p class="leise" style="margin-top:14px">Für diesen Tag ist nichts geplant.</p>'}
    <div class="stapel block"><button class="knopf zwei" data-a="coach" data-w="essensplan">Mit Claude neu erstellen</button><button class="knopf weg" data-a="eplan-neu">Neuer Plan aus Vorlagen</button></div>`;
}
const blsName = c => HAEUFIG.find(h => h.c === c)?.n || BLS.get(c)?.n || c;
const alsPlan = tage => tage.map(t => t.map(m => ({ mz: m.mz, k: m.k, n: m.n, t: m.t.map(x => ({ c: x.c, g0: x.g0, r: x.r, g: x.g, n: blsName(x.c), p: BLS.get(x.c).p })) })));

/* Ein Lebensmittel für Liste, Menge und Eintrag */
const quelle = x => x.c ? 'bls' : x.code && !x.eigen ? 'off' : 'eigen', schluessel = x => x.c ? `b${x.c}` : x.eigen ? `e${x.id}` : `o${x.code}`;
const zuletzt = () => Object.values(S.merk).sort((a, b) => b.t - a.t);
function essenZeile(x, i, liste) {
  const m = S.merk[schluessel(x)];
  return `<li><button class="r" data-a="waehlen" data-l="${liste}" data-n="${i}"><span class="t">${esc(x.n)}<span>${esc([x.marke, `${fmt(x.p.e || 0, 1)} g Eiweiß`, liste === 'zuletzt' && m ? `zuletzt ${fmt(m.g, 1)} ${x.einheit || 'g'}` : ''].filter(Boolean).join(', '))}</span></span>${ohneKcal() ? '' : `<span class="w">${fmt(x.p.kcal)}<small>kcal je 100 ${x.einheit || 'g'}</small></span>`}</button></li>`;
}

/* ---------- Rückblick nach jeder Runde ---------- */
const rbRunde = (weit = 3) => !S.zyk.an || !S.zyk.start || jugend() === 2 ? null : (r => r && alleW().filter(w => w.ende && !w.start0 && w.datum >= r.von && w.datum <= r.bis).length > 5 ? r : null)(RB.runde(wochenPhase, iso(), mo => { const l = wochenstand(mo).filter(t => t.t && !t.frei); return l.length > 0 && l.every(t => t.w || t.aus); }, weit));
const rbNeu = () => { const r = rbRunde(); return r && S.einst.rueck?.id !== r.id && L.abstand(r.bis, iso()) <= RB.WARTET ? r : null; };
const rbKurz = r => r.wochen.map(x => { const st = wochenstand(x.mo).filter(t => t.t && !t.frei); return { ...x, ist: st.filter(t => t.w).length, soll: st.length }; });
function rbDaten(r) {
  const alle = alleW().filter(w => w.ende && !w.start0), erster = alle.reduce((a, w) => w.datum < a ? w.datum : a, '9999'), ws = alle.filter(w => w.datum >= r.von && w.datum <= r.bis), g = O.getrennt(alleW(), UM, S.einst.orte), P = S.einst.ziel, jung = jugend() || baby();
  const wochen = r.wochen.map(x => { const st = wochenstand(x.mo).filter(t => t.t && !t.frei && (t.w || t.datum >= erster)); return { ...x, ist: st.filter(t => t.w).length, soll: st.length, ids: st.map(t => t.w?.id) }; }), im = new Set(wochen.flatMap(x => x.ids));
  const kraft = RB.kraft({ ws: g.ws, map: g.map, kg: S.kg, wochen: r.wochen }); for (const x of kraft.l) { x.name = esc(x.u.name); const mit = L.stark(x.u, x.von, x.bis) ? s => `${satzMit(x.u, s)}${s.rir == null ? '' : ` (${AB.reserveWort(s.rir)} in Reserve)`}` : s => satzMit(x.u, s); x.vonT = mit(x.von); x.bisT = mit(x.bis); }
  const heut = iso(), ende = r.bis < heut ? r.bis : heut, tage = Array.from({ length: L.abstand(r.von, r.bis < heut ? r.bis : heut) + 1 }, (_, i) => { const d = L.plus(r.von, i); return (S.f.get(d) || []).length && P?.e ? tagesSumme(d).e / (grundZiel(d).e || P.e) : null; }), da = tage.filter(x => x != null).length;
  const gl = L.glatt(S.kg).filter(x => x.d >= r.von && x.d <= r.bis), essen = !ohneKcal() && P?.e && da > 6 ? { tage, da, eiweiss: tage.filter(x => x >= 0.9).length, ziel: grundZiel(ende).e, wechsel: tage.some((x, i) => x != null && grundZiel(L.plus(r.von, i)).e !== grundZiel(ende).e), kg: !jung && gl.length > 5 && L.abstand(gl[0].d, gl.at(-1).d) > 20 ? [gl[0].m, gl.at(-1).m] : null } : null;
  return { ...r, wochen, ist: wochen.reduce((a, x) => a + x.ist, 0), soll: wochen.reduce((a, x) => a + x.soll, 0), extra: ws.filter(w => !im.has(w.id)).length, kraft, arbeit: RB.arbeit({ ws, map: UM }), best: ws.reduce((a, w) => a + rekorde(w).length, 0), essen, modus: modusAm(ende) };
}
// Für stehende Übungen ein ähnliches Gerät, das es gibt und das an dem Tag noch nicht dran ist
function rbTausch(id) {
  const t = S.plan.tage.filter(t => t.ueb.some(p => p.id === id)), heute = [...new Set(t.flatMap(x => x.ueb.map(p => p.id)))];
  return EZ.ersatz(U(id), da(), { heute, neuling: S.plan.wunsch?.stufe !== 'geuebt', ort: EZ.ortVon(S.plan, U) }).l[0]?.u;
}
function rbWeiter(p) {
  const d = p.d, ziel = !jugend() && !baby() && S.einst.ziel && S.einst.modus, e = ziel ? empfehlung() : null, n = T.folge(S.zyk).length; p.modus ??= S.einst.modus;
  p.steht ??= RB.stehen(d.kraft, S.plan, d.modus).map(x => { const q = S.plan.tage.flatMap(t => t.ueb).find(y => y.id === x.id); return { id: x.id, neu: rbTausch(x.id)?.id, mehr: q.s < 4, w: '' }; }).filter(x => x.neu || x.mehr);
  return { f: 'weiter', t: 'Nächste Runde', r: `${ziel ? `<h3 class="rbtitel">Was ist dein Ziel für die nächsten ${n} Wochen?</h3>${Object.entries(K.MODI).map(([k, m]) => `<button class="wahl" data-a="rb-ziel" data-w="${k}" aria-pressed="${p.modus === k}"><span><b>${m.name}</b><small>${k === S.einst.modus ? 'Wie bisher' : m.kurz}</small></span>${e?.modus === k ? '<i class="empf">Empfohlen</i>' : ''}</button>`).join('')}` : `<h3 class="rbtitel">Bereit für die nächste Runde?</h3>`}
    ${p.steht.length ? `<h3 class="rbzwischen">${p.steht.length === 1 ? 'Diese Übung kam' : 'Diese Übungen kamen'} nicht voran</h3>${p.steht.map((x, i) => `<div class="rbsteht"><p>${esc(U(x.id).name)}</p><div class="chips um">${[['', 'So lassen'], ...(x.mehr ? [['mehr', 'Ein Satz mehr']] : []), ...(x.neu ? [['neu', `Tauschen: ${U(x.neu).name}${U(x.neu).name === U(x.id).name ? ` (${GRUPPEN[U(x.neu).gruppe]})` : ''}`]] : [])].map(([w, t]) => `<button class="chip" data-a="rb-ueb" data-n="${i}" data-w="${w}" aria-pressed="${x.w === w}">${esc(t)}</button>`).join('')}</div></div>`).join('')}` : `<p class="rbtext klein">${d.kraft.l.length ? 'Keine Übung steht still. Dein Plan bleibt, wie er ist.' : 'Dein Plan bleibt, wie er ist.'}</p>`}`,
    k: p.modus !== S.einst.modus && ziel ? `Weiter mit ${K.MODI[p.modus].name}` : p.steht.some(x => x.w) ? 'Plan anpassen und starten' : 'Nächste Runde starten' };
}
const rbBlatt = p => {
  p.d ??= rbDaten(p.runde); p.s ??= 0; const l = RB.seiten(p.d), k = l[p.s], x = k === 'weiter' ? rbWeiter(p) : RB.seite(k, p.d);
  return { t: x.t, r: `<div class="rb" data-f="${x.f}" data-s="${k}">${RB.weg(p.s, l.length)}${x.r}</div>`, f: `<div class="rbfuss">${p.s ? `<button class="rund voll" data-a="rb-seite" data-r="-1" aria-label="Vorige Seite">${sym('zurueck')}</button>` : ''}<button class="knopf" data-a="${k === 'weiter' ? 'rb-fertig' : 'rb-seite'}" data-r="1">${k === 'weiter' ? x.k : p.s ? 'Weiter' : 'Ansehen'}</button></div>` };
};
const rbKarte = () => { const r = !S.aktiv && rbNeu(); if (!r) return ''; const d = rbKurz(r); return `<button class="rbkarte" data-a="rb-auf">${RB.stange(d, { klein: true })}<span><b>Dein ${r.wochen.length}-Wochen-Rückblick ist da</b><small>${mehrzahl(d.reduce((a, x) => a + x.ist, 0), 'Training', 'Trainings')}, deine Kraft und dein nächstes Ziel</small></span>${sym('weiter', 's')}</button>`; };
const rbZeile = () => { const r = rbRunde(20); return r ? `<button class="rbkarte" data-a="rb-auf">${RB.stange(rbKurz(r), { klein: true })}<span><b>Letzter Rückblick</b><small>${L.tagMonat(r.von)} bis ${L.tagMonat(r.bis)}</small></span>${sym('weiter', 's')}</button>` : ''; };
// Kommt einmal von selbst, danach bleibt die Karte auf der Startseite, bis der Rückblick angesehen wurde
async function rbMelden() {
  const r = !S.aktiv && !V.blatt.length && !$('#frage').open && rbNeu(); if (!r || S.einst.rueckda === r.id) return; S.einst.rueckda = r.id; sichere('einst');
  const q = frage(`${r.wochen.length} Wochen sind geschafft`, 'Dein Rückblick ist fertig: was du durchgezogen hast, wie sich deine Kraft entwickelt hat und wie es weitergeht.', 'Ansehen'); $('#frage-titel').insertAdjacentHTML('beforebegin', RB.stange(rbKurz(r), { klein: true })); $('#frage [data-nein]').textContent = 'Später'; if (await q) A['rb-auf']();
}

/* ==================== Verlauf ==================== */
function verlaufAnsicht() {
  const j = jugend() === 2; if (j && V.verlauf === 'gewicht') V.verlauf = 'momentum';
  return `<div class="kopf"><h1>Verlauf</h1>${einstKnopf()}</div>${segment('verlaufteil', V.verlauf, [['momentum', 'Momentum'], ['kraft', 'Kraft'], ['gewicht', 'Gewicht'], ['essen', 'Essen'], ['cardio', 'Cardio']].filter(([k]) => !j || k !== 'gewicht'))}${{ momentum: vMomentum, kraft: vKraft, gewicht: vGewicht, essen: vEssen, cardio: vCardio }[V.verlauf]()}`;
}
function muskelListe(ist, soll, nurPlan) {
  const max = Math.max(1, ...Object.keys(MUSKELN).map(m => Math.max(ist[m] || 0, soll[m] || 0)));
  return Object.entries(REGIONEN).map(([r, t]) => {
    const l = Object.entries(MUSKELN).filter(([m, x]) => x[1] === r && ((ist[m] || 0) || (soll[m] || 0))); if (!l.length) return '';
    return `<h3 style="margin:18px 0 8px">${t}</h3>${l.map(([m, [n]]) => `<div class="muskel ${ist[m] ? '' : 'leer'}"><div class="kopfz"><span>${n}</span><span class="z">${nurPlan ? mehrzahl(soll[m], 'Satz', 'Sätze') : `${fmt(ist[m] || 0, 1)}${soll[m] ? ` von ${fmt(soll[m], 1)}` : ''}`}</span></div><div class="spur"><u style="width:${(soll[m] || 0) / max * 100}%"></u><i style="width:${(ist[m] || 0) / max * 100}%;background:${B.regionFarbe(r)}"></i></div></div>`).join('')}`;
  }).join('');
}
const grund = x => `<div class="grund" style="--f:${B.AMPEL[M.ampel(x.wert)]}"><i></i><b>${esc(x.titel)}</b><span class="z">${x.zahl || ''}</span><p>${esc(x.text)}</p></div>`;
const teilKopf = (t, w) => `<div class="zeile"><h2>${t}</h2><span class="gross" style="font-size:32px;color:${B.AMPEL[M.ampel(w)]}">${w ?? '–'}</span></div>`;
// Wo passt in den nächsten Tagen ein Satz mehr für diese Gruppe?
function satzTipp(k) {
  if (jugend() === 2 || leichteWoche(iso())) return ''; const h = iso(), teile = M.GRUPPEN6[k][1]; for (let i = 0; i < 2; i++) for (const t of wochenstand(L.plus(L.montag(h), i * 7))) if (!t.aus && !t.w && t.datum >= h) { const p = t.t.ueb.find(p => U(p.id).prim.some(m => teile.includes(m))); if (p) return ` Häng ${t.datum === h ? 'heute' : `am ${L.TAGE[L.wtag(t.datum)]}`} bei ${U(p.id).name} einen Satz an.`; } return '';
}
function vMomentum() {
  const h = iso(), mo = V.woche, so = L.plus(mo, 6), jetzt = mo === L.montag(h), m = jetzt ? momentumJetzt() : M.momentum(mKontext(so)), g = M.erklaere(m, { modus: modusAm(jetzt ? h : so), ruhig: leichteWoche(jetzt ? h : mo) }), teil = t => g.filter(x => x.teil === t), art = phaseAm(jetzt ? h : mo).art;
  // Alles auf dieser Seite gilt für dieselben sieben Tage
  const { von, bis, muskeln: { ist, soll } } = m.volumen, vg = teil('volumen'), voll = vg.filter(x => x.wert >= 80), ws = alleW().filter(w => w.ende && !w.start0 && w.datum >= von && w.datum <= bis), to = ws.reduce((a, w) => a + L.tonnage(w, UM), 0), roh = M.momentumReihe(mKontext(jetzt ? h : so), 8), reihe = roh.slice(Math.min(4, Math.max(0, roh.findIndex(x => x.v != null))));
  return `${rbZeile()}<div class="zeile" style="margin-bottom:12px"><h2>${jetzt ? 'Letzte 7 Tage' : `${L.tagMonat(mo)} bis ${L.tagMonat(so)}`}</h2><button class="rund" data-a="woche" data-w="-7" aria-label="Vorige Woche">${sym('zurueck')}</button><button class="rund" data-a="woche" data-w="7" aria-label="Nächste Woche" ${jetzt ? 'disabled style="opacity:.3"' : ''}>${sym('weiter')}</button></div>
    ${m.wert == null ? `<section class="tafel"><p>${alleW().some(w => w.ende && !w.start0) ? 'Nach deinem nächsten Training' : 'Nach deinem ersten Training'} zeigt dir die App hier, wie gut ${m.gewicht.aus ? 'Volumen und Kraft' : 'Volumen, Kraft und Gewicht'} zusammenpassen.</p></section>` : `<section class="tafel"><div class="energie">${B.ring(m.wert, { g: 124, s: 13, f: B.AMPEL[M.ampel(m.wert)], mitte: `<b style="font-size:38px">${m.wert}</b><small>von 100</small>` })}<div><h2>${MWORT[M.ampel(m.wert)]}</h2><p class="leise klein" style="margin-top:6px">Momentum zeigt, wie gut es läuft. ${m.gewicht.aus ? 'Volumen und Progression zählen gleich viel.' : 'Volumen und Progression zählen je 40&nbsp;%, das Gewicht 20&nbsp;%.'}</p></div></div></section>`}
    <section class="tafel">${teilKopf('Volumen', m.volumen.wert)}<p class="leise klein">Sätze der letzten 7 Tage im Vergleich zu deinem Plan${art === 'deload' ? ' im Deload' : art === 'einstieg' ? ' im Wiedereinstieg' : ''}. Nebenmuskeln zählen halb.${PS.freieTage(S.pausen, L.plus(jetzt ? h : so, -6), jetzt ? h : so) ? ' Freie Tage zählen nicht mit.' : ''}</p>${B.netz(m.volumen.gruppen.map(x => ({ ...x, ampel: M.ampel(x.wert) })))}
      ${vg.filter(x => !voll.includes(x)).map(x => grund({ ...x, text: x.text + (jetzt && x.wert != null && !m.volumen.fehlt.length ? satzTipp(x.k) : '') })).join('')}${voll.length ? klappe('mgut', `<i class="punkt" style="background:var(--gruen2)"></i>${voll.length === 6 ? 'Alle Muskelgruppen haben genug' : voll.length > 1 ? `${voll.length} Muskelgruppen haben genug` : `${esc(voll[0].titel)}: genug`}`, voll.map(grund).join('')) : ''}</section>
    <section class="tafel">${teilKopf('Progression', m.progression.wert)}<p class="leise klein">${modusAm(jetzt ? h : so) === 'abnehmen' ? 'Ob du deine Kraft beim Abnehmen hältst' : 'Ob du stärker wirst'}, gerechnet aus den letzten sechs Wochen.</p>${teil('progression').map(grund).join('')}<button class="knopf zwei kl auto" style="margin-top:10px" data-a="verlaufteil" data-w="kraft">Alle Kurven</button></section>
    ${m.gewicht.aus ? '' : `<section class="tafel">${teilKopf('Körpergewicht', m.gewicht.wert)}${teil('gewicht').map(grund).join('')}<button class="knopf zwei kl auto" style="margin-top:10px" data-a="verlaufteil" data-w="gewicht">Zum Gewicht</button></section>`}
    ${reihe.filter(x => x.v != null).length > 1 ? `<section class="tafel"><h2>Momentum im Verlauf</h2><div class="reihe" role="img" aria-label="Momentum der letzten acht Wochen">${reihe.map(x => `<span style="--f:${B.AMPEL[M.ampel(x.v)]}"><b>${x.v ?? ''}</b><i style="height:${(x.v ?? 0) * 0.52}px"></i>${L.tagMonat(x.d)}</span>`).join('')}</div></section>` : ''}
    <section class="block"><h2>Muskeln im Detail</h2><p class="leise" style="margin-bottom:12px">${jetzt ? 'Letzte 7 Tage' : 'In dieser Woche'}: ${mehrzahl(ws.reduce((a, w) => a + satzZahl(w), 0), 'Satz', 'Sätze')}${tonnen(to, ' bewegt')}.</p><div class="koerper">${KB.koerperBild(ist, soll, figurArt())}</div><div class="farbhilfe">${Object.entries(REGIONEN).map(([r, t]) => `<div><i style="background:${KB.FARBSTUFEN[r]}"></i>${t}</div>`).join('')}</div><p class="leise klein" style="margin-bottom:14px">Je heller ein Muskel leuchtet, desto mehr vom Plan ist geschafft. Dunkel heißt wenig.</p>
    ${klappe('muskeln', 'Jeden Muskel einzeln', `<p class="leise klein">Die Zahlen sind Sätze. Grau ist dein Plan, farbig hast du geschafft. Nebenmuskeln zählen halb.</p>${muskelListe(ist, soll)}`)}</section>`;
}
const SPANNEN = { '4w': ['4 Wochen', 28], '3m': ['3 Monate', 91], '1j': ['1 Jahr', 365], alle: ['Alles', 99999] };
const spannenChips = () => `<div class="chips um" style="margin-bottom:16px">${Object.entries(SPANNEN).map(([k, [t]]) => chip('spanne', k, t, V.spanne === k)).join('')}</div>`;
function kraftListe() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]);
  const g = O.getrennt(alleW(), UM, S.einst.orte); return [...g.map.values()].map(u => { const p = L.verlauf(g.ws, u, S.kg).filter(x => x.d >= ab && !x.leicht); return { u, p, a: L.aenderung(p) }; }).filter(x => x.p.length).sort((x, y) => (y.a ?? -1e9) - (x.a ?? -1e9));
}
// Blau, Violett und Gelb stehen für den Bereich, nicht für gut oder schlecht. Der Name steht darum einmal dabei.
const farbNamen = (l, ganz = REGIONEN) => `<p class="legende leise">${Object.entries(ganz).filter(([k]) => l.includes(k)).map(([k, t]) => `<span><i style="background:${B.regionFarbe(k)}"></i>${t}</span>`).join('')}</p>`;
const regionVon = u => MUSKELN[u.prim[0]]?.[1] || 'g', prozent = a => a == null ? '' : `${a >= 0.5 ? '+' : ''}${fmt(a, Math.abs(a) < 10 ? 1 : 0)} %`;
// Plus ist grün, Minus rot. Die Farbe der Region sagt nichts über gut oder schlecht.
const prozentFarbig = a => `<span class="${a >= 0.5 ? 'plus' : a <= -0.5 ? 'minus' : ''}">${prozent(a) || '–'}</span>`;
// Ab so vielen Übungen gibt es ein Suchfeld. Beim Tippen wird nur die Liste neu gezeichnet, so bleibt die Tastatur offen.
const KRAFTSUCHE = 8;
function kraftZeilen(l) {
  const gut = l.length > KRAFTSUCHE && V.ksuche?.trim() ? new Set(filtere(l.map(x => x.u), V.ksuche)) : null, z = gut ? l.filter(x => gut.has(x.u)) : l;
  return `<ul class="liste">${z.map(({ u, p, a }) => `<li><button class="r" data-a="kraft" data-id="${u.id}">${fbild(u.id)}<span class="t">${esc(u.name)}<span>Bester Satz <span class="ganz">${satzText(u, p.at(-1).satz)}</span></span></span>${B.mini(p, B.regionFarbe(regionVon(u)))}<span class="w" style="min-width:58px">${prozentFarbig(a)}</span></button></li>`).join('') || '<li class="r leise">Nichts gefunden</li>'}</ul>`;
}
function vKraft() {
  const l = kraftListe(), mit = l.filter(x => x.a != null && !['cardio'].includes(x.u.art)), m = mit.length ? mit.reduce((a, x) => a + x.a, 0) / mit.length : null;
  return `${spannenChips()}${l.length ? `${m == null ? '<p class="leise">Ab dem zweiten Training mit einer Übung siehst du hier, wie stark du geworden bist.</p>' : `<p><span class="gross">${prozentFarbig(m)}</span> <span class="leise">im Schnitt über ${mehrzahl(mit.length, 'Übung', 'Übungen')}</span></p>`}${farbNamen(l.map(x => regionVon(x.u)))}
    ${l.length > KRAFTSUCHE ? `<label class="suche" style="margin-top:16px">${sym('lupe')}<input type="search" data-i="ksuche" value="${esc(V.ksuche || '')}" placeholder="Übung oder Muskel suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Übung oder Muskel suchen"></label>` : ''}<div id="kliste" style="margin-top:${l.length > KRAFTSUCHE ? 8 : 16}px">${kraftZeilen(l)}</div>
    <p class="leise klein" style="margin-top:12px">Verglichen wird das geschätzte Maximalgewicht aus dem besten Satz, mit deiner Reserve eingerechnet. Ohne Geräte zählen die Wiederholungen. Deload und Wiedereinstieg zählen nicht. Warst du müde oder hattest Muskelkater, zählt das Training nur, wenn du mindestens so stark warst wie davor.</p>` : `<section class="tafel"><p>${alleW().some(w => w.ende && !w.start0 && w.datum >= L.plus(iso(), -SPANNEN[V.spanne][1])) ? 'In diesem Zeitraum gibt es nur leichte Trainings. Deload, Wiedereinstieg und Trainings, bei denen du müde warst oder Muskelkater hattest, zählen für die Kurve nicht.' : 'In diesem Zeitraum gibt es noch keine Trainings. Nach dem ersten Eintrag beginnt hier deine Kurve.'}</p></section>`}`;
}
function vGewicht() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]), g = L.glatt(S.kg).filter(x => x.d >= ab), p = g.map(x => ({ d: x.d, v: x.kg, m: x.m, t: 'Mittel aus 7 Tagen' }));
  const diff = p.length > 1 ? p.at(-1).m - p[0].m : null;
  return `${spannenChips()}${p.length ? `<p><span class="gross">${fmt(p.at(-1).m, 1)}</span> <span class="leise">kg im Mittel${diff == null ? '' : `, ${diff >= 0 ? '+' : ''}${fmt(diff, 1)} kg`}</span></p>${p.length > 1 ? '<p class="leise klein">Punkte sind deine Einträge, die Linie ist das Mittel aus 7 Tagen.</p>' : ''}${B.linie('kg', p, { b: breite(), farbe: 'var(--gruen)' })}` : '<section class="tafel"><p>Noch kein Gewicht eingetragen. Am besten morgens nach dem Aufstehen wiegen.</p></section>'}
    <button class="knopf ${p.length ? 'zwei' : ''}" style="margin:14px 0" data-a="blatt" data-w="wiegen">Gewicht eintragen</button>${etappenTafel()}${zielTafel()}
    <ul class="liste">${[...g].reverse().slice(0, 30).map(x => `<li class="r"><span class="t"><b class="wann">${L.langDatum(x.d)}</b></span><span class="w">${fmt(x.kg, 1)} kg</span><button class="rund" data-a="kg-weg" data-w="${x.d}" aria-label="Eintrag vom ${L.tagMonat(x.d)} löschen">${sym('kreuz', 's')}</button></li>`).join('')}</ul>`;
}
function zielTafel() {
  const p = S.einst.person || {}, kg = kgJetzt(); if (!kg) return ''; if (baby()) return '<section class="tafel" style="margin:4px 0 18px"><h2>Zielgewicht</h2><p class="leise">In Schwangerschaft und Stillzeit gibt dir die App keins vor. Dein Gewicht darf sich jetzt ändern.</p></section>';
  if (!(p.alter > 0 && p.cm > 0)) return `<section class="tafel" style="margin:4px 0 18px"><h2>Zielgewicht</h2><p class="leise">Mit Alter und Größe sagt dir die App, welches Gewicht zu dir passt und wann sich ein neues Ziel lohnt.</p><button class="knopf kl auto" style="margin-top:12px" data-a="blatt" data-w="ziel">Eintragen</button></section>`;
  const z = K.zielgewicht(p), e = empfehlung(), kf = S.kfa.at(-1), a = z && Math.min(z.normVon - 2, kg - 2), b = z && Math.max(z.normBis + 2, kg + 2), x = v => `${((v - a) / (b - a) * 100).toFixed(1)}%`;
  return `<section class="tafel" style="margin:4px 0 18px"><div class="zeile"><h2>${z ? 'Zielgewicht' : 'Dein Ziel'}</h2><span class="marke">${K.MODI[S.einst.modus].name}</span></div>${z ? `<div class="skala"><i style="left:${x(z.von)};width:${((z.bis - z.von) / (b - a) * 100).toFixed(1)}%"></i><b style="left:${x(kg)}">${fmt(kg, 1)} kg</b><span style="left:${x(z.von)}">${z.von}</span><span style="left:${x(z.bis)}">${z.bis}</span></div><p class="leise klein">Grün ist der Bereich, der mit Krafttraining gut zu ${fmt(p.cm)} cm passt${kf ? `. Körperfett zuletzt ${fmt(kf.v, 1)} % ${L.relativ(kf.d).replace(/\.$/, '')}` : ''}.</p>` : ''}<p style="margin-top:10px">${esc(e.text)}</p>${e.weiter ? `<p class="leise klein" style="margin-top:6px">Danach: <b>${e.weiter[0]}</b>, ${e.weiter[1]}.</p>` : ''}<div class="knopfreihe">${e.modus !== S.einst.modus ? `<button class="knopf kl auto" data-a="modus" data-w="${e.modus}">Zu ${K.MODI[e.modus].name} wechseln</button>` : ''}${kfaKnopf('')}</div></section>`;
}
/* ---------- Wunschgewicht in Etappen ---------- */
// Unter 18 gibt es das nicht. Ausschalten geht im Blatt, von selbst angeboten wird es bei Untergewicht nicht.
const etAn = () => S.einst.etappen !== false && !(S.einst.person?.alter < ET.AB) && !baby(), etAnbieten = () => { const p = S.einst.person || {}, kg = kgJetzt(); return kg > 0 && !(p.cm > 120 && kg < ET.grenzen(p).unten); };
const etPhase = () => S.einst.ziel ? S.einst.modus : null, etMass = () => ['reko', 'halten'].includes(etPhase());
// Nimmt jemand schnell ab, sagt die App das einmal ruhig. Wer gerade krank war, bekommt den Satz nicht.
const schnellSatz = h => !ET.zuSchnell(S.kg, h) || S.pausen.some(p => p.art === 'krank' && p.von <= h && (p.bis || h) >= L.plus(h, -21)) ? '' : ET.schnellText({ jung: S.einst.person?.alter < 18, gewollt: S.einst.ziel ? S.einst.modus === 'abnehmen' : !!S.etappe && S.etappe.ziel < S.etappe.start, check: S.einst.ziel && S.einst.auto !== false });
// Was die Waage bei Krankheit zeigt, zählt für keine Etappe
const kgEt = () => S.pausen.some(p => p.art === 'krank') ? S.kg.filter(x => !PS.krank(S.pausen, x.d)) : S.kg;
// Für die Empfehlung: das Wunschgewicht und ob es geschafft ist. Mehr als 2 kg zurück zählt nicht mehr als geschafft.
const etWunsch = () => { if (!etAn() || !S.etappe) return {}; const s = ET.stand(S.etappe, kgEt(), iso()); return { wunsch: S.etappe.ziel, geschafft: s.fertig && -s.r * s.weg <= 2 ? s.r : 0 }; };
function etLage(h = iso()) {
  const p = S.einst.person || {}, e = S.etappe; if (!e || !(p.alter >= ET.AB && p.cm > 120)) return null;
  const s = ET.stand(e, kgEt(), h), g = ET.grenzen(p), v = S.einst.ziel ? empfehlung() : null, pz = PS.am(S.pausen, h);
  return { s, ...ET.lage(s, { phase: etPhase(), vorschlag: v && v.modus !== S.einst.modus && !abgelehnt(v.modus) ? K.MODI[v.modus].name : '', pause: pz ? PS.ARTEN[pz.art].war : '', unten: ET.zuLeicht(e.ziel, p) ? Math.ceil(g.unten) : 0, leicht: s.m < g.leicht, schnell: schnellSatz(h) }, h) };
}
const etNb = t => esc(t).replace(/(\d) (kg|%)/g, '$1&nbsp;$2'), etWeg = (s, ruht) => B.wegleiste(ET.punkte(s), s.anteil, `${s.da.length ? `Geschafft bis ${fmt(s.da.at(-1).kg, 1)} kg. ` : ''}${s.fertig ? '' : `Als Nächstes ${fmt(ET.vorne(s)[0], 1)} kg, Wunschgewicht ${fmt(s.offen.at(-1), 1)} kg.`}`, ruht);
const etTitel = ({ s, art }, kurz) => art === 'zuleicht' ? 'Bitte anpassen' : s.fertig ? kurz ? 'Erreicht' : 'Wunschgewicht erreicht' : s.heute.length ? `Etappe geschafft: ${fmt(s.heute.at(-1).kg, 1)} kg` : `Etappe ${s.nr}${s.von > 12 ? '' : ` von ${s.von}`}`;
const etBild = (x, kurz) => `<b class="ettitel${x.s.heute.length ? ' neu' : ''}">${x.s.heute.length ? sym('stern', 's') : ''}${etTitel(x, kurz)}</b>${['zuleicht', 'leicht'].includes(x.art) ? '' : etWeg(x.s, x.ruht)}<span class="etsatz">${etNb(x.text)}${kurz && ['laeuft', 'heute', 'hinten', 'fast'].includes(x.art) ? etNb(` ${ET.dazu(S.etappe.ziel, x.s.r > 0, S.einst.person)}`) : ''}</span>`;
// Beim Wiegen einmal eine kurze Freude, aber nicht, wenn die Etappen gerade warten
const etappenZahl = () => etAn() && S.etappe ? etLage()?.s.da.length ?? -1 : -1, etappenFreude = vorher => { const x = vorher < 0 ? null : etLage(); return x && !['leicht', 'zuleicht', 'phase'].includes(x.art) && !PS.krank(S.pausen, iso()) ? ET.freude(vorher, x.s) : ''; };
// In der Gewichtskarte steht der Weg nur, solange er läuft. Wartet er, steht das im Verlauf.
function etappeKurz(h) {
  if (!etAn() || !S.etappe) return ''; const x = etLage(h);
  return !x || x.ruht || x.s.fertig && L.abstand(x.s.am, h) > 14 ? '' : `<button class="etkurz" data-a="etappe-auf">${etBild(x)}</button>`;
}
// Das Angebot steht klein unter den Kacheln, bis einmal ein Wunschgewicht da war oder jemand das Kreuz tippt. Danach gibt es das im Verlauf und in den Einstellungen.
const etAngebot = () => S.etappe || S.einst.weg.etappe || !etAn() || !etAnbieten() || etMass() ? '' : `<div class="etstill"><button data-a="etappe-auf">${sym('fahne', 's')}Wunschgewicht eintragen</button><button class="rund" data-a="weglassen" data-w="etappe" aria-label="Wunschgewicht nicht mehr anbieten">${sym('kreuz', 's')}</button></div>`;
function etappenTafel() {
  const h = iso(), x = etAn() ? etLage(h) : null, schnell = x?.art !== 'schnell' && schnellSatz(h), knopf = (a, t, z = 'zwei') => `<button class="knopf ${z} kl auto" ${a}>${t}</button>`, kraft = etMass() ? knopf('data-a="verlaufteil" data-w="kraft"', 'Kraft ansehen') : '', huelle = t => `<section class="tafel etappe">${t}</section>`;
  const extra = schnell ? `<div class="hinweis" style="margin:4px 0 14px">${etNb(schnell)}</div>` : ''; if (!etAn() || !S.etappe && !etAnbieten()) return extra;
  if (!S.etappe) return extra + huelle(`<h2>Wunschgewicht</h2><p class="leise">${etMass() ? ET.PHASENSATZ[etPhase()] : 'Such dir ein Gewicht aus. Die App teilt den Weg dorthin in kleine Etappen.'}</p><div class="knopfreihe">${kraft}${knopf('data-a="etappe-auf"', etMass() ? 'Trotzdem eintragen' : 'Eintragen', etMass() ? 'leer' : '')}</div>`);
  if (!x) return extra + huelle(`<h2>Wunschgewicht</h2><p class="leise">Für deine Etappen fehlen Alter und Größe.</p><div class="knopfreihe">${knopf('data-a="etappe-auf"', 'Eintragen', '')}</div>`);
  const halten = x.s.fertig && etPhase() && etPhase() !== 'halten' && ET.passt(x.s.r, etPhase()) ? knopf('data-a="modus" data-w="halten"', 'Zu Halten wechseln', '') : '';
  return extra + huelle(`<div class="zeile"><h2>Wunschgewicht</h2><span class="marke">${fmt(S.etappe.ziel, 1)} kg</span></div>${etBild(x, true)}<div class="knopfreihe">${halten}${kraft}${knopf('data-a="etappe-auf"', x.s.fertig ? 'Neues Wunschgewicht' : 'Ansehen und ändern')}</div>`);
}
// Das Blatt: V.et = { ziel, alter, cm, kg, fehlt }. fehlt sind die Angaben, ohne die es nicht geht.
const etPerson = () => { const p = S.einst.person || {}, v = V.et, f = v.fehlt; return { alter: f.alter ? v.alter : p.alter, cm: f.cm ? v.cm : p.cm, kg: f.kg ? v.kg : kgJetzt(), g: p.g }; };
const etJung = () => { const a = etPerson().alter; return a >= ICH.alter[0] && a < ET.AB; }, etFalsch = p => Object.entries(ICH).find(([k, [a, b]]) => !(p[k] >= a && p[k] <= b) || k === 'cm' && p[k] <= 120);
function etVorschau() {
  const p = etPerson(), { ziel } = V.et, h = iso(), kasten = t => `<div class="hinweis">${etNb(t)}</div>`; if (etJung()) return kasten('Unter 18 gibt es hier kein Wunschgewicht, denn dein Körper wächst noch. Iss dich satt und werde stärker, das zählt jetzt.');
  if (etFalsch(p)) return `<p class="leise klein">${V.et.fehlt.alter ? 'Etappen gibt es ab 18. ' : ''}Trag erst ${etFalsch(p)[1][2]} ein.</p>`;
  if (!(ziel > 0)) return `<p class="leise klein">Zu ${fmt(p.cm)} cm passen ${fmt(Math.ceil(ET.grenzen(p).unten))} bis ${K.zielgewicht(p).normBis} kg. Mit Krafttraining sind es eher ${K.zielgewicht(p).von} bis ${K.zielgewicht(p).bis} kg.</p>`;
  if (S.etappe?.ziel === ziel) return ''; const u = ET.pruefeZiel(ziel, p); if (u.nein) return kasten(u.nein);
  const s = ET.stand(ET.setze(S.etappe, ziel, { m: p.kg, gewichte: kgEt(), heute: h }), V.et.fehlt.kg ? [] : kgEt(), h), n = s.offen.length, satz = etMass() || etLage()?.art === 'phase' || ET.passt(s.r, etPhase()) ? '' : ET.PHASENSATZ[etPhase()];
  return `<section class="tafel etappe"><b class="ettitel">${n > 12 ? 'Kleine Etappen' : `${s.da.length ? 'Noch ' : ''}${mehrzahl(n, 'Etappe', 'Etappen')}`}</b>${etWeg(s)}<span class="etsatz">${etNb(`${n > 1 ? `Die ${s.da.length ? 'nächste' : 'erste'} geht bis ${fmt(s.naechste, 1)} kg.` : 'Der Weg ist kurz, eine Etappe reicht.'}${u.dazu ? ` ${u.dazu}` : ''}`)}</span></section>${satz ? kasten(satz) : ''}`;
}
function etListe({ s, art, ruht }) {
  const z = (art, bild, kg, t) => `<li class="r ${art}">${bild}<span class="t">${fmt(kg, 1)} kg${t ? `<span>${t}</span>` : ''}</span></li>`, da = s.da.slice(-12), o = art === 'leicht' ? [] : ET.vorne(s), viel = o.length > 5; if (!da.length && !o.length) return '';
  return `<section class="block"><h2>Deine Etappen</h2><ul class="liste etliste">${da.map(x => z('da', sym('haken'), x.kg, x.d === iso() ? 'heute geschafft' : `geschafft ${ET.datum(x.d, iso())}`)).join('')}${o.map((kg, i) => viel && i > 2 && i < o.length - 1 ? i === 3 ? `<li class="r"><i></i><span class="t leise">${mehrzahl(o.length - 4, 'weitere Etappe', 'weitere Etappen')}</span></li>` : '' : z(i ? '' : 'jetzt', i === o.length - 1 ? sym('fahne') : '<i></i>', kg, i === o.length - 1 && i ? 'dein Wunschgewicht' : i ? '' : ruht ? 'wartet' : s.fast ? 'fast geschafft' : `${s.klein != null ? 'nächster kleiner Schritt, ' : ''}noch ${fmt(Math.abs(s.m - kg), 1)} kg im Mittel`)).join('')}</ul>
    ${s.hinten > 2 || s.fertig && Math.abs(s.weg) > 2 ? '<button class="knopf zwei" style="margin-top:12px" data-a="etappe-neu">Ab heute neu einteilen</button>' : ''}</section>`;
}
// Ohne eigene Angabe zählen die Trainingstage aus dem Plan
const geuebt = () => S.plan.wunsch ? S.plan.wunsch.stufe === 'geuebt' : alleW().filter(w => w.ende && !w.start0).length >= 50;
const persVoll = p => p && { ...p, sport: p.sport ?? S.plan.tage.length, geuebt: geuebt() };
// Der gelernte Verbrauch ist der Start. Ändern sich Schritte oder Trainings, wandert er um den Unterschied mit.
function startKcal(p) {
  const f = K.formel(persVoll(p)), a = S.einst.person; if (!S.verb?.kcal) return f;
  const vorher = a?.schritte && p?.schritte ? K.formel(persVoll({ ...p, schritte: a.schritte, sport: a.sport, hart: a.hart, baby: a.baby })) : null; return S.verb.kcal + (f && vorher ? f - vorher : L.babyPlus(p) - L.babyPlus(a));
}
// Krankheit und Urlaub ohne Einträge verfälschen den Verbrauch: Diese Tage fehlen, und der Gewichtstrend wird davor und danach getrennt gerechnet
// In Schwangerschaft und Stillzeit und eine Woche danach lernt die App nichts aus Essen und Gewicht
// Tage, an denen nach eigener Angabe etwas fehlt, zählen nicht
const verbrauchFuer = p => { const weg = PS.ohneLernen(S.pausen, d => !!S.f.get(d)?.length), ohne = L.istBaby(p) || baby() ? '9999' : /^\d{4}-\d\d-\d\d$/.test(p?.babyBis) ? L.plus(p.babyBis, 7) : '', da = d => d > ohne && !weg.some(x => d >= x.von && d <= x.bis); return K.verbrauch({ tage: [...S.f.keys()].filter(d => d >= L.plus(iso(), -40) && da(d) && !fehltWas(d)).map(d => { const ess = tagesSumme(d).kcal; return { d, ess, kcal: ess - bonus(d) }; }), gewichte: weg.length || ohne ? S.kg.filter(x => da(x.d)) : S.kg, start: startKcal(p), startSd: S.verb?.sd || 250, heute: iso(), wechsel: [...K.wechselTage(S.einst, S.suppl.l), ...weg.flatMap(x => [x.von, L.plus(x.bis, 1)])] }); };
const SICHER = { gut: 'gut gemessen', mittel: 'wird genauer', niedrig: 'noch grob geschätzt' };
function verbrauchTafel() {
  if (ohneKcal()) return ''; const v = verbrauchFuer({ ...S.einst.person, kg: kgJetzt() || S.einst.person?.kg }); if (!v.kcal || baby()) return '';
  return `<section class="tafel" style="margin-bottom:18px"><div class="zeile"><h2>Dein Verbrauch</h2><span class="marke">${SICHER[v.sicher]}</span></div><p><span class="gross">${fmt(Math.round(v.kcal / 10) * 10)}</span> <span class="leise">kcal am Tag</span></p><p class="leise klein" style="margin-top:8px">${v.gemessen ? 'Gerechnet aus dem, was du isst, und wie sich dein Gewicht bewegt.' : 'Startwert. Mit sieben Tagen Essen und drei Mal Wiegen rechnet die App deinen echten Verbrauch aus.'}</p>${S.einst.ziel ? '<button class="knopf zwei kl auto" style="margin-top:12px" data-a="blatt" data-w="checkin">Wochen-Check-in</button>' : ''}</section>`;
}
function vEssen() {
  const h = iso(), t = Array.from({ length: 14 }, (_, i) => { const d = L.plus(h, i - 13); return { d, ...tagesSumme(d) }; }), z = S.einst.ziel, da = t.filter(x => x.kcal > 0), voll = da.filter(x => x.d !== h), mit = voll.length ? voll : da, m = k => mit.reduce((a, x) => a + x[k], 0) / (mit.length || 1), zm = k => z && mit.reduce((a, x) => a + zielAm(x.d)[k], 0) / (mit.length || 1);
  if (!mit.length) return `${verbrauchTafel()}<section class="tafel"><p>In den letzten 14 Tagen ist nichts eingetragen.</p></section>`;
  if (ohneKcal()) return `<h2>Letzte 14 Tage</h2><div class="balken" style="margin-top:14px">${balken('Eiweiß im Schnitt', m('e'), jungEiweiss(), 'var(--blau)')}</div>${mitListe('naehrschnitt', naehrSchnitt)}`;
  return `${verbrauchTafel()}<h2>Letzte 14 Tage</h2><p style="margin-top:8px"><span class="gross">${fmt(m('kcal'))}</span> <span class="leise">kcal pro Tag im Schnitt aus ${mehrzahl(mit.length, 'Tag', 'Tagen')}${voll.length && da.length > voll.length ? ', ohne heute' : ''}</span></p>${B.saeulen('kcal', t.map(x => ({ d: x.d, v: x.kcal, z: zielAm(x.d)?.kcal, g: grundZiel(x.d)?.kcal })), { b: breite(), ziel: z?.kcal })}${z ? '<p class="leise klein">Kräftig: höchstens 10 % vom Ziel entfernt.</p>' : ''}
    <div class="balken" style="margin-top:18px">${balken('Eiweiß im Schnitt', m('e'), zm('e'), 'var(--blau)')}${balken('Kohlenhydrate im Schnitt', m('k'), zm('k'), 'var(--gelb)')}${balken('Fett im Schnitt', m('f'), zm('f'), 'var(--rot)')}</div>${mitListe('naehrschnitt', naehrSchnitt)}`;
}

/* ==================== Coach ==================== */
function coach() {
  return `<div class="kopf"><h1>Coach</h1>${einstKnopf()}</div><p style="margin-bottom:16px">Die App schreibt den Text, deine Claude-App antwortet. So läuft alles über dein eigenes Konto.</p>${jugend() ? '<div class="hinweis" style="margin-bottom:12px">Claude ist für Erwachsene gedacht. Mach das hier zusammen mit deinen Eltern.</div>' : ''}
    <ul class="liste">${Object.entries(C.THEMEN).filter(([k]) => k !== 'essensplan' || !ohneKcal()).map(([k, t]) => `<li><button class="r" data-a="coach" data-w="${k}"><span class="t">${t.titel}<span>${t.kurz}</span></span>${sym('weiter', 's')}</button></li>`).join('')}${zeileKnopf('auswaerts', 'Auswärts gegessen', 'Kurz beschreiben, Claude schätzt', 'data-t="text"')}</ul>
    <button class="knopf zwei" style="margin-top:16px" data-a="blatt" data-w="einfuegen">Antwort von Claude einfügen</button>`;
}
function coachText(art, wunsch, gesamt) {
  if (art === 'auswaerts') return AW.text({ was: wunsch, ...gesamt });
  const h = iso(), ab = L.plus(h, -91), v = L.volumen(alleW(), L.plus(h, -6), h, UM), z = S.einst.ziel, g = L.glatt(S.kg).filter(x => x.d >= ab), e = (l => l.length > 1 && l[0].i === 0 ? l.slice(1) : l)(Array.from({ length: 7 }, (_, i) => ({ i, ...tagesSumme(L.plus(h, -i)) })).filter(x => x.kcal)), o = ohneKcal();
  return jungText(C.text(art, {
    wunsch, gesamt, heute: h, plan: C.planText(S.plan, UM, voll), leistung: (g => C.leistungText(g.ws, g.map, S.kg, voll, ab))(O.getrennt(alleW(), UM, S.einst.orte)), geraete: art === 'plan' && nurKoerper() ? C.geraeteListe(da().filter(u => u.ohne), voll, 'Ich trainiere ohne Geräte, nur mit dem eigenen Körper. Diese Übungen kennt meine App') : C.geraeteListe(da(), voll),
    phase: S.zyk.an && S.zyk.start ? (p => p.b ? `Gerade ist ${p.art === 'pause' ? 'Trainingspause' : `Wiedereinstieg nach einer Pause, Ziel ${reserveZiel(p.rir)}`}. Danach geht es mit Woche ${p.nr} von ${p.von} weiter.` : `Diese Woche ist Woche ${p.nr} von ${p.von} (${T.PHASEN[p.art].name}), Ziel ${reserveZiel(p.rir)}.`)(phaseAm(h)) : '', baby: baby() ? String(S.einst.person.baby) === '4' ? 'still' : 'schwanger' : '', modus: K.MODI[S.einst.modus]?.name, momentum: (m => m.wert == null ? '' : `${m.wert} von 100 (Volumen ${m.volumen.wert ?? '–'}, Progression ${m.progression.wert ?? '–'}, Körpergewicht ${m.gewicht.wert ?? '–'})`)(momentumJetzt()),
    ziel: z ? `${z.kcal} kcal, ${z.e} g Eiweiß, ${z.k} g Kohlenhydrate, ${z.f} g Fett` : '2500 kcal, 140 g Eiweiß',
    zeit: S.einst.zeit, ss: !ssDarf() ? 'nie' : S.einst.ss && S.einst.zeit ? 'ja' : 'nein', suppl: SU.coachZeile(S.suppl, supplJung()), pause: PS.coachZeile(S.pausen, h),
    volumen: Object.entries(v).map(([m, n]) => `${MUSKELN[m][0]} ${fmt(n, 1)}`).join(', '),
    aktiv: Array.from({ length: 7 }, (_, i) => aktAm(L.plus(h, -i))).flat().map(a => `${AK.ARTEN[a.art][0]} ${a.min} Minuten`).join(', '),
    essen: e.length && o ? `im Schnitt ${fmt(e.reduce((a, x) => a + x.e, 0) / e.length)} g Eiweiß pro Tag` : e.length ? `im Schnitt ${fmt(e.reduce((a, x) => a + x.kcal, 0) / e.length)} kcal und ${fmt(e.reduce((a, x) => a + x.e, 0) / e.length)} g Eiweiß pro Tag${z ? `, Ziel ${z.kcal} kcal und ${z.e} g${(d => Math.abs(d - z.kcal) < 10 ? '' : ` (neu, an diesen Tagen im Schnitt noch ${fmt(d)} kcal)`)(e.reduce((a, x) => a + grundZiel(L.plus(h, -x.i)).kcal, 0) / e.length)}` : ''}` : '',
    gewicht: g.length && jugend() < 2 ? `${fmt(g.at(-1).m, 1)} kg${g.length > 1 ? `, seit ${g[0].d} ${fmt(g.at(-1).m - g[0].m, 1)} kg` : ''}` : '',
  }), art);
}

/* ==================== Blätter (Unterseiten) ==================== */
const liste = l => `<ul class="liste">${l.join('')}</ul>`, zeileKnopf = (a, t, u = '', x = '') => `<li><button class="r" data-a="${a}" ${x}><span class="t">${t}${u ? `<span>${u}</span>` : ''}</span>${sym('weiter', 's')}</button></li>`;
const BL = {
  rueck: p => rbBlatt(p),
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
  // Mehrere Standorte: Schalter, Namen und wer sie noch nicht beantwortet hat, danach die Frage, wo bisher trainiert wurde
  orte() {
    const o = S.einst.orte, an = !!o?.an, l = o?.l || [], e = ortRaumDa => Object.entries(ortRaumDa?.ersatz || {});
    return { t: 'Mehrere Standorte', r: `<label class="schalter"><span>An mehreren Standorten trainieren<br><small class="leise">Vor dem Training fragt die App, wo du bist</small></span><input type="checkbox" data-i="orte" ${an ? 'checked' : ''}></label>${!an ? `<p class="leise" style="margin-top:12px">Dieselbe Maschine ist in jedem Studio anders. Mit mehreren Standorten merkt sich die App Gewichte, Höchstgewicht und Verlauf der Maschinen getrennt. Dein Plan bleibt für alle gleich.</p>${orteDa() ? '<p class="leise klein" style="margin-top:8px">Deine Standorte und ihre Gewichte bleiben gespeichert, auch wenn das hier aus ist.</p>' : ''}` : `
      <section class="block"><h2>Deine Standorte</h2><div class="stapel">${l.map((x, i) => `<div class="zeile ortzeile">${feld(`Standort ${i + 1}`, 'ortname', x.n, `data-id="${esc(x.id)}" maxlength="30" autocomplete="off" placeholder="${['z. B. Fulda', 'z. B. Frankfurt', 'z. B. zu Hause', 'z. B. Urlaub'][i]}"`)}${l.length > 2 && i ? `<button class="rund voll" data-a="ort-weg" data-id="${esc(x.id)}" aria-label="Standort ${i + 1} entfernen">${sym('tonne')}</button>` : ''}</div>`).join('')}${l.length < O.HOECHSTENS ? `<button class="knopf zwei kl auto" data-a="ort-dazu">${sym('plus', 's')}Standort hinzufügen</button>` : ''}</div></section>
      ${bisherige().length ? `<section class="block"><h2>Bisherige Trainings</h2><ul class="liste">${zeileKnopf('blatt', 'Wo hast du bisher trainiert?', o.gefragt ? ortVerteilung() : 'Noch nicht beantwortet', 'data-w="ortbisher"')}</ul></section>` : ''}
      ${l.some(x => e(S.orte[x.id]).length) ? `<section class="block"><h2>Ersatz an einem Standort</h2><ul class="liste">${l.flatMap(x => e(S.orte[x.id]).map(([a, b]) => `<li class="r"><span class="t"><b>${esc(U(b).name)}</b><span>in ${esc(ortHeisst(x.id))} statt ${esc(U(a).name)}</span></span><button class="rund" data-a="ort-ersatzweg" data-id="${esc(x.id)}" data-w="${esc(a)}" aria-label="Ersatz entfernen">${sym('kreuz')}</button></li>`)).join('')}</ul></section>` : ''}
      <p class="leise klein" style="margin-top:16px">Kurzhanteln, Langhanteln und Übungen ohne Geräte zählen überall gemeinsam. Sätze pro Muskel und dein Zyklus auch.</p>`}`, f: '<button class="knopf" data-a="orte-fertig">Fertig</button>' };
  },
  ortbisher() {
    const o = S.einst.orte, l = bisherige();
    return { t: 'Wo hast du bisher trainiert?', r: `<p class="leise">Das weißt nur du. Danach vergleicht die App jede Maschine nur mit demselben Studio. ${mehrzahl(l.length, 'Training', 'Trainings')} ${l.length === 1 ? 'ist' : 'sind'} schon eingetragen.</p><div class="stapel" style="margin-top:18px">${o.l.map(x => `<button class="knopf zwei" data-a="ort-alles" data-w="${esc(x.id)}">Alles in ${esc(ortHeisst(x.id))}</button>`).join('')}<button class="knopf zwei" data-a="blatt" data-w="ortliste">Verschieden, ich ordne zu</button></div>` };
  },
  ortliste() {
    const o = S.einst.orte;
    return { t: 'Trainings zuordnen', r: `<p class="leise">Tippe bei jedem Training an, wo du warst. Es wird sofort gespeichert.</p><ul class="liste ortliste">${bisherige().map(w => `<li><p><b>${esc(w.name)}</b> <span class="leise">${L.langDatum(w.datum)}</span></p><div class="chips um">${o.l.map(x => chip('ort-w', x.id, esc(ortHeisst(x.id)), O.vonW(w, o) === x.id, `data-id="${esc(w.id)}"`)).join('')}</div></li>`).join('')}</ul>`, f: '<button class="knopf" data-a="ortliste-ok">Fertig</button>' };
  },
  ort(p) {
    const o = S.einst.orte, da = p.id2 ? O.vonW(S.w.get(p.id2), o) : ortJetzt(), wann = x => (d => d ? `Zuletzt ${L.relativ(d)}` : 'Hier war noch kein Training')(bisherige().find(w => O.vonW(w, o) === x)?.datum);
    return { t: p.id2 || p.d && p.d !== iso() ? 'Wo hast du trainiert?' : p.laeuft ? 'Standort wechseln' : 'Wo trainierst du heute?', r: `<div class="ortwahl">${o.l.map(x => `<button class="wahl" data-a="ort-nimm" data-w="${esc(x.id)}" aria-pressed="${x.id === da}"><span><b>${esc(ortHeisst(x.id))}</b><small>${wann(x.id)}</small></span></button>`).join('')}</div>${p.laeuft ? '<p class="leise klein" style="margin-top:14px">Fertige Sätze bleiben, wie sie sind. Offene Übungen bekommen die Gewichte vom neuen Standort.</p>' : ''}` };
  },
  quellen: () => ({ t: 'Datenquellen', r: `<div class="stapel"><p><b>Lebensmittelliste:</b> Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, DOI 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.</p><p><b>Barcodes und Marken:</b> Open Food Facts, Lizenz ODbL 1.0. Freiwillige pflegen die Daten ein, deshalb können Werte falsch sein. Beim Scannen und bei der Online-Suche geht die Nummer oder das Suchwort an Open Food Facts, dazu wie bei jeder Internetseite deine IP-Adresse. Fehlen bei einem früher gescannten Produkt Werte, fragt die App dort einmal nach. Deine Einträge gehen nie mit.</p><p><b>Kalorienziel:</b> Startwert nach Mifflin-St Jeor für Erwachsene und Schofield für 10 bis 17 Jahre, dazu Schritte und Trainings. Die Formel rechnet absichtlich etwas vorsichtig, weil man beim Eintragen leicht etwas vergisst. Danach rechnet die App mit deinem Essen und deinem Gewichtstrend, 7.700 kcal je Kilogramm. Die erste Woche nach einem neuen Ziel oder dem Start mit Kreatin zählt beim Gewicht nicht mit, weil sich da vor allem Wasser ändert. Richtwert für Fett: Deutsche Zeitschrift für Sportmedizin, September 2020.</p><p><b>Unter 18:</b> Training nach der amerikanischen Fachgesellschaft NSCA (Faigenbaum und andere 2009) und den amerikanischen Kinderärzten (Stricker und andere 2020). Kein Kalorienziel unter 16 und nie ein Defizit unter 18, weil Diäten in der Jugend öfter zu Essstörungen führen (Golden und andere 2016, Pediatrics) und häufiges Wiegen vor allem Mädchen belastet (Pacanowski und andere 2015). Energie, Eiweiß und Trinken nach der Deutschen Gesellschaft für Ernährung und Desbrow und anderen 2014. Wie viele Wiederholungen übrig bleiben, ist eine vorsichtige Festlegung, dazu gibt es für Kinder keine Studie.</p><p><b>Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren:</b> Richtwerte der Deutschen Gesellschaft für Ernährung, der Weltgesundheitsorganisation, der EFSA und der EU-Verordnung 1169/2011. Mehr steht dort, wenn du einen Wert antippst.</p><p><b>Supplemente, Krankheit und Pause:</b> Die Quellen stehen direkt auf den Seiten.</p><p><b>Trainingssteuerung:</b> Maximalkraft nach Epley, Wiederholungen in Reserve zählen mit. Eine leichte Woche etwa alle fünf bis sechs Wochen ist im Kraftsport üblich (Rogerson und andere 2024, Sports Medicine Open). Mehr Muskeln durch einen Deload sind nicht belegt, eine ganze Woche Pause kostete etwas Kraft (Coleman und andere 2024, PeerJ). Dass die Reserve erst kurz vor der leichten Woche sinkt, ist eine Praxisregel. Bis zum Muskelversagen zu trainieren brachte im Schnitt nicht verlässlich mehr (American College of Sports Medicine 2026). Mehr Wiederholungen bringen ähnlich viel wie mehr Gewicht (Plotkin und andere 2022, PeerJ). Mehr als eine Minute Satzpause bringt beim Muskelaufbau einen kleinen Vorteil, ab 90 Sekunden ist kaum noch ein Unterschied messbar (Singer und andere 2024, Frontiers in Sports and Active Living). Für volle Kraft gibt die App 2 bis 3 Minuten vor. Zum Aufwärmen reichen leichte Sätze derselben Übung (Iversen und andere 2021, Sports Medicine). 40 und 80 % vom Trainingsgewicht mit je sechs Wiederholungen machten die ersten schweren Sätze etwas schneller (Ribeiro und andere 2021, Journal of Men’s Health).</p><p><b>Krafttest für neue Geräte:</b> Kein Maximalversuch, jeder Satz endet mit Reserve. Umgerechnet wird nach Epley. Solche Formeln waren an Bein- und Brustpresse mit fünf Wiederholungen am genauesten, mehr als zehn sollten es dafür nicht sein (Reynolds und andere 2006, Journal of Strength and Conditioning Research, untersucht wurde bis zum Muskelversagen). Erstes Gewicht, Schritte und Reserve im Test sind vorsichtige Festlegungen dieser App. <a href="https://www.unm.edu/~rrobergs/478RMStrengthPrediction.pdf" target="_blank" rel="noopener noreferrer">Zur Studie</a></p><p><b>Aktivitäten:</b> Compendium of Physical Activities 2024. Vom zusätzlichen Verbrauch bleiben im Schnitt nur 72 % übrig, weil der Körper anderswo spart (Careau und andere 2021, Current Biology). Die Anteile von 50 und 75 % sind eine Faustregel.</p><p><b>Phasen:</b> Aufbau mit kleinem Überschuss (Iraki und andere 2019, Sports), Abnehmen mit etwa einem halben Prozent Gewicht pro Woche. Das ist das sanfte Ende der 0,5 bis 1 % aus Helms und anderen 2014. Die Obergrenze beim Körperfett folgt Gallagher und anderen 2000 (American Journal of Clinical Nutrition), die übrigen Grenzen sind übliche Praxisregeln.</p>${K.QUELLEN.map(([t, x]) => `<p><b>${t}:</b> ${x}</p>`).join('')}<p><b>Körperfett:</b> Der erste Vorschlag kommt aus der Formel von Deurenberg und anderen 1991 (British Journal of Nutrition), sie liegt im Schnitt gut vier Prozentpunkte daneben. Die Beschreibungen und Figuren sind Anhaltspunkte. Bei den Figuren bleibt die Muskelmasse gleich, Gewicht und Bauchumfang passen zum Körperfett (Formel der US Navy, Hodgdon und Beckett 1984). Der normale Bereich folgt Gallagher und anderen 2000.</p><p><b>Figuren:</b> MakeHuman, Lizenz CC0, für diese App umgerechnet.</p><p><b>Befinden und Muskelkater:</b> Je näher am Versagen, desto mehr Ermüdung und Muskelkater (Refalo und andere 2023, Sports Medicine Open). Ab welchem Wert die App mehr Reserve lässt, ist eine Praxisregel.</p><p><b>Urlaub und Krankheit:</b> Wie lange du nach einem Infekt wartest, folgt der Deutschen Herzstiftung 2023 und dem IOC-Konsens 2022, der sanfte Anfang nach langer Pause CSCCa und NSCA 2019. Die genauen Zahlen für Sätze, Gewicht und Reserve sind daraus abgeleitet.</p><p><b>Dauer und Zeit pro Training:</b> Die Dauer ist aus Sätzen, Pausen, Wegen und Aufwärmen geschätzt und passt sich nach drei Trainings deinem Tempo an. Reicht die Zeit nicht, hält die App möglichst vier Sätze pro Muskel und Woche und kürzt Pausen nie unter 90 Sekunden (Iversen und andere 2021, Sports Medicine; Singer und andere 2024). Wird es bei einem Muskel weniger, steht das beim Plan. Supersätze sparten in 19 Studien gut ein Drittel der Zeit bei gleich vielen Wiederholungen, solange es verschiedene Muskeln waren. Sie strengen mehr an, und nur drei der Studien liefen über Wochen (Übersicht von 2025, Sports Medicine, PMC12011898).</p><p><b>Ohne Geräte:</b> Mit leichten Gewichten und vielen Wiederholungen wachsen Muskeln ähnlich gut, für die reine Kraft sind schwere besser (Lopez und andere 2021, Medicine &amp; Science in Sports &amp; Exercise). Beim Liegestütz drückst du etwa 64 % deines Gewichts, auf den Knien etwa 49 % (Ebben und andere 2011, Journal of Strength and Conditioning Research).</p><p><b>Etappen und auswärts essen:</b> Wer ein kleines Zwischenziel schaffte, schaffte eher auch das nächste (Uetake und Yang 2020, Arbeitspapier). Dass man damit am Ende mehr abnimmt, ist nicht bewiesen. Beim Essen im Restaurant kommen die Nährwerte aus der Lebensmittelliste, die Portionen sind geschätzt.</p><p><b>Plan nach Wunsch:</b> American College of Sports Medicine 2026, Pelland und andere 2026 (Sports Medicine), Remmert und andere 2025 (Vorabveröffentlichung).</p><p><b>3D-Figur und Übungstexte:</b> für diese App gemacht.</p><p><b>Barcode-Leser:</b> zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). <b>Schrift:</b> Saira (SIL OFL 1.1).</p><p>Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste eines Studios.</p></div>` }),
  ziel() {
    const p = V.pers ||= persNeu(), j = JU.stufe(p.alter); if (ohneKcal(p)) return jungZiel(p);
    return { t: 'Ziel und Kalorien', r: `<div class="stapel"><div class="segment">${[['m', 'Mann'], ['w', 'Frau']].map(([k, t]) => `<button data-a="pers" data-k="g" data-w="${k}" aria-pressed="${p.g === k}">${t}</button>`).join('')}</div>
      <div class="paar">${zahlfeld('Alter', 'pers', p.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'pers', p.cm, 'data-k="cm"')}</div><div class="paar">${zahlfeld('Körpergewicht in kg', 'pers', p.kg, 'data-k="kg"')}${j || L.istBaby(p) ? '' : zahlfeld('Körperfett in %', 'pers', p.kfa, 'data-k="kfa" placeholder="wenn bekannt"')}</div>${j || L.istBaby(p) ? '' : zahlfeld('Bauchumfang in cm, zwischen Rippen und Hüfte', 'pers', p.bauch, 'data-k="bauch" placeholder="wenn bekannt"')}${p.alter < 18 || L.istBaby(p) ? '' : '<button class="knopf zwei kl auto" data-a="kfas-auf" data-w="ziel">Körperfett schätzen</button>'}
      ${L.istBaby(p) || p.g === 'w' && !(p.alter < 14 || p.alter > 55) ? `<div class="feld"><span>Schwanger oder stillend?</span><div class="chips um">${[['', ['Nein']], ...Object.entries(L.BABY)].map(([k, [t]]) => chip('pers', k, t, (L.istBaby(p) ? String(p.baby) : '') === k, 'data-k="baby"')).join('')}</div></div>` : ''}${L.vorBaby(p) ? `${zahlfeld('Gewicht vor der Schwangerschaft in kg', 'pers', p.kgVor, 'data-k="kgVor" placeholder="wenn bekannt"')}<p class="leise klein">Damit rechnet die App deine Kalorien. Ohne Angabe nimmt sie dein Gewicht von heute, dann kommt etwas zu viel heraus.</p>` : ''}${L.istBaby(p) ? `<div class="hinweis"><p>${['essen', 'training', 'arzt'].map(k => K.babyText(p)[k]).join('</p><p style="margin-top:8px">')}</p></div>` : ''}
      <div class="feld"><span>Schritte am Tag, im Schnitt</span><div class="chips um">${L.SCHRITTE.map(([n, t]) => chip('pers', n, t, L.schrittStufe(p.schritte) === n, 'data-k="schritte"')).join('')}</div></div>
      <div class="feld"><span>Trainings pro Woche</span><div class="chips um">${[0, 1, 2, 3, 4, 5, 6].map(n => chip('pers', n, n === 6 ? '6 oder mehr' : n, Math.min(6, p.sport ?? S.plan.tage.length) === n, 'data-k="sport"')).join('')}</div></div>
      <label class="schalter"><span>Körperlich harte Arbeit<br><small class="leise">Zum Beispiel auf dem Bau oder in der Pflege</small></span><input type="checkbox" data-i="hart" ${p.hart ? 'checked' : ''}></label></div>
      <section class="block"><h2>Dein Ziel</h2><div id="modi">${modi()}</div></section>
      <div id="zielwerte" class="block">${zielwerte()}</div>${j ? jungSchalter() : ''}
      <label class="schalter" style="margin-top:14px"><span>Ziel jede Woche anpassen<br><small class="leise">Der Check-in schlägt vor, du entscheidest</small></span><input type="checkbox" data-i="auto" ${S.einst.auto !== false ? 'checked' : ''}></label>`, f: '<button class="knopf" data-a="ziel-ok">Speichern</button>' };
  },
  checkin() {
    if (baby()) return { t: 'Wochen-Check-in', r: `<p>${BABYPAUSE} ${K.babyText().ziel}</p>`, f: '<button class="knopf zwei" data-a="zu">Schließen</button>' };
    const h = iso(), kp = PS.checkAb(S.pausen, h), jetzt = S.einst.auto === false ? kp == null && K.checkinFaellig(S.check, h, '2000-01-01') : checkFaellig(h), c = V.check = checkinRechnen(), d = c.neu ? c.neu.kcal - (c.alt?.kcal || 0) : 0, e = S.einst.person?.alter && S.einst.person?.cm ? empfehlung() : null, w = c.phase = jetzt && e && e.modus !== S.einst.modus && !abgelehnt(e.modus) ? checkinRechnen(e.modus) : null, zurPhase = w?.neu && w.neu.modus === e.modus;
    const luecke = kp === '' || PS.krank(S.pausen, h) ? '' : K.fehltageText(K.fehltage({ hat: d => !!S.f.get(d)?.length && !fehltWas(d), heute: h, erster: [...S.f.keys()].sort()[0] || h, frei: d => !!PS.am(S.pausen, d) }));
    return { t: 'Wochen-Check-in', r: `${jetzt ? '' : `<div class="hinweis" style="margin-bottom:16px">${kp === '' || PS.krank(S.pausen, h) ? 'Solange du krank bist, macht der Check-in Pause. Dein Ziel bleibt, wie es ist.' : `Das ist ein Zwischenstand. ${checkTermin(h) > h ? `Der nächste Check-in ist am <b>${L.langDatum(checkTermin(h))}</b>, erst dann ändert sich dein Ziel.` : 'Für den Check-in braucht die App fünf Tage mit Essen.'}`}</div>`}<div class="stapel">${c.text.slice(0, jetzt && !(zurPhase && c.alt) ? 9 : c.v.einnahme ? 3 : 2).map(t => `<p>${esc(t)}</p>`).join('')}</div>${luecke ? `<div class="hinweis" style="margin-top:16px">${luecke}</div>` : ''}${c.neu && !zurPhase ? `<section class="tafel" style="margin-top:20px"><div class="wechsel"><div><p class="leise klein">Bisher</p><span class="gross">${c.alt ? fmt(c.alt.kcal) : '–'}</span></div>${sym('weiter')}<div><p class="leise klein">${jetzt ? 'Neu' : 'Stand heute'}</p><span class="gross" style="color:var(--gruen2)">${fmt(c.neu.kcal)}</span></div></div><ul class="uebersicht" style="margin-top:14px">${[['Eiweiß', 'e'], ['Kohlenhydrate', 'k'], ['Fett', 'f']].map(([t, k]) => `<li><span>${t}</span><span class="z">${c.alt ? `${c.alt[k]} → ` : ''}<b style="color:var(--text)">${c.neu[k]} g</b></span></li>`).join('')}</ul></section>` : ''}
      ${zurPhase ? `<section class="tafel phasenneu"><p class="leise klein">Zeit für die nächste Phase</p><h2>${K.MODI[S.einst.modus].name} ${sym('weiter', 's')} ${K.MODI[e.modus].name}</h2><p>${esc(e.text)}</p><div class="wechsel" style="margin-top:16px"><div><p class="leise klein">Bisher</p><span class="gross">${c.alt ? fmt(c.alt.kcal) : '–'}</span></div>${sym('weiter')}<div><p class="leise klein">Neu</p><span class="gross" style="color:var(--gruen2)">${fmt(w.neu.kcal)}</span></div></div><p class="leise" style="margin-top:10px">${makroText(w.neu)}</p></section>${kfaFehlt() ? kfaKnopf('', 'style="margin-top:14px"') : ''}` : e ? `<p class="leise" style="margin-top:18px">${esc(e.text)}</p>${kfaFehlt() ? kfaKnopf('', 'style="margin-top:12px"') : ''}` : `<div class="hinweis" style="margin-top:18px">Mit Alter und Größe sagt dir die App auch, wann sich ein anderes Ziel lohnt.<button class="knopf zwei kl" data-a="blatt" data-w="ziel">Eintragen</button></div>`}
      ${S.check?.liste?.length ? `<section class="block"><h2>Frühere Check-ins</h2><ul class="liste">${[...S.check.liste].reverse().slice(0, 12).map(x => `<li class="r"><span class="t"><b class="wann">${L.langDatum(x.d)}</b><span>Verbrauch etwa ${fmt(x.v)} kcal</span></span><span class="w">${fmt(x.kcal)}<small>kcal Ziel</small></span></li>`).join('')}</ul></section>` : ''}`,
      f: c.neu && !jetzt ? '<button class="knopf zwei" data-a="zu">Schließen</button>' : c.neu && zurPhase ? `<div class="stapel"><button class="knopf" data-a="checkin-ok" data-w="phase">Zu ${K.MODI[e.modus].name} wechseln</button><button class="knopf zwei" data-a="checkin-ok" data-w="neu">${c.modus === S.einst.modus ? `Bei ${K.MODI[c.modus].name} bleiben` : `Lieber ${K.MODI[c.modus].name}`}, ${fmt(c.neu.kcal)} kcal</button></div>` : c.neu ? `<div class="stapel"><button class="knopf" data-a="checkin-ok" data-w="neu">${d ? 'Neues Ziel übernehmen' : 'Passt, weiter so'}</button>${d || !c.alt ? '<button class="knopf zwei" data-a="checkin-ok" data-w="alt">Beim alten Ziel bleiben</button>' : ''}</div>` : '<button class="knopf" data-a="blatt" data-w="ziel">Ziel eintragen</button>' };
  },
  form(p) {
    const f = V.form, ueb = p.laeuft ? S.aktiv.ueb : startTag(p.id).ueb, alle = BF.muskeln(ueb, U), zeig = p.alle ? alle : alle.filter((k, i) => i < 3 || f.k[k] > 0);
    return { t: 'Wie geht’s dir heute?', r: `<div class="befinden" role="group" aria-label="Wie fühlst du dich?">${BF.STUFEN.map((s, i) => `<button data-a="form-b" data-w="${i}" aria-pressed="${f.b === i}"><i style="--h:${i + 1}"></i>${s.n}</button>`).join('')}</div>
      ${f.b === 0 ? '<p class="leise klein" style="margin-top:12px">Bist du krank oder hast Fieber, lass das Training heute ausfallen.</p>' : ''}
      <section class="block"><h2>Muskelkater</h2><p class="leise klein" style="margin:2px 0 6px">0 ist keiner, 10 ist so stark, dass jede Bewegung wehtut.</p>${zeig.map(k => `<label class="kater"><span>${BF.TEIL[k][0]}</span><input type="range" min="0" max="10" step="1" value="${f.k[k] || 0}" data-i="kater" data-k="${k}"><output>${f.k[k] || 0}</output></label>`).join('')}${zeig.length < alle.length ? '<button class="knopf leer kl auto" data-a="form-mehr">Weitere Muskeln</button>' : ''}</section>
      <div id="formwirkung">${formWirkung(ueb)}</div>`, f: `<button class="knopf" data-a="form-ok">${p.laeuft ? 'Übernehmen' : 'Training starten'}</button>` };
  },
  aktiv() {
    const a = V.akt ||= { d: iso(), art: S.akt.at(-1)?.art || 'laufen', stufe: 1, min: 60 }, b = aktRechnen(a);
    return { t: 'Aktivität eintragen', r: `<div class="stapel"><div class="feld"><span>Was hast du gemacht?</span><div class="chips um">${Object.entries(AK.ARTEN).map(([k, [t]]) => chip('aktwert', k, t, a.art === k, 'data-k="art"')).join('')}</div></div>
      <div class="feld"><span>Wie anstrengend?</span><div class="chips um">${AK.STUFEN.map((t, i) => chip('aktwert', i, t, a.stufe === i, 'data-k="stufe"')).join('')}</div></div>
      <div class="paar">${zahlfeld('Minuten in Bewegung', 'aktmin', a.min)}${feld('Tag', 'aktd', a.d, `type="date" max="${iso()}"`)}</div>
      ${ohneKcal() ? '' : zahlfeld('Aktive kcal von Uhr oder Handy', 'aktkcal', a.hand, 'placeholder="wenn bekannt"')}</div><div id="aktinfo" style="margin-top:16px">${b}</div>
      <p class="leise klein" style="margin-top:14px">Zähl nur die Zeit, in der du dich bewegst, beim Skifahren also ohne Lift und Pause. Dein Krafttraining und deine üblichen Schritte sind schon eingerechnet.</p>`, f: '<button class="knopf" data-a="akt-ok">Eintragen</button>' };
  },
  planer() {
    const p = V.pl ||= { schritt: 0, ziele: [], tage: [], stufe: 'neu', ort: 'studio', ich: {} }, s = p.schritt, n = p.tage.length, hoechst = PL.hoechstens(n), weiter = (t, an = true) => `<button class="knopf" data-a="pl-schritt" data-r="1" ${an ? '' : 'disabled'}>${t}</button>`, zurueck = s ? '<button class="knopf zwei" data-a="pl-schritt" data-r="-1">Zurück</button>' : V.frisch ? '<button class="knopf zwei" data-a="plan-spaeter">Später, erst mal umsehen</button>' : '';
    const kopf = plPunkte(s), fuss = b => `<div class="stapel">${b}${zurueck}</div>`;
    if (s === 0) return { t: V.frisch ? 'Willkommen bei Training' : 'Trainingsplan nach Wunsch', r: `${kopf}${V.frisch ? `<section class="ich"><h2>Wer bist du?</h2>${segment('pl-ich', p.ich.g, [['m', 'Mann'], ['w', 'Frau']])}<div class="drei">${[['alter', 'Alter'], ['cm', 'Größe in cm'], ['kg', 'Gewicht in kg']].map(([k, t]) => zahlfeld(t, 'plich', p.ich[k], `data-k="${k}"`)).join('')}</div><p class="leise klein">Damit passen ${JU.stufe(p.ich.alter) ? 'Training und Essen' : 'Kalorien, Körperfett und Figur'} zu dir. Die Zahlen kannst du auch später eintragen.${p.ich.alter ? '' : ' Bist du unter 18, trag bitte dein Alter ein, dann passt die App Training und Essen an.'}</p></section>` : ''}<h2>An welchen Tagen trainierst du?</h2><p class="leise" style="margin:6px 0 14px">Tippe deine Tage an. ${JU.stufe(planAlter()) === 2 ? 'Zwei oder drei reichen, mit einem freien Tag dazwischen.' : 'Zwei bis vier sind für die meisten ideal.'}</p><div class="wt gross">${L.KURZ.map((k, i) => `<button data-a="pl-tag" data-w="${i}" aria-pressed="${p.tage.includes(i)}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div>
      <p style="margin-top:14px">${n ? `<b>${mehrzahl(n, 'Tag', 'Tage')} pro Woche.</b> ${n === 1 ? 'Das reicht für den Anfang. Mit zwei Tagen wirst du deutlich schneller stärker.' : n === 7 ? 'Lass mindestens einen Tag frei, Muskeln wachsen in der Pause.' : n <= 3 && PL.nebeneinander(p.tage) ? 'Du trainierst jedes Mal den ganzen Körper. Besser ist ein freier Tag dazwischen, wenn du das einrichten kannst.' : n <= 3 ? 'Du trainierst jedes Mal den ganzen Körper.' : `Oberkörper und Unterkörper wechseln sich ab${n === 5 ? ', am fünften Tag kommt der ganze Körper dran' : ''}.`}` : ''}</p>${V.frisch ? '<label class="knopf leer kl auto" style="margin-top:18px">Ich habe schon eine Sicherung<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label>' : ''}`, f: fuss(weiter(n ? 'Weiter' : 'Erst deine Tage antippen', n > 0 && n < 7)) };
    if (s === 'ziel') return { t: 'Dein Ziel', r: `${kopf}${plZiel(p)}`, f: fuss(weiter('Weiter')) };
    if (s === 'zeit') return { t: 'Wie viel Zeit hast du?', r: `${kopf}${zeitFrage(p)}`, f: fuss(weiter('Weiter')) };
    if (s === 1) return { t: 'Was ist dir wichtig?', r: `${kopf}<h2>Was soll zuerst wachsen?</h2><p class="leise" style="margin:6px 0 14px">${hoechst === 1 ? 'Bei einem Trainingstag geht ein Schwerpunkt.' : `Tippe bis zu ${hoechst} an, das Wichtigste zuerst.`} Oder lass alles frei, dann wird der ganze Körper gleichmäßig trainiert.</p><div class="plziele">${Object.entries(PL.ZIELE).map(([k, [t]]) => { const i = p.ziele.indexOf(k); return `<button data-a="pl-ziel" data-w="${k}" aria-pressed="${i >= 0}"><b>${t}</b>${i >= 0 ? `<i>${i + 1}</i>` : ''}</button>`; }).join('')}</div><p class="leise klein" style="margin-top:16px">Der Schwerpunkt kommt im Training zuerst dran und bekommt die meisten Sätze pro Woche. Alles andere bleibt dabei.</p>`, f: fuss(weiter(p.ziele.length ? 'Weiter' : 'Ganzen Körper gleichmäßig')) };
    if (s === 2) { const w = (k, v, t, u) => `<button class="wahl" data-a="pl-wert" data-k="${k}" data-w="${v}" aria-pressed="${p[k] === v}"><span><b>${t}</b><small>${u}</small></span></button>`; return { t: 'Noch zwei Fragen', r: `${kopf}<h2>Wie viel Erfahrung hast du?</h2>${w('stufe', 'neu', 'Neu dabei', 'Weniger als ein halbes Jahr oder nach langer Pause')}${w('stufe', 'geuebt', 'Geübt', 'Ich trainiere seit mindestens einem halben Jahr')}<section class="block"><h2>Wo trainierst du?</h2>${w('ort', 'studio', 'Im Fitnessstudio', 'Mit Geräten und Kabelzügen')}${w('ort', 'zuhause', 'Zu Hause', 'Mit Kurzhanteln und einer Bank')}${w('ort', 'ohne', 'Ohne Geräte', 'Nur dein Körper, dazu Stuhl, Tisch und Türrahmen')}</section><p class="leise klein" style="margin-top:16px">Hast du Schmerzen, eine Krankheit oder bist schwanger, sprich vorher mit deiner Ärztin oder deinem Arzt.</p>`, f: fuss(weiter(plWeiter(2, 1) === 3 ? 'Plan ansehen' : 'Weiter')) }; }
    if (s === 'menge') return { t: 'Wiederholungen und Sätze', r: `${kopf}${mengeFrage('bereich', p.ber ||= { von: 8, bis: 12, s: 0 }, !!JU.stufe(p.ich.alter), p.ort === 'ohne')}`, f: fuss(weiter('Plan ansehen')) };
    if (V.frisch && !JU.stufe(p.ich.alter)) p.ber ||= { von: 8, bis: 12, s: 0 };
    const wunsch = p.ber || S.einst.bereich, T = p.plan ||= mitBereichPlan(PL.erstelle(planWunsch(p), mitWunsch(wunsch)), wunsch, planWunsch(p).zeit), v = PL.saetzeJeTeil(T, UM), fok = new Set(p.ziele.flatMap(z => PL.ZIELE[z][1])), max = Math.max(...Object.values(v));
    const rest = Math.max(0, ...Object.keys(v).filter(k => !fok.has(k) && !(k === 'po' && fok.has('quads'))).map(k => v[k])), meist = p.ziele.every(z => PL.ZIELE[z][1].some(k => v[k] >= rest));
    return { t: 'Dein Plan', r: `${kopf}<p>${p.ziele.length ? `<b>${esc(p.ziele.map(z => PL.ZIELE[z][0]).join(', '))}</b> ${p.ziele.length > 1 ? 'kommen' : 'kommt'} zuerst${meist ? ` und ${p.ziele.length > 1 ? 'bekommen' : 'bekommt'} die meisten Sätze` : ' dran'}.` : 'Der ganze Körper wird gleichmäßig trainiert.'}</p>${zeitErgebnis(p, T)}${plStart(p)}${V.frisch && !JU.stufe(p.ich.alter) ? `<p class="leise klein" style="margin-top:12px">Du startest in Woche 1${p.ort === 'ohne' ? '' : ' mit 8 bis 12 Wiederholungen'}. Ändern kannst du das später unter Plan.</p>` : ''}${T.some(t => t.ueb.some(x => x.ss)) ? wasSs('p') : ''}
      ${T.map(t => `<section class="tafel" style="margin-top:12px"><div class="zeile"><h2>${L.TAGE[t.wtag]}</h2><span class="marke">${dauerText(t.ueb)}</span></div><p class="leise" style="margin:-8px 0 8px">${t.name}</p><ul class="uebersicht">${t.ueb.map((x, i) => `<li class="${ssKlasse(t.ueb, i)}"><span>${ssMarke(t.ueb, i)}${esc(U(x.id).name)}${x.f ? ' <i class="marke fok">Schwerpunkt</i>' : ''}</span><span class="z">${mehrzahl(x.s, 'Satz', 'Sätze')}</span></li>`).join('')}</ul></section>`).join('')}
      <section class="block"><h2>Sätze pro Woche</h2><p class="leise klein" style="margin-bottom:10px">Muskeln, die nur mithelfen, zählen halb.${fok.has('quads') && !fok.has('po') ? ' Der Po arbeitet bei fast allen Beinübungen voll mit, darum hat er hier so viele Sätze.' : ''}</p>${[...Object.entries(v).map(([k, x]) => [PL.TEILE[k][0], x, fok.has(k)]), ...Object.entries(PL.saetzeKlein(T, UM)).filter(([, x]) => x).map(([k, x]) => [PL.KLEIN[k][0], x])].map(([t, x, f]) => `<div class="cwoche"><span>${t}</span><div class="spur"><i style="width:${x / max * 100}%;background:${f ? 'var(--akzent)' : 'var(--linie2)'}"></i></div><span class="z">${fmt(x, 1)}</span></div>`).join('')}</section>
      ${JU.leicht(planAlter(), p.stufe) ? jungWarum() : ''}${p.ort === 'ohne' ? ohneGeraete(v, p.ziele, n, p.stufe) : ''}<section class="block"${JU.leicht(planAlter(), p.stufe) ? ' hidden' : ''}><h2>Warum so?</h2><div class="stapel"><p>Ab etwa zehn Sätzen pro Muskel und Woche wachsen Muskeln besonders gut, unter vier tut sich wenig. Darum bekommt dein Schwerpunkt am meisten, und der Rest fällt nicht zurück.</p><p>Bleibt an einem Tag Zeit übrig, kommen kleine Muskeln wie Waden und hintere Schulter dazu.</p><p>Was du zuerst trainierst, wird schneller stärker. Für das Wachstum allein ist die Reihenfolge egal.</p><p class="leise klein">Quellen: American College of Sports Medicine 2026, Pelland und andere 2026, Remmert und andere 2025.</p></div></section>`,
      f: `<div class="stapel"><button class="knopf" data-a="pl-ok">Diesen Plan nehmen</button>${zurueck}</div>`, immer: () => zeitHilft(p, T) };
  },
  zyklus() {
    const z = zykSicht(), ph = phaseAm(iso()); if (jugend() === 2) return { t: 'Wochenphasen', r: jungBand() }; const hier = z.an && z.start && !ph.b, ab = z.an && z.start ? wochenAb() : null;
    return { t: 'Wochenphasen', r: `${hier ? `<section class="tafel" style="margin-bottom:18px">${wochenKarte(ph)}</section>` : ''}<p class="leise">Dein Training läuft in Runden: ${baby() ? `${z.auf + 1} Wochen Training, in denen du nie ans Limit gehst, dann eine leichte Woche zum Erholen` : `${mehrzahl(z.auf - 1, 'normale Woche', 'normale Wochen')} mit ${z.rir.von} in Reserve, eine Woche Overreaching mit ${z.rir.bis}, eine Peak Week mit ${z.rir.peak} und eine Woche Deload zum Erholen`}. Gewicht und Wiederholungen passen sich von selbst an.</p><p class="leise" style="margin-top:8px">„${baby() ? 3 : 2} in Reserve“ heißt: Hör mit dem Satz auf, wenn du noch ${baby() ? 'drei' : 'zwei'} Wiederholungen schaffen würdest.</p><label class="schalter" style="margin-top:8px"><span>Wochenphasen nutzen</span><input type="checkbox" data-i="zyk-an" ${z.an ? 'checked' : ''}></label>
      ${z.an ? `<section class="block"><h2>${z.start ? 'Alle Wochen' : 'In welcher Woche bist du?'}</h2><p class="leise">${z.start ? 'Stimmt deine Woche nicht? Tippe auf die richtige. Die App fragt vorher nach.' : 'Fängst du gerade erst an, nimm Woche 1.'}</p>${ph.b && z.start ? `<div class="hinweis">${ph.art === 'pause' ? `${pausenName(ph.b)}: Der Zyklus steht still und geht danach mit Woche ${ph.nr} weiter.` : `Wiedereinstieg bis ${L.tagMonat(ph.b.einBis)}, danach kommt Woche ${ph.nr}. Tippst du hier eine Woche an, endet er.`}</div>` : ''}${folgeSicht().map((a, i) => `<button class="wahl" data-a="zyk-woche" data-w="${i}" aria-pressed="${!!hier && ph.nr - 1 === i}"><span><b>Woche ${i + 1}: ${T.PHASEN[a].name}</b><small>${reserveText(T.reserve(z, i))}${a === 'deload' ? ', weniger Sätze, leichter' : ''}</small></span>${hier && ph.nr - 1 === i ? '<span class="wtermin">jetzt</span>' : ab?.has(i + 1) ? `<span class="wtermin">ab ${L.tagMonat(ab.get(i + 1))}</span>` : ''}</button>`).join('')}</section>
      <section class="block">${klappe('zyka', '<b>Anpassen</b>', `${stellZeile(baby() ? 'Wochen Training' : 'Normale Wochen', 'zyk-auf', '', baby() ? z.auf + 1 : z.auf - 1)}${baby() ? `<p class="leise klein" style="margin-top:8px">${K.babyText(S.einst.person).training}</p>` : [['von', 'Reserve in normalen Wochen'], ['bis', 'Reserve beim Overreaching'], ['peak', 'Reserve in der Peak Week'], ['deload', 'Reserve im Deload']].map(([k, t]) => stellZeile(t, 'zyk-rir', k, z.rir[k])).join('')}${sachtPeak() && !baby() ? `<p class="leise klein" style="margin-top:8px">${S.einst.person?.alter >= 60 ? 'Ab 60' : 'Im ersten halben Jahr'} bleibt in der Peak Week eine Wiederholung in Reserve. Für Muskeln und Kraft muss niemand trainieren, bis gar nichts mehr geht.</p>` : ''}`)}${klappe('zykw', '<b>Warum so?</b>', `<div class="stapel"><p>Kraftsportler machen im Schnitt alle fünf bis sechs Wochen eine leichte Woche, damit sich die Müdigkeit nicht aufstaut.</p><p>Ganz ans Limit zu gehen bringt im Schnitt nicht sicher mehr Muskeln oder Kraft, als kurz davor aufzuhören. Darum trainierst du die meisten Wochen mit etwas Luft, und schwer wird es erst kurz vor der leichten Woche.</p>${z.rir.peak ? '' : '<p>Dass die Woche mit 0 in Reserve mehr bringt, ist nicht belegt. Wenn sie dir zu hart ist, stell sie unter Anpassen auf 1.</p>'}<p>Mehr Muskeln durch den Deload selbst sind nicht belegt. Er ist zum Erholen da. Ganz pausieren kostet etwas Kraft, darum trainierst du leicht weiter.</p><p class="leise klein">Quellen: Rogerson und andere 2024, American College of Sports Medicine 2026, Coleman und andere 2024.</p></div>`)}</section>` : ''}` };
  },
  // Aus dem laufenden Satz heraus: Welche Gewichte gibt es an diesem Gerät?
  gewger({ id }) {
    const u = U(id), g = S.gew[id] || {}, l = g.liste?.length ? g.liste : g.dazu || [];
    return { t: `Gewichte: ${esc(u.name)}`, r: `<p class="leise">${ARTEN[u.art].text}. Mit Plus und Minus springst du dann genau auf diese Gewichte.</p>
      <section class="block"><h2>Einzelnes Gewicht dazu</h2><p class="leise klein" style="margin-bottom:10px">Zum Beispiel 62,5, wenn du eine kleine Zusatzscheibe auflegst. Mehrere trennst du mit Leerzeichen.</p>
        <div class="gewneu">${feld('Gewicht in kg', 'gewdazu', V.gewdazu, 'inputmode="text" autocomplete="off" enterkeyhint="done"')}<button class="knopf auto" data-a="gew-dazu" data-id="${esc(id)}">Hinzufügen</button></div>
        ${l.length ? `<div class="chips um" style="margin-top:12px">${[...l].sort((a, b) => a - b).map(x => `<button class="chip" data-a="gew-raus" data-id="${esc(id)}" data-w="${x}" aria-label="${fmt(x, 2)} kg entfernen">${fmt(x, 2)} kg${sym('kreuz', 's')}</button>`).join('')}</div>` : ''}</section>
      <section class="block"><h2>Schritte am Gerät</h2><div class="paar drei">${zahlfeld('Kleinstes', 'gew', g.min, `data-id="${esc(id)}" data-k="min" placeholder="${fmt(T.gewichte(u, { schritt: g.schritt }).min, 2)}"`)}${zahlfeld('Höchstes', 'gew', g.max, `data-id="${esc(id)}" data-k="max" placeholder="offen"`)}${zahlfeld('Schritt', 'gew', g.schritt, `data-id="${esc(id)}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}"`)}</div><p class="leise klein gewschau" style="margin-top:10px">${gewSchau(id)}</p></section>`, f: '<button class="knopf" data-a="zu">Fertig</button>' };
  },
  gewichte() {
    const ids = [...new Set(S.plan.tage.flatMap(t => t.ueb.map(p => p.id)))].filter(id => !ohneRir(U(id)) && !U(id).ohne);
    const wo = orteAn() && !S.aktiv ? segment('ort-sicht', ortJetzt(), S.einst.orte.l.map(x => [x.id, esc(ortHeisst(x.id))])) : ''; return { t: 'Gewichte der Geräte', r: !ids.length ? '<p class="leise">Dein Plan kommt ohne Gewichte aus.</p>' : `${wo}<p class="leise" style="margin-bottom:8px">Schau beim nächsten Mal auf den Gewichtsblock: Wie groß sind die Schritte, und wo ist Schluss? Leere Felder schätzt die App. Mehr Einstellungen gibt es, wenn du auf das Gerät tippst.</p><ul class="liste">${ids.map(id => { const u = U(id), g = S.gew[id] || {}; return `<li style="padding:12px 0"><button class="zeile" style="width:100%;min-height:54px" data-a="geraet" data-id="${id}"><span>${esc(u.name)}<br><small class="leise">${(x => x ? `zuletzt ${satzText(u, x.saetze.at(-1))}` : g.start ? `Start mit ${fmt(g.start, 2)} kg` : `${GRUPPEN[u.gruppe]}, ${ARTEN[u.art].kg}`)(L.letztes(ortW(id), id))}</small></span>${fbild(id)}</button><div class="paar drei" style="margin-top:8px">${zahlfeld('Kleinstes', 'gew', g.min, `data-id="${id}" data-k="min" placeholder="${fmt(T.gewichte(u, { schritt: g.schritt }).min, 2)}" aria-label="Kleinstes Gewicht, ${esc(u.name)}"`)}${zahlfeld('Höchstes', 'gew', g.max, `data-id="${id}" data-k="max" placeholder="offen" aria-label="Höchstes Gewicht, ${esc(u.name)}"`)}${zahlfeld('Schritt', 'gew', g.schritt, `data-id="${id}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}" aria-label="Schritt in kg, ${esc(u.name)}"`)}</div></li>`; }).join('')}</ul>` };
  },
  // Körperfett grob auswählen. Von Gewicht oder Ziel aus geöffnet landet der Wert dort im Feld, sonst wird er gleich gespeichert.
  kfa() {
    const k = V.kfas, jung = k.alter > 0 && k.alter < 18;
    return { t: 'Körperfett schätzen', r: `${k.fehlt ? `<div class="stapel" style="margin-bottom:18px">${segment('kfasg', k.g, [['m', 'Mann'], ['w', 'Frau']])}<div class="paar">${zahlfeld('Alter', 'kfasf', k.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'kfasf', k.cm, 'data-k="cm"')}</div>${k.ohneKg ? zahlfeld('Gewicht in kg', 'kfasf', k.kg, 'data-k="kg"') : ''}</div>` : ''}<div id="kfaliste">${kfaListe()}</div>`, f: jung ? '<button class="knopf zwei" data-a="zu">Schließen</button>' : '<button class="knopf" data-a="kfas-ok">Übernehmen</button>', immer: () => { menschZeigen(); kfaZeigen(); } };
  },
  wiegen: () => ({ t: 'Körpergewicht', r: `<div class="stapel">${zahlfeld('Gewicht in kg', 'kgneu', V.kgneu?.kg ?? null, `placeholder="${S.kg.length ? fmt(L.glatt(S.kg).at(-1).kg, 1) : 'z. B. 80,5'}"`)}<label class="feld"><span>Datum</span><input type="date" data-i="kgdatum" value="${V.kgneu?.d || iso()}" max="${iso()}"></label>${jugend() ? '<p class="leise klein">Einmal pro Woche reicht völlig. Dass du beim Wachsen schwerer wirst, ist normal.</p>' : `${zahlfeld('Körperfett in %, wenn du es weißt', 'kfaneu', V.kgneu?.kfa ?? null, S.kfa.length ? `placeholder="zuletzt ${fmt(S.kfa.at(-1).v, 1)}"` : '')}${kfaKnopf('wiegen', 'style="justify-self:start"')}`}</div>`, f: '<button class="knopf" data-a="kg-ok">Eintragen</button>' }),
  etappe() {
    const v = V.et, f = v.fehlt, x = etLage(), jung = etJung(), e = S.etappe, felder = [['alter', 'Alter'], ['cm', 'Größe in cm'], ['kg', 'Gewicht heute in kg']].filter(([k]) => f[k]);
    return { t: 'Wunschgewicht', r: `${x && x.art !== 'laeuft' ? `<div class="hinweis" style="margin-bottom:16px">${etNb(x.text)}</div>` : !x && etMass() ? `<div class="hinweis" style="margin-bottom:16px">${ET.PHASENSATZ[etPhase()]}</div>` : ''}${etMass() ? `<div class="knopfreihe" style="margin:0 0 18px"><button class="knopf zwei kl auto" data-a="etappe-kraft">Kraft ansehen</button>${kfaKnopf('')}</div>` : ''}
      <div class="stapel">${felder.length ? `<div class="paar">${felder.map(([k, t]) => zahlfeld(t, 'etwas', v[k], `data-k="${k}"`)).join('')}</div>` : ''}${zahlfeld('Wunschgewicht in kg', 'etziel', v.ziel, `placeholder="${kgJetzt() ? `jetzt ${fmt(kgJetzt(), 1)}` : ''}"`)}<div id="etvor">${etVorschau()}</div></div>
      <div id="etrest" ${jung ? 'hidden' : ''}>${x && x.art !== 'zuleicht' ? etListe(x) : ''}
      <section class="block etinfo"><h2>Gut zu wissen</h2><p>Gezählt wird das Mittel der letzten 7 Tage, nicht ein einzelnes Wiegen. Was geschafft ist, bleibt geschafft.</p><p>Einen Termin gibt es nicht. Dein Kalorienziel ändert sich dadurch nicht, und wann eine andere Phase besser passt, sagt dir die App wie bisher.</p><p>${ET.BELEG}</p><details class="squellen"><summary>Quellen</summary><ul>${ET.QUELLEN.map(q => `<li>${q.url ? `<a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a>` : esc(q.titel)}</li>`).join('')}</ul></details>
      ${e?.alt.length ? `<details class="squellen"><summary>Frühere Etappen</summary><ul>${[...e.alt].reverse().map(y => `<li>${fmt(y.kg, 1)} kg, ${ET.datum(y.d, iso())}</li>`).join('')}</ul></details>` : ''}</section>
      <label class="schalter"><span>Etappen zeigen<br><small class="leise">${etMass() ? 'Im Verlauf, auf der Startseite erst beim Aufbau oder Abnehmen' : 'Auf der Startseite und im Verlauf'}</small></span><input type="checkbox" data-i="etappen" ${S.einst.etappen !== false ? 'checked' : ''}></label>${e ? '<button class="knopf weg" style="margin-top:10px" data-a="etappe-weg">Wunschgewicht löschen</button>' : ''}</div>`, f: `<button class="knopf" data-a="etappe-ok">${jung ? 'Schließen' : 'Speichern'}</button>` };
  },
  tagplan({ id }) {
    const t = S.plan.tage.find(x => x.id === id); if (!t) return { t: 'Trainingstag', r: '' };
    return { t: t.name, r: `<div class="stapel">${feld('Name', 'tagname', t.name, `data-id="${id}" maxlength="40"`)}
      <div class="feld"><span>Wochentag</span><div class="wt">${L.KURZ.map((k, i) => `<button data-a="tagwt" data-id="${id}" data-w="${i}" aria-pressed="${t.wtag === i}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div></div>
      <div class="feld"><span>Ausweichtag</span><div class="wt">${L.KURZ.map((k, i) => `<button data-a="tagalt" data-id="${id}" data-w="${i}" aria-pressed="${t.alt === i}" aria-label="Ausweichtag ${L.TAGE[i]}">${k}</button>`).join('')}</div></div>
      <div class="feld"><span>Bereich</span><div class="chips um">${[['o', 'Oberkörper'], ['u', 'Unterkörper'], ['g', 'Ganzer Körper']].map(([k, n]) => chip('tagregion', k, n, t.region === k, `data-id="${id}"`)).join('')}</div></div></div>
      <section class="block"><div class="zeile dauer"><h2>Übungen</h2>${t.ueb.length ? `<span class="marke">${dauerText(t.ueb)}</span>` : ''}</div>${zeitImBlatt(t)}${t.ueb.some(p => p.ss) ? wasSs('t') : ''}<ul class="liste">${t.ueb.map((p, i) => { const u = U(p.id), auf = V.planoffen === i, E = ARTEN[u.art].wdh || 'Wdh.';
        return `<li class="${ssKlasse(t.ueb, i)}"><button class="r" data-a="planoffen" data-n="${i}" aria-expanded="${auf}">${fbild(p.id)}<span class="t">${ssMarke(t.ueb, i)}${esc(u.name)}<span>${GRUPPEN[u.gruppe]}, ${mehrzahl(p.s, 'Satz', 'Sätze')} mit ${p.von} bis ${p.bis} ${E}${p.p ? `<br>${uhrzeit(p.p)} Min. Pause` : ''}</span></span>${sym(auf ? 'hoch' : 'runter', 's')}</button>
        ${auf ? `<div class="stapel" style="padding-bottom:16px">${[['s', 'Sätze', 1], ['von', `Von ${E}`, 1], ['bis', `Bis ${E}`, 1], ['p', 'Pause in Minuten', 15]].map(([k, n, s]) => `<div class="zeile"><span>${n}</span><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${-s}" aria-label="${n} weniger">${sym('minus', 's')}</button><b class="z" style="width:44px;text-align:center;font-size:21px">${k === 'p' ? uhrzeit(p.p) : p[k]}</b><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${s}" aria-label="${n} mehr">${sym('plus', 's')}</button></div>`).join('')}
          <div class="chips um" style="margin-top:14px"><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="-1" ${i ? '' : 'disabled style="opacity:.4"'}>Nach oben</button><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="1" ${i < t.ueb.length - 1 ? '' : 'disabled style="opacity:.4"'}>Nach unten</button><button class="chip" data-a="geraet" data-id="${p.id}">Ausführung</button><button class="chip" data-a="plantausch" data-id="${id}" data-n="${i}">Tauschen</button><button class="chip" data-a="planweg" data-id="${id}" data-n="${i}">Löschen</button>${ssPlanChip(t, i)}</div></div>` : ''}</li>`; }).join('')}</ul>
      <button class="knopf zwei" style="margin-top:14px" data-a="plandazu" data-id="${id}">Übung hinzufügen</button><button class="knopf weg" style="margin-top:10px" data-a="tagweg" data-id="${id}">Trainingstag löschen</button></section>` };
  },
  waehle(p) {
    return { t: p.titel || 'Übung wählen', immer: ersatzLauf, r: `${ersatzTeil(p)}${tauscht(p) && p.emp?.length && !p.alles ? '' : `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="wsuche" value="${esc(p.q || '')}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('wgruppe', p.g || '')}${p.m ? `<div class="chips um">${chip('wmuskel', '', `Nur ${MUSKELN[p.m][0]}`, true)}</div>` : ''}</div><div id="wliste" style="margin-top:8px">${waehleListe(p)}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>`}` };
  },
  geraet({ id }) {
    const u = U(id), l = L.letztes(ortW(id), id), eigen = S.ueig.some(x => x.id === id), aus = S.uaus.includes(id), E = erklaerung(vorbild(id), baby() || S.einst.person?.alter >= 60), g = S.gew[id] || {}, f = figurTon(u), frei = ohneRir(u), punkteL = (l, art) => l.map(x => `<li>${esc(x)}</li>`).join('');
    return { t: u.name, r: `${E ? `<div class="buehne" style="--f:${f}"><canvas aria-label="3D-Animation: ${esc(u.name)}"></canvas><p class="wort" aria-hidden="true"></p><div class="film"><button data-a="film-seite" aria-label="Figur umdrehen">${sym('drehen', 's')}</button><button data-a="film-langsam" aria-pressed="false">Langsam</button><button data-a="film-an" aria-label="Animation anhalten oder abspielen">${sym('pause', 's')}</button></div></div>` : koerperKlein(u)}
      ${u.prim.length ? `<p class="legende" style="--f:${f}"><span><i></i>${muskelText(u)}</span>${u.sek.length ? `<span class="leise"><i style="opacity:.45"></i>hilft mit: ${u.sek.map(m => MUSKELN[m][0]).join(', ')}</span>` : ''}</p>` : ''}
      ${u.hinweis ? `<p style="margin-top:14px"><b>${esc(u.hinweis)}</b></p>` : ''}
      ${ktImBlatt(id)}
      ${E ? `<section class="block"><h2>So geht’s</h2><ol class="schritte">${punkteL([...E.aufbau, ...E.ablauf])}</ol><p class="leise">${esc(E.atmung)}</p></section><section class="block"><h2>Häufige Fehler</h2><ul class="fehler">${punkteL(E.fehler)}</ul></section>` : ''}
      ${u.ohne ? stufenTafel(u) : frei ? '' : `<section class="block"><h2>Gewichte am Gerät${orteAn() ? ` in ${esc(ortHeisst())}` : ''}</h2>${orteAn() && !S.aktiv ? segment('ort-sicht', ortJetzt(), S.einst.orte.l.map(x => [x.id, esc(ortHeisst(x.id))])) : ''}<p class="leise" style="margin-bottom:12px">${ARTEN[u.art].text}. Danach richten sich die Vorschläge.</p><div class="stapel"><div class="paar">${zahlfeld('Kleinstes Gewicht', 'gew', g.min, `data-id="${id}" data-k="min" placeholder="${fmt(T.gewichte(u, { schritt: g.schritt }).min, 2)}"`)}${zahlfeld('Höchstes Gewicht', 'gew', g.max, `data-id="${id}" data-k="max" placeholder="offen"`)}</div><div class="paar">${zahlfeld('Schritt in kg', 'gew', g.schritt, `data-id="${id}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}"`)}${zahlfeld('Startgewicht', 'gew', g.start, `data-id="${id}" data-k="start" placeholder="${l ? 'nicht nötig' : 'geschätzt'}"`)}</div>${feld('Ungleiche Schritte? Alle Gewichte auflisten', 'gew', (g.liste || []).map(x => fmt(x, 2)).join('  '), `data-id="${id}" data-k="liste" placeholder="z. B. 5  10  15  22,5  30" inputmode="text" autocomplete="off"`)}<p class="leise klein gewschau">${gewSchau(id)}</p></div></section>`}
      <section class="block">${feld(u.ohne ? 'Deine Notiz' : 'Deine Einstellung am Gerät', 'unotiz', S.unotiz[id], `data-id="${id}" maxlength="80" placeholder="${u.ohne ? 'z. B. Stuhl an die Wand' : 'z. B. Sitz 4, Lehne 2'}"`)}</section>
      <section class="block"><h2>Verlauf</h2>${l ? `<p class="leise">Zuletzt ${L.relativ(l.datum)}: ${l.saetze.map(s => satzText(u, s)).join(', ')}</p><button class="knopf zwei kl auto" style="margin-top:10px" data-a="kraft" data-id="${esc(O.kennung(id, ortJetzt(), u, S.einst.orte))}">Kurve ansehen</button>` : '<p class="leise">Noch nicht trainiert.</p>'}</section>
      <div class="stapel block">${eigen ? `<button class="knopf zwei" data-a="blatt" data-w="uebneu" data-id="${id}">Bearbeiten</button>` : ''}${u.ohne ? '' : `<button class="knopf zwei" data-a="ger-kopie" data-id="${id}">Gerät kopieren</button>${orteAn() ? '' : '<p class="leise klein">Für dieselbe Maschine in einem anderen Studio, mit eigenen Gewichten.</p>'}`}<button class="knopf leer" data-a="ausblenden" data-id="${id}">${aus ? 'Wieder einblenden' : u.ohne ? 'Nicht mehr vorschlagen' : orteAn() ? `Gibt es in ${esc(ortHeisst())} nicht` : 'Gibt es in meinem Studio nicht'}</button></div>`, immer: () => filmStart(id) };
  },
  uebneu({ id, kopie }) {
    const u = V.uneu ||= id ? { ...U(id) } : { name: '', art: 'ges', prim: [], sek: [], von: 8, bis: 12, pause: 120, schritt: 2.5, hinweis: '' };
    return { t: id ? 'Gerät bearbeiten' : kopie ? 'Gerät kopieren' : 'Eigenes Gerät', r: `${kopie ? '<p class="leise" style="margin-bottom:14px">Alles ist übernommen. Gewichte und Verlauf zählen ab jetzt getrennt.</p>' : ''}<div class="stapel">${feld('Name', 'uneu', u.name, 'data-k="name" maxlength="60" placeholder="So, wie es am Gerät steht"')}
      <div class="feld"><span>So wird das Gewicht notiert</span><div class="chips um">${Object.entries(ARTEN).map(([k, a]) => chip('uneu', k, a.text, u.art === k, 'data-k="art"')).join('')}</div></div>
      <div class="feld"><span>Hauptmuskeln</span><div class="chips um">${Object.entries(MUSKELN).map(([k, [n]]) => chip('umuskel', k, n, u.prim.includes(k))).join('')}</div></div>
      ${feld('Notiz zur Ausführung', 'uneu', u.hinweis, 'data-k="hinweis" maxlength="140"')}</div>`, f: '<button class="knopf" data-a="ueb-sichern">Gerät speichern</button>' };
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
  training({ id }) {
    const w = S.w.get(id); if (!w) return { t: 'Training', r: '' };
    const to = L.tonnage(w, UM), rk = rekorde(w);
    return { t: w.name, r: `${flammeNeu()}<p class="tag">${L.langDatum(w.datum)}</p>${werteReihe(werteVomTraining(w))}${orteAn() ? `<p style="margin-top:12px">${ortKnopf(O.vonW(w, S.einst.orte), `data-id="${esc(id)}"`)}</p>` : ''}${w.phase && w.phase !== 'pause' ? `<p style="margin-top:12px">${phasenMarke(w.phase)}</p>` : ''}${w.form ? `<p class="leise" style="margin-top:10px">Vorher: ${esc(BF.kurz(w.form))}</p>` : ''}
      ${rk.length ? `<div class="hinweis" style="margin-top:14px"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''}<ul class="liste block">${w.ueb.filter(e => e.saetze.some(s => s.ok)).map((e, i, l) => { const u = U(e.id), n = naechsteVorgabe(w, e.id); return `<li class="${ssKlasse(l, i)}"><button class="r" data-a="tauf" aria-expanded="false">${fbild(e.id)}<span class="t">${ssMarke(l, i)}${esc(u.name)}<span>${e.saetze.filter(s => s.ok).map(s => satzText(u, s)).join(', ')}${ohneRir(u) ? '' : (z => z.length ? ` <span class="ganz">${akku(z.reduce((x, y) => x + y, 0) / z.length)}${AB.reserveWort(Math.round(z.reduce((x, y) => x + y, 0) / z.length))}</span>` : '')(e.saetze.filter(s => s.ok).map(s => satzRir(e, s)).filter(x => x != null))}</span>${n ? `<span>Nächstes Mal: <b style="color:var(--text)">${n}</b></span>` : ''}</span>${sym('runter', 's')}</button><div class="tinhalt" hidden>${e.saetze.filter(s => s.ok).map((s, j) => `<p><span>Satz ${j + 1}</span><b>${satzMit(u, s)}</b><span class="ganz">${ohneRir(u) ? '' : `${akku(satzRir(e, s))}${AB.reserveWort(satzRir(e, s))} in Reserve`}</span></p>`).join('')}<div class="chips um"><button class="chip" data-a="bearbeiten" data-id="${id}" data-n="${w.ueb.indexOf(e)}">Ändern oder wechseln</button><button class="chip" data-a="geraet" data-id="${e.id}">Ausführung</button></div></div></li>`; }).join('')}</ul>${w.ohne?.length ? `<p class="leise klein" style="margin-top:12px">Ohne Werte aus der alten App: ${w.ohne.map(x => esc(U(x.id).name)).join(', ')}.</p>` : ''}
      <div class="stapel block">${V.blatt.at(-1)?.typ === 'training' ? `<button class="knopf zwei" data-a="bild-teilen" data-id="${id}">Als Bild teilen</button>` : ''}${kannWeiter(w) && !S.aktiv ? `<button class="knopf" data-a="training-weiter" data-id="${id}">Weiter trainieren</button>` : ''}<button class="knopf zwei" data-a="bearbeiten" data-id="${id}">Bearbeiten</button><button class="knopf weg" data-a="training-weg" data-id="${id}">Training löschen</button></div>` };
  },
  wahltraining({ datum }) {
    return { t: datum === iso() ? 'Training wählen' : `Nachtragen für ${L.tagMonat(datum)}`, r: liste([...ohneZuerst(datum, S.plan.tage.map(t => zeileKnopf('starten', esc(t.name), `${mehrzahl(t.ueb.length, 'Übung', 'Übungen')}${dauerText(t.ueb, ', ')}`, `data-id="${t.id}" data-d="${datum}"`))), zeileKnopf('starten', 'Freies Training', 'Übungen nach und nach hinzufügen', `data-id="" data-d="${datum}"`)]) };
  },
  // Die ganze Woche auf einen Blick. Gezogen wird mit dem Finger, wer lieber tippt: erst das Training, dann den Tag.
  schieben(p) {
    const h = iso(), diese = p.mo === L.montag(h), immer = p.art === 'immer', l = schiebListe(p), w = p.wahl && l.find(x => x.id === p.wahl);
    const karte = x => `<${x.fest ? 'div' : 'button'} class="swk${x.fest ? ' fest' : ''}${x.id === p.wahl ? ' wahl' : ''}" ${x.fest ? '' : `data-a="sw-wahl" data-id="${esc(x.id)}" aria-pressed="${x.id === p.wahl}"`}><i class="punkt" style="background:${B.regionFarbe(x.t.region)}"></i><span><b>${esc(x.t.name)}</b><small>${x.fest ? 'geschafft' : x.aus ? 'fällt aus' : dauerText(x.t.ueb)}</small></span>${sym(x.fest ? 'haken' : 'griff', 's')}</${x.fest ? 'div' : 'button'}>`;
    return { t: 'Trainings verschieben', r: `${segment('sw-art', p.art, [['woche', diese ? 'Nur diese Woche' : 'Nur eine Woche'], ['immer', 'Immer']])}<p class="leise klein" style="margin:12px 0 14px">${immer ? 'Gilt ab jetzt für jede Woche.' : `Gilt nur für ${L.tagMonat(p.mo)} bis ${L.tagMonat(L.plus(p.mo, 6))}`} ${w ? `Tippe auf den Tag für <b>${esc(w.t.name)}</b>.` : 'Halte ein Training kurz gedrückt und zieh es auf einen anderen Tag.'}</p>
      <ul class="swliste${w ? ' waehlt' : ''}">${L.KURZ.map((k, i) => { const d = L.plus(p.mo, i), zu = !immer && d < h, da = l.filter(x => x.tag === i), pz = !immer && PS.am(S.pausen, d); return `<li class="swtag${zu ? ' vorbei' : ''}" data-t="${i}"><span class="swname${!immer && d === h ? ' heute' : ''}">${k}${immer ? '' : `<small>${Number(d.slice(8))}.</small>`}</span><div>${da.map(karte).join('')}${w && w.tag !== i && !zu ? `<button class="swk frei" data-a="sw-tag" data-w="${i}">${sym('plus', 's')}<span>Auf ${L.TAGE[i]} legen</span></button>` : da.length ? '' : `<div class="swk frei">${sym('mond', 's')}<span>${pz ? PS.ARTEN[pz.art].name : 'Ruhetag'}</span></div>`}</div></li>`; }).join('')}</ul>`,
      f: '<div class="paar"><button class="knopf zwei" data-a="zu">Abbrechen</button><button class="knopf" data-a="sw-ok">Übernehmen</button></div>', immer: schiebAn };
  },
  verschieben({ id, mo }) {
    const t = S.plan.tage.find(x => x.id === id), jetzt = L.termine(S.plan, S.versch, mo).find(x => x.id === id);
    return { t: `${t.name} verschieben`, r: `<p class="leise" style="margin-bottom:14px">Gilt nur für diese Woche. Dauerhaft änderst du den Tag unter Plan, Training.</p>${liste(L.TAGE.map((n, i) => { const d = L.plus(mo, i), pz = PS.am(S.pausen, d), a = [...(pz ? [PS.ARTEN[pz.art].name] : []), ...wochenstand(mo).filter(x => x.datum === d && !x.aus && x.id !== id).map(x => x.t.name)]; return `<li><button class="r" data-a="legen" data-id="${id}" data-w="${i}" data-mo="${mo}" ${d < iso() ? 'disabled style="opacity:.4"' : ''}><span class="t"><b class="wann">${n}, ${L.tagMonat(d)}</b>${a.length ? `<span>${esc(a.join(', '))}</span>` : ''}</span>${jetzt.datum === d && !jetzt.aus ? sym('haken', 's') : ''}</button></li>`; }))}<button class="knopf leer" style="margin-top:16px" data-a="auslassen" data-id="${id}" data-mo="${mo}">Diese Woche auslassen</button>` };
  },
  uebmenue({ n }) {
    const e = S.aktiv.ueb[n], u = U(e.id);
    return { t: u.name, r: `<div class="stapel"><button class="knopf" data-a="ueb-tausch" data-n="${n}">Gerät besetzt? Anderes nehmen</button>${ssMenue(e, n)}<button class="knopf zwei" data-a="geraet" data-id="${e.id}">${sym('figur', 's')}Ausführung und Gewichte</button></div><section class="block">${feld('Deine Einstellung am Gerät', 'unotiz', S.unotiz[e.id], `data-id="${e.id}" maxlength="80" placeholder="z. B. Sitz 4, Lehne 2"`)}</section><div class="stapel block">${stackKnopf(e, n)}<div class="paar"><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="-1" ${n > 0 ? '' : 'disabled'}>Nach oben</button><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="1" ${n < S.aktiv.ueb.length - 1 ? '' : 'disabled'}>Nach unten</button></div><button class="knopf weg" data-a="ueb-raus" data-n="${n}">Übung löschen</button></div>` };
  },
  fertig() {
    const w = S.aktiv, n = satzZahl(w), g = w.ueb.reduce((a, e) => a + e.saetze.length, 0), rk = rekorde(w), to = L.tonnage(w, UM);
    return { t: w.bearb ? 'Änderungen speichern' : 'Training beenden', r: `${werteReihe([...(w.nach || w.bearb ? [] : [gesamtText(w) ? [gesamtText(w), 'Gesamtzeit'] : werteVomTraining({ ...w, ende: endeVon(w) })[0]]), [`${n}<small> von ${g}</small>`, 'Sätze'], ...(to >= 50 ? [(x => [x, x === '1' ? 'Tonne' : 'Tonnen'])(fmt(to / 1000, 1))] : [])])}${n < g ? '<p class="leise" style="margin-top:12px">Offene Sätze werden nicht gespeichert.</p>' : ''}${rk.length ? `<div class="hinweis block"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''}<button class="knopf weg" style="margin-top:28px" data-a="verwerfen">${w.bearb || w.wieder ? 'Änderungen verwerfen' : 'Training löschen'}</button>`, f: `<div class="stapel"><button class="knopf" data-a="speichern-training" ${n ? '' : 'disabled'}>Training speichern</button><button class="knopf zwei" data-a="zu">Weiter ${w.bearb ? 'bearbeiten' : 'trainieren'}</button></div>` };
  },
  kraft({ id }) {
    const u = U(id), ab = L.plus(iso(), -SPANNEN[V.spanne][1]), alle = (g => L.verlauf(g.ws, u, S.kg))(O.getrennt(alleW(), UM, S.einst.orte)).filter(x => x.d >= ab), p = alle.filter(x => !x.leicht), a = L.aenderung(p), e = p.at(-1)?.e || 'kg';
    return { t: u.name, r: `${spannenChips()}${p.length ? `<p><span class="gross">${fmt(p.at(-1).v, 1)}</span> <span class="leise">${e === 'kg' ? 'kg geschätztes Maximum' : u.ohne && e === 'Wdh.' ? 'Wiederholungen bis zum Limit, geschätzt' : e}${a == null ? '' : `, ${u.ohne && e === 'Wdh.' ? (d => `${d > 0 ? '+' : ''}${fmt(d, 1)}`)(p.at(-1).v - p[0].v) : prozentFarbig(a)}`}</span></p>${e === 'kg' ? '<p class="leise klein">So viel würdest du wohl genau einmal schaffen. Gerechnet aus deinem besten Satz.' + (L.MITKOERPER.includes(u.art) ? ' Dein Körpergewicht ist mitgerechnet.' : '') + '</p>' : ''}${p.length > 1 ? B.linie('kraft', p.map(x => ({ d: x.d, v: x.v, t: satzText(u, x.satz) })), { b: breite(), farbe: B.regionFarbe(regionVon(u)), einheit: e }) : '<p class="leise" style="margin-top:12px">Ab dem zweiten Eintrag siehst du hier eine Kurve.</p>'}
      <ul class="liste block">${[...alle].reverse().slice(0, 60).map(x => `<li class="r"><span class="t"><b class="wann">${L.langDatum(x.d)}</b>${x.leicht ? ` <span class="marke" style="display:inline">${x.ein ? 'Wiedereinstieg' : x.schon ? 'Geschont' : 'Deload'}</span>` : ''}${x.start ? '<span>Startwert</span>' : `<span>${x.saetze.map(s => satzText(u, s)).join(', ')}</span>`}</span><span class="w">${fmt(x.v, 1)}<small>${e}</small></span></li>`).join('')}</ul>` : `<p>${alle.length ? 'In diesem Zeitraum gibt es nur leichte Trainings. Deload, Wiedereinstieg und Trainings, bei denen du müde warst oder Muskelkater hattest, zählen für die Kurve nicht.' : u.art === 'hilfe' && !S.kg.length ? 'Dafür braucht die App dein Körpergewicht.' : 'In diesem Zeitraum gibt es keine Einträge.'}</p>`}` };
  },
  suche(p) {
    return { t: p.rez ? 'Zutat für dein Rezept' : `Zu ${MZ[p.mz]} hinzufügen`, r: `<label class="suche">${sym('lupe')}<input type="search" data-i="esuche" value="${esc(p.q || '')}" placeholder="Lebensmittel suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Lebensmittel suchen"></label><div class="paar" style="margin:12px 0"><button class="knopf zwei kl" data-a="scannen" data-w="${p.mz}">${sym('scan', 's')}Barcode</button><button class="knopf zwei kl" data-a="eigenes">${sym('plus', 's')}Selbst anlegen</button></div>${p.rez ? '' : `<button class="knopf zwei kl awknopf" data-a="auswaerts" data-w="${p.mz}">${sym('besteck', 's')}Auswärts gegessen</button>`}<div id="treffer">${trefferListe(p)}</div>`, nach: () => { if (!BLS.size) essenLaden().then(() => { if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p); }); } };
  },
  scanner(p) {
    return { t: 'Barcode scannen', r: `<div class="kamera"><video playsinline muted aria-label="Kamerabild"></video></div><p id="kamerainfo" class="leise" style="margin:12px 0" aria-live="polite">Die Kamera geht auf …</p><div class="paar"><button class="knopf zwei kl" data-a="licht" id="licht" hidden>${sym('licht', 's')}Licht</button><label class="knopf zwei kl">Foto nehmen<input type="file" accept="image/*" capture="environment" data-i="codefoto" hidden></label></div><form data-f="code" class="zeile" style="margin-top:14px;align-items:end">${feld('Oder Nummer eintippen', 'code', p.code, 'inputmode="numeric" autocomplete="off" maxlength="14"')}<button class="knopf zwei kl" style="min-height:50px">Suchen</button></form>`, nach: kameraStart };
  },
  menge() {
    const m = V.menge, x = m.x, eh = x.einheit || 'g', l = S.merk[schluessel(x)], o = [...new Map([[l?.g && NW.trinkbar(x) ? NW.mengeIn(l.g, l, eh) : l?.g, 'zuletzt'], [x.pg, x.pn || '1 Portion'], [x.ganz, 'ganze Packung'], [100, ''], [200, '']].filter(([g]) => g > 0)).entries()].slice(0, 5);
    return { t: x.n, r: `<p class="leise klein">${esc([x.marke || (x.c && BLS.get(x.c)?.n !== x.n ? BLS.get(x.c)?.n : ''), ohneKcal() ? '' : `${fmt(x.p.kcal)} kcal je 100 ${eh}`].filter(Boolean).join(', '))}${m.ca ? `<br>Geschätzt, kann um etwa ${fmt(m.ca)} % danebenliegen.` : ''}</p>${x.c || L.stimmig(x.p) ? '' : `<div class="hinweis warn" style="margin-top:10px">Kalorien und Nährwerte passen hier nicht zusammen. Vergleiche sie mit der Packung.<button class="knopf zwei kl" data-a="korrigieren">Werte ändern</button></div>`}
      ${NW.trinkbar(x) ? `<div style="margin-top:12px">${segment('trink-eh', eh, [['g', 'Gramm'], ['ml', 'Milliliter']])}</div>` : ''}<div class="anzeige ${m.neu ? 'neu' : ''}" style="margin:12px 0 12px" aria-live="polite"><span class="gross" id="mg">${m.g || '0'}</span><span class="z leise" style="font-size:24px">${eh}</span></div><div class="vier" id="mw">${mengenWerte()}</div>
      <div class="chips" style="margin-top:14px">${o.map(([g, t]) => `<button class="chip" data-a="gramm" data-w="${g}">${fmt(g, 1)} ${eh}${t ? `<small>${esc(t)}</small>` : ''}</button>`).join('')}</div>
      <div class="tastatur" style="margin:8px 0 12px">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0'].map(z => `<button data-a="ziffer" data-w="${z}" ${z === ',' ? 'aria-label="Komma"' : ''}>${z}</button>`).join('')}<button data-a="ziffer" data-w="x" aria-label="Löschen">${sym('loeschen')}</button></div>
      ${m.rez ? '' : `<div class="chips um">${Object.entries(MZ).map(([k, t]) => chip('mmz', k, t, m.mz === k)).join('')}</div>`}${m.id ? '<button class="knopf weg" style="margin-top:12px" data-a="eintrag-weg">Eintrag löschen</button>' : x.code || x.eigen ? '<button class="leise" style="min-height:44px;margin-top:8px;text-decoration:underline" data-a="korrigieren">Nährwerte ändern</button>' : ''}`, f: `<button class="knopf" data-a="menge-ok">${m.id ? 'Änderung speichern' : m.rez ? 'Zum Rezept dazu' : 'Eintragen'}</button>` };
  },
  lebensmittel() {
    const x = V.ess; const f = (k, t) => zahlfeld(t, 'ess', x.p[k], `data-k="${k}"`);
    return { t: x.id ? 'Lebensmittel ändern' : 'Lebensmittel anlegen', r: `${x.info ? `<div class="hinweis" style="margin-bottom:14px">${esc(x.info)}</div>` : ''}<div class="stapel">${feld('Name', 'ess', x.n, 'data-k="n" maxlength="80"')}${feld('Marke', 'ess', x.marke, 'data-k="marke" maxlength="60"')}<div class="segment">${['g', 'ml'].map(e => `<button data-a="ess-eh" data-w="${e}" aria-pressed="${(x.einheit || 'g') === e}">Angaben je 100 ${e}</button>`).join('')}</div><div class="paar">${f('kcal', 'Kalorien (kcal)')}${f('e', 'Eiweiß in g')}</div><div class="paar">${f('k', 'Kohlenhydrate in g')}${f('f', 'Fett in g')}</div><div class="paar">${f('z', 'davon Zucker')}${f('gf', 'davon gesättigt')}</div><div class="paar">${f('b', 'Ballaststoffe in g')}${f('s', 'Salz in g')}</div><p class="leise klein">Zucker, gesättigte Fettsäuren, Ballaststoffe und Salz sind freiwillig. Leer heißt unbekannt.</p>${zahlfeld(`Eine Portion in ${x.einheit === 'ml' ? 'Millilitern' : 'Gramm'}, falls bekannt`, 'ess', x.pg, 'data-k="pg"')}${x.code ? `<p class="leise klein">Barcode ${esc(x.code)}. Beim nächsten Scan kennt die App das Produkt.</p>` : ''}</div>`, f: '<button class="knopf" data-a="ess-ok">Speichern und weiter</button>' };
  },
  // Ein Wert im Einzelnen, für einen Tag (d) oder als Schnitt der letzten 14 Tage
  naehrwert({ k, d }) {
    const R = NW.RICHT[k], h = iso(), alle = d ? [d] : essenTage(), tage = d ? alle : alle.filter(t => NW.reicht(tagesSumme(t), k)), r = richtAm(d)[k], a = NW.anzeige(k, d ? tagesSumme(d) : NW.schnitt(alle.map(tagesSumme)), r), ziel = `${fmt(r.wert, 1)} g`;
    const { top, fehlt } = NW.beitraege(tage.flatMap(t => (S.f.get(t) || []).map(e => ({ ...e, n: e.mz === 'mci' ? 'Summe aus der alten App' : e.n, p: zaehlWerte(e) }))), k, tage.length);
    return { t: R.name, r: `<p class="${d ? 'tag' : 'leise'}">${d === h ? 'Heute' : !d ? `Im Schnitt am Tag, aus ${mehrzahl(tage.length, 'Tag', 'Tagen')}` : d === L.plus(h, -1) ? 'Gestern' : L.langDatum(d)}</p><p>${a.art === 'mindestens' ? '<span class="leise">mindestens</span> ' : ''}<span class="gross">${a.text}</span> <span class="leise">${a.hoch ? 'von höchstens' : 'Ziel: mindestens'} ${ziel}</span></p><div class="nwgross">${NW.spur(a)}</div><p>${NW.satz(a, !!d)}</p>
      ${top.length ? `<section class="block"><h2>${d === h ? 'Das meiste kommt heute von' : 'Das meiste kam von'}</h2><ul class="uebersicht">${top.map(x => `<li><span>${esc(x.n)}${d ? `<small class="leise">, ${fmt(x.g, 1)} ${esc(x.eh)}</small>` : ''}</span><span class="z"><b style="color:var(--text)">${NW.gramm(k, x.v)}</b></span></li>`).join('')}</ul></section>` : ''}
      ${d && fehlt.length ? `<p class="leise klein" style="margin-top:12px">Ohne Angabe: ${esc(fehlt.slice(0, 3).join(', '))}${fehlt.length > 3 ? ` und ${fehlt.length - 3} weitere` : ''}. In Wahrheit ist es also eher mehr.</p>` : ''}
      <section class="block"><h2>Was ist das?</h2><div class="stapel"><p>${R.was} ${R.kurz}</p><p>${R.tipp}</p></div></section>
      <section class="block"><h2>Woher der Richtwert kommt</h2><div class="stapel"><p>${R.woher}${S.einst.person?.alter < 18 && R.unter18 ? ` ${R.unter18}` : ''}${r.bis ? ` Bis ${r.bis} Jahre gelten ${ziel}.` : ''}${r.jeKcal ? ohneKcal() ? r.standard ? ' Gerechnet mit einem üblichen Tagesbedarf, denn dein Gewicht fehlt noch.' : ' Gerechnet für dein Alter und dein Gewicht.' : r.standard ? ` Gerechnet mit ${fmt(r.kcal)} kcal, weil du noch kein Kalorienziel hast.` : ` Gerechnet mit deinem Ziel von ${fmt(r.kcal)} kcal.` : ''}</p>${R.quellen.map(q => `<a class="quelle leise klein" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a>`).join('')}</div></section>` };
  },
  mzmenue(p) {
    const { mz } = p;
    return { t: MZ[mz], r: `<div class="stapel"><button class="knopf" data-a="suchen" data-w="${mz}">Lebensmittel hinzufügen</button>${feld('Als eigene Mahlzeit speichern', 'mzname', '', 'placeholder="z. B. Mein Frühstück" maxlength="50"')}${porWahl(p.por ||= 1, mzTeile(mz), 'Hast du das ganze Rezept eingetragen? Dann stell hier die Portionen ein. Dein Tagebuch bleibt, wie es ist.')}<button class="knopf zwei" data-a="mz-merken" data-w="${mz}">Mahlzeit speichern</button><button class="knopf weg" data-a="mz-leeren" data-w="${mz}">Alle Einträge löschen</button></div>` };
  },
  alt: () => ({ t: 'Bisherige Daten', r: `<p style="margin-bottom:14px">So kommen deine Trainings aus der bisherigen App hierher:</p>${liste([zeileKnopf('coach', 'Screenshots mit Claude auslesen', 'Für alte Trainings und Körpergewicht', 'data-w="altdaten"'), zeileKnopf('blatt', 'Startgewichte eintragen', 'Schnell: letztes Gewicht je Übung', 'data-w="startwerte"'), zeileKnopf('blatt', 'Tabelle einfügen', 'Zeilen mit Datum; Übung; kg; Wiederholungen', 'data-w="einfuegen"')])}<p class="leise klein" style="margin-top:16px">Du kannst beim Support der alten App auch eine Kopie deiner Daten anfordern. Eine Tabelle daraus lässt sich hier einfügen.</p>` }),
  startwerte() {
    const ids = [...new Set(S.plan.tage.flatMap(t => t.ueb.map(p => p.id)))]; V.start ||= {};
    return { t: 'Startgewichte', r: `<p class="leise" style="margin-bottom:12px">Was hast du zuletzt geschafft? Lass leer, was du nicht weißt.</p><ul class="liste">${ids.map(id => { const u = U(id), a = V.start[id] || {}; return `<li style="padding:10px 0"><p>${esc(u.name)} <span class="leise klein">${GRUPPEN[u.gruppe]}</span></p><div class="paar" style="margin-top:6px">${u.ohne ? '' : zahlfeld(ARTEN[u.art].kg, 'start', a.kg, `data-id="${id}" data-k="kg" aria-label="${esc(u.name)}, ${ARTEN[u.art].kg}"`)}${zahlfeld(ARTEN[u.art].wdh || 'Wdh.', 'start', a.w, `data-id="${id}" data-k="w" aria-label="${esc(u.name)}, ${{ zeit: 'Sekunden', cardio: 'Minuten' }[u.art] || 'Wiederholungen'}"`)}</div></li>`; }).join('')}</ul>`, f: '<button class="knopf" data-a="start-ok">Startgewichte speichern</button>' };
  },
  coach({ art, wunsch = '', gesamt = '' }) {
    const T = C.THEMEN[art], foto = art === 'teller' ? ' und das Foto dazu' : art === 'altdaten' ? ' und die Screenshots dazu' : '';
    return { t: T.titel, r: `<div class="stapel">${art === 'teller' ? zahlfeld('Gewicht des Essens in g, ohne Teller', 'cgesamt', gesamt || null, 'placeholder="Macht das Ergebnis deutlich genauer"') : ''}<label class="feld"><span>${T.feld}</span><textarea data-i="cwunsch" rows="3" placeholder="${esc(T.beispiel)}">${esc(wunsch)}</textarea></label></div>
      <ol class="schritte" style="margin-top:20px"><li><button class="knopf" data-a="c-kopieren">Text kopieren</button>${navigator.share ? '<button class="knopf leer kl" style="margin-top:8px;width:100%" data-a="c-teilen">Oder direkt teilen</button>' : ''}</li><li>Öffne deine Claude-App, füge den Text ein${foto} und schick alles ab.</li>${T.antwort ? '<li>Kopiere die ganze Antwort und komm hierher zurück.<button class="knopf zwei" style="margin-top:8px" data-a="blatt" data-w="einfuegen">Antwort einfügen</button></li>' : '<li>Lies die Antwort in Claude. Hier musst du nichts einfügen.</li>'}</ol>
      <h3 style="margin:10px 0 8px">Das wird kopiert</h3><div class="vorschau" id="ctext" tabindex="0">${esc(coachText(art, wunsch, gesamt))}</div>` };
  },
  einfuegen: p => ({ t: 'Antwort einfügen', r: `<div class="stapel"><button class="knopf" data-a="ablage">Aus der Zwischenablage einfügen</button><label class="feld"><span>Oder hier hineinkopieren</span><textarea data-i="antwort" rows="8" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">${esc(p.text || '')}</textarea></label>${p.fehler ? `<div class="hinweis warn">${esc(p.fehler)}</div>` : ''}</div>`, f: '<button class="knopf zwei" data-a="pruefen">Text prüfen</button>' }),
  vorschau: () => vorschau(V.imp),
};
function modi() {
  if (L.istBaby(V.pers)) return `<p>${K.babyText().ziel}</p>`;
  const p = V.pers, e = p.cm > 0 && p.alter > 0 && p.kg > 0 ? (S.einst.ziel ? K.empfehleModus : K.startModus)({ ...p, modus: S.einst.modus || p.modus, vorher: S.einst.vorher, kfa: p.kfa > 3 && p.kfa !== S.kfa.at(-1)?.v ? K.kfaHeute([...S.kfa.filter(x => x.d !== iso()), { d: iso(), v: p.kfa }], iso(), p.kg, kgAm, p.g) : kfaJetzt(), wochen: phasenWochen(), progression: momentumJetzt().progression.streng, bauch: p.bauch !== S.einst.person?.bauch ? p.bauch : bauchJetzt(), ...etWunsch() }) : null;
  const j = JU.stufe(p.alter); return `${Object.entries(K.MODI).map(([k, m]) => `<button class="wahl" data-a="pers" data-k="modus" data-w="${k}" aria-pressed="${p.modus === k}"><span><b>${m.name}</b><small>${j ? JU.KURZ[k] : m.kurz}</small></span>${e?.modus === k && !j ? '<i class="empf">Empfohlen</i>' : ''}</button>`).join('')}${e ? `<p class="leise klein" style="margin-top:12px">${esc(e.text)}</p>` : ''}`;
}
function stackKnopf(e, n) {
  const u = U(e.id), kg = e.saetze.findLast(s => s.ok)?.kg ?? e.saetze.find(s => !s.ok)?.kg; if (ohneRir(u) || u.art === 'hilfe' || kg == null || u.ohne && !kg) return '';
  const max = S.gew[e.id]?.max; return max != null && max === kg ? `<button class="knopf zwei" data-a="stackvoll" data-n="${n}" data-w="">Doch mehr als ${fmt(kg, 2)} kg möglich</button>` : `<button class="knopf zwei" data-a="stackvoll" data-n="${n}" data-w="${kg}">${u.art === 'zusatz' && !kg ? 'Immer ohne Zusatzgewicht' : `${fmt(kg, 2)} kg ist das höchste Gewicht`}</button>`;
}
const stellZeile = (t, a, k, v) => `<div class="zeile" style="min-height:56px"><span>${t}</span><button class="rund voll" data-a="${a}" data-k="${k}" data-r="-1" aria-label="${t} weniger">${sym('minus', 's')}</button><b class="z" style="width:36px;text-align:center;font-size:21px">${v}</b><button class="rund voll" data-a="${a}" data-k="${k}" data-r="1" aria-label="${t} mehr">${sym('plus', 's')}</button></div>`;
// Vorschlag für das nächste Mal, nur bei der neuesten Einheit eines Plantages
function naechsteVorgabe(w, id) {
  const t = S.plan.tage.find(x => x.id === w.tag), p = t?.ueb.find(x => x.id === id); if (!p || L.abstand(w.datum, iso()) > 1 || alleW().some(x => x.tag === w.tag && x.datum > w.datum)) return '';
  return mitOrt(orteDa() ? O.vonW(w, S.einst.orte) : null, () => vorgabe(U(id), vorschlagFuer(p, w.tag, L.plus(w.datum, 7)).saetze));
}
function zielRechnung(p) {
  const v = verbrauchFuer(p); if (!v.kcal || !(p.kg > 25)) return null; const z = K.neuesZiel({ v, modus: p.modus, kg: p.kg, cm: p.cm, alter: p.alter, person: p.alter && p.cm || L.istBaby(p) ? persVoll(p) : null, frei: true }); return z && { ...z, v };
}
// Wechselt die Phase und merkt sich, was davor war
// Mehrere Wechsel am selben Tag zählen wie einer: heutemodus merkt sich, was am Morgen galt. So setzt ein Vertippen die Wochen der Phase nicht zurück.
function setzeModus(m) {
  const { d, ...frueh } = S.einst.heutemodus || {}; if (d === iso()) Object.assign(S.einst, frueh); S.einst.heutemodus = null;
  if (m !== S.einst.modus) { const { modus, modusSeit = null, vorher = null, phasen = [] } = S.einst; S.einst.heutemodus = { d: iso(), modus, modusSeit, vorher, phasen }; S.einst.phasen = K.phasenDazu(S.einst, m, iso()); if (S.einst.modus) S.einst.vorher = S.einst.modus; S.einst.modusSeit = iso(); S.einst.nein = null; }
  S.einst.modusSeit ||= S.einst.zielSeit || iso(); S.einst.modus = m;
}
function checkinRechnen(m = S.einst.modus) {
  const p = S.einst.person || {}, kg = kgJetzt(), v = verbrauchFuer({ ...p, kg: kg || p.kg }), alt = S.einst.ziel, neu = kg && v.kcal ? K.neuesZiel({ v, modus: m, frei: m !== S.einst.modus, kg, cm: p.cm, alter: p.alter, altes: alt, person: p.alter && p.cm || baby() ? persVoll({ ...p, kg, kfa: kfaJetzt()?.v }) : null }) : null, modus = neu?.modus || m;
  return { v, neu, alt, modus, text: K.checkinText(v, modus, alt, neu) };
}
const MAKRO = ['kcal', 'e', 'k', 'f'], makroText = z => `${z.e} g Eiweiß, ${z.k} g Kohlenhydrate, ${z.f} g Fett`;
// Welche Zahlen gelten gerade im Blatt: von Hand, das bisherige Ziel oder frisch gerechnet?
function zielStand() {
  const p = V.pers, z = zielRechnung(p), alt = S.einst.ziel, anders = !!(z && alt) && !(L.istBaby(p) && alt.kcal < K.mindestens(p)) && MAKRO.some(k => Math.abs(z[k] - alt[k]) > 2), wahl = V.zielwahl || (S.verb && p.modus === S.einst.modus && L.babyPlus(p) === L.babyPlus(S.einst.person) && L.istBaby(p) === baby() ? 'alt' : 'neu');
  return { z, alt, anders, wahl, w: V.zielneu || (alt && (wahl === 'alt' || !z) ? alt : z) };
}
function zielwerte() {
  const p = V.pers, { z, alt, anders, wahl, w } = zielStand(), t = L.umsatzTeile(persVoll(p)), r10 = x => fmt(Math.round(x / 10) * 10), ab = p.modus === 'abnehmen' && !L.istBaby(p);
  const woher = !z ? 'Trag Alter, Größe und Gewicht ein, dann rechnet die App dein Ziel aus.'
    : L.istBaby(p) ? `Die App rechnet mit etwa ${r10(z.kcal)} kcal am Tag${t?.plus ? `, davon ${t.plus} für dein Baby` : ''}. Das ist ein Richtwert, dein Hunger zählt mehr.`
    : z.v.gemessen || S.verb ? `Dein Verbrauch liegt nach ${z.v.gemessen ? 'deinen Einträgen' : 'deinem bisherigen Ziel'} bei etwa ${r10(z.v.kcal)} kcal am Tag.${t ? ` Die Formel schätzt ${r10(t.umsatz)}. Genauer als jede Formel ist dein Gewicht: ${{ aufbau: 'Steigt es langsam', abnehmen: 'Sinkt es langsam' }[z.modus] || 'Bleibt es über zwei bis drei Wochen gleich'}, stimmt dein Ziel.` : ''}`
    : `Dein Verbrauch liegt geschätzt bei ${r10(z.v.kcal)} kcal am Tag${t ? `: ${r10(t.alltag)} für Körper und Alltag, ${r10(t.gehen)} für Schritte und ${r10(t.training)} fürs Training` : ''}. Das kann um einige hundert kcal danebenliegen. Mit Essen und Wiegen wird es jede Woche genauer.`;
  const grenze = ab && z && z.modus !== 'abnehmen' ? z.leicht ? ' Für deine Größe bist du schon leicht, darum plant die App kein Defizit.' : p.alter ? ' Unter 18 rechnet die App kein Kaloriendefizit. Wenn du abnehmen willst, besprich das mit einer Ärztin oder einem Arzt.' : ' Für ein Kaloriendefizit braucht die App dein Alter.' : '';
  const karte = (k, titel, x) => `<button class="wahl" data-a="zielwahl" data-w="${k}" aria-pressed="${!V.zielneu && wahl === k}"><span><b>${titel}: ${fmt(x.kcal)} kcal</b><small>${makroText(x)}</small></span></button>`;
  return `<h2 style="margin-bottom:8px">Ziel pro Tag</h2><p class="leise" style="margin-bottom:12px">${woher}${grenze}</p>${anders ? `<div style="margin-bottom:14px">${karte('alt', 'Behalten', alt)}${karte('neu', 'Neu gerechnet', z)}</div>` : ''}
    <div class="paar">${zahlfeld('Kalorien', 'zielneu', w?.kcal, 'data-k="kcal"')}${zahlfeld('Eiweiß in g', 'zielneu', w?.e, 'data-k="e"')}</div><div class="paar" style="margin-top:10px">${zahlfeld('Kohlenhydrate in g', 'zielneu', w?.k, 'data-k="k"')}${zahlfeld('Fett in g', 'zielneu', w?.f, 'data-k="f"')}</div><p class="leise klein" style="margin-top:10px">Du kannst jeden Wert von Hand ändern, zum Beispiel auf dein Ziel aus einer anderen App. Die App rechnet dann damit weiter.</p><div id="zielhinweis">${zielHinweis(w, t)}</div>${K.achtung(p, z).map(x => `<p class="leise klein" style="margin-top:10px">${x}</p>`).join('')}`;
}
// Nur melden, was wirklich auffällt
function zielHinweis(w, t) {
  if (!(w?.kcal > 0)) return ''; const l = [], q = w.f * 9 / w.kcal;
  if (t?.jung && w.kcal < t.umsatz * 0.85) l.push('Für dein Alter ist das eher wenig. Unter 18 solltest du nicht abnehmen: Sinkt dein Gewicht, iss mehr.');
  else if (t && w.kcal < t.grund) l.push(`Das ist weniger, als dein Körper schon in Ruhe braucht (${fmt(Math.round(t.grund / 10) * 10)} kcal).`);
  if (w.f > 0 && q < 0.195) l.push(`Fett macht hier nur ${Math.round(q * 100)} % der Kalorien aus. In der Sportmedizin gelten 20 bis 30 % als Richtwert, das wären mindestens ${Math.round(w.kcal * 0.2 / 9)} g.`);
  const zus = w.e * 4 + w.k * 4 + w.f * 9; if (Math.abs(zus - w.kcal) > Math.max(100, w.kcal * 0.07)) l.push(`Eiweiß, Kohlenhydrate und Fett ergeben zusammen ${fmt(Math.round(zus / 10) * 10)} kcal, nicht ${fmt(w.kcal)}. Pass die Kohlenhydrate an, dann stimmt es wieder.`);
  return l.map(x => `<div class="hinweis" style="margin-top:12px">${x}</div>`).join('');
}
function waehleListe(p) { const l = filtere(da(), p.q || '', p.g, p.m).filter(u => u.id !== p.ausser && (p.q || p.g || !p.emp?.includes(u.id))); return `<ul class="liste">${l.map(u => uebZeile(u, 'gewaehlt', sym(p.emp ? 'tausch' : 'plus', 's'))).join('') || '<li class="r leise">Nichts gefunden</li>'}</ul>`; }
const mengenWerte = () => { const m = V.menge, g = zahl(m.g) || 0, n = L.naehr(m.x.p, g); return [['kcal', n.kcal, 0], ['Eiweiß', n.e, 1], ['Kohlenhydrate', n.k, 1], ['Fett', n.f, 1]].slice(ohneKcal() ? 1 : 0).map(([t, v, d]) => `<div${breitJung(t)}>${fmt(v, v < 10 ? d : 0)}<small>${t}</small></div>`).join('') + NW.zeile(n); };
function trefferListe(p) {
  const L1 = V.listen = { zuletzt: [], haeufig: [], treffer: [], online: p.online || [] }, k = (t, l) => l.length ? `<h3 style="margin:18px 0 6px">${t}</h3><ul class="liste">${l.join('')}</ul>` : '';
  if (!BLS.size) return '<p class="leise">Lebensmittelliste wird geladen …</p>';
  if (!p.q?.trim()) {
    L1.zuletzt = zuletzt().slice(0, 15); L1.haeufig = HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p }));
    return (p.rez ? '' : k('Meine Mahlzeiten', S.mahl.map(mahlZeile)) + `<button class="knopf leer kl" style="margin-top:10px" data-a="rez-neu">${sym('plus', 's')}Rezept anlegen</button>`) + kurzListe(p, 'zuletzt', 'Zuletzt', 6) + kurzListe(p, 'haeufig', 'Häufig', 8);
  }
  const eig = [...S.eigen.map(x => ({ ...x, bonus: 3.5 })), ...Object.values(S.off).filter(x => x.voll).map(x => ({ ...x, id: x.code, bonus: 2.5 })), ...HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 }))];
  L1.treffer = L.suche([...L.index(eig), ...suchIndex()], p.q, 120);
  const meine = p.rez ? [] : S.mahl.filter(m => m.n.toLowerCase().includes(p.q.trim().toLowerCase()));
  return `${meine.length ? `${k('Meine Mahlzeiten', meine.map(mahlZeile))}<h3 style="margin:18px 0 6px">Lebensmittel</h3>` : ''}${L1.treffer.length ? `<ul class="liste">${L1.treffer.map((x, i) => essenZeile(x, i, 'treffer')).join('')}</ul>` : '<p class="leise">In der Liste ist nichts Passendes.</p>'}${L1.online.length ? k('Marken von Open Food Facts', L1.online.map((x, i) => essenZeile(x, i, 'online'))) : p.onlineInfo ? `<p class="leise" style="margin-top:14px">${esc(p.onlineInfo)}</p>` : ''}${L1.online.length ? '' : `<button class="knopf zwei" style="margin-top:16px" data-a="online" ${p.laedt ? 'disabled' : ''}>${p.laedt ? 'Wird gesucht …' : 'Marken online suchen'}</button>`}`;
}

/* ---------- Vorschau für eingefügte Daten ---------- */
function vorschau(m) {
  const d = m.d;
  if (m.typ === 'trainingsplan') return { t: 'Neuer Trainingsplan', r: `${d.tage.map(t => `<section style="margin-bottom:22px"><h2>${esc(t.name)}</h2><p class="leise">${L.TAGE[t.wtag]}${dauerText(t.ueb, ', ')}</p><ul class="uebersicht" style="margin-top:8px">${t.ueb.map((p, i) => `<li class="${ssKlasse(t.ueb, i)}"><span>${ssMarke(t.ueb, i)}${esc(p.id ? U(p.id).name : p.name)}${p.id ? '' : ' <span class="marke">neu</span>'}</span><span class="z">${p.s} × ${p.von}–${p.bis}</span></li>`).join('')}</ul></section>`).join('')}<p class="leise">Der Plan ersetzt deinen bisherigen. Deine Trainings bleiben erhalten.</p>`, f: '<button class="knopf" data-a="imp-ok">Plan übernehmen</button>' };
  if (m.typ === 'essensplan') return { t: 'Neuer Essensplan', r: `${d.map((t, i) => { const s = L.addiere(t.flatMap(x => x.t.map(z => L.naehr(z.p, z.g)))); return t.length ? `<section style="margin-bottom:18px"><div class="zeile"><h3>${L.TAGE[i]}</h3><span class="z leise">${fmt(s.kcal)} kcal, ${fmt(s.e)} g Eiweiß</span></div><p class="leise">${t.map(x => esc(x.n)).join(', ')}</p></section>` : ''; }).join('')}<p class="leise">Die Summen rechnet die App selbst nach. Nährwerte kommen aus der Lebensmittelliste, wenn die Zutat dort eindeutig ist.</p>`, f: '<button class="knopf" data-a="imp-ok">Essensplan übernehmen</button>' };
  if (m.typ === 'teller') { const s = L.addiere(d.map(z => L.naehr(z.tab && z.bls ? z.bls.p : z.p, z.g))); return { t: 'Teller prüfen', r: `<p class="leise" style="margin-bottom:10px">Passe die Gramm an, wenn etwas nicht stimmt.</p>${m.weg ? `<div class="hinweis warn" style="margin-bottom:10px">${mehrzahl(m.weg, 'Zutat war', 'Zutaten waren')} unvollständig und ${m.weg === 1 ? 'fehlt' : 'fehlen'} hier.</div>` : ''}<ul class="liste">${d.map((z, i) => `<li style="padding:12px 0"><div class="zeile"><span>${esc(z.n)}${z.un ? ' <i class="marke fok">unsicher</i>' : ''}</span><input data-i="tellerg" data-n="${i}" class="z" style="width:84px;height:44px;text-align:right;background:var(--eisen2);border:0;border-radius:9px;padding:0 10px;font-size:20px" inputmode="decimal" value="${String(z.g).replace('.', ',')}" aria-label="Gramm ${esc(z.n)}"><span class="leise">g</span></div>${z.bls ? `<div class="chips um tchips" style="margin-top:8px">${chip('tellertab', i, `Tabelle: ${esc(z.bls.n)}, ${fmt(z.bls.p.kcal)} kcal`, z.tab, 'data-t="1"')}${z.p ? chip('tellertab', i, `Claude: ${fmt(z.p.kcal)} kcal`, !z.tab, 'data-t=""') : ''}</div>` : `<p class="leise klein">${z.of ? 'Offizielle Werte, sagt Claude' : 'Nährwerte von Claude geschätzt'}</p>`}</li>`).join('')}</ul><div class="vier" style="margin:18px 0" id="tellersumme">${tellerSumme(s)}</div><div id="awspanne">${awSpanne(awTeller(m))}</div><div class="chips um">${Object.entries(MZ).map(([k, t]) => chip('impmz', k, t, m.mz === k)).join('')}</div>${awMerk(m, m.name, d.length > 1)}`, f: '<button class="knopf" data-a="imp-ok">Alles eintragen</button>' }; }
  const sz = d.trainings.reduce((a, t) => a + t.ueb.reduce((b, u) => b + u.saetze.length, 0), 0), da0 = d.trainings.map(t => t.datum).sort();
  return { t: 'Alte Daten prüfen', r: `<p><span class="gross">${d.trainings.length}</span> <span class="leise">${d.trainings.length === 1 ? 'Training' : 'Trainings'} mit ${sz} Sätzen${da0.length ? `, ${L.tagMonat(da0[0])}${da0[0].slice(0, 4)} bis ${L.tagMonat(da0.at(-1))}${da0.at(-1).slice(0, 4)}` : ''}</span></p><p style="margin-top:8px">${mehrzahl(d.gewicht.length, 'Eintrag', 'Einträge')} zum Körpergewicht.</p>${d.weg ? `<div class="hinweis warn" style="margin-top:12px">${mehrzahl(d.weg, 'Angabe war', 'Angaben waren')} unvollständig oder unmöglich und ${d.weg === 1 ? 'fehlt' : 'fehlen'} hier.</div>` : ''}${m.unklar ? `<div class="hinweis warn" style="margin-top:12px">Der erste Satz ist als <b>${esc(m.unklar)}</b> gelesen. Stimmt das nicht, trenn die Spalten mit Semikolon statt Komma und füg die Tabelle neu ein.</div>` : ''}
    ${d.neu.length ? `<section class="block"><h2>Unbekannte Übungen</h2><p class="leise" style="margin-bottom:10px">Ordne sie einem Gerät zu oder lass sie neu anlegen.</p>${d.neu.map((n, i) => `<label class="feld" style="margin-bottom:12px"><span>${esc(n)}</span><select data-i="zuordnen" data-n="${i}"><option value="">Neu anlegen</option>${Object.entries(GRUPPEN).map(([g, t]) => { const l = [...UM.values()].filter(u => u.gruppe === g); return l.length ? `<optgroup label="${t}">${l.map(u => `<option value="${u.id}" ${m.karte[n] === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>`).join('')}</section>` : ''}
    <section class="block"><h2>Trainings</h2><ul class="uebersicht">${d.trainings.slice(0, 40).map(t => `<li><span>${L.tagMonat(t.datum)}${t.datum.slice(0, 4)} ${esc(t.name)}</span><span class="z">${t.ueb.reduce((a, u) => a + u.saetze.length, 0)} Sätze</span></li>`).join('')}</ul></section>`, f: '<button class="knopf" data-a="imp-ok">Daten übernehmen</button>' };
}
const tellerSumme = s => [['kcal', s.kcal], ['Eiweiß', s.e], ['Kohlenhydrate', s.k], ['Fett', s.f]].slice(ohneKcal() ? 1 : 0).map(([t, v]) => `<div${breitJung(t)}>${fmt(v)}<small>${t}</small></div>`).join('') + NW.zeile(s);

document.addEventListener('touchstart', () => {}, { passive: true }); // Erst damit zeigt Safari auf dem iPhone gedrückte Knöpfe (:active)
/* ==================== Zeichnen ==================== */
const TABS = { heute: ['Heute', 'hantel', heute], plan: ['Plan', 'kalender', planAnsicht], essen: ['Essen', 'besteck', essen], verlauf: ['Verlauf', 'verlauf', verlaufAnsicht], coach: ['Coach', 'blase', coach] };
let vorher = '', woVorher = '', blattTiefe = 0;
// Leisten zum Schieben: Nach einem Tipp wird die Seite neu gebaut. Die Leiste bleibt trotzdem, wo sie war, und die gewählte Taste ist ganz zu sehen
const leisten = el => $$('.chips:not(.um)', el).map(e => [e.firstElementChild?.dataset.a, e.scrollLeft]);
function leistenZurueck(el, alt) {
  $$('.chips:not(.um)', el).forEach((e, i) => {
    if (e.scrollWidth <= e.clientWidth) return; if (alt[i]?.[0] === e.firstElementChild?.dataset.a) e.scrollLeft = alt[i][1];
    const k = $('[aria-pressed=true]', e); if (!k) return; const a = k.offsetLeft - e.offsetLeft, z = a + k.offsetWidth; if (a - 16 < e.scrollLeft) e.scrollLeft = a - 16; else if (z + 16 > e.scrollLeft + e.clientWidth) e.scrollLeft = z + 16 - e.clientWidth;
  });
}
function zeichne(nachOben) {
  const lauf = V.training && S.aktiv, k = lauf ? 'training' : V.tab, y = scrollY;
  const ru = S.aktiv?.region || wochenstand(L.montag(iso())).find(t => t.datum === iso() && !t.aus && !t.w)?.t.region; document.documentElement.dataset.bereich = lauf || V.tab === 'heute' ? { r: 'g' }[ru] || ru || 'heute' : V.tab;
  const tippt = satzTippt(), lst = leisten($('#inhalt')); $('#inhalt').toggleAttribute('data-fokus', !!lauf && fokusAn()); $('#inhalt').dataset.sicht = lauf ? 'training' : `${V.tab} ${V[V.tab] || ''}`.trim(); $('#inhalt').innerHTML = lauf ? trainingAnsicht() : TABS[V.tab][2](); tippt?.(); leistenZurueck($('#inhalt'), lst);
  $('#leiste').hidden = !!lauf;
  if (!lauf) $('#leiste').innerHTML = `<div>${Object.entries(TABS).map(([n, [t, s]]) => `<button data-a="tab" data-w="${n}" ${n === V.tab ? 'aria-current="page"' : ''}>${sym(s)}${t}</button>`).join('')}</div>`;
  scrollTo(0, nachOben || k !== vorher ? 0 : y); vorher = k; const wo = [k, V.essen, V.plan, V.verlauf, V.etag, V.pwt, V.tag, V.monat, V.woche, V.offen].join(); if (wo !== woVorher) { woVorher = wo; toastAlt(); } pauseZeigen(); laufUhr(); figurBilder(); fokusPasst();
  wischBereit(!!lauf || !!$('.uebung[data-v]')); $$('.ziehbar').forEach(ziehbar); if (!lauf && V.tab === 'essen') scanVorab();
  // Alle Blätter zu: Der Fokus geht zurück auf den Knopf, der das erste geöffnet hat. Sonst springen Vorlesen und Tastatur an den Seitenanfang.
  if (V.vor && !V.blatt.length) { const v = Object.entries(V.vor); V.vor = null; if (!$('#inhalt').contains(document.activeElement)) $$('#inhalt [data-a]').find(e => v.every(([k, x]) => e.dataset[k] === x))?.focus({ preventScroll: true }); }
}
function blatt(neu) {
  const el = $('#blatt'), p = V.blatt.at(-1); if (neu || !p && el.open) V.bild++;
  if (neu && p && V.blatt.length >= blattTiefe) toastAlt(); blattTiefe = V.blatt.length; // Beim Schließen bleibt die Meldung, dann ist man wieder da, wo es war
  if (!p || p.typ !== 'scanner' || neu) kameraStopp();
  filmStopp(); if (p?.typ !== 'kfa') menschWeg();
  if (!p) { if (el.open) { el.close(); leisteRuht(); document.body.classList.remove('zu'); toastZeigen(); } return; }
  const b = BL[p.typ](p), y = neu ? p.y || 0 : $('.rumpf', el)?.scrollTop || 0, lst = neu ? [] : leisten(el); delete p.y;
  el.innerHTML = `<header><h2 id="blatt-titel" tabindex="-1">${esc(b.t)}</h2><button class="rund" data-a="zu" aria-label="${V.blatt.length > 1 ? 'Zurück' : 'Schließen'}">${sym(V.blatt.length > 1 ? 'zurueck' : 'kreuz')}</button></header><div class="rumpf">${b.r}</div><footer>${b.f || ''}</footer>`;
  if (!el.open) { el.showModal(); document.body.classList.add('zu'); }
  toastZeigen();
  $('.rumpf', el).scrollTop = y; leistenZurueck(el, lst); if (neu) $('#blatt-titel').focus({ preventScroll: true });
  if (neu) b.nach?.(p);
  b.immer?.(p); figurBilder();
}
const oeffne = (typ, p = {}) => { const o = V.blatt.at(-1); if (!o) V.vor = V.knopf?.closest('#inhalt') ? { ...V.knopf.dataset } : null; if (o) o.y ??= $('#blatt .rumpf')?.scrollTop; V.blatt.push({ typ, ...p }); blatt(true); };
const zu = (n = 1) => { V.blatt.splice(-n); blatt(true); };
const alleZu = () => { V.blatt = []; blatt(); nachladen(); };
const neuzeichnen = () => { zeichne(); if (V.blatt.length) blatt(); };
// Wochenleiste: Wer mit Tastatur oder Vorlesen unterwegs ist, bleibt nach dem Neuzeichnen auf seinem Knopf. Nach einem Tipp mit dem Finger ist nichts zu tun.
const leisteNeu = (q, el, e) => { const f = el === document.activeElement || e?.detail === 0; zeichne(); if (f) ($(q) || $('.wtage [aria-pressed=true]'))?.focus({ preventScroll: true }); };

/* ==================== Lebensmittel laden, Barcode, Online-Suche ==================== */
let laden;
function essenLaden() {
  return laden ||= fetch('lebensmittel.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(({ l }) => {
    const x = L.ausBls(l);
    BLS = new Map(x.map(y => [y.c, y])); IDX = null;
  }).catch(e => { laden = null; console.error(e); toast('Die Lebensmittelliste konnte nicht geladen werden.'); });
}
async function hole(url) {
  const a = new AbortController(), t = setTimeout(() => a.abort(), 12000);
  try { const r = await fetch(url, { signal: a.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.status === 404) return null; if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); } finally { clearTimeout(t); }
}
const OFF_FELDER = 'code,product_name,product_name_de,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,nutriments';
async function offHolen(code) {
  const r = await hole(`https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(code)}.json?fields=${OFF_FELDER}`);
  return r?.product && r.status !== 'failure' ? L.offProdukt(r.product, code) : null;
}
async function gescannt(code) {
  const hier = V.blatt.at(-1), mz = V.blatt.at(-1)?.mz || mzJetzt(), info = t => { const e = $('#kamerainfo'); if (e) e.textContent = t; };
  const eigen = S.eigen.find(x => x.code === code), alt = eigen || S.off[code];
  if (alt?.voll || eigen) return mengeAuf(alt, mz);
  info(`Barcode ${code} erkannt. Das Produkt wird gesucht …`);
  let p;
  try { p = await offHolen(code); } catch (e) {
    console.warn(e); if (V.blatt.at(-1) !== hier) return;
    V.ess = { n: '', marke: '', code, p: {}, einheit: 'g', info: navigator.onLine ? 'Open Food Facts antwortet gerade nicht. Du kannst die Werte von der Packung eintragen.' : 'Kein Internet. Du kannst die Werte von der Packung eintragen.' }; V.essmz = mz; V.blatt.pop(); return oeffne('lebensmittel');
  }
  if (V.blatt.at(-1) !== hier) return; // Wer inzwischen zurückgegangen ist, bekommt kein Fenster mehr
  if (p?.voll) { merkeOff(p); return mengeAuf(p, mz); }
  V.ess = { n: p?.n || '', marke: p?.marke || '', code, p: { ...(p?.p || {}) }, einheit: p?.einheit || 'g', pg: p?.pg, info: p?.n ? 'Für dieses Produkt fehlen Nährwerte. Ergänze sie von der Packung.' : 'Dieses Produkt ist noch nicht in der Datenbank. Trag die Werte einmal von der Packung ein.' };
  V.essmz = mz; V.blatt.pop(); oeffne('lebensmittel');
}
// Früher gescannte Produkte haben noch keine gesättigten Fettsäuren: beim nächsten Öffnen einmal still nachholen
async function offNachholen(x) {
  const alt = S.off[x.code]; if (!alt || x.eigen || 'gf' in x.p || !navigator.onLine) return;
  try {
    const p = await offHolen(x.code); if (!p?.voll) return merkeOff({ ...alt, p: { ...alt.p, gf: null } });
    p.p = { gf: null, ...p.p }; merkeOff(p); // null heißt: nachgesehen, gibt es dort nicht
    if (V.menge?.x === x) { V.menge.x = NW.inEinheit(p, x.einheit || 'g'); if (V.blatt.at(-1)?.typ === 'menge') blatt(); }
  } catch (e) { console.warn(e); }
}
function merkeOff(p) { S.off[p.code] = p; const k = Object.keys(S.off); if (k.length > 600) delete S.off[k[0]]; sichere('off'); }
let kameraAus = null;
function kameraStopp() { kameraAus?.(); kameraAus = null; }
// Kamera und Lesemodul schon vorbereiten, während man noch auf der Essensseite ist. Die Kamera selbst geht erst beim Tippen an.
let scanBereit = false;
function scanVorab() { if (scanBereit) return; scanBereit = true; const los = () => import('./scanner.js').then(m => m.vorbereiten()).catch(() => { scanBereit = false; }); window.requestIdleCallback ? requestIdleCallback(los, { timeout: 2500 }) : setTimeout(los, 600); }
function kameraFehler(e, p) {
  console.warn(e); const x = $('#kamerainfo'); if (V.blatt.at(-1) !== p || !x) return;
  $('.kamera')?.classList.add('zu');
  x.textContent = e.name === 'NotAllowedError' ? `Die Kamera ist nicht erlaubt. ${!G.ANDROID ? 'Schließe die App ganz, öffne sie neu und tippe bei der Frage auf Erlauben.' : G.INSTALLIERT ? 'Halte das App-Symbol gedrückt, tippe auf App-Info, dann auf Berechtigungen, und erlaube die Kamera.' : 'Tippe auf das Zeichen links neben der Adresse, dann auf Berechtigungen, und erlaube die Kamera.'} Bis dahin geht „Foto nehmen“ oder die Nummer.` : 'Die Kamera lässt sich hier nicht öffnen. Nimm ein Foto vom Barcode oder tippe die Nummer ein.';
}
async function kameraStart(p) {
  kameraStopp(); const v = $('.kamera video'), info = t => { const e = $('#kamerainfo'); if (e) e.textContent = t; };
  try {
    const { starte: an } = await import('./scanner.js');
    const stopp = await an(v, {
      da: () => { $('.kamera')?.classList.add('an'); info('Halte den Barcode etwa eine Handlänge vor die Kamera.'); }, fehler: e => { kameraAus = null; kameraFehler(e, p); },
      gefunden: c => { kameraAus = null; gescannt(c); },
      zeitUm: () => { kameraAus = null; const e = $('#kamerainfo'); if (e) e.innerHTML = 'Die Kamera ist aus, um Akku zu sparen. <button data-a="kamera" style="text-decoration:underline;min-height:44px">Weiter scannen</button>'; },
      licht: f => { const b = $('#licht'); if (b) { b.hidden = false; b.onclick = async () => b.setAttribute('aria-pressed', await f()); } },
    });
    if (V.blatt.at(-1) !== p) stopp(); else kameraAus = stopp;
  } catch (e) {
    kameraFehler(e, p);
  }
}
function mengeAuf(x, mz, start) {
  const m = S.merk[schluessel(x)]; x = { ...x, p: werteVon({ p: x.p, q: quelle(x), ref: x.c || x.code || x.id }) };
  // Getränke gehen in der Einheit auf, die zuletzt gewählt wurde
  if (!start && S.einst.trink && NW.trinkbar(x)) x = NW.inEinheit(x, S.einst.trink); const zuvor = m?.g && NW.trinkbar(x) ? NW.mengeIn(m.g, m, x.einheit || 'g') : m?.g;
  V.menge = { x, g: String(start || zuvor || x.pg || 100).replace('.', ','), neu: true, mz: mz || mzJetzt(), d: V.etag, rez: V.blatt.some(b => b.typ === 'rezept') };
  while (V.blatt.length && V.blatt.at(-1).typ !== 'suche') V.blatt.pop();
  oeffne('menge');
  offNachholen(x);
}
function eintragen(d, mz, l) {
  const t = S.f.get(d) || []; for (const x of l) t.push({ id: neuId(), t: Date.now(), mz, ...x });
  S.f.set(d, t); V.auf[`mz-${d}-${mz}`] = true; return sichereF(d);
}
const alsEintrag = (x, g) => ({ n: x.n, marke: x.marke || '', q: quelle(x), ref: x.c || x.code || x.id || '', eh: x.einheit || 'g', ...(x.tr ? { tr: 1 } : {}), g, pg: x.pg || null, p: NW.fuerEintrag(x.p) });
const essenTag = () => V.tab === 'essen' ? V.etag : iso();
// Zutat aus der Lebensmittelliste suchen, aber nur nehmen, wenn die Kalorien dazu passen
function tabellenWert(z) {
  const k = L.suche([...L.index(HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 }))), ...suchIndex()], z.n, 6);
  return k.find(x => !z.p || Math.abs(x.p.kcal - z.p.kcal) <= Math.max(25, z.p.kcal * 0.3)) || (z.p ? null : k[0]) || null;
}

/* ==================== Eingefügten Text prüfen und übernehmen ==================== */
async function pruefe(text) {
  const p = V.blatt.at(-1), nein = t => { p.text = text; p.fehler = t; blatt(); };
  const antwort = AW.ohneAuftrag(text); if (antwort !== text && !antwort.includes('{')) return nein('Das ist noch dein Text für Claude. Füg ihn in der Claude-App ein und kopier dann die Antwort.');
  let o = L.jsonAusText(antwort); if (Array.isArray(o)) o = o.length && o[0]?.datum ? { trainings: o } : { tage: o };
  if (!o) o = L.csvAltdaten(text);
  if (!o) return nein(!text.trim() ? 'Das Feld ist noch leer.' : /"(zutaten|tage|trainings)"/.test(antwort) ? 'Der Datenblock ist beschädigt oder abgeschnitten. Kopiere die ganze Antwort von Claude noch einmal.' : `Darin steckt kein Datenblock. ${antwort.includes('?') ? 'Hat Claude etwas gefragt? Antworte dort kurz und kopier dann die neue Antwort.' : 'Kopiere die ganze Antwort von Claude, auch den grauen Kasten.'}`);
  const typ = o.typ || (o.trainings || o.gewicht ? 'altdaten' : o.zutaten ? 'teller' : o.tage?.[0]?.uebungen ? 'trainingsplan' : o.tage ? 'essensplan' : '');
  if (typ === 'trainingsplan') { const d = L.lesePlan(o, finde, id => U(id).art === 'cardio'); if (!d.tage.length) return nein('Im Datenblock steht kein Training.'); V.imp = { typ, d }; }
  else if (typ === 'altdaten') { const d = L.leseAltdaten(o, finde); if (!d.trainings.length && !d.gewicht.length) return nein('Im Datenblock stehen keine lesbaren Trainings oder Gewichte.'); V.imp = { typ, d, karte: Object.create(null), unklar: o.unklar }; }
  else if (typ === 'teller' || typ === 'essensplan') {
    await essenLaden(); if (!BLS.size) return nein('Die Lebensmittelliste fehlt noch. Öffne die App einmal mit Internet.');
    if (typ === 'teller') { const d = L.leseZutaten(o.zutaten).map(z => { const b = tabellenWert(z); return { ...z, bls: b, tab: !!b && !(z.et && z.p) && !(o.name && z.p && Math.abs(b.p.kcal - z.p.kcal) > z.p.kcal * AW.NAH) }; }).filter(z => z.p || z.bls); if (!d.length) return nein('Im Datenblock stehen keine Zutaten.'); V.imp = { typ, d, ...awImp(o, d) }; }
    else { const d = L.leseEssensplan(o); if (!d) return nein('Im Datenblock steht kein Essensplan.'); d.forEach(t => t.forEach(m => { m.t = m.t.map(z => { const b = tabellenWert(z); return { n: z.n, g: z.g, p: b?.p || z.p, ...(b ? { c: b.c } : {}) }; }).filter(z => z.p); })); V.imp = { typ, d }; }
  } else return nein('Diesen Datenblock kennt die App nicht.');
  p.text = text; p.fehler = ''; oeffne('vorschau');
}
function eigeneUebung(name, art = 'ges') {
  const u = { id: `ei-${neuId()}`, name, gruppe: 'ei', art, prim: [], sek: [], schritt: 2.5, von: 8, bis: 12, pause: 120, hinweis: '' };
  S.ueig.push(u); uebungenNeu(); return u.id;
}
// Neuer Plan: Tage, die es schon gab, behalten ihre Kennung. So zählt weiter, was diese Woche schon trainiert ist.
function tagIds(tage) {
  const frei = [...S.plan.tage], hol = f => { const i = frei.findIndex(f); return i < 0 ? null : frei.splice(i, 1)[0].id; }, l = tage.map(t => hol(x => x.name === t.name));
  return tage.map((t, i) => ({ ...t, id: l[i] || hol(x => x.wtag === t.wtag) || neuId() }));
}
async function uebernehmen() {
  const { typ, d, karte = {} } = V.imp;
  if (typ === 'trainingsplan') {
    const alt = S.plan, versch = S.versch, neu = Object.create(null), id = p => p.id || (neu[p.name] ||= eigeneUebung(p.name));
    S.plan = { tage: tagIds(d.tage.map(t => { const ueb = t.ueb.map(p => ({ id: id(p), s: p.s, von: p.von, bis: p.bis, p: p.p, ...SS.mit(p) })), r = { o: 0, u: 0 }; ueb.forEach(p => { const g = regionVon(U(p.id)); if (g in r) r[g] += p.s; }); return { name: t.name, region: r.o > r.u * 2 ? 'o' : r.u > r.o * 2 ? 'u' : 'g', wtag: t.wtag, ueb }; })), seit: iso() }; S.versch = {}; alterAnwenden(false);
    await Promise.all([sichere('plan'), sichere('versch'), sichere('ueig')]); alleZu(); V.tab = 'plan'; V.plan = 'wochenplan'; zeichne(true); toast('Neuer Plan übernommen', () => { S.plan = alt; S.versch = versch; sichere('plan'); sichere('versch'); zeichne(); }); return;
  }
  if (typ === 'essensplan') { const alt = S.eplan; S.eplan = { art: 'claude', tage: d }; await sichere('eplan'); alleZu(); V.tab = 'essen'; V.essen = 'plan'; zeichne(true); toast('Essensplan übernommen', alt && (() => { S.eplan = alt; sichere('eplan'); zeichne(); })); return; }
  if (typ === 'teller') return tellerEintragen(V.imp);
  const neu = Object.create(null), map = u => u.id || karte[u.name] || (neu[u.name] ||= eigeneUebung(u.name)), zaehler = {}, paare = [], zahlen = l => JSON.stringify(l.map(u => u.saetze.map(s => [s.kg, s.w])));
  let trainings = d.trainings.map(t => ({ ...t, id: `alt-${t.datum}-${zaehler[t.datum] = (zaehler[t.datum] || 0) + 1}` })), gewicht = d.gewicht;
  // Steht an einem Tag schon etwas anderes, entscheidet der Mensch. Von selbst wird nichts ersetzt.
  const tAnders = t => S.w.has(t.id) && zahlen(S.w.get(t.id).ueb) !== zahlen(t.ueb), gAnders = g => S.kg.some(x => x.d === g.d && x.kg !== g.kg), nt = trainings.filter(tAnders).length, ng = gewicht.filter(gAnders).length;
  if (nt + ng) {
    const a = await frage('Da steht schon etwas', `${[nt && mehrzahl(nt, 'Training', 'Trainings'), ng && mehrzahl(ng, 'Gewicht', 'Gewichte')].filter(Boolean).join(' und ')} ${nt + ng === 1 ? 'hat' : 'haben'} am selben Tag in der App andere Zahlen. Was soll gelten?`, 'Das Neue', '', 'Was schon da ist'); if (!a) return;
    if (a === 'zwei') { trainings = trainings.filter(t => !tAnders(t)); gewicht = gewicht.filter(g => !gAnders(g)); }
  }
  for (const t of trainings) {
    const { id } = t, st = L.vonIso(t.datum).getTime();
    const r = { o: 0, u: 0 }, ueb = t.ueb.map(u => ({ id: map(u), saetze: u.saetze.map(s => ({ ...s })) })); ueb.forEach(e => { const g = regionVon(U(e.id)); if (g in r) r[g] += e.saetze.length; });
    const w = { id, tag: null, name: t.name, region: r.o > r.u * 2 ? 'o' : r.u > r.o * 2 ? 'u' : 'g', datum: t.datum, start: st, ende: st + 36e5, alt: true, ueb }; S.w.set(id, w); paare.push(DB.schreibe(`w:${id}`, w));
  }
  for (const g of gewicht) gewichtSetzen(g.d, g.kg);
  try { await Promise.all(paare); } catch (e) { console.error(e); return toast('Speichern hat nicht geklappt. Versuch es noch einmal.'); }
  await Promise.all([sichere('kg'), sichere('ueig')]); alleZu(); V.tab = 'verlauf'; V.verlauf = trainings.length ? 'kraft' : 'gewicht'; V.spanne = '1j'; zeichne(true); toast(`${mehrzahl(trainings.length, 'Training', 'Trainings')} übernommen`);
}
const kfaSetzen = (d, v, s) => { S.kfa = [...S.kfa.filter(x => x.d !== d), { d, v, ...(s ? { s: 1 } : {}) }].sort((a, b) => a.d < b.d ? -1 : 1); sichere('kfa'); };
// Angaben vom ersten Start: alles freiwillig, aber wenn, dann mögliche Werte
const ICH = { alter: [10, 100, 'dein Alter in Jahren'], cm: [120, 230, 'deine Größe in cm'], kg: [25, 300, 'dein Gewicht in kg'] }, ichFalsch = () => Object.entries(ICH).find(([k, [a, b]]) => V.pl?.ich?.[k] != null && !(V.pl.ich[k] >= a && V.pl.ich[k] <= b));
// Mann oder Frau muss sein, wenn es weitergeht: Davon hängen Kalorien, Körperfett und Figur ab
const ichOk = r => { const f = ichFalsch(), g = V.frisch && !V.pl.schritt && r > 0 && !V.pl.ich.g; if (f) toast(`Prüf ${f[1][2]}.`); else if (g) toast('Tippe oben noch an, ob Mann oder Frau.'); return !f && !g; };
function ichMerken() {
  const { g, alter, cm, kg } = V.pl?.ich || {}; if (ichFalsch() || ![g, alter, cm, kg].some(x => x != null)) return;
  S.einst.person = { ...S.einst.person, ...Object.fromEntries(Object.entries({ g, alter, cm, ...(V.pl.schritte ? { schritte: Number(V.pl.schritte) } : {}), ...(V.pl.ich.bauch > 40 ? { bauch: V.pl.ich.bauch, bauchD: iso() } : {}) }).filter(([, x]) => x != null)) }; if (alter) delete S.einst.person.alterD; sichere('einst'); if (kg) { gewichtSetzen(iso(), kg); sichere('kg'); } alterAnwenden();
}
const gewichtSetzen = (d, kg) => { S.kg = [...S.kg.filter(x => x.d !== d), { d, kg }].sort((a, b) => a.d < b.d ? -1 : 1); };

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
    uebernimm(await DB.alles()); mSpeicher = null; probe();
  } catch (e) { // Schaden fällt oft erst beim Zeichnen auf. Dann alles zurück auf den Stand davor
    console.error(e); try { if (alt) { await DB.ersetzeAlles(alt); uebernimm(new Map(alt)); mSpeicher = null; } zeichne(); } catch { return rettung(); }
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

/* ==================== Aktionen ==================== */
const hinweisWeg = k => { S.einst.weg[k] = 1; sichere('einst'); };
// Was vor dem Start nur für ein Training geändert wurde, liegt in S.plan.vorab unter „Montag|Tag“. Der Plan selbst bleibt, wie er ist. Ändert er sich, gilt wieder der Plan.
const planStand = t => JSON.stringify(t.ueb.map(x => [x.id, x.s, x.von, x.bis, x.ss])), vorabVon = (mo, t) => { const v = t && S.plan.vorab?.[`${mo}|${t.id}`]; return v?.b === planStand(t) ? v : null; };
// Ändert sich der Plan selbst durch „Immer im Plan“, bleiben die Änderungen anderer Wochen gültig
const vorabMit = (t, tu) => { const alt = planStand(t); tu(); const neu = planStand(t); for (const [k, v] of Object.entries(S.plan.vorab || {})) if (v.b === alt && k.endsWith(`|${t.id}`)) v.b = neu; };
// Unterscheidet sich das, was für ein Training geändert wurde, wirklich vom Plan? Von Hand gesetzte Gewichte (hand) gehören nie in den Plan.
const vorabAnders = (v, t) => { const f = l => JSON.stringify(l.map((x, i) => [x.id, x.s, x.von, x.bis, SS.teil(l, i)])); return !!v && f(v.ueb) !== f(t.ueb); };
const mitVorab = (t, mo) => { const v = vorabVon(mo, t); return v ? { ...t, ueb: v.ueb } : t; };
// V.startMo: die Woche der Karte, von der aus gestartet wird. Wer die Karte der nächsten Woche geändert hat, startet auch genau diese Fassung.
const startTag = (id, d = iso()) => { const t = S.plan.tage.find(x => x.id === id), mo = L.montag(d); if (V.startMo && d === iso() && vorabVon(V.startMo, t)) return mitVorab(t, V.startMo); return t && (vorabVon(mo, t) || !L.erledigt(alleW(), id, mo) ? mitVorab(t, mo) : mitVorab(t, L.plus(mo, 7))); };
function vorabTag(k) {
  const [, mo, ...i] = k.split('|'), id = i.join('|'), t = S.plan.tage.find(x => x.id === id); if (!t) return null; let v = vorabVon(mo, t);
  if (!v) { const alt = L.plus(L.montag(iso()), -7), l = S.plan.vorab ||= {}; for (const x of Object.keys(l)) if (x < alt) delete l[x]; v = l[`${mo}|${id}`] = { b: planStand(t), ueb: structuredClone(t.ueb) }; }
  return { id: k, name: t.name, ueb: v.ueb, v, t, set ueb_(x) { v.ueb = x; } };
}
const istVorab = id => String(id).startsWith('v|'), planTag = id => istVorab(id) ? vorabTag(id) : S.plan.tage.find(t => t.id === id), planSpeichern = () => { sichere('plan'); blatt(); zeichne(); };
/* ---------- Woche umstellen ---------- */
// lage merkt sich nur, was in diesem Blatt schon verschoben wurde. Erst „Übernehmen“ speichert. Geschaffte Trainings bleiben an ihrem Tag.
function schiebListe(p) {
  if (p.art === 'immer') return S.plan.tage.map(t => ({ id: t.id, t, von: t.wtag, tag: p.lage[t.id] ?? t.wtag }));
  return wochenstand(p.mo).map(x => { const von = L.wtag(x.w ? x.w.datum : x.datum); return { id: x.id, t: x.t, von, fest: !!x.w, aus: x.aus && !x.frei && p.lage[x.id] == null, tag: x.w ? von : p.lage[x.id] ?? von }; });
}
const schiebGeht = (p, i) => p.art === 'immer' || L.plus(p.mo, i) >= iso();
function schiebLeg(id, i) { const p = V.blatt.at(-1); if (p?.typ !== 'schieben') return; const x = schiebListe(p).find(x => x.id === id); p.wahl = null; if (x && !x.fest && i !== x.tag && schiebGeht(p, i)) p.lage[id] = i; blatt(); }
function schiebAn(p) {
  const el = $('#blatt .swliste'); if (!el) return;
  greifen(el, { karte: '.swk[data-id]', ziel: '.swtag', rolle: $('#blatt .rumpf'), darf: (k, z) => schiebGeht(p, Number(z.dataset.t)), leg: (k, z) => z && schiebLeg(k.dataset.id, Number(z.dataset.t)) });
}
const verschiebe = (mo, id, v) => { const t = planTag(id); if (v === L.plus(mo, t.wtag)) delete S.versch[`${mo}|${id}`]; else S.versch[`${mo}|${id}`] = v; const alt = L.plus(iso(), -60); for (const k of Object.keys(S.versch)) if (k.slice(0, 10) < alt) delete S.versch[k]; return sichere('versch'); };
const A = {
  undo: () => { zuruecknehmen?.(); toastWeg(); }, zu: () => { const { typ } = V.blatt.at(-1) || {}; if (typ === 'planer' && V.frisch) return A['plan-spaeter'](); if (typ === 'uebneu') V.uneu = null; if (typ === 'rezept') rezWeg(); zu(); zeichne(); },
  momentum: () => { V.tab = 'verlauf'; V.verlauf = 'momentum'; V.woche = L.montag(iso()); zeichne(true); },
  tab: ({ w }) => { if (w === 'essen' && V.tab !== 'essen') { V.etag = iso(); V.em = null; V.estufe = 'w'; } if (w === V.tab) { if (w === 'heute' && (V.wahl || V.hm)) { V.wahl = V.hm = V.htag = null; zeichne(); } scrollTo(0, 0); return; } V.tab = w; V.vfrei = V.voff = V.pueb = null; V.supplda = ''; V.auf = {}; zeichne(true); },
  blatt: ({ w, id }) => { if (w === 'bereich') V.ber = null; if (w === 'wiegen') V.kgneu = null; if (w === 'ziel') { V.pers = null; V.zielneu = V.zielwahl = null; } if (w === 'uebneu') V.uneu = null; if (w === 'aktiv') V.akt = null; if (w === 'mzzeiten') V.mzt = null; if (w === 'planer') V.pl = null; if (w === 'startwerte') V.start = {}; if (w === 'tagplan') V.planoffen = null; oeffne(w, { id }); },
  planteil: ({ w }) => { V.plan = w; zeichne(); }, essenteil: ({ w }) => { V.essen = w; zeichne(); }, verlaufteil: ({ w }) => { V.verlauf = w; zeichne(true); },
  monat: ({ w }) => { const [j, m] = V.monat.split('-').map(Number); V.monat = iso(new Date(j, m - 1 + Number(w), 1, 12)).slice(0, 7); zeichne(); },
  tag: ({ w }) => { V.tag = w; if (w.slice(0, 7) !== V.monat) V.monat = w.slice(0, 7); zeichne(); }, woche: ({ w }) => { V.woche = L.plus(V.woche, Number(w)); zeichne(); }, spanne: ({ w }) => { V.spanne = w; neuzeichnen(); },
  etag: ({ w }, el, e) => { V.etag = w; if (V.em) V.em = w.slice(0, 7); leisteNeu(`.wtage [data-w="${w}"]`, el, e); }, ewoche: ({ w }, el, e) => { V.etag = L.wocheWeiter(V.etag, Number(w), iso()) || V.etag; leisteNeu(`[data-a=ewoche][data-w="${w}"]:enabled`, el, e); }, pwt: ({ w }) => { V.pwt = Number(w); zeichne(); }, ggruppe: ({ w }) => { V.ggruppe = w; zeichne(); },
  klappe: ({ k, kurz }, el) => { const auf = el.getAttribute('aria-expanded') !== 'true'; el.setAttribute('aria-expanded', auf); (document.getElementById(el.getAttribute('aria-controls')) || el.nextElementSibling).hidden = !auf; if (kurz) V.auf[k] = auf; else { S.einst.auf = { ...(typeof S.einst.auf === 'object' ? S.einst.auf : {}), [k]: auf ? 1 : 0 }; sichere('einst'); } if (auf) figurBilder(); },
  naechst: ({ id, w }) => waehle(w, id, e => e.dataset.id === id), 'suppl-zeig': () => { V.supplda = V.supplda ? '' : iso(); zeichne(); $('[data-a=suppl-zeig]')?.focus({ preventScroll: true }); },
  'einr-weg': () => { const alt = { ...S.einst.weg }; einrichten().forEach(([k]) => { S.einst.weg[k] = 1; }); sichere('einst'); zeichne(); toast('Ausgeblendet. Alles davon findest du in den Einstellungen und im Plan.', () => { S.einst.weg = alt; sichere('einst'); zeichne(); }); },
  einrichten: ({ w }) => { if (w === 'geraete') { hinweisWeg('geraete'); V.tab = 'plan'; V.plan = 'geraete'; V.ggruppe = ''; zeichne(true); } else if (w === 'suppl') A['suppl-auf'](); else if (w === 'kfa') A['kfas-auf']({ w: '' }); else A.blatt({ w }); }, weglassen: ({ w }) => { hinweisWeg(w); zeichne(); toast('Ausgeblendet', () => { delete S.einst.weg[w]; sichere('einst'); zeichne(); }); },
  licht: ({ w }) => { S.einst.licht = w; lichtAn(w); sichere('einst'); blatt(); },
  farbe: ({ w }) => { S.einst.farbe = w; document.documentElement.dataset.farbe = w; sichere('einst'); blatt(); }, sichern, 'alles-weg': async () => {
    if (!await frage('Alle Daten löschen?', 'Trainings, Essen, Gewicht und Plan werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen')) return;
    DB.nurLesen(V.nur = false); await DB.ersetzeAlles([]); V.not = false; uebernimm(new Map()); alleZu(); V.tab = 'heute'; zeichne(true); toast('Alles gelöscht');
  },
  /* Kalorienziel und Gewicht */
  pers: ({ k, w }) => { V.pers[k] = k === 'schritte' || k === 'sport' ? Number(w) : w; if (k === 'modus' || k === 'baby') V.zielwahl = null; V.zielneu = null; blatt(); }, modus: ({ w }) => { V.pers = persNeu(w); V.zielneu = V.zielwahl = null; oeffne('ziel'); },
  zielwahl: ({ w }) => { V.zielwahl = w; V.zielneu = null; $('#zielwerte').innerHTML = zielwerte(); $(`[data-a=zielwahl][data-w=${w}]`)?.focus(); },
  'ziel-ok': async () => {
    if (ohneKcal(V.pers)) return A['jung-ok'](); if (jugend() && !V.pers.alter) return toast('Trag dein Alter ein.');
    const p = V.pers, { z: frisch, alt, w: z } = zielStand(), falsch = [['alter', 10, 100, 'dein Alter in Jahren'], ['cm', 120, 230, 'deine Größe in cm'], ['kg', 25, 300, 'dein Gewicht in kg'], ['kgVor', 30, 300, 'dein Gewicht vor der Schwangerschaft']].find(([k, a, b]) => p[k] != null && !(p[k] >= a && p[k] <= b)); if (falsch) return toast(`Prüf ${falsch[3]}.`);
    if (!z || MAKRO.some(k => !(z[k] >= 0)) || !(z.kcal > 0 && z.kcal <= 8000)) return toast('Trag Kalorien und Nährstoffe als Zahlen ein.');
    // Auch von Hand nie unter das Minimum und unter 18 kein Defizit
    const unten = Math.min(K.mindestens(persVoll(p)), frisch?.kcal ?? Infinity); if (z.kcal < unten) return toast(`${p.alter < 18 ? 'Unter 18 plant die App kein Defizit. ' : 'Das ist zu wenig für dich und dein Training. '}Nimm mindestens ${fmt(unten)} kcal.`);
    if (kgJetzt() && p.kg > 0 && Math.abs(p.kg / kgJetzt() - 1) > 0.06 && !await frage('Stimmt das Gewicht?', `Zuletzt waren es ${fmt(kgJetzt(), 1)} kg, jetzt ${fmt(p.kg, 1)} kg.`, 'Ja, speichern')) return;
    const { modus: m0, kfa, kfas, ...person } = p, modus = frisch?.modus || (m0 === 'abnehmen' && !(p.alter >= 18) ? 'halten' : m0), neu = Object.fromEntries(MAKRO.map(k => [k, Math.round(z[k])]));
    if (person.bauch !== S.einst.person?.bauch) person.bauchD = iso();
    if (L.istBaby(person)) delete person.babyBis; else if (baby()) person.babyBis = iso(); if (!L.vorBaby(person)) delete person.kgVor;
    // Schritte oder Trainings geändert: Der gelernte Verbrauch wandert mit
    const mit = S.verb?.kcal ? startKcal(p) - S.verb.kcal : 0; if (Math.abs(mit) > 1) { S.verb = { ...S.verb, kcal: S.verb.kcal + mit }; sichere('verb'); }
    // Ziel von Hand, zum Beispiel aus einer anderen App: Daraus lernt die App den Verbrauch
    if (V.zielneu && (!S.verb || S.verb.hand) && Math.abs(neu.kcal - (frisch?.kcal || 0)) > 40) { S.verb = { kcal: K.verbrauchAus(neu.kcal, modus, p.alter, geuebt()), sd: 180, d: iso(), hand: true }; sichere('verb'); }
    if (!alt || modus !== S.einst.modus || MAKRO.some(k => neu[k] !== alt[k])) S.einst.zielSeit = iso();
    setzeModus(modus); delete person.alterD; S.einst.person = person; S.einst.ziel = neu; alterAnwenden(); if (p.kg > 25 && p.kg <= 300 && (!S.kg.length || Math.abs(p.kg - kgJetzt()) > 0.06)) { gewichtSetzen(iso(), p.kg); sichere('kg'); } if (kfa > 3 && kfa < 60 && (kfas || kfa !== S.kfa.at(-1)?.v)) kfaSetzen(iso(), kfa, kfas);
    if (S.eplan?.art === 'vorlage') S.eplan = null, sichere('eplan'); sichere('einst'); zu(); zeichne(); toast('Gespeichert');
  },
  // „Nein“ merkt sich die Grenze, ab der der Tag wieder zählt
  halb: ({ id, w }) => {
    const alt = S.halb, q = halbFrage(iso()); if (w !== 'doch' && q?.d !== id) return zeichne();
    S.halb = K.halbPruefe({ ...alt, [id]: w === 'nein' ? q.grenze : 0 }, iso()); V.halb = w === 'nein' ? id : null; sichere('halb'); zeichne();
    toast(w === 'nein' ? 'Der Tag zählt nicht für deinen Verbrauch' : 'Alles klar, danke', () => { S.halb = alt; V.halb = null; sichere('halb'); zeichne(); });
  },
  'halb-tag': ({ id }) => { V.tab = 'essen'; V.essen = 'tagebuch'; V.etag = id; V.em = V.halb = null; V.estufe = 'w'; zeichne(true); }, 'halb-lass': () => { V.halb = null; zeichne(); },
  'checkin-ok': ({ w }) => {
    const c = V.check, z = w === 'phase' ? c.phase.neu : w === 'neu' ? c.neu : c.alt; if (w === 'phase') setzeModus(c.phase.neu.modus); else if (c.phase?.neu) S.einst.nein = { m: c.phase.neu.modus, d: iso(), immer: S.einst.modus === 'halten' }; const anders = w === 'neu' && c.modus !== S.einst.modus; if (anders) { const { nein } = S.einst; setzeModus(c.modus); S.einst.nein = nein; } S.einst.ziel = { kcal: z.kcal, e: z.e, k: z.k, f: z.f }; S.check = { letzter: iso(), liste: [...(S.check?.liste || []), { d: iso(), kcal: z.kcal, v: Math.round(c.v.kcal / 10) * 10 }].slice(-60) };
    if (c.v.gemessen) S.verb = { kcal: c.v.kcal, sd: Math.max(150, c.v.sd), d: iso() }; if (S.eplan?.art === 'vorlage' && w !== 'alt' && z.kcal !== c.alt?.kcal) S.eplan = null, sichere('eplan');
    ['einst', 'check', 'verb'].forEach(k => sichere(k)); alleZu(); zeichne(); toast(w === 'phase' || anders ? `${K.MODI[S.einst.modus].name}: ${fmt(z.kcal)} kcal` : w === 'neu' ? `Neues Ziel: ${fmt(z.kcal)} kcal` : 'Dein Ziel bleibt, wie es ist');
  },
  /* Wochenphasen */
  // Vor dem Wechsel in eine andere Woche fragt die App nach. Sonst steckt man nach einem falschen Tipp plötzlich in der Peak Week
  'zyk-woche': async ({ w }) => {
    const i = Number(w), alt = S.zyk, ph = phaseAm(iso()), a = folgeSicht()[i], im = V.blatt.length > 0, gleich = !ph.b && ph.nr - 1 === i, n = T.reserve(zykSicht(), i);
    if (alt.start && gleich && im) return toast(`Du bist schon in Woche ${i + 1}.`);
    if (alt.start && !gleich && !await frage(`Zu Woche ${i + 1} wechseln?`, `Das ist ${WOCHENART[a]}: ${n ? `${n} in Reserve` : 'keine Wiederholung in Reserve'}${a === 'deload' ? ' und weniger Sätze' : ''}. ${ph.art === 'pause' ? 'Deine Pause bleibt eingetragen.' : ph.b ? 'Dein Wiedereinstieg endet damit.' : `Gerade bist du in Woche ${ph.nr} (${T.PHASEN[ph.art].name}).`}`, 'Wechseln')) return;
    S.zyk = T.zyklusAb(S.zyk, iso(), i); zykSpeichern(); if (alt.start && (alt.frage || !gleich)) toast(`Diese Woche ist Woche ${i + 1}: ${T.PHASEN[phaseAm(iso()).art].name}`, () => { S.zyk = alt; zykSpeichern(); });
  },
  'zyk-auf': ({ r }) => { const z = S.zyk, ph = phaseAm(iso()), n = Math.min(8, Math.max(2, z.auf + Number(r))), i = T.folge(z)[ph.nr - 1] === 'normal' ? Math.min(ph.nr - 1, n - 2) : ph.nr - 1 + n - z.auf; S.zyk = z.start ? T.zyklusAb({ ...z, auf: n }, ph.art === 'einstieg' ? ph.b.bis : iso(), i) : { ...z, auf: n }; zykSpeichern(); },
  'rb-auf': () => { const r = rbRunde(20); if (r) oeffne('rueck', { runde: r }); },
  'rb-seite': ({ r }) => { const p = V.blatt.at(-1); p.s = Math.max(0, p.s + Number(r)); blatt(true); },
  'rb-ziel': ({ w }) => { V.blatt.at(-1).modus = w; blatt(); }, 'rb-ueb': ({ n, w }) => { V.blatt.at(-1).steht[n].w = w; blatt(); },
  'rb-fertig': () => {
    const p = V.blatt.at(-1), alt = structuredClone(S.plan), l = p.steht.filter(x => x.w), m = p.modus; for (const x of l) for (const t of S.plan.tage) for (const [i, q] of t.ueb.entries()) if (q.id === x.id) { if (x.w === 'mehr') q.s = Math.min(5, q.s + 1); else if (!t.ueb.some(y => y.id === x.neu)) t.ueb[i] = ersatzPlan(x.neu, q); }
    S.einst.rueck = { id: p.runde.id }; sichere('einst'); if (l.length) sichere('plan'); alleZu(); zeichne(true);
    if (m && m !== S.einst.modus && S.einst.ziel) return A.modus({ w: m }); // Das neue Ziel wird im gewohnten Blatt gerechnet und erst dort übernommen
    toast(l.length ? 'Plan angepasst. Viel Erfolg!' : 'Auf in die nächste Runde!', l.length ? () => { S.plan = alt; sichere('plan'); zeichne(); } : undefined);
  },
  'zyk-rir': ({ k, r }) => { const x = zykSicht().rir, n = Math.min(6, Math.max(JU.RESERVE[jugend()], x[k] + Number(r))); if (k === 'peak') S.zyk.peakHand = true; S.zyk.rir = { ...S.zyk.rir, [k]: n, ...(k === 'von' && n < x.bis ? { bis: n } : k === 'bis' && n > x.von ? { von: n } : {}) }; zykSpeichern(); },
  /* 3D-Figur */
  'film-an': (_, el) => { if (film) el.innerHTML = sym(film.um() ? 'pause' : 'spielen', 's'); }, 'film-langsam': (_, el) => el.setAttribute('aria-pressed', !!film?.langsam()), 'film-seite': () => film?.wenden(),
  'alt-weg': async ({ id }) => { const d = V.etag, alt = S.f.get(d) || []; S.f.set(d, alt.filter(x => x.id !== id)); await sichereF(d); zeichne(); toast('Summe gelöscht', () => { S.f.set(d, alt); sichereF(d); zeichne(); }); },
  'kg-ok': async () => { const kg = V.kgneu?.kg, d = V.kgneu?.d || iso(), kfa = V.kgneu?.kfa; if (!(kg >= 25 && kg <= 300)) return toast('Trag dein Gewicht in Kilogramm ein.'); if (kfa && !(kfa >= 3 && kfa <= 60)) return toast('Prüf den Körperfettwert.'); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > iso()) return toast('Wähl ein Datum bis heute.'); const vor = kgAm(d); if (vor && Math.abs(kg / vor - 1) > 0.06 && !await frage('Stimmt das Gewicht?', `Zuletzt waren es ${fmt(vor, 1)} kg, jetzt ${fmt(kg, 1)} kg.`, 'Ja, eintragen')) return; const et = etappenZahl(); gewichtSetzen(d, kg); sichere('kg'); if (kfa) kfaSetzen(d, kfa, V.kgneu.kfas); zu(); zeichne(); toast(etappenFreude(et) || `${fmt(kg, 1)} kg eingetragen`); },
  'kg-weg': ({ w }) => { const alt = S.kg; S.kg = S.kg.filter(x => x.d !== w); sichere('kg'); zeichne(); toast('Eintrag gelöscht', () => { S.kg = alt; sichere('kg'); zeichne(); }); },
  /* Wunschgewicht in Etappen */
  'etappe-auf': () => { const p = S.einst.person || {}, z = S.kg.at(-1); V.et = { ziel: S.etappe?.ziel ?? null, fehlt: { alter: !(p.alter > 0), cm: !(p.cm > 120), kg: !z || L.abstand(z.d, iso()) > ET.ALT } }; oeffne('etappe'); },
  'etappe-ok': () => {
    const p = etPerson(), { ziel, fehlt: f } = V.et, jung = etJung(), falsch = !jung && etFalsch(p); if (falsch) return toast(`Prüf ${falsch[1][2]}.`);
    const gleich = S.etappe?.ziel === ziel && !ET.zuLeicht(ziel, p), nein = jung || gleich ? '' : ET.pruefeZiel(ziel, p).nein; if (nein) return toast(nein);
    const neu = Object.fromEntries(['alter', 'cm'].filter(k => f[k] && p[k] >= ICH[k][0] && p[k] <= ICH[k][1]).map(k => [k, p[k]])); if (Object.keys(neu).length) { S.einst.person = { ...S.einst.person, ...neu }; sichere('einst'); alterAnwenden(); }
    if (jung) { zu(); zeichne(); return f.alter && toast('Alter gespeichert'); }
    if (f.kg) { gewichtSetzen(iso(), p.kg); sichere('kg'); } if (!gleich) { S.etappe = ET.setze(S.etappe, ziel, { m: kgJetzt(), gewichte: kgEt() }); sichere('etappe'); hinweisWeg('etappe'); }
    const s = etLage().s; zu(); zeichne(); toast(gleich ? 'Gespeichert' : `Deine ${s.da.length ? 'nächste' : 'erste'} Etappe: ${fmt(s.naechste, 1)} kg`);
  },
  'etappe-neu': () => { if (V.et.fehlt.kg) return toast('Trag erst dein Gewicht von heute ein und speichere.'); const alt = S.etappe; S.etappe = ET.setze(alt, alt.ziel, { m: kgJetzt(), gewichte: kgEt() }); sichere('etappe'); neuzeichnen(); toast('Neu eingeteilt', () => { S.etappe = alt; sichere('etappe'); neuzeichnen(); }); },
  'etappe-weg': () => { const alt = S.etappe; S.etappe = null; sichere('etappe'); hinweisWeg('etappe'); alleZu(); zeichne(); toast('Wunschgewicht gelöscht', () => { S.etappe = alt; sichere('etappe'); zeichne(); }); },
  'etappe-kraft': () => { alleZu(); V.tab = 'verlauf'; V.verlauf = 'kraft'; zeichne(true); },
  /* Termine */
  wahltraining: ({ w }) => oeffne('wahltraining', { datum: w || iso() }), verschieben: ({ id, mo }) => oeffne('verschieben', { id, mo }),
  schieben: () => { const mo = L.montag(iso()), da = V.plan === 'kalender' ? L.montag(V.tag) : mo; oeffne('schieben', { mo: da > mo ? da : mo, art: V.plan === 'wochenplan' ? 'immer' : 'woche', lage: {} }); },
  'sw-art': ({ w }) => { const p = V.blatt.at(-1); if (p.art === w) return; Object.assign(p, { art: w, lage: {}, wahl: null }); blatt(); },
  'sw-wahl': ({ id }) => { const p = V.blatt.at(-1); p.wahl = p.wahl === id ? null : id; blatt(); },
  'sw-tag': ({ w }) => schiebLeg(V.blatt.at(-1).wahl, Number(w)),
  'sw-ok': async () => {
    const p = V.blatt.at(-1), l = schiebListe(p).filter(x => !x.fest && p.lage[x.id] != null && (x.tag !== x.von || !x.aus && S.versch[`${p.mo}|${x.id}`] === 'aus')); if (!l.length) return zu();
    const planAlt = S.plan, verschAlt = { ...S.versch }, mo = L.montag(iso());
    if (p.art === 'immer') {
      const neu = new Map(l.map(x => [x.id, x.tag])); S.plan = { ...S.plan, tage: S.plan.tage.map(t => { if (!neu.has(t.id)) return t; const { alt, ...z } = t, w = neu.get(t.id); return { ...z, wtag: w, ...(alt != null && alt !== w ? { alt } : {}) }; }) };
      // Wer den festen Tag ändert, meint auch diese Woche. Einzeln verlegte Termine dieser Trainings gelten dann nicht mehr.
      for (const k of Object.keys(S.versch)) if (k.slice(0, 10) >= mo && neu.has(k.slice(11)) && S.versch[k] !== 'aus') delete S.versch[k];
      await Promise.all([sichere('plan'), sichere('versch')]);
    } else for (const x of l) await verschiebe(p.mo, x.id, L.plus(p.mo, x.tag));
    zu(); zeichne(); toast(l.length === 1 ? `${l[0].t.name} liegt jetzt auf ${L.TAGE[l[0].tag]}` : `${l.length} Trainings verschoben`, () => { S.plan = planAlt; S.versch = verschAlt; sichere('plan'); sichere('versch'); zeichne(); });
  },
  legen: async ({ id, w, mo }) => { mo ||= L.montag(iso()); const alt = S.versch[`${mo}|${id}`]; await verschiebe(mo, id, L.plus(mo, Number(w))); alleZu(); zeichne(); toast(`${planTag(id).name} liegt jetzt auf ${L.TAGE[w]}`, () => { if (alt) S.versch[`${mo}|${id}`] = alt; else delete S.versch[`${mo}|${id}`]; sichere('versch'); zeichne(); }); },
  auslassen: async ({ id, mo }) => { const alt = S.versch[`${mo}|${id}`]; S.versch[`${mo}|${id}`] = 'aus'; sichere('versch'); alleZu(); zeichne(); toast(`${planTag(id).name} fällt diese Woche aus`, () => { if (alt) S.versch[`${mo}|${id}`] = alt; else delete S.versch[`${mo}|${id}`]; sichere('versch'); zeichne(); }); },
  nachholen: async ({ id }) => { await verschiebe(L.montag(iso()), id, iso()); zeichne(); A.starten({ id }); },
  /* Hantel */
  hstufe: ({ w }) => { const h = iso(); V.hm = w === 'm' ? (gewaehlt(h)?.d || wahlJetzt(h)?.mo || h).slice(0, 7) : null; V.htag = null; zeichne(); $('.stufen [aria-pressed=true]')?.focus({ preventScroll: true }); },
  hmonat: ({ w }) => { V.hm = monatPlus(V.hm, w); zeichne(); },
  htag: ({ w }) => { const h = iso(), mo = L.montag(w), l = scheibenVon(mo, h).filter(y => y.d === w), x = l.length === 1 ? l[0] : null; if (V.hm) V.hm = w.slice(0, 7); V.htag = x ? null : w; waehle(mo, x && w !== h ? x.id : null, e => e.dataset.w === w); },
  estufe: ({ w }) => { V.em = w === 'w' ? null : V.em || V.etag.slice(0, 7); V.estufe = w; zeichne(); $('.stufen [aria-pressed=true]')?.focus({ preventScroll: true }); },
  emonat: ({ w }) => { V.em = monatPlus(V.em || V.etag.slice(0, 7), V.estufe === 'j' ? 12 * w : w); if (V.em > iso().slice(0, 7)) V.em = iso().slice(0, 7); zeichne(); }, ejmonat: ({ w }) => { V.em = w; V.estufe = 'm'; zeichne(); },
  bereich: ({ k, w }) => { const b = V.blatt.at(-1)?.typ === 'planer' ? (V.pl.plan = null, V.pl.ber ||= { von: 8, bis: 12, s: 0 }) : V.ber; if (k === 's') b.s = Number(w); else [b.von, b.bis] = BEREICHE.find(x => x[0] === Number(w)); blatt(); },
  'bereich-ok': () => {
    const altE = S.einst.bereich, altT = S.plan.tage; S.einst.bereich = V.ber; V.ber = null; S.plan.tage = altT.map(t => ({ ...t, ueb: bereichAuf(t.ueb, S.einst.bereich) })); sichere('einst'); sichere('plan'); zu(); zeichne();
    const lang = Math.max(0, ...S.plan.tage.map(t => t.ueb.length ? dauerVon(t.ueb) : 0));
    toast(S.einst.zeit && lang > S.einst.zeit ? `Gilt ab jetzt. Dein längstes Training dauert damit etwa ${lang} statt ${S.einst.zeit} Minuten` : 'Gilt ab jetzt für alle Trainings', () => { S.einst.bereich = altE; S.plan.tage = altT; sichere('einst'); sichere('plan'); zeichne(); });
  },
  vber: ({ id, n, k, w }) => { const p = planTag(id).ueb[n]; delete p.hand; if (k === 's') p.s = Number(w); else [p.von, p.bis] = BEREICHE.find(x => x[0] === Number(w)); sichere('plan'); zeichne(); },
  vimmer: ({ id, n }) => { const t = planTag(id), p = t.ueb[n], q = t.t.ueb.find(x => x.id === p.id), alt = { ...q }; vorabMit(t.t, () => Object.assign(q, { s: p.s, von: p.von, bis: p.bis })); sichere('plan'); zeichne(); toast(`${U(p.id).name} bleibt jetzt so im Plan`, () => { vorabMit(t.t, () => Object.assign(q, alt)); sichere('plan'); zeichne(); }); },
  uebhin: ({ id }) => { V.pueb = id; V.pauf = true; V.vfrei = V.voff = null; V.tab = 'plan'; V.plan = 'wochenplan'; zeichne(true); scrollTo(0, 0); },
  uebauf: ({ id }) => { V.pauf = !(V.pueb === id && V.pauf !== false); V.pueb = id; V.vfrei = V.voff = null; zeichne(); },
  vfrei: ({ id }) => { V.vfrei = V.vfrei === id ? null : id; zeichne(); },
  vauf: ({ id, n }) => { const k = `${id}|${n}`; V.voff = V.voff === k ? null : k; zeichne(); },
  vsatzzahl: ({ id, n, r }) => { const p = handSaetze(id, n), l = p.hand; if (Number(r) > 0) { if (l.length < 10) l.push({ ...l.at(-1) }); } else if (l.length > 1) l.pop(); p.s = l.length; sichere('plan'); zeichne(); },
  vweg: async ({ id, n }) => {
    const [, mo, tid] = id.split('|'), basis = S.plan.tage.find(t => t.id === tid), p = (vorabVon(mo, basis)?.ueb || basis?.ueb)?.[n]; if (!p) return; const name = U(p.id).name, wie = await loeschFrage(p.id, basis); if (!wie) return;
    const alt = structuredClone(S.plan), vor = vorabVon(mo, basis); if (wie === 'heute' || vor) { const t = planTag(id); SS.loese(t.ueb, Number(n)); t.ueb.splice(n, 1); } if (wie === 'plan') ausPlan(basis, p.id);
    V.voff = null; sichere('plan'); zeichne(); toast(wie === 'plan' ? `${name} ist aus dem Plan raus` : `${name} ist dieses Mal raus`, () => { S.plan = alt; sichere('plan'); zeichne(); });
  },
  'vorab-immer': ({ id }) => {
    const k = id.slice(2), [mo, ...i] = k.split('|'), t = S.plan.tage.find(x => x.id === i.join('|')), v = vorabVon(mo, t), alt = structuredClone(S.plan); if (!v) return;
    const hand = v.ueb.some(x => x.hand); t.ueb = structuredClone(v.ueb).map(({ hand, ...x }) => x); if (hand) v.b = planStand(t); else delete S.plan.vorab[k]; V.voff = V.vfrei = null; sichere('plan'); zeichne();
    toast(`${t.name} ist jetzt immer so`, () => { S.plan = alt; sichere('plan'); zeichne(); });
  },
  'vorab-weg': ({ id }) => { const k = id.slice(2), alt = S.plan.vorab[k]; delete S.plan.vorab[k]; V.voff = null; sichere('plan'); zeichne(); toast('Wieder wie im Plan', () => { (S.plan.vorab ||= {})[k] = alt; sichere('plan'); zeichne(); }); },
  tauf: (_, el) => { const auf = el.getAttribute('aria-expanded') !== 'true'; el.setAttribute('aria-expanded', auf); el.nextElementSibling.hidden = !auf; },
  scheibe: ({ id }) => { const v = wahlJetzt(iso()); waehle(v?.mo || L.montag(iso()), v?.id === id ? null : id, e => e.dataset.id === id); },
  hwoche: ({ w }) => waehle(L.plus(wahlJetzt(iso())?.mo || L.montag(iso()), 7 * w), null, e => e.dataset.a === 'hwoche' && (e.dataset.w === w || $(`.wzeile [data-w="${w}"]`).disabled)),
  hheute: () => { V.htag = null; if (V.hm) V.hm = iso().slice(0, 7); return waehle(L.montag(iso()), null, e => e.id === 'wstand') },
  /* Plan bearbeiten */
  aktwert: ({ k, w }) => { V.akt[k] = k === 'stufe' ? Number(w) : w; blatt(); },
  'akt-ok': () => {
    const a = V.akt, kg = kgJetzt() || 70, kcal = Math.round(a.hand > 0 ? a.hand : AK.verbrannt({ ...a, kg })); if (!(a.min > 0 && a.min <= 1000) || !(a.d > '2000' && a.d <= iso())) return toast('Trag Minuten und Tag ein.'); if (kcal > 6000) return toast('So viele Kalorien sind nicht möglich. Prüf die Zahl.');
    const x = { id: neuId(), d: a.d, art: a.art, stufe: a.stufe, min: Math.round(a.min), kcal, q: AK.quote(modusAm(a.d), S.einst.person?.alter) }; S.akt = [...S.akt, x]; sichere('akt'); V.akt = null; zu(); zeichne();
    const b = bonus(x.d) - gut(aktAm(x.d).filter(y => y.id !== x.id), x.d); toast(S.einst.ziel && b ? `Eingetragen, ${fmt(b)} kcal mehr zu essen` : 'Eingetragen', () => { S.akt = S.akt.filter(y => y !== x); sichere('akt'); zeichne(); });
  },
  'akt-weg': ({ id }) => { const alt = S.akt; S.akt = alt.filter(a => a.id !== id); sichere('akt'); zeichne(); toast('Aktivität gelöscht', () => { S.akt = alt; sichere('akt'); zeichne(); }); },
  'kfas-auf': ({ w }) => { const p = w === 'ziel' ? V.pers : S.einst.person || {}, kg = w === 'ziel' ? p.kg : w === 'wiegen' && V.kgneu?.kg || kgJetzt(); V.kfas = { ziel: w, g: p.g || 'm', alter: p.alter, cm: p.cm, kg, wert: null, fehlt: !(p.g && p.alter > 0 && p.cm > 120 && kg > 25), ohneKg: !(kg > 25) }; oeffne('kfa'); },
  kfasg: ({ w }) => { V.kfas.g = w; V.kfas.wert = null; blatt(); }, 'kfas-wahl': ({ w }) => { V.kfas.wert = Math.round(K.kfaMitte(K.KFASTUFEN[V.kfas.g === 'w' ? 'w' : 'm'][w])); kfaZeigen(); }, 'kfas-vor': () => { V.kfas.wert = V.kfas.vor; kfaZeigen(); },
  'mensch-seite': ({ w }) => { V.kfas.seite = Number(w); $$('[data-a=mensch-seite]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === String(w))); mensch?.f?.seite(SEITEN[w]); },
  'kfas-ok': () => {
    const k = V.kfas; if (!kfasDa(k)) return toast('Trag Alter, Größe und Gewicht ein.'); const v = k.alter < 18 ? null : k.wert, wert = v ? { kfa: v, kfas: true } : {};
    if (k.ziel === 'ziel') { Object.assign(V.pers, { g: k.g, alter: k.alter, cm: k.cm, kg: k.kg }, wert); return zu(); }
    if (k.fehlt) { S.einst.person = { ...S.einst.person, g: k.g, alter: k.alter, cm: k.cm, ...(k.ohneKg ? { kg: k.kg } : {}) }; delete S.einst.person.alterD; sichere('einst'); alterAnwenden(); }
    if (k.ziel === 'wiegen') { V.kgneu = { ...V.kgneu, ...wert }; return zu(); }
    if (v) kfaSetzen(iso(), v, true); zu(); zeichne(); toast(v ? `Körperfett: etwa ${fmt(v, 1)} %` : 'Alter gespeichert');
  },
  'pl-tag': ({ w }) => { const p = V.pl, i = Number(w); if (!p.tage.includes(i) && zuVieleTage(p.tage.length + 1)) return; p.tage = p.tage.includes(i) ? p.tage.filter(x => x !== i) : [...p.tage, i]; p.ziele = p.ziele.slice(0, PL.hoechstens(p.tage.length)); p.plan = null; blatt(); },
  'pl-ziel': ({ w }) => { const p = V.pl, m = PL.hoechstens(p.tage.length); if (p.ziele.includes(w)) p.ziele = p.ziele.filter(x => x !== w); else if (p.ziele.length < m) p.ziele = [...p.ziele, w]; else if (m === 1) p.ziele = [w]; else return toast(`Höchstens ${m} Schwerpunkte, sonst ist keiner mehr einer.`); p.plan = null; blatt(); },
  'pl-wert': ({ k, w }) => { V.pl[k] = w; V.pl.plan = null; blatt(); }, 'pl-ich': ({ w }) => { V.pl.ich.g = w; blatt(); }, 'pl-schritt': ({ r }) => { if (!ichOk(Number(r)) || !V.pl.schritt && r > 0 && zuVieleTage(V.pl.tage.length)) return; V.pl.schritt = plWeiter(V.pl.schritt, Number(r)); blatt(true); },
  'plan-spaeter': () => { hinweisWeg('start'); zeitMerken(V.pl || {}); ichMerken(); V.frisch = false; V.pl = null; alleZu(); if (jugend() === 2 && !S.plan.wunsch) jungPlan(); else if (S.einst.zeit && !S.plan.wunsch && !alleW().length) { const alt = S.plan.tage; S.plan.tage = alt.map((t, i) => ({ ...t, ueb: PL.kuerze(alt, i, { zeit: S.einst.zeit, tempo: tempoJetzt(), alter: S.einst.person?.alter }, U).ueb })); sichere('plan'); } zeichne(); if (jugend()) oeffne('jung'); },
  'pl-ok': async () => {
    const { plan, ziele, stufe, ort, ber } = V.pl, berAlt = S.einst.bereich, modus = V.frisch && plSchritte().includes('ziel') ? V.pl.modus || (JU.stufe(V.pl.ich.alter) ? 'reko' : plEmpf()?.modus) : null, alt = S.plan, versch = S.versch; if (S.aktiv && !await frage('Es läuft gerade ein Training', 'Der neue Plan gilt ab dem nächsten Training. Das laufende bleibt.', 'Weiter')) return;
    if (ber) { S.einst.bereich = ber; S.einst.weg.bereich = 1; sichere('einst'); }
    S.plan = { tage: tagIds(plan.map(t => ({ ...t, ueb: (l => S.einst.bereich ? bereichAuf(l, S.einst.bereich) : l)(t.ueb.map(({ f, ...x }) => x)) }))), seit: iso(), wunsch: { ziele, stufe, ort } }; S.versch = {}; const zeitAlt = zeitMerken(V.pl); S.einst.weg.zeit = 1; ichMerken(); if (S.zyk.an && !S.zyk.start) { S.zyk = T.zyklusAb(S.zyk, iso(), 0); sichere('zyk'); } await Promise.all([sichere('plan'), sichere('versch')]); const neu = V.frisch; V.frisch = false; V.pl = null; hinweisWeg('planer'); if (modus) { V.pers = persNeu(modus); V.zielneu = V.zielwahl = null; if (V.pers.alter && V.pers.cm && V.pers.kg) A['ziel-ok'](); else { setzeModus(modus); sichere('einst'); } } alleZu(); if (!neu) { V.tab = 'plan'; V.plan = 'wochenplan'; } zeichne(true); if (neu && jugend()) oeffne('jung');
    toast('Dein Plan steht', neu ? undefined : () => { S.plan = alt; S.versch = versch; if (ber) { S.einst.bereich = berAlt; sichere('einst'); } sichere('plan'); sichere('versch'); zeitAlt(); zeichne(); });
  },
  tagneu: () => { if (jugend() === 2 && S.plan.tage.length >= JU.TAGE) return toast('Unter 16 reichen drei Trainingstage.'); const frei = [0, 1, 2, 3, 4, 5, 6].find(i => !S.plan.tage.some(t => t.wtag === i)) ?? 0, t = { id: neuId(), name: 'Neues Training', region: 'g', wtag: frei, seit: iso(), ueb: [] }; S.plan.tage.push(t); sichere('plan'); V.planoffen = null; oeffne('tagplan', { id: t.id }); zeichne(); },
  tagwt: ({ id, w }) => { const t = planTag(id); t.wtag = Number(w); if (t.alt === t.wtag) delete t.alt; planSpeichern(); }, tagalt: ({ id, w }) => { const t = planTag(id), n = Number(w); if (t.alt === n || n === t.wtag) delete t.alt; else t.alt = n; planSpeichern(); }, tagregion: ({ id, w }) => { planTag(id).region = w; planSpeichern(); },
  tagweg: async ({ id }) => { const alt = S.plan; if (!await frage('Trainingstag löschen?', 'Deine bisherigen Trainings bleiben im Verlauf.', 'Löschen')) return; S.plan = { ...S.plan, tage: S.plan.tage.filter(t => t.id !== id) }; sichere('plan'); zu(); zeichne(); toast('Trainingstag gelöscht', () => { S.plan = alt; sichere('plan'); zeichne(); }); },
  planoffen: ({ n }) => { V.planoffen = V.planoffen === Number(n) ? null : Number(n); blatt(); },
  planwert: ({ id, n, k, r }) => { const p = planTag(id).ueb[n], g = { s: [1, 10], von: [1, 600], bis: [1, 600], p: [0, 600] }[k]; p[k] = Math.min(g[1], Math.max(g[0], p[k] + Number(r))); if (k === 'von' && p.bis < p.von) p.bis = p.von; if (k === 'bis' && p.von > p.bis) p.von = p.bis; Object.assign(p, jungUeb(p)); planSpeichern(); },
  planzug: ({ id, n, r }) => { V.planoffen = SS.zug(planTag(id).ueb, Number(n), Number(r)); planSpeichern(); },
  planweg: async ({ id, n }) => { const t = planTag(id), q = t.ueb[n]; if (!await frage(`${U(q.id).name} löschen?`, 'Die Übung ist dann nicht mehr in deinem Plan.', 'Löschen') || planTag(id).ueb[n] !== q) return; const [p] = t.ueb.splice(n, 1); V.planoffen = null; planSpeichern(); toast(`${U(p.id).name} entfernt`, () => { t.ueb.splice(n, 0, p); planSpeichern(); }); },
  plandazu: ({ id }) => oeffne('waehle', { zweck: 'plan', tag: id }), plantausch: ({ id, n }) => { const u = U(planTag(id).ueb[n].id); oeffne('waehle', { zweck: 'plantausch', tag: id, n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id }); },
  wgruppe: ({ w }) => { V.blatt.at(-1).g = w; blatt(); }, wmuskel: () => { delete V.blatt.at(-1).m; blatt(); },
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
  /* Geräte */
  geraet: ({ id }) => oeffne('geraet', { id }), ausblenden: ({ id }) => { const alt = S.uaus, aus = alt.includes(id); S.uaus = aus ? alt.filter(x => x !== id) : [...alt, id]; sichere('uaus'); zu(); zeichne(); toast(aus ? 'Wieder in der Liste' : 'Ausgeblendet', () => { S.uaus = alt; sichere('uaus'); neuzeichnen(); }); },
  uneu: ({ k, w }) => { V.uneu[k] = w; blatt(); }, umuskel: ({ w }) => { const l = V.uneu.prim; V.uneu.prim = l.includes(w) ? l.filter(x => x !== w) : [...l, w]; blatt(); },
  'ger-kopie': ({ id }) => {
    const { name, art, prim, sek, von, bis, pause, schritt, hinweis } = U(id), da = new Set([...UM.values()].map(u => u.name.toLowerCase())), kern = name.replace(/ \d+$/, '').slice(0, 56); let n = 2; while (da.has(`${kern} ${n}`.toLowerCase())) n++;
    V.uneu = { name: `${kern} ${n}`, art, prim: [...prim], sek: [...sek], von, bis, pause, schritt, hinweis: hinweis || '', wie: vorbild(id) }; oeffne('uebneu', { kopie: id });
  },
  // Schritte und Höchstgewicht kommen mit, das Startgewicht nicht. Verlauf hat die Kopie noch keinen.
  'kopie-ok': () => {
    const u = V.uneu, von = V.blatt.at(-1).kopie, id = `ei-${neuId()}`, { start, ...g } = S.gew[von] || {}; if (u.art === 'cardio' !== (U(von).art === 'cardio') || u.art === 'zeit' !== (U(von).art === 'zeit')) Object.assign(u, u.art === 'cardio' ? { von: 10, bis: 30, pause: 0, schritt: 0 } : u.art === 'zeit' ? { von: 30, bis: 60, schritt: 0 } : { von: 8, bis: 12, pause: 120, schritt: u.schritt || 2.5 });
    if (!UEBUNGEN.some(x => x.id === u.wie)) delete u.wie; S.ueig = [...S.ueig, { ...u, id, gruppe: 'ei' }]; if (Object.keys(g).length && u.art === U(von).art) { S.gew = { ...S.gew, [id]: structuredClone(g) }; sichere('gew'); }
    V.uneu = null; uebungenNeu(); sichere('ueig'); V.blatt.splice(-2); oeffne('geraet', { id }); zeichne();
    toast(`${u.name} ist angelegt`, () => { S.ueig = S.ueig.filter(x => x.id !== id); const { [id]: weg, ...rest } = S.gew; S.gew = rest; uebungenNeu(); sichere('ueig'); sichere('gew'); if (V.blatt.at(-1)?.id === id) zu(); zeichne(); });
  },
  'ueb-sichern': () => { const u = V.uneu; u.name = u.name.trim(); if (!u.name) return toast('Gib dem Gerät einen Namen.'); if (V.blatt.at(-1).kopie) return A['kopie-ok'](); const alt = u.id && S.ueig.find(x => x.id === u.id), andere = ['cardio', 'zeit'], passend = u.art === 'cardio' ? { von: 10, bis: 30, pause: 0, schritt: 0 } : u.art === 'zeit' ? { von: 30, bis: 60, schritt: 0, ...(alt?.art === 'cardio' ? { pause: 120 } : {}) } : andere.includes(alt?.art) ? { von: 8, bis: 12, pause: 120, schritt: u.schritt > 0 ? u.schritt : 2.5 } : {}; if (u.id) S.ueig = S.ueig.map(x => x.id === u.id ? { ...u, ...(alt?.art !== u.art ? passend : {}) } : x); else S.ueig.push({ ...u, id: `ei-${neuId()}`, gruppe: 'ei', ...passend }); V.uneu = null; uebungenNeu(); sichere('ueig'); zu(); zeichne(); toast(`${u.name} gespeichert`); },
  /* Training */
  // Vor dem Training erst fragen, wie es geht. Nachgetragene Trainings und reine Cardiotage brauchen das nicht.
  starten: ({ id, d, mo }) => mitOrtFrage(() => { V.startMo = mo || null; const t = startTag(id); if (S.einst.abfrage === false || d && d !== iso() || !t || !BF.muskeln(t.ueb, U).length) return starte(id, d || iso()); V.form = { b: 2, k: {} }; oeffne('form', { id }); }, { d }),
  'form-auf': () => { V.form = structuredClone(S.aktiv.form); oeffne('form', { laeuft: true }); }, 'form-b': ({ w }) => { V.form.b = Number(w); blatt(); }, 'form-mehr': () => { V.blatt.at(-1).alle = true; blatt(); },
  'form-ok': async () => { const p = V.blatt.at(-1), f = { b: V.form.b, k: Object.fromEntries(Object.entries(V.form.k).filter(([, x]) => x > 0)) }; if (!p.laeuft) { await starte(p.id, iso(), f); if (V.blatt.at(-1)?.typ === 'form') zu(); return; } S.aktiv.form = f; aktivNeu(); zu(); zeichne(); toast('Dein Training ist angepasst'); }, fortsetzen: () => { V.training = true; weiterMachen(); const pe = S.aktiv.pe, rest = pe - Date.now(); if (!V.timer && rest > 0 && rest < 9e5) pauseAb(pe); wachbleiben(); }, pausieren: () => { V.training = false; V.tab = 'heute'; zeichne(true); wachbleiben(); },
  schritt: ({ n, j, k, r }) => {
    const e = S.aktiv.ueb[n], x = e.saetze[j], u = U(e.id), G = T.gewichte(u, S.gew[e.id]), rauf = Number(r) > 0;
    if (k === 'rir') { e.eig = 1; const v = satzRir(e, x); x.rir = Math.min(4, v == null ? zielRir(e) : Math.max(0, v + Number(r))); rirWeiter(e, Number(j)); if (knapp(x, u)) toast(KNAPP); }
    else if (k === 'kg' && !G.ohne && (G.schritt > 0 || G.liste)) {
      const neu = x.kg == null ? G.min ?? 0 : rauf ? G.mehr(x.kg) : G.wenig(x.kg);
      if (neu == null) return toast(rauf ? `${fmt(x.kg, 2)} kg ist das höchste Gewicht an diesem Gerät.` : 'Weniger geht an diesem Gerät nicht.');
      kgSetzen(e, Number(j), neu); e.eig = 1;
    } else { const s = k === 'w' ? (u.art === 'zeit' ? 5 : 1) : u.art === 'cardio' ? 0.5 : 2.5; x[k] = Math.max(k === 'w' ? 1 : 0, Math.round(((x[k] || 0) + s * Number(r)) * 100) / 100); if (k === 'w') wdhWeiter(e, Number(j)); else e.eig = 1; }
    satzGeaendert(Number(n), Number(j)); sag(k === 'rir' ? `${AB.reserveWort(x.rir)} in Reserve` : `${fmt(x[k], 2)} ${k === 'w' ? ({ zeit: ['Sekunde', 'Sekunden'], cardio: ['Minute', 'Minuten'] }[u.art] || ['Wiederholung', 'Wiederholungen'])[x[k] === 1 ? 0 : 1] : ARTEN[u.art].kg}`);
  },
  'pause-mehr': () => { if (!V.timer) return; V.timer.ende = Math.max(Date.now(), V.timer.ende) + 30000; V.timer.um = false; pauseMerken(); sichere('aktiv'); pauseZeigen(); }, 'pause-weg': (d, el, ev) => { if (ev?.detail) return; V.timer = null; pauseMerken(); sichere('aktiv'); if (V.satz?.l[V.satz.j]?.ok) { V.satz = null; ruhig('.uebung.auf .saetze'); satzSehen(); } pauseZeigen(); sag(dranText()); }, // wer in der Pause einen geschafften Satz verbessert hat, sieht nach „Weiter“ wieder den nächsten
  'uhr-start': uhrStart, 'uhr-tipp': (d, el, e) => uhrTipp(Date.now(), e), 'uhr-weg': (d, el, e) => uhrWeg(e), 'uhr-abzug': uhrAbzug,
  'ueb-menue': ({ n }) => oeffne('uebmenue', { n: Number(n) }), 'ueb-dazu': () => oeffne('waehle', { zweck: 'dazu' }),
  'ueb-tausch': ({ n }) => { const u = U(S.aktiv.ueb[n].id); oeffne('waehle', { zweck: 'tausch', n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id }); },
  'gew-dazu': ({ id }) => {
    const neu = String(V.gewdazu || '').split(/[;\s]+/).filter(Boolean).map(zahl); if (!neu.length || neu.some(x => !(x >= 0 && x <= 1000))) return toast('Trag ein Gewicht in kg ein, zum Beispiel 62,5.');
    const g = { ...(S.gew[id] || {}) }, k = g.liste?.length ? 'liste' : 'dazu'; g[k] = [...new Set([...(g[k] || []), ...neu.map(x => Math.round(x * 100) / 100)])].sort((a, b) => a - b).slice(0, 200); S.gew[id] = g; V.gewdazu = ''; sichere('gew');
    // Was in den Sätzen steht, bleibt immer. Nur wo noch gar kein Gewicht steht, kommt ein einzelnes neues gleich hinein.
    const e = neu.length === 1 && !S.aktiv?.bearb && S.aktiv?.ueb.find((x, i) => x.id === id && i === V.offen), kg = neu[0], leer = e ? e.saetze.filter(s => !s.ok && s.kg == null) : [];
    if (leer.length) { leer.forEach(s => { s.kg = kg; }); e.eig = 1; sichere('aktiv'); }
    blatt(true); toast(neu.length > 1 ? 'Gewichte hinzugefügt' : leer.length ? `${fmt(kg, 2)} kg hinzugefügt und eingetragen` : `${fmt(kg, 2)} kg hinzugefügt`);
  },
  'gew-raus': ({ id, w }) => { const g = { ...(S.gew[id] || {}) }, k = g.liste?.length ? 'liste' : 'dazu'; g[k] = (g[k] || []).filter(x => x !== Number(w)); if (!g[k].length || k === 'liste' && g[k].length < 2) delete g[k]; if (Object.keys(g).length) S.gew[id] = g; else delete S.gew[id]; sichere('gew'); blatt(true); },
  'pin-ja': async () => {
    const m = pinPaare(), zurueck = new Map([...m].map(([a, b]) => [b, a])); if (!m.size || S.aktiv) return;
    try { await pinUmstellen(m); } catch (e) { console.error(e); return toast('Speichern hat nicht geklappt. Bitte versuch es noch einmal.'); }
    hinweisWeg('pin'); zeichne(); toast('Umgestellt. Deine Gewichte sind übernommen.', async () => { if (S.aktiv) return; await pinUmstellen(zurueck); delete S.einst.weg.pin; sichere('einst'); zeichne(); });
  },
  'pin-nein': () => { hinweisWeg('pin'); zeichne(); toast('Bleibt, wie es ist. Tauschen kannst du jederzeit im Plan.'); },
  stackvoll: ({ n, w }) => { const id = S.aktiv.ueb[n].id, g = { ...(S.gew[id] || {}) }; if (w === '') delete g.max; else g.max = Number(w); if (Object.keys(g).length) S.gew[id] = g; else delete S.gew[id]; sichere('gew'); aktivNeu(id); alleZu(); zeichne(); toast(w === '' ? 'Grenze entfernt' : 'Gemerkt. Ab jetzt steigen hier die Wiederholungen.'); },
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
  training: ({ id }) => oeffne('training', { id }), 'alle-saetze': () => $('.absaetze').scrollIntoView({ block: 'start' }),
  // Das Bild entsteht schon in der Vorschau. Das iPhone teilt nur, wenn zwischen Tipp und Teilen nichts mehr gerechnet wird.
  'bild-teilen': ({ id }) => oeffne('teilen', { id, art: 'muskeln' }),
  'teil-art': ({ w }) => { const p = V.blatt.at(-1); if (p?.typ !== 'teilen' || p.art === w) return; p.art = w; $$('[data-a=teil-art]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w)); teilVorschau(p); },
  'teil-los': async () => {
    const datei = V.teil?.datei; if (!datei) return;
    try { if (navigator.canShare?.({ files: [datei] })) return await navigator.share({ files: [datei] }); } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Das Bild liegt in deinen Downloads');
  },
  mu: ({ w: k }) => { const w = S.w.get(V.blatt.at(-1)?.id), t = w && KB.trainiert(w, UM), x = t && [...t.haupt, ...t.hilft].find(x => x.k === k); if (!x) return; $$('.abschluss [data-a=mu]').forEach(e => e.classList.toggle('an', e.dataset.w === k)); $('.mutipp').innerHTML = `<b>${KB.inWorten([x])}</b> ${esc(x.ueb.map(([n, z]) => `${n} ${z}`).join(', '))}${x.haupt ? '' : '. Hilft nur mit, zählt halb'}`; },
  'orte-fertig': () => { const o = S.einst.orte; if (orteAn() && !o.gefragt && bisherige().length) return oeffne('ortbisher'); zu(); },
  'ort-dazu': () => { const o = S.einst.orte; if (o.l.length < O.HOECHSTENS) o.l.push({ id: neuId(), n: '' }); ortFertig(); blatt(); $$('[data-i=ortname]').at(-1)?.focus(); },
  'ort-weg': async ({ id }) => {
    const o = S.einst.orte, n = bisherige().filter(w => O.vonW(w, o) === id).length; if (S.aktiv && O.vonW(S.aktiv, o) === id) return toast('Dort läuft gerade ein Training.');
    if (n && !await frage(`${ortHeisst(id)} entfernen?`, `${n === 1 ? 'Ein Training bleibt' : `${n} Trainings bleiben`} im Verlauf, zählt aber nicht mehr für Vorschläge.`.replace(/bleiben im Verlauf, zählt/, 'bleiben im Verlauf, zählen'), 'Entfernen')) return;
    o.l = o.l.filter(x => x.id !== id); delete S.orte[id]; if (o.jetzt === id) o.jetzt = O.stamm(o); await ortFertig(); neuzeichnen();
  },
  'ort-ersatzweg': ({ id, w }) => { delete S.orte[id]?.ersatz[w]; ortFertig(); blatt(); },
  // Alles an einem Standort: Der wird zum Stamm, dann gehören ihm auch die Gewichte, die schon eingestellt sind
  'ort-alles': async ({ w: id }) => {
    const o = S.einst.orte, alt = O.stamm(o), um = bisherige().filter(w => w.ort);
    if (id !== alt) { const x = O.raum(S.orte[id]), y = O.raum(S.orte[alt]); if (!Object.keys(x.gew).length) { o.l = [...o.l.filter(z => z.id === id), ...o.l.filter(z => z.id !== id)]; for (const w of um) await sichereW((({ ort, ...z }) => z)(w)); S.orte = { ...S.orte, [id]: { ...x, unotiz: {}, uaus: [] }, [alt]: y }; STAMM.unotiz = { ...STAMM.unotiz, ...x.unotiz }; if (S.aktiv && !S.aktiv.ort) S.aktiv.ort = id; } else for (const w of bisherige()) await sichereW({ ...w, ort: id }); }
    else for (const w of um) await sichereW((({ ort, ...z }) => z)(w));
    o.gefragt = 1; o.jetzt = id; await ortFertig(); ortZurueck(); toast(`Alles bisherige zählt zu ${ortHeisst(id)}`);
  },
  'ort-w': ({ id, w: x }) => { const w = S.w.get(id), o = S.einst.orte; if (!w) return; const { ort, ...z } = w; sichereW(x === O.stamm(o) ? z : { ...z, ort: x }); $$(`[data-a=ort-w][data-id="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.w === x)); },
  'ortliste-ok': async () => { S.einst.orte.gefragt = 1; await ortFertig(); if (V.blatt.at(-2)?.typ === 'ortbisher') V.blatt.pop(); ortZurueck(); },
  'ort-auf': ({ id, w }) => oeffne('ort', id ? { id2: id } : { laeuft: w === 'laeuft' }),
  'ort-nimm': async ({ w: id }) => {
    const p = V.blatt.at(-1), o = S.einst.orte;
    if (p.id2) { const w = S.w.get(p.id2), { ort, ...z } = w; await sichereW(id === O.stamm(o) ? z : { ...z, ort: id }); zu(); zeichne(); return; }
    if (p.laeuft) { alleZu(); return ortWechsel(id); }
    o.jetzt = id; mSpeicher = null; sichere('einst'); V.blatt.pop(); const f = V.ortWeiter; V.ortWeiter = null; await f?.(); if (V.blatt.at(-1)?.typ !== 'form') blatt(true); zeichne();
  },
  'ort-sicht': ({ w }) => { S.einst.orte.jetzt = w; mSpeicher = null; sichere('einst'); neuzeichnen(); },
  'training-weiter': ({ id }) => {
    if (S.aktiv) return toast('Es läuft schon ein Training.'); const w = S.w.get(id); if (!kannWeiter(w)) return toast('Das Training ist schon zu lange her. Du kannst es bearbeiten.');
    S.aktiv = alsLive(alsAktiv(structuredClone(w)), w.ende); V.training = true; V.offen = -1; V.timer = V.satz = V.zu = V.gestoppt = V.waehl = null; V.fauf = false; sichere('aktiv'); alleZu(); zeichne(true); wachbleiben(); oeffne('waehle', { zweck: 'dazu' });
  },
  bearbeiten: async ({ id, n }) => { if (S.aktiv && !await frage('Es läuft gerade ein Training', `${S.aktiv.name} wird verworfen, wenn du ein altes bearbeitest.`, 'Bearbeiten')) return; const w = structuredClone(S.w.get(id)); S.aktiv = { ...alsAktiv(w), bearb: true, endeAlt: w.ende, ende: undefined }; V.training = true; V.offen = Number(n) || 0; V.timer = V.satz = V.zu = V.gestoppt = null; V.fauf = false; sichere('aktiv'); alleZu(); zeichne(true); },
  'training-weg': ({ id }) => { const w = S.w.get(id); S.w.delete(id); mSpeicher = null; loesche(`w:${id}`); alleZu(); zeichne(); toast('Training gelöscht', () => { sichereW(w); zeichne(); }); },
  kraft: ({ id }) => oeffne('kraft', { id }),
  'start-ok': async () => {
    const ueb = Object.entries(V.start).filter(([id, x]) => x.w > 0 && (x.kg > 0 || ['zusatz', 'zeit', 'cardio', 'hilfe'].includes(U(id).art))).map(([id, x]) => ({ id, saetze: [{ kg: x.kg || 0, w: Math.round(x.w), ok: true }] }));
    if (!ueb.length) return toast('Trag mindestens eine Übung mit Gewicht und Wiederholungen ein.');
    const alt = S.w.get('start'), ids = new Set(ueb.map(e => e.id)); await sichereW({ id: 'start', start0: true, name: 'Startgewichte', region: 'g', tag: null, datum: iso(), start: 1, ende: 1, ueb: [...(alt?.ueb || []).filter(e => !ids.has(e.id)), ...ueb] });
    hinweisWeg('alt'); alleZu(); zeichne(); toast(`${mehrzahl(ueb.length, 'Startgewicht', 'Startgewichte')} gespeichert`);
  },
  /* Essen */
  suchen: ({ w }) => { if (V.blatt.at(-1)?.typ === 'mzmenue') V.blatt.pop(); if (V.tab !== 'essen') V.etag = iso(); oeffne('suche', { mz: w || mzJetzt() }); $('[data-i=esuche]').focus(); },
  scannen: ({ w }) => { if (V.tab !== 'essen') V.etag = iso(); oeffne('scanner', { mz: w || V.blatt.at(-1)?.mz || mzJetzt() }); }, kamera: () => blatt(true),
  waehlen: ({ l, n }) => { const x = V.listen[l][n]; if (l === 'online' && !x.eigen) merkeOff(x); mengeAuf(x, V.blatt.at(-1)?.mz); },
  online: async () => {
    const p = V.blatt.at(-1), q = p.q.trim(); p.laedt = true; p.online = []; p.onlineInfo = ''; $('#treffer').innerHTML = trefferListe(p);
    try { const r = await hole(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=de&page_size=60&fields=${OFF_FELDER}`); if (p.q.trim() !== q) { p.laedt = false; return V.blatt.at(-1) === p && ($('#treffer').innerHTML = trefferListe(p)); } const da2 = new Set(); p.online = (r?.hits || []).map(h => L.offProdukt(h)).filter(x => x?.voll && !da2.has(x.code) && da2.add(x.code)).map(x => S.eigen.find(y => y.code && y.code === x.code) || x); p.onlineInfo = p.online.length ? '' : 'Dazu gibt es online keine Produkte mit vollständigen Nährwerten.'; } catch (e) { console.warn(e); p.onlineInfo = navigator.onLine ? 'Die Online-Suche antwortet gerade nicht. Versuch es gleich noch einmal.' : 'Kein Internet. Die Liste oben funktioniert trotzdem.'; }
    p.laedt = false; if (V.blatt.at(-1) === p && p.q.trim() === q) $('#treffer').innerHTML = trefferListe(p);
  },
  eigenes: () => { const p = V.blatt.at(-1); V.ess = { n: p.q || '', marke: '', p: {}, einheit: 'g' }; V.essmz = p.mz; oeffne('lebensmittel'); }, 'ess-eh': ({ w }) => { V.ess.einheit = w; blatt(); },
  korrigieren: () => { const { x, mz, id, d, g } = V.menge; V.ess = { ...x, menge: g, eintrag: id && { id, d, g }, id: x.eigen ? x.id : undefined, p: { ...x.p }, info: x.code && !x.eigen ? 'Deine Werte gelten nur auf diesem Handy.' : '' }; V.essmz = mz; V.blatt.pop(); oeffne('lebensmittel'); },
  'ess-ok': () => {
    const x = V.ess, p = {}; x.n = (x.n || '').trim(); if (!x.n) return toast('Gib dem Lebensmittel einen Namen.');
    for (const k of ['kcal', 'e', 'k', 'f']) { const v = x.p[k]; if (!(v >= 0 && v <= (k === 'kcal' ? 930 : 100))) return toast(`Prüf die Angabe für ${{ kcal: 'Kalorien', e: 'Eiweiß', k: 'Kohlenhydrate', f: 'Fett' }[k]}. Gemeint sind Werte je 100 ${x.einheit}.`); p[k] = v; }
    const mehr = NW.pruefe(x.p, x.einheit || 'g'); if (mehr.fehler) return toast(mehr.fehler); Object.assign(p, mehr.p);
    const neu = { eigen: true, id: x.id || neuId(), n: x.n, marke: (x.marke || '').trim(), code: x.code || '', p, einheit: x.einheit || 'g', ...(x.tr ? { tr: 1 } : {}), pg: x.pg > 0 ? x.pg : null, voll: true };
    S.eigen = [...S.eigen.filter(y => y.id !== neu.id && !(neu.code && y.code === neu.code)), neu]; sichere('eigen');
    // Die alten Werte dürfen unter „Zuletzt“ und in der Suche nicht weiterleben
    const m = S.merk[`e${neu.id}`] || S.merk[`o${neu.code}`]; delete S.merk[`o${neu.code}`]; if (m) S.merk[`e${neu.id}`] = { ...neu, g: NW.trinkbar(m) ? NW.mengeIn(m.g, m, neu.einheit) : m.g, t: m.t }; sichere('merk'); if (S.off[neu.code]) { delete S.off[neu.code]; sichere('off'); } V.blatt.pop(); mengeAuf(neu, V.essmz, x.eintrag?.g || x.menge); if (x.eintrag) { Object.assign(V.menge, x.eintrag, { werte: true }); blatt(); }
  },
  gramm: ({ w }) => { V.menge.g = String(w).replace('.', ','); V.menge.neu = true; mengeNeu(); },
  ziffer: ({ w }) => { const m = V.menge; if (w === 'x') m.g = m.neu ? '' : m.g.slice(0, -1); else if (w === ',') m.g = m.neu ? '0,' : m.g.includes(',') ? m.g : `${m.g || '0'},`; else { const g = m.neu ? w : m.g === '0' ? w : m.g + w; if (/^\d{0,4}(,\d?)?$/.test(g)) m.g = g; } m.neu = false; mengeNeu(); },
  mmz: ({ w }) => { V.menge.mz = w; blatt(); },
  // Getränke wiegen oder abmessen: Die Menge im Glas bleibt gleich, nur die Einheit wechselt. Hin und zurück rechnet immer vom Anfang aus, damit nichts wegrundet.
  'trink-eh': ({ w }) => {
    const m = V.menge, x = m.x, von = x.einheit || 'g'; if (w === von) return; const g = zahl(m.g.replace(/,$/, '')), vor = m.vor?.x.einheit === w && m.vor.nach === m.g ? m.vor : null, neu = vor ? vor.x : NW.inEinheit(x, w), menge = vor ? vor.g : g > 0 ? String(NW.mengeIn(g, x, w)) : m.g;
    m.vor = { x: { ...x, einheit: von }, g: m.g, nach: menge }; m.x = neu; m.g = menge; m.neu = true; S.einst.trink = w; sichere('einst'); blatt();
  },
  'menge-ok': async () => {
    const m = V.menge, g = m.roh?.[0] === m.g && !m.vor ? m.roh[1] : zahl(m.g.replace(/,$/, '')); if (!(g > 0)) return toast(`Trag die Menge in ${m.x.einheit === 'ml' ? 'Millilitern' : 'Gramm'} ein.`); if (m.rez) return rezDazu(alsEintrag(m.x, g));
    if (m.id) { const e = S.f.get(m.d)?.find(x => x.id === m.id); if (!e) { alleZu(); return toast('Diesen Eintrag gibt es nicht mehr.'); } const alsNeu = alsEintrag(m.x, g); if (m.werte) Object.assign(e, alsNeu); else if (m.vor) Object.assign(e, { eh: alsNeu.eh, tr: 1, pg: alsNeu.pg, p: alsNeu.p }); e.g = g; e.mz = m.mz; V.auf[`mz-${m.d}-${m.mz}`] = true; await sichereF(m.d); alleZu(); zeichne(); return toast('Eintrag geändert'); }
    await eintragen(m.d, m.mz, [alsEintrag(m.x, g)]); const { bonus, id: _, ...x } = m.x; S.merk[schluessel(m.x)] = { ...(m.x.eigen ? m.x : x), g, t: Date.now() }; const k = Object.entries(S.merk); if (k.length > 80) { k.sort((a, b) => a[1].t - b[1].t); delete S.merk[k[0][0]]; } sichere('merk');
    alleZu(); if (V.tab !== 'heute') V.tab = 'essen'; zeichne(); toast(`${m.x.n} eingetragen`);
  },
  eintrag: ({ id }) => { const e = S.f.get(V.etag).find(x => x.id === id), ei = e.q === 'eigen' && S.eigen.find(y => y.id === e.ref || y.code && y.code === e.ref), g = fmt(e.g, 1).replace(/\./g, ''); V.menge = { x: { n: e.n, marke: e.marke, p: werteVon(e), einheit: e.eh, pg: e.pg, ...(e.tr ? { tr: 1 } : {}), ...(e.q === 'bls' && e.ref ? { c: e.ref } : ei ? { eigen: true, id: ei.id, code: ei.code } : e.q === 'off' && e.ref ? { code: e.ref } : {}) }, g, roh: [g, e.g], neu: true, mz: e.mz, d: V.etag, id, ca: e.ca }; oeffne('menge'); },
  'eintrag-weg': async () => { const { d, id } = V.menge, l = S.f.get(d) || [], i = l.findIndex(x => x.id === id); if (i < 0) return alleZu(); const [e] = l.splice(i, 1); await sichereF(d); alleZu(); zeichne(); toast(`${e.n} gelöscht`, () => { const t = S.f.get(d) || []; t.splice(i, 0, e); S.f.set(d, t); sichereF(d); zeichne(); }); },
  naehrwert: ({ k, d }) => oeffne('naehrwert', { k, d }),
  mzmenue: ({ w }) => oeffne('mzmenue', { mz: w }), wiegestern: async ({ w }) => { const d = essenTag(), m = letzteMz(d, w), vor = [...(S.f.get(d) || [])]; if (!m) return; await eintragen(d, w, m.l.map(({ id, t, mz, ...x }) => x)); zeichne(); toast(`${MZ[w]} von ${m.wann.replace('am ', '')} übernommen`, () => { S.f.set(d, vor); sichereF(d); zeichne(); }); },
  'mz-merken': ({ w }) => { const n = ($('[data-i=mzname]').value || '').trim(), t = mzTeile(w); if (!n) return toast('Gib der Mahlzeit einen Namen.'); if (!t.length) return zu(); const { por } = V.blatt.at(-1); zu(); mahlSetzen({ id: neuId(), n, t, por }); },
  'mz-leeren': async ({ w }) => { const d = V.etag, alt = S.f.get(d) || []; S.f.set(d, alt.filter(x => x.mz !== w)); await sichereF(d); alleZu(); zeichne(); toast(`${MZ[w]} geleert`, () => { S.f.set(d, alt); sichereF(d); zeichne(); }); },
  'mahl-dazu': ({ id }) => { const m = S.mahl.find(x => x.id === id), { mz } = V.blatt.at(-1); if (!m) return; return MA.porVon(m) > 1 ? oeffne('mport', { id, mz, k: 1 }) : mahlEintragen(m, mz); },
  'eplan-neu': async () => { await essenLaden(); if (!BLS.size) return; const alt = S.eplan, start = ((S.eplan?.start ?? -1) + 1) % 60; S.eplan = { art: 'vorlage', start, tage: alsPlan(L.essensplan(S.einst.ziel, MAHLZEITEN, BLS, STUECK, start).tage) }; sichere('eplan'); zeichne(true); if (alt) toast('Neuer Essensplan erstellt', () => { S.eplan = alt; sichere('eplan'); zeichne(); }); },
  'eplan-tausch': async ({ n }) => { await essenLaden(); if (!BLS.size) return; const t = S.eplan.tage[V.pwt], m = t[n], l = MAHLZEITEN[m.k || m.mz], v = l[(l.findIndex(x => x.n === m.n) + 1) % l.length], roh = t.map((y, i) => i === Number(n) ? { mz: y.mz, k: y.k, n: v.n, t: v.t.map(([c, g, r]) => ({ c, g0: g, g, r })) } : { mz: y.mz, k: y.k, n: y.n, t: y.t.map(z => ({ c: z.c, g0: z.g0, g: z.g, r: z.r })) }); S.eplan.tage[V.pwt] = alsPlan([L.skaliere(roh, S.einst.ziel, BLS, STUECK)])[0]; sichere('eplan'); zeichne(); },
  'eplan-essen': async ({ n }) => { const m = S.eplan.tage[V.pwt][n], d = iso(), vor = [...(S.f.get(d) || [])]; await eintragen(d, m.mz, m.t.map(x => ({ n: x.n, marke: '', q: x.c ? 'bls' : 'claude', ref: x.c || '', eh: 'g', g: x.g, p: NW.fuerEintrag(x.p) }))); zeichne(); toast(`${m.n} für heute eingetragen`, () => { S.f.set(d, vor); sichereF(d); zeichne(); }); },
  /* Coach */
  coach: ({ w }) => oeffne('coach', { art: w }), 'c-kopieren': async () => { const p = V.blatt.at(-1); try { await navigator.clipboard.writeText(coachText(p.art, p.wunsch, p.gesamt)); toast('Text kopiert. Jetzt in Claude einfügen.'); } catch { $('#ctext').closest('details')?.setAttribute('open', ''); const r = document.createRange(); r.selectNodeContents($('#ctext')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Markiert. Tippe auf Kopieren.'); } },
  'c-teilen': async () => { const p = V.blatt.at(-1); try { await navigator.share({ text: coachText(p.art, p.wunsch, p.gesamt) }); } catch (e) { if (e.name !== 'AbortError') toast('Teilen geht hier nicht. Nimm „Text kopieren“.'); } },
  ablage: async () => { try { const t = await navigator.clipboard.readText(); V.blatt.at(-1).text = t; pruefe(t); } catch { toast('Halte den Finger ins Textfeld und tippe auf Einfügen.'); } }, pruefen: () => pruefe($('[data-i=antwort]').value),
  tellertab: ({ w, t }) => { V.imp.d[w].tab = !!t; blatt(); }, impmz: ({ w }) => { V.imp.mz = w; blatt(); }, 'imp-ok': uebernehmen, neuladen: () => location.reload(), version: versionSuchen, ansehen: () => { DB.nurLesen(); V.nur = true; V.not = false; uebernimm(new Map()); zeichne(true); essenLaden(); toast('Nur zum Ansehen: Was du jetzt einträgst, wird nicht gespeichert.'); }, trotzdem: () => { sessionStorage.setItem('browser', '1'); los(); },
};
const ortZurueck = () => { V.blatt.pop(); blatt(true); zeichne(); };
const persNeu = modus => ({ g: 'm', ...(S.einst.person || {}), kg: kgJetzt() ? Math.round(kgJetzt() * 10) / 10 : S.einst.person?.kg, kfa: S.kfa.at(-1)?.v, modus: modus || S.einst.modus || 'reko' });
// Phase oder Gerät geändert: Übungen ohne erledigten Satz im laufenden Training neu vorschlagen
// Neue Gewichte am Gerät: Der Vorschlag rechnet neu, aber was von Hand eingetragen wurde, bleibt stehen
function gewNeu(id) { sichere('gew'); aktivNeu(id); }
// Selbst geändert (eig: Gewicht, Reserve, Zahl der Sätze oder Bereich, hand: Wiederholungen)? Dann rechnet die App hier nichts mehr neu.
const selbst = e => !!e.eig || e.saetze.some(s => s.ok || s.hand);
// Angefangene Übung: Mit mehr Reserve gehen auch die offenen Sätze runter, mit weniger wieder rauf, und bei „ein Satz weniger“ fällt der letzte offene weg. Fertige und von Hand eingetragene bleiben.
function mitReserve(e, a) {
  const u = U(e.id), ph0 = phaseFuer(a.datum, u), ph = { ...ph0, rir: Math.max(ph0.rir, e.mind || 0) }, f0 = BF.anpassen(ph0, u, a.form), f = { ...f0, rir: Math.max(f0.rir, e.mind || 0) }, n = ohneRir(u) ? 0 : f.rir - e.rir, rir = r => n > 0 ? Math.max(r, Math.min(4, r + n)) : Math.max(0, Math.min(r, f.rir), r + n), x = (w, n) => w > 0 ? Math.max(1, w - n) : w, neu = { ...e, rir: f.rir, saetze: e.saetze.map(s => { if (!n || s.ok || s.hand || s.wb || s.folgt && n < 0) return s; const m = s.rir == null ? n : rir(s.rir) - s.rir; return { ...s, w: x(s.w, m), plan: x(s.plan, m), ...(s.rir == null ? {} : { rir: s.rir + m }), ...(s.v0 ? { v0: { ...s.v0, w: x(s.v0.w, m) } } : {}) }; }) }, l = neu.saetze, z = l.at(-1);
  if (f.weg && !e.weg && e.s > 2 && l.length > 2 && z && !z.ok && !z.hand) { l.pop(); neu.weg = 1; } else if (!f.weg && e.weg) { delete neu.weg; if (z && l.length < e.s) l.push({ kg: z.kg, w: z.ok && !z.hand ? z.plan ?? z.w : z.w, plan: z.plan ?? z.w, ...(z.wb && !z.ok ? { wb: z.wb } : {}), ...(z.folgt || z.hand ? { folgt: 1 } : {}), ok: false }); }
  if (f.rir > ph.rir) neu.schon = true; else delete neu.schon;
  if (n) nachgeregelt(neu);
  if (n || neu.weg !== e.weg) { neu.text0 = e.text0 ?? (e.tf ? '' : e.text); const zahl = l => l.filter(s => !s.ok).map(s => `${s.kg}x${s.w}`).join(), warum = BF.grund(f, ph, a.form, neu.weg); neu.text = warum ? `${warum}${!l.some(s => !s.ok) ? '' : zahl(l) === zahl(e.saetze) ? ' Deine Zahlen bleiben.' : ' Die offenen Sätze sind angepasst.'}` : neu.text0 ? neu.text0 : `Wie geplant, ${reserveText(f.rir).replace(' lassen', '').replace('Keine', 'keine')}.`; }
  return neu;
}
function aktivNeu(id) {
  const a = S.aktiv; if (!a || a.bearb) return; const ph = phaseAm(a.datum); a.phase = ph.art; a.rir = ph.rir;
  a.ueb = a.ueb.map(e => id && e.id !== id ? e : selbst(e) ? mitReserve(e, a) : { ...neueUebung(e.id, { id: e.id, s: e.s, von: e.von, bis: e.bis, p: e.p, ...(e.hand ? { hand: e.hand } : {}), ...SS.mit(e) }), ...(e.mitkg ? { mitkg: 1 } : {}), ...(e.fuer ? { fuer: e.fuer } : {}), ...(e.kt ? { kt: e.kt } : {}) }).map((e, i) => { const x = a.ueb[i]; if (e !== x && x.kgs > 0 && x.id === e.id && e.saetze[0]?.kg == null) { e.kgs = x.kgs; e.text = x.text; e.saetze.forEach(s => { s.kg = x.kgs; }); } return ktBleibt(x, e); }); sichere('aktiv');
}
const zykSicht = () => baby() ? { ...S.zyk, rir: Object.fromEntries(Object.entries(S.zyk.rir).map(([k, v]) => [k, Math.max(3, v)])) } : sachtPeak() ? { ...S.zyk, rir: { ...S.zyk.rir, peak: Math.max(1, S.zyk.rir.peak) } } : S.zyk;
function zykSpeichern() { sichere('zyk'); aktivNeu(); blatt(); zeichne(); }
function scheibenNeu(n, j) { const e = S.aktiv.ueb[n], u = U(e.id), je = L.jeSeite(u, e.saetze[j].kg || 0, ARTEN[u.art].stange), p = $('.uebung.auf .plaettchen, .finfo .plaettchen'); if (p) p.innerHTML = je > 0 ? B.scheibenBild(je) : ''; }
function mengeNeu() { $('#mg').textContent = V.menge.g || '0'; $('#mw').innerHTML = mengenWerte(); $('.anzeige').classList.toggle('neu', V.menge.neu); }

let sucheUhr, gewUhr, notizUhr;
const zahlPers = (v, k) => { const z = zahl(v); return k === 'cm' && z < 3 ? Math.round(z * 100) : z; }; // 1,80 heißt 180 cm
const I = {
  vsatz: (v, { id, n, j, k }, el) => {
    const z = zahl(v), leer = v.trim() === ''; if (leer ? k === 'w' : !(z >= (k === 'w' ? 1 : 0) && z <= (k === 'w' ? 600 : 1000))) return; const p = handSaetze(id, n), l = p.hand, alt = l[j].kg, neu = leer ? null : k === 'w' ? Math.round(z) : z;
    if (k === 'w') l[j].w = neu; else for (let i = Number(j); i < l.length && (i === Number(j) || l[i].kg === alt); i++) { l[i].kg = neu; if (i > j) { const f = $(`[data-i=vsatz][data-n="${n}"][data-j="${i}"][data-k=kg]`); if (f) f.value = v; } }
    p.s = l.length; const t = el.closest('.uebung').querySelector('.vsum'); if (t) t.textContent = vorgabe(U(p.id), l); vorabBald();
  },
  plich: (v, { k }) => { V.pl.ich[k] = v.trim() ? zahlPers(v, k) : undefined; V.pl.plan = null; }, gsuche: v => { V.gsuche = v; $('#gliste').innerHTML = geraeteListe(); figurBilder(); }, wsuche: v => { const p = V.blatt.at(-1); p.q = v; $('#wliste').innerHTML = waehleListe(p); figurBilder(); },
  ksuche: v => { V.ksuche = v; $('#kliste').innerHTML = kraftZeilen(kraftListe()); figurBilder(); },
  esuche: v => { const p = V.blatt.at(-1); p.q = v; p.online = []; p.onlineInfo = ''; clearTimeout(sucheUhr); sucheUhr = setTimeout(() => { if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p); }, 130); },
  satz: (v, { n, j, k }, el) => { const e = S.aktiv.ueb[n], x = e.saetze[j], z = zahl(v); if (v.trim() === '') { if (k === 'kg' && x.kg != null) x.kv = x.kg; x[k] = null; } else if (z >= 0 && z <= 3600) { if (k === 'kg') { kgSetzen(e, Number(j), z); e.eig = 1; } else { x.w = Math.round(z); wdhWeiter(e, Number(j)); } } satzGeaendert(Number(n), Number(j), el); },
  pers: (v, { k }) => { const z = zahlPers(v, k); V.pers[k] = z > 0 ? z : undefined; V.zielneu = null; if (!$('#zielwerte')) { const o = $('#jungwert'); if (o) o.innerHTML = jungWert(V.pers); return; } $('#zielwerte').innerHTML = zielwerte(); $('#modi').innerHTML = modi(); },
  kt: (v, { k }) => { const x = ktVon()?.kt, z = zahl(v); if (!x) return; x[k] = v.trim() === '' || !(z >= 0 && z <= (k === 'w' ? 60 : 1000)) ? null : k === 'w' ? Math.round(z) : z; aktivBald(); },
  ortname: (v, { id }) => { const x = S.einst.orte.l.find(x => x.id === id); if (!x) return; x.n = v.slice(0, 30); clearTimeout(notizUhr); notizUhr = setTimeout(() => { mSpeicher = null; sichere('einst'); }, 400); },
  gew: (v, { id, k }) => { const g = { ...(S.gew[id] || {}) }, z = zahl(v); if (k === 'liste') { const l = v.split(/[;\s]+/).map(zahl).filter(x => x >= 0); if (l.length > 1) g.liste = l; else delete g.liste; } else if (z > 0 || z === 0 && k !== 'schritt') g[k] = z; else delete g[k]; if (Object.keys(g).length) S.gew[id] = g; else delete S.gew[id]; const sch = $('.gewschau'); if (sch) sch.textContent = gewSchau(id); clearTimeout(gewUhr); gewUhr = setTimeout(() => gewNeu(id), 400); }, gewdazu: v => { V.gewdazu = v; },
  zielneu: (v, { k }) => { const z = zielStand().w || {}; V.zielneu = { ...Object.fromEntries(MAKRO.map(m => [m, z[m]])), [k]: zahl(v) }; $$('[data-a=zielwahl]').forEach(b => b.setAttribute('aria-pressed', 'false')); $('#zielhinweis').innerHTML = zielHinweis(V.zielneu, L.umsatzTeile(persVoll(V.pers))); },
  hart: (v, d, el) => { V.pers.hart = el.checked || undefined; V.zielneu = null; $('#zielwerte').innerHTML = zielwerte(); },
  kgneu: v => { V.kgneu = { ...V.kgneu, kg: zahl(v) }; }, kfaneu: v => { V.kgneu = { ...V.kgneu, kfa: zahl(v) || undefined, kfas: false }; }, kfasf: (v, { k }) => { const z = zahlPers(v, k); V.kfas[k] = z; V.kfas.wert = null; $('#kfaliste').innerHTML = kfaListe(); menschZeigen(); kfaZeigen(); }, kfaregler: v => { V.kfas.wert = Number(v); kfaZeigen(); }, kgdatum: v => { V.kgneu = { ...V.kgneu, d: v }; }, tagname: (v, { id }) => { planTag(id).name = v.slice(0, 40) || 'Training'; sichere('plan'); zeichne(); $('#blatt-titel').textContent = planTag(id).name; },
  etziel: v => { V.et.ziel = zahl(v); $('#etvor').innerHTML = etVorschau(); }, etwas: (v, { k }) => { V.et[k] = zahlPers(v, k); $('#etvor').innerHTML = etVorschau(); $('#etrest').hidden = etJung(); $('[data-a=etappe-ok]').textContent = etJung() ? 'Schließen' : 'Speichern'; },
  unotiz: (v, { id }) => { if (v.trim()) S.unotiz[id] = v; else delete S.unotiz[id]; clearTimeout(notizUhr); notizUhr = setTimeout(() => sichere('unotiz'), 400); }, uneu: (v, { k }) => { V.uneu[k] = v; }, ess: (v, { k }) => { if (k === 'n' || k === 'marke') V.ess[k] = v; else if (k === 'pg') V.ess.pg = zahl(v); else V.ess.p[k] = v.trim() ? zahl(v) : undefined; },
  kater: (v, { k }, el) => { V.form.k[k] = Number(v); el.nextElementSibling.textContent = v; el.style.setProperty('--w', `${v * 10}%`); const p = V.blatt.at(-1); $('#formwirkung').innerHTML = formWirkung(p.laeuft ? S.aktiv.ueb : startTag(p.id).ueb); },
  aktmin: v => { V.akt.min = zahl(v); $('#aktinfo').innerHTML = aktRechnen(V.akt); }, aktkcal: v => { V.akt.hand = zahl(v) || undefined; $('#aktinfo').innerHTML = aktRechnen(V.akt); }, aktd: v => { V.akt.d = v; },
  start: (v, { id, k }) => { (V.start[id] ||= {})[k] = zahl(v); }, cwunsch: v => { const p = V.blatt.at(-1); p.wunsch = v; $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt); }, cgesamt: v => { const p = V.blatt.at(-1), z = zahl(v); p.gesamt = z > 0 ? z : ''; $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt); },
  code: v => { V.blatt.at(-1).code = v; }, tellerg: (v, { n }) => { const z = zahl(v), d = V.imp.d; d[n].g = z >= 0 ? z : 0; $('#tellersumme').innerHTML = tellerSumme(L.addiere(d.map(y => L.naehr(y.tab && y.bls ? y.bls.p : y.p, y.g)))); $('#awspanne').innerHTML = awSpanne(awTeller(V.imp)); },
  antwort: v => { V.blatt.at(-1).text = v; },
};
const W = {
  vsatz: el => { const { id, n, j, k } = el.dataset, x = planTag(id)?.ueb[n]?.hand?.[j]; clearTimeout(vorabSpaet); sichere('plan'); if (x) el.value = x[k] == null ? '' : fmt(x[k], 2).replace(/\./g, ''); else if (zahl(el.value) !== zahl(el.defaultValue)) el.value = el.defaultValue; }, // Was nicht geht, springt auf die gespeicherte Zahl zurück
  plich: el => { if (el.dataset.k === 'bauch') { delete V.pl.modus; blatt(); } },
  'zyk-an': el => { S.zyk.an = el.checked; zykSpeichern(); }, auto: el => { S.einst.auto = el.checked; sichere('einst'); },
  orte: async el => {
    const o = S.einst.orte ||= { an: false, l: [{ id: neuId(), n: '' }, { id: neuId(), n: '' }], jetzt: null }; if (S.aktiv && !S.aktiv.ort) S.aktiv.ort = O.stamm(o);
    o.an = el.checked; o.jetzt ||= O.stamm(o); await ortFertig(); neuzeichnen();
  }, abfrage: el => { S.einst.abfrage = el.checked; sichere('einst'); }, flammen: el => { S.einst.flammen = el.checked; sichere('einst'); zeichne(); }, tipps: el => { S.einst.tipps = el.checked; sichere('einst'); zeichne(); }, ton: el => { S.einst.ton = el.checked; sichere('einst'); }, wach: el => { S.einst.wach = el.checked; sichere('einst'); wachbleiben(); }, einspielen: el => { const f = el.files[0]; el.value = ''; if (f) einspielen(f); }, zuordnen: el => { V.imp.karte[V.imp.d.neu[el.dataset.n]] = el.value; },
  etappen: el => { S.einst.etappen = el.checked; sichere('einst'); zeichne(); },
  codefoto: async el => { const f = el.files[0]; el.value = ''; if (!f) return; $('#kamerainfo').textContent = 'Das Foto wird gelesen …'; try { const { ausFoto } = await import('./scanner.js'), c = await ausFoto(f); if (c) gescannt(c); else $('#kamerainfo').textContent = 'Auf dem Foto ist kein Barcode zu erkennen. Geh näher heran oder tippe die Nummer ein.'; } catch (e) { console.warn(e); $('#kamerainfo').textContent = 'Das Foto ließ sich nicht lesen. Tippe die Nummer ein.'; } },
};
/* ==================== Krafttest ==================== */
// Für Geräte, an denen noch nie ein Gewicht angegeben wurde. Gerechnet wird in krafttest.js.
// e.kt hängt an der Übung im laufenden Training und überlebt so das Neuladen: s die Testsätze, kg und w was gerade eingestellt ist, ok das übernommene Gewicht. Beim Speichern des Trainings fällt es weg, Testsätze zählen nirgends mit.
const ktRegel = e => { const a = S.aktiv; return KT.regel({ alter: S.einst.person?.alter, baby: baby(), phase: a.phase, kaputt: !!BF.anpassen(phaseAm(a.datum), U(e.id), a.form).weg, schon: e.schon }); };
const ktEin = e => ({ u: U(e.id), G: T.gewichte(U(e.id), S.gew[e.id]), p: e, rir: zielRir(e), R: ktRegel(e), koerper: kgJetzt(), saetze: e.kt?.s || [] });
// e.kgs hat die App beim Tauschen geschätzt, das ist noch kein angegebenes Gewicht
const ktDa = e => {
  const a = S.aktiv, u = U(e.id), g = S.gew[e.id]; if (a.nach || a.bearb || g?.start != null || !KT.kann(u, T.gewichte(u, g), kgJetzt())) return false;
  return !a.ueb.some(y => y.id === e.id && y.saetze.some(x => x.ok || x.kg != null && x.kg !== y.kgs)) && !T.bezug(ortW(e.id), e.id, null, a.datum, a.id) && !!ktRegel(e);
};
const ktKnopf = (e, i, weg = '') => `<button class="ktest${weg}" data-a="kt" data-n="${i}">${sym('ziel')}<span><b>Krafttest ${e.kt?.s.length ? 'fortsetzen' : 'starten'}</b><small>Findet dein Gewicht, höchstens ${KT.SAETZE} kurze Sätze</small></span>${sym('weiter', 's')}</button>`;
// Wer selbst ein Gewicht einträgt, sieht das Angebot nicht mehr. Der Platz bleibt frei, bis weit genug gescrollt ist, um ihn unbemerkt wegzunehmen. So rutscht nichts unter dem Finger weg.
// Übersprungen heißt: In der Übung kommt das Angebot nicht wieder. Im Blatt zum Gerät steht es weiter, falls man es sich anders überlegt.
const ktSkip = id => !!S.einst.ktskip?.includes(id);
function ktKarte(e, i) {
  if (ktSkip(e.id) && !e.kt) return ''; const mit = weg => `<div class="ktreihe${weg}">${ktKnopf(e, i, weg)}${e.kt?.s.length ? '' : `<button class="ktskip" data-a="kt-skip" data-n="${i}" aria-label="Krafttest überspringen">Überspringen</button>`}</div>`;
  if (ktDa(e)) return mit(''); if (V.ktLeer !== e.saetze || scrollY > 100) { V.ktLeer = null; return ''; } return mit(' weg');
}
function ktZeigen(e, n) { const k = $(`.ktest[data-n="${n}"]`); if (!k) return; const da = ktDa(e); k.classList.toggle('weg', !da); k.closest('.ktreihe')?.classList.toggle('weg', !da); V.ktLeer = da ? null : e.saetze; }
function ktImBlatt(id) { const i = S.aktiv && V.training ? S.aktiv.ueb.findIndex(e => e.id === id && ktDa(e)) : -1; return i < 0 ? '' : ktKnopf(S.aktiv.ueb[i], i); }
function ktRein(e, kg) {
  const { u, p, rir, koerper, saetze } = ktEin(e), { t, w } = KT.satz(u, p, rir, koerper, saetze.at(-1), kg); e.kt.ok = kg; e.basis = { kg, t: [t] };
  e.saetze.forEach(x => { if (x.ok) return; x.kg = kg; if (!x.hand) x.w = x.plan = w; delete x.wb; delete x.v0; delete x.kv; });
  e.text = `Krafttest: ${fmt(kg, 2)} ${ARTEN[u.art].kg} ${w < e.von ? 'schaffst du' : 'passt'}. Mach etwa ${w} Wiederholungen, so dass ${rir ? `noch ${rir} ${rir === 1 ? 'geht' : 'gehen'}` : 'keine mehr geht'}.`;
}
// Ändern sich Phase, Befinden oder Gerät, rechnet die App den Vorschlag neu. Das Ergebnis vom Test bleibt.
function ktBleibt(alt, e) { if (alt !== e && e.kt?.ok != null && !e.saetze.some(x => x.ok) && alt.saetze.every(x => x.kg === e.kt.ok)) ktRein(e, T.gewichte(U(e.id), S.gew[e.id]).gibt(e.kt.ok)); return e; }
const KTART = { passt: '', luft: 'Du hast noch viel Luft. Die App steigert mit dir weiter.', sprung: 'Das nächste Gewicht wäre ein großer Sprung. Mach hier lieber mehr Wiederholungen.', voll: 'Mehr gibt es an diesem Gerät nicht.', min: 'Das ist das leichteste Gewicht. Weniger Wiederholungen sind völlig in Ordnung.', schwer: 'Auch das leichteste Gewicht ist heute noch zu schwer. Nimm lieber eine andere Übung für den Muskel.' };
BL.krafttest = ({ n }) => {
  const e = S.aktiv?.ueb[n], k = e?.kt, E = e && ktEin(e); if (!k || !E.R) return { t: 'Krafttest', r: '<p class="leise">Der Krafttest passt gerade nicht.</p>' };
  const { u, p, rir, R, koerper, saetze } = E, einheit = ARTEN[u.art].kg, erg = saetze.length ? KT.weiter(E) : null, w0 = KT.wdhTest(p, rir, R), weg = '<button class="ktweg" data-a="kt-weg">Test abbrechen</button>', zur = saetze.length ? '<button class="ktweg" data-a="kt-zur">Letzte Antwort ändern</button>' : '';
  const war = saetze.length ? `<p class="leise klein ktwar">Bisher: ${saetze.map(x => `<span class="ganz">${satzMit(u, x)}</span>`).join(', ')}</p>` : '';
  if (erg?.fertig) {
    const x = KT.satz(u, p, rir, koerper, saetze.at(-1), erg.kg), nein = erg.art === 'schwer';
    return { t: u.name, r: `${nein ? `<h2>Noch zu schwer</h2><p style="margin-top:8px">${KTART.schwer}</p>` : `<p class="leise">Dein Startgewicht</p><p class="gross ktgross">${fmt(erg.kg, 2)} <small>${einheit}</small></p><p>Mach damit <b>etwa ${x.w} Wiederholungen</b>, so dass ${rir ? `noch ${rir} ${rir === 1 ? 'geht' : 'gehen'}` : 'keine mehr geht'}.</p>${KTART[erg.art] ? `<p style="margin-top:8px">${KTART[erg.art]}</p>` : ''}`}<p class="leise klein ktwar">Testsätze: ${saetze.map(y => `<span class="ganz">${satzMit(u, y)}</span>`).join(', ')}. Sie zählen nicht zum Training.</p><div class="ktlinks">${zur}${nein ? '' : weg}</div>`,
      f: nein ? '<button class="knopf" data-a="kt-weg">Test beenden</button>' : `<button class="knopf" data-a="kt-ok" data-w="${erg.kg}">Übernehmen</button>` };
  }
  const zeile = (z, w) => { const taste = r => `<button data-a="kt-stell" data-k="${z.k}" data-r="${r}" aria-label="${r > 0 ? 'Mehr' : 'Weniger'} ${z.l}">${sym(r > 0 ? 'plus' : 'minus')}</button>`; return `<div class="swert"><span>${z.n}<small>${z.s}</small></span><div class="steller">${taste(-1)}<input data-i="kt" data-k="${z.k}" inputmode="${z.k === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${feldWert(w)}" placeholder="–" aria-label="${z.l}">${taste(1)}</div></div>`; };
  const [zk, zw] = AB.zeilen(u, einheit, false, false);
  return { t: u.name, r: `<p class="leise">Krafttest, Satz ${saetze.length + 1} von höchstens ${KT.SAETZE}${saetze.length ? '. Ruh dich erst eine Minute aus.' : ''}</p>${zeile(zk, k.kg)}<p class="ktsagt"><b>Mach ${w0} ruhige Wiederholungen.</b> Hör früher auf, wenn nur noch ${R.halt} gingen. Tut etwas weh, hör sofort auf.${jugend() === 2 ? ` ${JU.RUHIG.dabei}` : ''}</p>${zeile({ ...zw, n: 'Geschafft', s: 'Wiederholungen' }, k.w)}${war}<div class="ktlinks">${zur}${weg}</div>`,
    f: `<p class="ktfrage" id="ktfrage">Wie viele hättest du noch geschafft?</p><div class="ktant" role="group" aria-labelledby="ktfrage">${KT.ANTWORTEN.map(([r, t]) => `<button data-a="kt-r" data-r="${r}">${t}</button>`).join('')}</div>` };
};
const ktVon = () => S.aktiv?.ueb[V.blatt.at(-1)?.n];
Object.assign(A, {
  kt: ({ n }) => {
    const e = S.aktiv.ueb[n]; if (!e || !ktDa(e)) return; const p = S.einst.person, E = ktEin(e);
    if (!e.kt?.s.length) e.kt = { s: [], kg: KT.start(E.u, E.G, { koerper: E.koerper, frau: p?.g === 'w', alter: p?.alter, rat: e.kgs }), w: KT.wdhTest(e, E.rir, E.R) }; sichere('aktiv'); oeffne('krafttest', { n: Number(n) });
  },
  'kt-stell': ({ k, r }) => {
    const e = ktVon(), z = e?.kt; if (!z) return; r = Number(r); const G = T.gewichte(U(e.id), S.gew[e.id]);
    if (k === 'w') z.w = Math.min(30, Math.max(0, (z.w || 0) + r)); else { const x = z.kg == null ? G.min : r > 0 ? G.mehr(z.kg) : G.wenig(z.kg); if (x == null) return toast(r > 0 ? `${fmt(z.kg, 2)} kg ist das höchste Gewicht an diesem Gerät.` : 'Weniger geht an diesem Gerät nicht.'); z.kg = x; }
    $(`#blatt input[data-k="${k}"]`).value = feldWert(z[k]); aktivBald(); sag(`${fmt(z[k], 2)} ${k === 'w' ? 'Wiederholungen' : ARTEN[U(e.id).art].kg}`);
  },
  'kt-r': ({ r }) => {
    const e = ktVon(), k = e?.kt; if (!k) return; const u = U(e.id); if (k.kg == null || !(T.last(u, k.kg, kgJetzt()) > 0) || k.w == null) return toast(k.w == null ? 'Trag erst die Wiederholungen ein.' : 'Trag erst das Gewicht ein.');
    k.s.push({ kg: k.kg, w: k.w, r: k.w ? Number(r) : 0 }); const E = ktEin(e), x = KT.weiter(E); if (!x.fertig) { k.kg = x.kg; k.w = KT.wdhTest(e, E.rir, E.R); }
    sichere('aktiv'); ruhig('.uebung.auf .saetze'); blatt(true); sag(x.fertig ? 'Krafttest fertig' : `Nächster Testsatz mit ${fmt(x.kg, 2)} ${ARTEN[u.art].kg}`);
  },
  'kt-zur': () => { const k = ktVon()?.kt, x = k?.s.pop(); if (!x) return; k.kg = x.kg; k.w = x.w; sichere('aktiv'); ruhig('.uebung.auf .saetze'); blatt(true); },
  'kt-ok': ({ w }) => {
    const e = ktVon(); if (!e?.kt) return; const alt = structuredClone({ ...e }), kg = Number(w); ktRein(e, kg); sichere('aktiv'); alleZu(); ruhig('.uebung.auf .saetze');
    toast(`${fmt(kg, 2)} ${ARTEN[U(e.id).art].kg} eingetragen`, () => { const i = S.aktiv ? S.aktiv.ueb.indexOf(e) : -1; if (i < 0 || e.saetze.some(x => x.ok)) return; S.aktiv.ueb[i] = alt; V.satz = null; sichere('aktiv'); ruhig('.uebung.auf .saetze'); });
  },
  'kt-skip': ({ n }) => {
    const id = S.aktiv?.ueb[n]?.id; if (!id || ktSkip(id)) return; S.einst.ktskip = [...(S.einst.ktskip || []), id].slice(-300); V.ktLeer = null; sichere('einst'); ruhig('.uebung.auf .saetze');
    toast('Krafttest übersprungen', () => { S.einst.ktskip = (S.einst.ktskip || []).filter(x => x !== id); sichere('einst'); ruhig('.uebung.auf .saetze'); });
  },
  'kt-weg': () => { const e = ktVon(), k = e?.kt; if (!e) return; delete e.kt; sichere('aktiv'); alleZu(); ruhig('.uebung.auf .saetze'); if (k?.s.length) toast('Krafttest beendet', () => { if (!S.aktiv?.ueb.includes(e) || e.kt) return; e.kt = k; sichere('aktiv'); ruhig('.uebung.auf .saetze'); }); },
});
/* ==================== Übung wechseln ==================== */
// Gleicher Tipp für „Gerät besetzt“, Doppelpfeil und Tauschen im Plan. Was die alte Übung wirklich ersetzt, rechnet ersatz.js aus.
const wechselKnopf = i => `<button class="rund voll doppelpfeil" data-a="ueb-tausch" data-n="${i}" aria-label="Übung wechseln">${sym('tausch')}</button>`; // steht unter den drei Punkten, so behält der Name seinen Platz
const mitPaar = x => x?.ss ? { ss: x.ss } : {}; // im Supersatz bleibt der Platz der gleiche
const satzMit = (u, s) => ohneRir(u) || u.art === 'zusatz' && !s.kg ? satzText(u, s) : `${fmt(s.kg || 0, 2)} ${ARTEN[u.art].kg} × ${s.w}`;
const tauschListe = p => p.zweck === 'plantausch' ? planTag(p.tag)?.ueb || [] : S.aktiv?.ueb || [], tauscht = p => ['tausch', 'plantausch'].includes(p.zweck);
// Sätze und Pause kommen von der alten Übung, der Bereich von der neuen. Zwischen Kraft und Ausdauer passt das nicht, dann gilt die Vorgabe.
function ersatzPlan(id, alt) { const u = U(id), c = u.art === 'cardio', g = c === (U(alt.id).art === 'cardio'); return meinBereich({ id, s: g ? alt.s : c ? 1 : 3, von: u.von, bis: u.bis, p: g ? alt.p : u.pause, ...mitPaar(alt) }); }
// Die neue Übung mit dem Vorschlag aus ihrem eigenen Verlauf. Ohne Verlauf gibt es nur dann ein Gewicht, wenn es sich ehrlich ableiten lässt.
function alsErsatz(id, alt) {
  const u = U(id), v = U(alt.id), e = { ...neueUebung(id, ersatzPlan(id, alt)), ...mitPaar(alt) }, da = alt.saetze?.filter(s => s.ok);
  const kg = e.art === 'neu' && e.saetze[0]?.kg == null ? EZ.startwert(v, u, da?.length ? da : L.letztes(ortW(alt.id), alt.id, S.aktiv?.id)?.saetze, S.gew[id]) : null;
  if (kg) { e.kgs = kg; e.saetze.forEach(s => { s.kg = kg; }); e.text = `Vorsichtig geschätzt nach ${v.name}. Pass es an, wenn es zu leicht oder zu schwer ist.`; }
  return e;
}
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
const supplJung = () => S.einst.person?.alter > 0 && S.einst.person.alter < 18, supplVon = id => S.suppl.l.find(e => e.id === id), supplMenge = e => SU.mengeText(e, supplJung());
const supplUhr = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const supplHeute = d => SU.amTag(S.suppl, d, supplUhr()), supplLage = () => iso() + supplHeute(iso()).map(e => `${e.id}${e.an}${e.offenSeit}`);
let supplBild = '';
// Steht ganz oben, solange eine Uhrzeit erreicht und noch nicht abgehakt ist, sonst weiter unten bei den anderen Tafeln
function supplTafel(h, oben = false) {
  const s = S.suppl, l = supplHeute(h), offen = l.filter(e => !e.an), spaet = l.filter(e => e.offenSeit), seit = spaet[0]?.offenSeit; if (oben !== !!seit) return '';
  if (!s.l.length) return ''; // Aussuchen steht unter „Noch einrichten“
  supplBild = supplLage(); const next = l.length ? null : SU.naechster(s, h);
  const kopf = `<button class="supplkopf" data-a="suppl-auf" aria-label="Supplemente ansehen und einstellen${seit ? `, seit ${seit} offen` : ''}"><i>${sym('pille', 's')}</i><span class="wer"><h2>Supplemente</h2>${seit ? `<b>seit ${seit} offen</b>` : ''}</span>${sym('weiter', 's')}</button>`;
  if (!l.length) return `<section class="tafel suppl">${kopf}<p class="leise">Heute ist nichts dran.${next ? ` Weiter geht’s ${L.abstand(h, next) === 1 ? 'morgen' : `am ${L.TAGE[L.wtag(next)]}`}.` : ''}</p></section>`;
  // Die Tafel steht neben den Trainingstagen. Damit klar ist, dass sie nichts damit zu tun hat, sagt ein Satz, wann etwas dran ist. Hat etwas eigene Tage, stehen sie bei jedem dabei.
  const immer = l.every(e => !e.tage);
  // Alles genommen: nur noch eine Zeile. Gerade erst abgehakt bleibt es offen, damit unter dem Finger nichts wegspringt.
  // Auf und zu geht beides an derselben Stelle oben rechts. Zu Verlauf und Einstellungen führt dann der Knopf ganz unten.
  const auf = V.supplda === h, zeig = `<button class="supplkopf" data-a="suppl-zeig" aria-expanded="${auf}"><i>${sym('pille', 's')}</i><span class="wer"><h2>Supplemente</h2><span class="ok">${sym('haken', 's')}heute genommen</span></span>${sym(auf ? 'hoch' : 'runter', 's')}</button>`;
  if (!offen.length && !auf) return `<section class="tafel suppl fertig schmal">${zeig}</section>`;
  return `<section class="tafel suppl ${seit ? 'spaet' : offen.length ? '' : 'fertig'}">${offen.length ? kopf : zeig}${immer ? '<p class="immer">Jeden Tag neu, auch ohne Training.</p>' : ''}<ul>${l.map(e => `<li><button data-a="suppl-ab" data-id="${e.id}" data-d="${h}" aria-pressed="${e.an}" ${seit && !e.an && !e.offenSeit ? 'class="erst"' : ''}><span class="t"><b>${esc(e.n)}</b><small>${esc([supplMenge(e), e.offenSeit && e.offenSeit !== seit ? `seit ${e.offenSeit} offen` : e.zeit && `${e.zeit} Uhr`, !immer && SU.tageText(e)].filter(Boolean).join(', ') || (e.an ? 'genommen' : 'noch offen'))}</small></span><i class="sbox">${sym('haken')}</i></button></li>`).join('')}</ul>${offen.length ? '' : `<button class="ruhig" data-a="suppl-auf"><span>Verlauf und Einstellungen</span>${sym('weiter', 's')}</button>`}</section>`;
}
const supplZeile = e => [supplMenge(e), e.zeit ? `${e.zeit} Uhr` : 'ohne Uhrzeit', SU.tageText(e)].filter(Boolean).join(', ');
function supplWoche(e) {
  const h = iso(), v = SU.verlauf(S.suppl, e, h), was = t => t.an ? 'genommen' : !t.dran ? 'nicht dran' : t.d === h ? 'noch offen' : 'nicht genommen';
  return `<div class="swoche"><div role="img" aria-label="Letzte 7 Tage: ${v.woche.map(t => `${L.TAGE[L.wtag(t.d)]} ${was(t)}`).join(', ')}">${v.woche.map(t => `<span><i class="${t.an ? 'an' : !t.dran ? 'frei' : t.d === h ? 'jetzt' : ''}"></i>${L.KURZ[L.wtag(t.d)]}</span>`).join('')}</div><p>${v.von ? `<b>${v.an} von ${v.von}</b>letzte 30 Tage` : '<b>Neu</b>noch kein Verlauf'}</p></div>`;
}
const supplAlter = () => baby() ? '<div class="hinweis warn">In Schwangerschaft und Stillzeit klär bitte jedes Supplement vorher mit deiner Ärztin oder Hebamme. Oft empfohlen werden Folsäure am Anfang der Schwangerschaft und Jod.</div>' : supplJung() ? '<div class="hinweis warn">Unter 18 bitte vorher mit deinen Eltern und einem Arzt klären.</div>' : S.einst.person?.alter ? '' : '<p class="leise klein">Unter 18 bitte vorher mit deinen Eltern und einem Arzt klären.</p>';
const supplEisen = e => SU.istEisen(e) ? '<div class="hinweis warn">Eisen nur nehmen, wenn ein Blutwert den Mangel zeigt.</div>' : '';
const supplQuellen = a => a.quellen.length ? `<details class="squellen" data-a="-"><summary>Quellen</summary><ul>${a.quellen.map(q => `<li><a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a></li>`).join('')}</ul></details>` : '';
// Über dem Richtwert gibt es nur einen Hinweis, eintragen geht immer. Unter 18 nennt er keine Menge.
function supplHinweis(e) {
  const a = SU.richtwert(SU.art(e.art), baby()), n = supplJung() && e.v ? 0 : SU.zuViel(e, baby()); if (!n) return '';
  if (supplJung()) return '<div class="hinweis warn">Das ist mehr, als Behörden Erwachsenen raten. Sprich bitte vorher mit deinen Eltern und einem Arzt.</div>';
  return `<div class="hinweis ${n > 1 ? 'warn' : ''}">${n > 1 && a.id !== 'eisen' ? `Das ist mehr als der Richtwert von ${SU.mengeText({ m: a.hoechst, e: a.einheit })}. Hat dein Arzt dir das so verordnet, passt es. Sonst frag bitte in der Apotheke nach.` : esc(a.mehr || `Der Richtwert der Behörden sind ${SU.mengeText({ m: a.hoechst, e: a.einheit })}.`)}</div>`;
}
// Ehrlich: Klingeln kann eine Web-App auf dem iPhone nicht, die Health-App schon
const SUPPLTON = `<details class="squellen ton"><summary>Erinnerung mit Ton</summary>${G.ANDROID ? '<p>Diese App kann nicht von selbst klingeln, ein Wecker schon.</p><ol class="schritte"><li>Öffne die Uhr-App und stell einen Wecker für deine Uhrzeit.</li><li>Wähle dort die Tage aus, an denen er klingeln soll.</li><li>Schreib als Name dazu, was du nimmst, zum Beispiel Kreatin.</li></ol>' : `<p>Diese App kann auf dem iPhone nicht von selbst klingeln. Die Health-App von Apple kann es, auch für Kreatin oder Vitamine.</p><ol class="schritte"><li>Öffne Health und tippe auf „Durchsuchen“, „Medikamente“ und „Medikament hinzufügen“.</li><li>Stelle bei „Zeitplan festlegen“ deine Tage und die Uhrzeit ein.</li><li>Das iPhone meldet sich dann selbst. Zum Abhaken tippst du dort auf „Eingenommen“.</li></ol>`}</details>`;
Object.assign(BL, {
  suppl() {
    const l = [...S.suppl.l].sort(SU.nachZeit), neu = '<button class="knopf zwei" data-a="blatt" data-w="supplwahl">';
    return { t: 'Supplemente', r: l.length ? `${supplJung() || baby() ? supplAlter() : ''}${l.map(e => `<section class="tafel seintrag"><button class="zeile" data-a="suppl-ein" data-id="${e.id}" aria-label="${esc(e.n)} einstellen"><span><b>${esc(e.n)}</b><small>${esc(supplZeile(e))}</small></span>${sym('regler')}</button>${supplWoche(e)}</section>`).join('')}${SUPPLTON}` : '<p class="leise">Du hast noch nichts ausgewählt.</p>',
      f: l.length ? `<div class="paar">${neu}Auswahl ändern</button><button class="knopf" data-a="zu">Fertig</button></div>` : `${neu}Auswählen</button>` };
  },
  supplwahl() {
    const j = supplJung(), n = S.suppl.l.length, karte = (id, name, an, was, marke, rest) => `<li class="${an ? 'an' : ''}" data-a="suppl-wahl" data-id="${id}"><button data-a="suppl-wahl" data-id="${id}" aria-pressed="${an}"><span class="t"><b>${esc(name)}</b>${marke ? `<span class="marke">${marke}</span>` : ''}<small>${esc(was)}</small></span><i class="sbox">${sym('haken')}</i></button>${rest && klappe(`sup-${id}`, `<span class="nurvor">${esc(name)}: </span>Menge, Vorsicht, Quellen`, rest, { kurz: true })}</li>`;
    return { t: 'Supplemente auswählen', r: `<p style="margin-bottom:10px">Tippe an, was du schon nimmst. Pflicht ist nichts davon.</p>${supplAlter()}
      <ul class="sarten">${SU.ARTEN.map(a => karte(a.id, a.name, !!supplVon(a.id), SU.kurz(a, j), baby() && !['folsaeure', 'jod'].includes(a.id) ? 'nur mit Ärztin' : j && a.ab18 ? 'unter 18 nur mit Arzt' : { gut: 'gut belegt', mittel: 'teils belegt' }[a.beleg] || esc(a.beleg), `<p>${SU.ueblich(a, j) ? `<b>${esc(SU.ueblich(a, j))}</b> ` : ''}${esc(SU.text(a.vorsicht, j))}</p>${supplQuellen(a)}`)).join('')}${S.suppl.l.filter(e => !SU.art(e.art)).map(e => karte(e.id, e.n, true, 'Von dir angelegt', '', '')).join('')}</ul>
      <form class="block" data-f="suppl"><h2>Eigenes</h2><div class="seigen"><input data-i="suppl-neu" maxlength="40" placeholder="Name von der Packung" aria-label="Name des eigenen Supplements" autocomplete="off" enterkeyhint="done" value="${esc(V.supplName || '')}"><button class="knopf zwei">Dazu</button></div></form>`,
      f: `<button class="knopf" data-a="suppl-fertig">${n ? 'Weiter' : 'Fertig'}</button>` };
  },
  supplein({ id }) {
    const e = supplVon(id), a = e && SU.art(e.art), j = supplJung(); if (!e) return { t: 'Supplement', r: '<p class="leise">Diesen Eintrag gibt es nicht mehr.</p>' };
    return { t: e.n, r: `<div class="stapel">${j || baby() ? supplAlter() : ''}${supplEisen(e)}${a ? '' : feld('Name', 'suppl', e.n, 'data-k="n" maxlength="40" autocomplete="off"')}
      <div class="paar">${zahlfeld('Menge', 'suppl', SU.menge(e, j), `data-k="m" placeholder="${a?.offen ? 'wie verordnet' : 'offen'}"`)}<label class="feld"><span>Einheit</span><select data-i="suppl" data-k="e">${SU.EINHEITEN.map(x => `<option ${x === e.e ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div><div id="supplhinweis">${supplHinweis(e)}</div>
      ${feld('Uhrzeit', 'suppl', e.zeit, 'type="time" data-k="zeit"')}
      <div class="feld"><span>An diesen Tagen</span><div class="wt">${L.KURZ.map((k, i) => `<button data-a="suppl-wt" data-w="${i}" aria-pressed="${!e.tage || e.tage.includes(i)}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div></div></div>
      <section class="block"><h2>Letzte 7 Tage</h2><p class="leise klein" style="margin-bottom:10px">Vergessen abzuhaken? Tippe auf den Tag.</p><div class="wt snach">${SU.verlauf(S.suppl, e, iso()).woche.map(t => `<button data-a="suppl-ab" data-id="${id}" data-d="${t.d}" aria-pressed="${t.an}" aria-label="${L.langDatum(t.d)}, genommen">${L.KURZ[L.wtag(t.d)]}${t.an ? sym('haken', 's') : '<i></i>'}</button>`).join('')}</div></section>
      ${a ? `<section class="block sinfo"><h2>Gut zu wissen</h2>${[j && a.jung || SU.text(a.wofuer, j), SU.ueblich(a, j), j ? '' : a.einnahme].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}<p><b>Vorsicht:</b> ${esc(SU.text(a.vorsicht, j))}</p>${j ? '' : supplAlter()}${supplQuellen(a)}</section>` : ''}
      <button class="knopf weg" style="margin-top:14px" data-a="suppl-raus" data-id="${id}">Nicht mehr nehmen</button>`, f: '<button class="knopf" data-a="zu">Fertig</button>' };
  },
});
const supplSetzen = neu => { S.suppl = neu; sichere('suppl'); }, supplFokus = q => $(q, V.blatt.length ? $('#blatt') : $('#inhalt'))?.focus({ preventScroll: true }), supplJetzt = () => `${iso()}T${supplUhr()}`;
const supplDazu = e => supplSetzen({ l: [...S.suppl.l, e], ab: S.suppl.ab }), supplRaus = e => supplSetzen({ ...S.suppl, l: S.suppl.l.filter(x => x.id !== e.id) }), supplZurueck = e => () => { if (!supplVon(e.id)) supplDazu(e); neuzeichnen(); };
const supplVoll = () => S.suppl.l.length >= SU.HOECHSTENS && (toast(`Mehr als ${SU.HOECHSTENS} gehen nicht.`), true);
let supplSpaeter = 0; const supplSichern = () => { clearTimeout(supplSpaeter); supplSpaeter = 0; sichere('suppl'); };
function supplEigenes() { const n = SU.sauber(V.supplName); if (!n) return toast('Schreib erst einen Namen in das Feld.'); if (supplVoll()) return; V.supplName = ''; supplDazu(SU.eigenes(neuId(), n, supplJetzt())); blatt(); toast(`${n} ist dabei`); }
Object.assign(A, {
  'suppl-auf': () => { V.supplAlt = {}; V.supplName = ''; oeffne(S.suppl.l.length ? 'suppl' : 'supplwahl'); }, 'suppl-ein': ({ id }) => oeffne('supplein', { id }),
  // Die Liste gehört zu dem Tag, für den sie gezeichnet ist. Wer kurz nach Mitternacht tippt, hakt noch den alten Tag ab.
  'suppl-ab': ({ id, d }) => {
    const e = supplVon(id); if (!e) return; if (d === iso()) V.supplda = d; const um = () => { supplSetzen(SU.haken(S.suppl, id, d)); neuzeichnen(); }; um(); supplFokus(`[data-a=suppl-ab][data-id="${id}"][data-d="${d}"]`); if (V.blatt.length || !SU.hat(S.suppl, id, d)) return;
    toast(d !== iso() ? `${e.n} für ${L.relativ(d)} abgehakt` : supplHeute(d).every(x => x.an) ? `${e.n} genommen, alles erledigt` : `${e.n} genommen`, () => { if (SU.hat(S.suppl, id, d)) um(); });
  },
  'suppl-wahl': ({ id }) => {
    const e = supplVon(id); V.auf[`sup-${id}`] = !e; if (e) { (V.supplAlt ||= {})[id] = e; supplRaus(e); if (!SU.art(id)) toast(`${e.n} entfernt`, supplZurueck(e)); }
    else if (supplVoll()) return; else supplDazu(V.supplAlt?.[id] || SU.neu(id, supplJetzt(), S.plan.tage.map(t => t.wtag))); blatt(); supplFokus(`button[data-a=suppl-wahl][data-id="${id}"]`);
  },
  'suppl-fertig': () => { hinweisWeg('suppl'); V.blatt.pop(); if (S.suppl.l.length && V.blatt.at(-1)?.typ !== 'suppl') V.blatt.push({ typ: 'suppl' }); blatt(true); zeichne(); },
  'suppl-wt': ({ w }) => { const e = supplVon(V.blatt.at(-1).id), i = Number(w), alt = e.tage || [0, 1, 2, 3, 4, 5, 6], t = alt.includes(i) ? alt.filter(x => x !== i) : [...alt, i].sort(); if (!t.length) return toast('Ein Tag muss bleiben.'); e.tage = t.length < 7 ? t : null; supplSichern(); blatt(); supplFokus(`[data-a=suppl-wt][data-w="${i}"]`); },
  'suppl-raus': ({ id }) => { const e = supplVon(id); supplRaus(e); zu(); zeichne(); toast(`${e.n} entfernt`, supplZurueck(e)); },
});
Object.assign(I, {
  'suppl-neu': v => { V.supplName = v; },
  suppl: (v, { k }) => {
    const e = supplVon(V.blatt.at(-1).id); if (!e) return; if (k === 'm') { const z = zahl(/^\s*[1-9]\d{0,2}(\.\d{3})+\s*$/.test(v) ? v.replace(/\./g, '') : v); e.m = z > 0 && z <= 1e5 ? z : null; delete e.v; } else if (k === 'n') { e.n = SU.sauber(v) || e.n; $('#blatt-titel').textContent = e.n; } else if (k === 'zeit') e.zeit = /^\d\d:\d\d/.test(v) ? v.slice(0, 5) : ''; else e.e = v;
    $('#supplhinweis').innerHTML = supplHinweis(e); clearTimeout(supplSpaeter); supplSpaeter = setTimeout(supplSichern, 300);
  },
});
document.addEventListener('submit', e => { if (e.target.dataset.f === 'suppl') { e.preventDefault(); supplEigenes(); } });
// Zurück in der App: Ist inzwischen eine Uhrzeit erreicht, rückt die Tafel nach oben. Im Hintergrund läuft dafür nichts.
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (supplSpaeter) supplSichern(); } else if (V.tab === 'heute' && !(V.training && S.aktiv) && S.suppl.l.length && supplBild !== supplLage()) zeichne(); });

/* ==================== Kinder und Jugendliche ==================== */
// Die Regeln und Gründe stehen in jung.js. 0 erwachsen oder unbekannt, 1 mit 16 und 17, 2 unter 16
const jugend = () => JU.stufe(S.einst.person?.alter), ohneKcal = p => JU.ohneKcal(p ? { ...S.einst, person: p } : S.einst), planAlter = () => V.pl?.ich?.alter ?? S.einst.person?.alter;
const jungPhase = ph => { const r = JU.RESERVE[jugend()]; return r ? { ...ph, rir: Math.max(r, ph.rir), min: r } : ph; }, jungUeb = p => jugend() === 2 ? JU.uebung(p, U(p.id), S.plan?.wunsch?.stufe === 'geuebt') : p;
// Unter 18 nie ein Defizit, egal woher das Ziel kommt: aus einer Sicherung, aus der Zeit vor der Altersangabe oder nach einem falschen Alter. Dann hebt die App es an.
function jungGenug(e) {
  const p = e.person, z = e.ziel; if (!z || !JU.stufe(p?.alter)) return e;
  const kg = Math.min(kgJetzt() || Infinity, p.kg || Infinity), n = K.mindestens(persVoll({ ...p, kg: kg < Infinity ? kg : undefined })); return z.kcal >= n ? e : { ...e, ziel: { ...z, kcal: n, k: (z.k || 0) + Math.round((n - (z.kcal || 0)) / 4) } };
}
// Stellt Plan, Wochenphasen und Kalorienziel auf das Alter ein und beim Älterwerden wieder zurück. Bei Erwachsenen ändert sich nichts.
function alterAnwenden(merken = true) {
  const a = S.einst.person?.alter, neu = { einst: jungGenug(JU.einst(S.einst, iso())), zyk: JU.zyklus(S.zyk, a), plan: jugend() === 2 ? JU.plan(S.plan, U) : S.plan };
  for (const k in neu) if (JSON.stringify(neu[k]) !== JSON.stringify(S[k])) { S[k] = neu[k]; if (merken) sichere(k); }
}
const zuVieleTage = n => JU.stufe(planAlter()) === 2 && n > JU.TAGE && (toast('Unter 16 reichen zwei bis drei Tage in der Woche.'), true);
// Wer den Plan erst später machen will, bekommt unter 16 nicht den Startplan für Erwachsene
function jungPlan() { S.plan = { tage: tagIds(PL.erstelle({ tage: [0, 3], aus: S.uaus, alter: S.einst.person.alter }, UM)), seit: iso() }; S.versch = {}; sichere('plan'); sichere('versch'); }
const jungEiweiss = () => JU.eiweiss(kgJetzt(), S.einst.person?.cm), breitJung = t => ohneKcal() && t === 'Eiweiß' ? ' style="grid-column:span 2"' : '';
const jungText = (t, art) => { const c = ['frage', 'plan', 'essensplan'].includes(art) ? JU.coach(S.einst.person?.alter) : ''; return c ? t.replace('\n\n', () => `\n\n${c}\n\n`) : t; };
const jungBand = () => '<section class="tafel" style="margin-bottom:16px"><h2>Jede Woche gleich</h2><p>3 in Reserve lassen.</p><p class="leise klein" style="margin-top:8px">Hör mit dem Satz auf, wenn du noch drei saubere Wiederholungen schaffen würdest. Eine Woche bis ans Limit plant die App unter 16 nicht. Stärker wirst du auch so, und die Technik bleibt sauber.</p></section>';
const jungWarum = () => '<section class="block"><h2>Warum so?</h2><div class="stapel"><p>In deinem Alter zählt zuerst die Technik. Darum sind die Gewichte leicht, am Anfang mit 10 bis 15 Wiederholungen und mit etwas Übung mit 8 bis 12.</p><p>Zwei bis drei Sätze je Übung und zwei bis drei Tage in der Woche reichen. In Studien wurden Kinder und Jugendliche so in zwei bis fünf Monaten etwa 30 % stärker.</p><p>Trainier mit jemandem, der sich auskennt. Viele Geräte im Studio sind für Erwachsene gebaut. Passt eins nicht zu deiner Größe, nimm ein anderes.</p><p class="leise klein">Quelle: National Strength and Conditioning Association, Faigenbaum und andere 2009.</p></div></section>';
// Statt Kalorien: Eiweiß aus den Einträgen, Gemüse und Obst zum Antippen
function gutTafel(s, d) {
  const x = S.gut[d] || {}, z = (k, t, soll, was) => { const n = x[k] || 0; return `<div class="gutz"><span><b>${t}</b><small>${n} von ${soll} ${was}</small></span><button class="rund voll" data-a="gut" data-k="${k}" data-r="-1" data-w="${d}" aria-label="${t}: eins weniger" ${n ? '' : 'disabled'}>${sym('minus', 's')}</button><button class="rund voll" data-a="gut" data-k="${k}" data-r="1" data-w="${d}" aria-label="${t}: eins mehr">${sym('plus', 's')}</button><div class="spur"><i style="width:${Math.min(100, n / soll * 100)}%;background:var(--gruen2)"></i></div></div>`; };
  return `<div class="balken">${balken('Eiweiß', s.e, jungEiweiss(), 'var(--blau)')}</div>${z('g', 'Gemüse und Obst', JU.HAENDE, 'Portionen')}<p class="leise klein" style="margin-top:12px">Eine Portion passt in deine Hand. Trink dazu am Tag etwa ${JU.glaeser(S.einst.person?.alter)} Gläser Wasser. Kalorien zählt die App ${jugend() === 2 ? 'bei dir ' : ''}nicht: Iss, bis du satt bist.</p>`;
}
// Unter 18 fragt die App jedes halbe Jahr, ob das Alter noch stimmt. Einen Geburtstag speichert sie nicht.
function alterTafel(h) {
  const p = S.einst.person; if (!JU.alterFragen(p, h) || S.aktiv) return '';
  return `<section class="tafel"><h2>Bist du noch ${fmt(p.alter)}?</h2><p class="leise">Danach richten sich Training und Essen. Prüf auch gleich deine Größe und dein Gewicht.</p><div class="paar" style="margin-top:14px"><button class="knopf zwei kl" data-a="alter-ok">Stimmt alles noch</button><button class="knopf kl" data-a="blatt" data-w="ziel">Ändern</button></div></section>`;
}
const jungSchalter = () => `<label class="schalter" style="margin-top:14px"><span>Ohne Kalorien<br><small class="leise">Zeigt Eiweiß, Gemüse und Obst statt eines Ziels</small></span><input type="checkbox" data-i="ohnekcal" ${S.einst.ohneKcal ? 'checked' : ''}></label>`;
const jungWert = p => { const e = JU.eiweiss(p.kg, p.cm); return e ? `<p>Ein guter Wert für dich sind etwa <b>${e} g Eiweiß</b> am Tag, dazu fünf Hände voll Gemüse und Obst und ${JU.glaeser(p.alter)} Gläser Wasser.</p>` : '<p class="leise">Mit Größe und Gewicht sagt dir die App, wie viel Eiweiß du brauchst.</p>'; };
function jungZiel(p) {
  const u16 = JU.stufe(p.alter) === 2;
  return { t: 'Über dich', r: `<div class="stapel"><div class="segment">${[['m', u16 ? 'Junge' : 'Mann'], ['w', u16 ? 'Mädchen' : 'Frau']].map(([k, t]) => `<button data-a="pers" data-k="g" data-w="${k}" aria-pressed="${p.g === k}">${t}</button>`).join('')}</div>
      <div class="paar">${zahlfeld('Alter', 'pers', p.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'pers', p.cm, 'data-k="cm"')}</div>${zahlfeld('Gewicht in kg', 'pers', p.kg, 'data-k="kg"')}</div>
      <section class="block"><h2>Essen</h2><div class="stapel"><p>${u16 ? 'Unter 16 rechnet die App kein Kalorienziel aus. Du wächst noch, da ist genug essen wichtiger als genau zählen.' : 'Die Kalorien sind ausgeschaltet.'}</p><div id="jungwert">${jungWert(p)}</div></div></section>${u16 ? '' : jungSchalter()}`, f: '<button class="knopf" data-a="jung-ok">Speichern</button>' };
}
Object.assign(BL, {
  jung() {
    const j = jugend(), u16 = j === 2, teil = (t, l) => `<section class="block"><h2>${t}</h2><ul class="jungliste">${l.map(x => `<li>${x}</li>`).join('')}</ul></section>`; if (!j) return { t: 'Unter 18', r: '<p class="leise">Diese Seite gilt nur unter 18.</p>' };
    return { t: 'Für dich und deine Eltern', r: `<p>${u16 ? 'Zeig diese Seite deinen Eltern. ' : ''}Dein Körper wächst noch, darum macht die App unter ${u16 ? 16 : 18} einiges anders.</p>
      ${teil('Training', u16 ? ['Krafttraining tut dir gut, wenn jemand dabei ist, der sich auskennt, zum Beispiel eine Trainerin.', 'Technik geht vor Gewicht. Nach jedem Satz sollen noch drei saubere Wiederholungen gehen.', 'Zwei bis drei Trainings in der Woche reichen, mit einem freien Tag dazwischen.', 'Wärm dich erst 5 bis 10 Minuten auf. Tut etwas weh, hör auf und sag Bescheid.']
        : ['Dein Training läuft fast wie bei Erwachsenen. Nur ganz ans Limit geht es nie: Eine Wiederholung bleibt immer übrig, auch in der Peak Week.', 'Bist du neu dabei, lass dir jede Übung von jemandem zeigen, der sich auskennt.', 'Tut etwas weh, hör auf und sag Bescheid.'])}
      ${teil('Essen', [...(u16 ? ['Die App zählt bei dir keine Kalorien. Du siehst Eiweiß, Gemüse und Obst. Iss, bis du satt bist.', 'Abnehmen plant die App nicht, und wiegen musst du dich auch nicht.'] : ['Dein Kalorienziel ist ein Richtwert, damit du genug isst. Mehr ist in Ordnung. Ein Defizit plant die App nicht, und sie senkt dein Ziel nie von selbst.', 'Stresst dich das Zählen, schalte es unter „Ziel und Kalorien“ aus.']), 'Für mehr Leistung brauchst du keine Supplemente. Isst du vegan oder fehlt dir etwas, klär das mit einer Ärztin.', 'Machst du dir Sorgen um dein Gewicht oder ums Essen, sprich mit deinen Eltern oder einer Ärztin.'])}
      ${teil('Für Eltern', ['Hat euer Kind eine Krankheit, zum Beispiel hohen Blutdruck, etwas am Herzen oder Epilepsie, fragt vor dem Krafttraining in der Arztpraxis nach.', 'Esst oft zusammen und redet über gutes Essen statt über Gewicht. In Studien machten Jugendliche dann seltener Diäten.', 'Alle Einträge bleiben auf diesem Gerät.'])}
      <details class="squellen" data-a="-"><summary>Quellen</summary><ul>${JU.QUELLEN.map(q => `<li><a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a></li>`).join('')}</ul></details>`, f: '<button class="knopf" data-a="jung-zu">Verstanden</button>' };
  },
});
Object.assign(A, {
  gut: ({ k, r, w }) => { S.gut = JU.zaehle(S.gut, w, k, Number(r)); sichere('gut'); zeichne(); const l = [r, 1].map(x => $(`[data-a=gut][data-k=${k}][data-r="${x}"]`)); (l[0]?.disabled ? l[1] : l[0])?.focus({ preventScroll: true }); },
  'jung-zu': () => { hinweisWeg('jung'); zu(); zeichne(); }, 'alter-ok': () => { S.einst.person = { ...S.einst.person, alterD: iso() }; sichere('einst'); zeichne(); },
  'jung-ok': () => {
    const { modus, kfa, kfas, alterD, ...p } = V.pers, falsch = Object.entries(ICH).find(([k, [a, b]]) => (k === 'alter' || p[k] != null) && !(p[k] >= a && p[k] <= b)); if (falsch) return toast(`Prüf ${falsch[1][2]}.`);
    S.einst.person = p; if (p.kg && (!S.kg.length || Math.abs(p.kg - kgJetzt()) > 0.06)) { gewichtSetzen(iso(), p.kg); sichere('kg'); } alterAnwenden(); sichere('einst'); zu(); zeichne(); toast('Gespeichert');
  },
});
Object.assign(W, {
  // Ändert sich mit dem Alter, was auf der Seite steht, baut sie sich nach dem Verlassen des Feldes neu auf. Wer schon im nächsten Feld steht, bleibt dort.
  pers: el => { if (el.dataset.k !== 'alter' || !(V.pers.alter >= ICH.alter[0])) return; const j = JU.stufe(V.pers.alter), da = $('#zielwerte') ? $('[data-i=pers][data-k=kfa]') ? 0 : 1 : 2; if (ohneKcal(V.pers) ? da !== 2 : da !== j) setTimeout(() => { if (V.blatt.at(-1)?.typ !== 'ziel') return; const { i, k } = document.activeElement?.dataset || {}; blatt(); const f = i && $(`#blatt [data-i="${i}"]${k ? `[data-k="${k}"]` : ''}`); f?.focus(); f?.select?.(); }); },
  ohnekcal: el => { S.einst.ohneKcal = el.checked || undefined; alterAnwenden(); sichere('einst'); V.zielneu = V.zielwahl = null; blatt(); zeichne(); },
});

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

/* ==================== Zeit im Training ==================== */
// Gerechnet wird nur in dauer.js. Das eigene Tempo kommt aus den fertigen Trainings.
const tempoAus = f => f(alleW(), U, (id, w) => planTag(w.tag)?.ueb.find(p => p.id === id)?.p ?? U(id).pause), tempoJetzt = () => tempoAus(D.tempo);
// Cardio dauert so lange wie beim letzten Mal, solange das zum Bereich im Plan passt
const mitMinuten = l => l.map(p => U(p.id).art === 'cardio' ? { ...p, w: Math.min(p.bis, Math.max(p.von, L.letztes(alleW(), p.id)?.saetze.at(-1)?.w ?? p.von)) } : p);
const dauerVon = l => D.minuten(mitMinuten(l), U, tempoJetzt()), dauerText = (l, vor = '') => l.length ? `${vor}etwa&nbsp;${dauerVon(l)}&nbsp;Min.` : '';

/* ---------- Uhr im Kopf ---------- */
// Wie lange schon und wie lange noch. Nach 45 Minuten ohne Satz hat wohl jemand das Beenden vergessen, dann steht hier nichts. Ist noch Cardio offen, zählt dessen Zeit dazu.
const uhrRuht = a => { const jetzt = Date.now(), lang = Math.max(0, ...(a?.ueb || []).flatMap(e => U(e.id).art === 'cardio' ? e.saetze.map(s => s.ok ? 0 : s.w || 0) : [])); return !a || a.nach || a.bearb || jetzt < a.start || jetzt - Math.max(a.start, a.letzt || 0) > 27e5 + lang * 6e4; };
function laufText(a = S.aktiv) {
  if (uhrRuht(a)) return '';
  const offen = D.offenSek(a.ueb, U), noch = offen ? D.runden((offen + (satzZahl(a) ? 0 : D.SEK.start)) * tempoJetzt() + Math.max(0, (V.timer?.ende || 0) - Date.now()) / 1000) : 0;
  return noch ? `noch etwa ${noch} Min.` : '';
}
// Die Gesamtzeit seit dem Start: 12:34, ab einer Stunde 1:02:34
function gesamtText(a = S.aktiv) {
  if (uhrRuht(a)) return ''; const n = Math.floor((Date.now() - a.start) / 1000), z = x => String(x).padStart(2, '0'), h = Math.floor(n / 3600);
  return h ? `${h}:${z(Math.floor(n / 60) % 60)}:${z(n % 60)}` : `${Math.floor(n / 60)}:${z(n % 60)}`;
}
// Einmal pro Sekunde und nur, solange die Zeit wirklich zu sehen ist. Sonst läuft nichts.
let laufTakt;
function laufUhr() {
  clearTimeout(laufTakt); const el = $('#gesamt'), l = $('#lauf'), a = S.aktiv; if (!el || !a || document.hidden) return;
  const t = gesamtText(a); if (el.textContent !== t) el.textContent = t; if (l && (!t || t.endsWith(':00'))) { const x = laufText(a); if (l.textContent !== x) l.textContent = x; }
  if (t) laufTakt = setTimeout(laufUhr, 1005 - (Date.now() - a.start) % 1000);
}
document.addEventListener('visibilitychange', laufUhr);

/* ---------- Wie viel Zeit hast du? ---------- */
// Steht in einst.zeit und einst.ss. Unter 16, in Schwangerschaft und Stillzeit plant die App keine Supersätze von sich aus, weil sie mehr anstrengen.
const ssDarf = () => JU.stufe(planAlter()) < 2 && !baby(), zeitStand = () => S.einst.zeit ? `${S.einst.zeit} Minuten${S.einst.ss && ssDarf() ? ', wenn nötig mit Supersätzen' : ''}` : 'Egal';
const zeitWahl = o => `<div class="zeiten" role="group" aria-label="Zeit pro Training">${[...D.ZEITEN, 0].map(z => `<button data-a="zeit" data-w="${z}" aria-pressed="${(o.zeit || 0) === z}"><b>${z || 'Egal'}</b>${z ? '<small>Minuten</small>' : ''}</button>`).join('')}</div>${o.zeit && ssDarf() ? ssSchalter('zeit-ss', o.ss) : ''}`;
const ssSchalter = (i, an) => `<label class="schalter zss"><span>Supersätze nutzen, wenn es sonst nicht passt<br><small class="leise">Zwei Übungen direkt hintereinander, erst dann Pause</small></span><input type="checkbox" data-i="${i}" ${an ? 'checked' : ''}></label><details class="squellen"><summary>Mehr zu Supersätzen</summary><p>${SS.INFO.text} ${SS.INFO.dazu}</p><p>Quelle: <a href="${SS.INFO.quelle.url}" target="_blank" rel="noopener noreferrer">${SS.INFO.quelle.titel}</a></p></details>`;
// Schritte beim Einrichten: Tage, Zeit, Schwerpunkt, Erfahrung und Ort, fertiger Plan. Nach Wiederholungen und Sätzen fragt die App nur mit 16 und 17.
// Erwachsene bekommen die empfohlenen Werte und Woche 1, beides steht danach unter Plan.
// Das Ziel fragt die App nur beim allerersten Einrichten, danach steht es unter „Ziel und Kalorien“. Wer noch ohne Kalorien rechnet, wird nicht gefragt.
const plSchritte = () => [0, ...(V.frisch && !ohneKcal({ alter: V.pl?.ich?.alter }) ? ['ziel'] : []), 'zeit', 1, 2, ...(V.frisch && JU.stufe(V.pl?.ich?.alter) === 1 ? ['menge'] : []), 3], plWeiter = (s, r) => { const l = plSchritte(); return l[Math.max(0, Math.min(l.length - 1, l.indexOf(s) + r))]; };
const plEmpf = () => { const i = V.pl.ich; return i.cm && i.kg && i.alter ? K.startModus({ ...i, g: i.g || 'm' }) : null; };
// Womit die App anfängt zu rechnen, steht vor dem Bestätigen beim Plan
function plStart(p) {
  const i = p.ich; if (!plSchritte().includes('ziel') || !(i.alter && i.cm && i.kg)) return ''; const modus = p.modus || (JU.stufe(i.alter) ? 'reko' : plEmpf()?.modus) || 'reko', person = { ...i, g: i.g || 'm', schritte: Number(p.schritte) || undefined, sport: p.tage.length, geuebt: p.stufe === 'geuebt' }, kcal = K.formel(person), z = kcal && K.neuesZiel({ v: { kcal, sd: 250 }, modus, kg: i.kg, cm: i.cm, alter: i.alter, person, frei: true });
  return z ? `<section class="tafel" style="margin-top:12px"><h2>Zum Start ${fmt(z.kcal)} kcal am Tag</h2><p class="leise" style="margin-top:6px">${fmt(z.e)} g Eiweiß. Dein Verbrauch liegt geschätzt bei ${fmt(Math.round(kcal / 10) * 10)} kcal. Das kann einige hundert daneben liegen. Trag Essen und Gewicht ein, dann wird es jede Woche genauer.</p></section>` : '';
}
function plZiel(p) {
  const j = JU.stufe(p.ich.alter), e = j ? null : plEmpf(), w = p.modus || e?.modus || 'reko', T3 = { abnehmen: ['Abnehmen', 'Fett verlieren und die Kraft behalten'], aufbau: ['Zunehmen und stärker werden', 'Aufbau: etwas mehr essen, damit Muskeln wachsen'], reko: ['Rekomposition', 'Gewicht halten, Muskeln aufbauen und Fett abbauen'], halten: ['Halten', 'So bleiben, wie du bist'] };
  const knopf = (k, v, an, t, u, gut) => `<button class="wahl" data-a="pl-wert" data-k="${k}" data-w="${v}" aria-pressed="${an}"><span><b>${t}</b><small>${u}</small></span>${gut ? '<i class="empf">Empfohlen</i>' : ''}</button>`;
  return `<h2>Was ist dein Ziel?</h2>${e ? `<p class="leise" style="margin:6px 0 14px">${esc(e.text)}</p>` : `<p class="leise" style="margin:6px 0 14px">${j ? 'Unter 18 plant die App kein Kaloriendefizit, dein Körper wächst noch.' : 'Mit Alter, Größe und Gewicht aus dem ersten Schritt empfiehlt dir die App, was passt.'}</p>`}
    ${e && p.ich.kg / (p.ich.cm / 100) ** 2 >= 25 && p.ich.kg / (p.ich.cm / 100) ** 2 < 30 ? `<div style="margin-bottom:14px">${zahlfeld('Bauchumfang in cm, zwischen Rippen und Hüfte', 'plich', p.ich.bauch, 'data-k="bauch" placeholder="wenn du es weißt"')}</div>` : ''}${Object.entries(T3).filter(([k]) => !j || k !== 'abnehmen').map(([k, [t, u]]) => knopf('modus', k, w === k, t, u, e?.modus === k)).join('')}
    <section class="block"><h2>Wie viele Schritte gehst du am Tag?</h2><p class="leise" style="margin:6px 0 12px">Danach richten sich deine Kalorien zum Start. Dein iPhone zeigt es in der App Health.</p><div class="chips um">${L.SCHRITTE.map(([n, t]) => chip('pl-wert', n, t, Number(p.schritte) === n, 'data-k="schritte"')).join('')}</div></section>`;
}
const plPunkte = s => { const l = plSchritte(), n = l.indexOf(s); return `<div class="plschritte" role="img" aria-label="Schritt ${n + 1} von ${l.length}">${l.map((_, i) => `<i class="${i <= n ? 'an' : ''}"></i>`).join('')}</div>`; };
// Das Zeitlimit stimmt nur, wenn der Planer gleich mit dem gewählten Wiederholungsbereich rechnet: 15 bis 20 dauern länger als 8 bis 12
const mitWunsch = b => b?.von && b.bis ? new Map([...UM].map(([id, u]) => [id, mitBereich({ id }) ? { ...u, von: b.von, bis: b.bis } : u])) : UM;
const planWunsch = p => ({ ...p, aus: S.uaus, alter: planAlter(), zeit: p.zeit ?? S.einst.zeit, ss: ssDarf() && !!(p.ss ?? S.einst.ss), tempo: tempoJetzt() });
function zeitFrage(p) {
  p.zeit ??= S.einst.zeit; p.ss ??= S.einst.ss;
  return `<h2>Wie viel Zeit hast du pro Training?</h2><p class="leise" style="margin:6px 0 14px">Mit Aufwärmen und allen Pausen.</p>${zeitWahl(p)}${p.zeit ? '' : '<p class="leise" style="margin-top:14px">Dann richtet sich der Plan nur nach deinen Zielen.</p>'}`;
}
// Mit dem neuen Plan gilt auch die gewählte Zeit. Zurück kommt der Weg für „Rückgängig“.
function zeitMerken({ zeit, ss }) { const { zeit: z, ss: s } = S.einst, setze = (z, s) => { S.einst.zeit = z; S.einst.ss = s; sichere('einst'); }; setze(zeit ?? z, ss ?? s); return () => setze(z, s); }
// Im fertigen Plan: was die App für die Zeit getan hat, was dabei zu kurz kommt und was helfen würde
function mitBereichPlan(l, b, zeit) {
  if (!b) return l; const T = l.map(t => ({ ...t, ueb: bereichAuf(t.ueb, b) })), m = b.s && zeit ? Math.max(...T.map(t => dauerVon(t.ueb))) : 0; if (l.info) T.info = { ...l.info, zuviel: m > zeit ? m : 0, ...(b.s ? { saetze: l.info.voll, fehlt: (v => Object.fromEntries(Object.entries(l.info.fehlt).filter(([k, n]) => v[k] < n)))(PL.saetzeJeTeil(T, UM)) } : {}) }; return T; // zuviel: mit der gewünschten Zahl an Sätzen länger als geplant
}
function zeitErgebnis(p, T) {
  const i = T.info, z = planWunsch(p).zeit; if (!i) return '';
  const getan = [i.ss && mehrzahl(i.ss, 'Supersatz', 'Supersätze'), i.saetze < i.voll && `${i.saetze} statt ${i.voll} Sätze pro Woche`, i.pausen && 'kürzere Pausen'].filter(Boolean), fehlt = Object.keys(i.fehlt).map(k => PL.TEILE[k][0]);
  return `${getan.length ? `<p class="leise" style="margin-top:8px">Damit es in ${z} Minuten passt: ${getan.join(', ')}.</p>` : ''}${i.zuviel ? `<div class="hinweis warn" style="margin-top:12px">Mit deiner Zahl an Sätzen dauert das längste Training etwa ${i.zuviel} statt ${z} Minuten.</div>` : i.passt ? '' : '<div class="hinweis warn" style="margin-top:12px">Kürzer geht es nicht. Bei deinem Tempo dauert es etwas länger als gewünscht.</div>'}
    ${fehlt.length ? `<div class="hinweis warn" style="margin-top:12px">Für alles reicht die Zeit nicht. Zu kurz ${fehlt.length === 1 ? 'kommt' : 'kommen'}: <b>${fehlt.join(', ')}</b>.<div id="plhilft">${hilftKnoepfe(i.hilft)}</div></div>` : ''}`;
}
const hilftKnoepfe = h => { const l = !h ? [] : [h.zeit && ['zeit', h.zeit, `${h.zeit} Minuten`], h.tag != null && ['tag', h.tag, `${L.TAGE[h.tag]} dazu`], h.ss && ['ss', 1, 'Supersätze']].filter(Boolean); return l.length ? `<p style="margin-top:8px">Damit reicht es:</p><div class="chips um">${l.map(([k, w, t]) => chip('pl-hilft', w, t, false, `data-k="${k}"`)).join('')}</div>` : ''; };
// Jede Hilfe ist mit einem ganzen Plan nachgerechnet. Das dauert kurz, darum erst, wenn der Plan schon zu sehen ist.
function zeitHilft(p, T) {
  const i = T.info; if (!i || i.hilft || !Object.keys(i.fehlt).length) return;
  setTimeout(() => { if (V.pl !== p || p.plan !== T || i.hilft) return; i.hilft = PL.hilft(T, planWunsch(p), mitWunsch(p.ber || S.einst.bereich), ssDarf()); const el = $('#plhilft'); if (el) el.innerHTML = hilftKnoepfe(i.hilft); }, 60);
}
BL.zeit = () => {
  const n = tempoAus(D.tempoWerte).length, l = [...S.plan.tage].filter(t => t.ueb.length).sort((a, b) => a.wtag - b.wtag);
  return { t: 'Zeit pro Training', r: `<p class="leise" style="margin-bottom:14px">Wie viel Zeit hast du, mit Aufwärmen und allen Pausen?</p>${zeitWahl(S.einst)}
    ${l.length ? `<section class="block"><h2>Dein Plan</h2><ul class="liste">${l.map(t => `<li class="r"><i class="punkt" style="background:${B.regionFarbe(t.region)}"></i><span class="t">${esc(t.name)}<span>${L.TAGE[t.wtag]}, ${dauerText(t.ueb)}</span></span>${tagZuLang(t) ? `<button class="knopf zwei kl" data-a="kuerzen" data-id="${t.id}" aria-label="${esc(t.name)} anpassen">Anpassen</button>` : ''}</li>`).join('')}</ul><p class="leise klein" style="margin-top:12px">Dein Plan ändert sich nie von allein. Neue Pläne richten sich nach deiner Zeit.</p></section>` : ''}
    <p class="leise klein" style="margin-top:12px">${n < D.TEMPO.ab ? 'Die Dauer ist geschätzt. Nach drei Trainings rechnet die App mit deinem eigenen Tempo.' : `Gerechnet mit deinem Tempo aus den letzten ${n} Trainings.`}</p>` };
};

/* ---------- Ein Training kürzen ---------- */
// Kleiner Hinweis beim Tag, wenn er deutlich länger dauert als gewünscht. Nach „So lassen“ bleibt er in der Liste weg, bis das Training noch länger wird.
// Im Blatt zum Tag bleibt der Kasten stehen, auch wenn es wieder passt. Sonst rutscht beim Tippen auf Plus und Minus alles unter dem Finger weg.
const tagZuLang = t => { const z = S.einst.zeit, m = z && t.ueb.length ? dauerVon(t.ueb) : 0; return D.zuLang(m, z) ? m : 0; }, listeZuLang = t => { const m = tagZuLang(t); return m && !(t.zeitok >= m) ? m : 0; };
const zeitKasten = (t, m) => `<div class="zlang ${m ? '' : 'ok'}"><p>Etwa ${m || dauerVon(t.ueb)} Minuten, ${m ? `du wolltest ${S.einst.zeit}` : 'das passt'}.</p>${m ? `<button class="knopf zwei kl" data-a="kuerzen" data-id="${t.id}" aria-label="${esc(t.name)} anpassen">Anpassen</button>` : ''}</div>`;
const zeitHinweis = t => { const m = listeZuLang(t); return m ? zeitKasten(t, m) : ''; }, zeitImBlatt = t => { const p = V.blatt.at(-1), m = tagZuLang(t); if (m) p.zlang = true; return p.zlang && t.ueb.length ? zeitKasten(t, m) : ''; };
BL.kuerzen = p => {
  const i = S.plan.tage.findIndex(t => t.id === p.id), t = S.plan.tage[i], zeit = S.einst.zeit, w = S.plan.wunsch || {}; if (!t || !zeit) return { t: 'Training kürzen', r: '' }; p.ss ??= ssDarf() && S.einst.ss;
  const k = p.k = PL.kuerze(S.plan.tage.map(x => ({ ...x, ueb: mitMinuten(x.ueb) })), i, { zeit, tempo: tempoJetzt(), ss: p.ss, ziele: Array.isArray(w.ziele) ? w.ziele : [], stufe: w.stufe === 'neu' ? 'neu' : 'geuebt', alter: S.einst.person?.alter }, U), neu = k.paare.length + k.saetze.length + k.pausen.length;
  const n = id => esc(U(id).name), teil = (titel, l) => l.length ? `<section class="block"><h2>${titel}</h2><ul class="uebersicht">${l.map(([a, b]) => `<li><span>${a}</span>${b ? `<span class="z">${b}</span>` : ''}</li>`).join('')}</ul></section>` : '', gross = (t, x, f = '') => `<div><p class="leise klein">${t}</p><span class="gross" ${f}>${x}</span><p class="leise klein">Minuten</p></div>`;
  return { t: `${t.name} kürzen`, r: `<div class="wechsel" role="group" aria-label="Jetzt etwa ${k.vor} Minuten, danach etwa ${k.nach}">${gross('Jetzt etwa', k.vor)}${sym('weiter')}${gross('Dann etwa', k.nach, 'style="color:var(--gruen2)"')}</div>
    ${ssDarf() ? `<div style="margin-top:14px">${ssSchalter('kuerz-ss', p.ss)}</div>` : ''}${k.nach > zeit ? `<div class="hinweis warn" style="margin-top:14px">Kürzer geht es nicht, ohne eine Übung wegzulassen.${!p.ss && ssDarf() ? ' Supersätze sparen am meisten.' : ''}</div>` : ''}
    ${teil('Als Supersatz', k.paare.map(([a, b]) => [`${n(a)} und ${n(b)}`]))}${teil('Weniger Sätze', k.saetze.map(([id, a, b]) => [n(id), `${b} statt ${a}`]))}${teil('Kürzere Pausen', k.pausen.map(([id, a, b]) => [n(id), `${uhrzeit(b)} statt ${uhrzeit(a)}`]))}
    ${neu ? '<p class="leise klein" style="margin-top:16px">Zwei Sätze je Übung und vier pro Muskel und Woche bleiben mindestens. Ändern kannst du danach alles.</p>' : ''}`,
    f: `<div class="stapel">${neu ? '<button class="knopf" data-a="kuerz-ok">Übernehmen</button>' : ''}<button class="knopf zwei" data-a="kuerz-lassen">So lassen, wie es ist</button></div>` };
};
Object.assign(A, {
  // Im Planer gilt die Wahl erst mit dem neuen Plan, in den Einstellungen sofort
  zeit: ({ w }, el) => {
    const p = V.blatt.at(-1)?.typ === 'planer' && V.pl; Object.assign(p || S.einst, { zeit: Number(w) }); if (p) p.plan = null;
    else { S.einst.weg.zeit = 1; sichere('einst'); if (S.plan.tage.some(t => t.zeitok)) { S.plan.tage.forEach(t => delete t.zeitok); sichere('plan'); } zeichne(); } awNeu(el); // Eine neue Zeit heißt auch: neu hinsehen
  },
  'pl-hilft': ({ k, w }) => { const p = V.pl, n = Number(w); if (k === 'tag') p.tage = [...p.tage, n]; else p[k] = k === 'ss' ? true : n; p.plan = null; blatt(true); },
  kuerzen: ({ id }) => oeffne('kuerzen', { id }),
  'kuerz-ok': () => {
    const { id, k } = V.blatt.at(-1), t = planTag(id), alt = t.ueb; t.ueb = k.ueb.map(({ w, ...x }) => x); V.planoffen = null; sichere('plan'); zu(); zeichne();
    toast(`${t.name} dauert jetzt etwa ${k.nach} Minuten`, () => { const x = planTag(id); if (x) { x.ueb = alt; V.planoffen = null; planSpeichern(); } });
  },
  'kuerz-lassen': () => { const { id, k } = V.blatt.at(-1), t = planTag(id); if (t && k) { t.zeitok = k.vor; sichere('plan'); } zu(); zeichne(); toast('Bleibt, wie es ist'); },
});
Object.assign(W, {
  'zeit-ss': el => { const p = V.blatt.at(-1)?.typ === 'planer' && V.pl; Object.assign(p || S.einst, { ss: el.checked }); if (p) p.plan = null; else { sichere('einst'); zeichne(); } }, 'kuerz-ss': el => { V.blatt.at(-1).ss = el.checked; awNeu(el); },
});

/* ==================== Supersatz und Wischen ==================== */
const ssName = e => esc(U(e.id).name), ssTag = () => S.aktiv.tag && !S.aktiv.bearb ? planTag(S.aktiv.tag) : null, ssAlleOk = (...l) => l.every(e => e.saetze.every(x => x.ok));
// Klammer und Wort für Listen, im fertigen Training und im Plan
const ssKlasse = (l, i) => ({ a: 'ssa', b: 'ssb' }[SS.teil(l, i)] || ''), ssMarke = (l, i) => SS.teil(l, i) === 'a' ? `<b class="ssm">${sym('paar', 's')}Supersatz</b>` : '';
const ssPlanChip = (t, i) => SS.partner(t.ueb, i) >= 0 ? `<button class="chip" data-a="ss-planweg" data-id="${t.id}" data-n="${i}">Supersatz auflösen</button>` : U(t.ueb[i].id).art === 'cardio' ? '' : `<button class="chip" data-a="ss-planauf" data-id="${t.id}" data-n="${i}">Supersatz mit …</button>`;
// Supersatz schon im Plan anlegen. j ist die Stelle der zweiten Übung, sie rückt direkt dahinter
function ssPlanSetzen(id, n, j, dazu) {
  const t = planTag(id), alt = t.ueb.map(x => ({ ...x })); if (dazu) t.ueb.splice(j, 0, dazu);
  const o = SS.verbinde(t.ueb, n, j, neuId()); if (istVorab(id)) { V.voff = null; sichere('plan'); alleZu(); zeichne(); toast('Supersatz steht', () => { t.v.ueb = alt; sichere('plan'); zeichne(); }); return; } V.planoffen = o; while (V.blatt.length > 1 && V.blatt.at(-1).typ !== 'tagplan') V.blatt.pop();
  sichere('plan'); zeichne(); blatt(true); toast('Supersatz steht im Plan', () => { const x = planTag(id); if (x) { x.ueb = alt; planSpeichern(); } });
}
const ssMenue = (e, n) => SS.partner(S.aktiv.ueb, n) >= 0 ? `<button class="knopf zwei" data-a="ss-weg" data-n="${n}">${sym('trennen', 's')}Supersatz auflösen</button>` : SS.geht(e, U(e.id)) ? `<button class="knopf zwei" data-a="ss-auf" data-n="${n}">${sym('paar', 's')}Supersatz mit …</button>` : '';
// Geschaffte Übungen vor der offenen sind eine Zeile, ein Supersatz bleibt dabei zusammen
function uebungsListe(l, tipp = '') { // tipp: Hinweis zum Wischen. Er steht unter der offenen Übung, so sind beim Loslegen gleich alle Sätze zu sehen
  const eine = (e, i) => i === V.offen ? uebungOffen(e, i) : uebungZu(e, i) + ssRest(l, i), g = S.aktiv.bearb ? [] : AB.fertige(l, V.offen);
  const teil = i => { const e = l[i], p = SS.partner(l, i); return p < 0 ? eine(e, i) : p < i ? '' : `<section class="ssatz" role="group" aria-label="Supersatz aus ${ssName(e)} und ${ssName(l[p])}">${ssKopf(l, i)}${eine(e, i)}${eine(l[p], p)}</section>`; };
  const p = SS.partner(l, V.offen), auf = !l[V.offen] ? -1 : p < 0 ? V.offen : Math.min(p, V.offen);
  return (auf < 0 ? tipp : '') + (g.length ? `<div class="fertige"><button class="klappe" data-a="fertig-auf" aria-expanded="${!!V.fauf}">${sym('haken', 's')}<span class="t">${mehrzahl(g.length, 'Übung', 'Übungen')} fertig</span>${sym('runter', 's')}</button>${V.fauf ? g.map(teil).join('') : ''}</div>` : '') + uhrRest(l) + l.map((e, i) => (g.includes(i) ? '' : teil(i)) + (i === auf ? tipp : '')).join('');
}
function ssKopf(l, i) {
  const r = SS.runde(l, i), t = ssTag();
  return `<div class="sskopf"><p><b>${sym('paar', 's')}Supersatz</b><small>${r.fertig ? 'Geschafft' : `Runde ${r.jetzt} von ${r.von}${r.ohne ? ', gleich weiter' : ''}`}</small></p>${t ? chip('ss-immer', '', 'Immer so', SS.stelle(t.ueb, l[i].ss) >= 0, `data-n="${i}"`) : ''}</div>`;
}
// Unter der zugeklappten Übung im Supersatz: vor dem ersten Satz das Aufwärmen, nach der Uhr die Frage nach dem Abzug
function ssRest(l, i) {
  const e = l[i], p = SS.partner(l, i), u = U(e.id), j = e.saetze.findLastIndex(x => x.ok); if (p < 0 || V.offen !== p) return '';
  if (![e, l[p]].some(y => y.saetze.some(x => x.ok))) return aufwaermZeile(e, i, u, e.saetze[0]);
  return j < 0 ? '' : uhrZeile(u, e, i, j);
}
// Erst der ganze Supersatz, dann auf jeden Fall der nächste Satz. Auf kleinen Handys passt nicht immer beides.
function ssZeigen(sprung) {
  const z = $('.ssatz .uebung.auf'); if (!z) return; if (sprung) { z.classList.add('kommt'); V.sprung = performance.now(); }
  z.closest('.ssatz').scrollIntoView({ block: 'nearest' }); ($('.satz.auf', z) || z).scrollIntoView({ block: 'nearest' });
}
function ssSetzen(n, j, neu) {
  const l = S.aktiv.ueb, a = l[n], b = l[j], i = SS.verbinde(l, n, j, neuId());
  if (a.sr || b.sr) V.timer = null; V.offen = SS.dran(l, i); sichere('aktiv'); alleZu(); zeichne(); ssZeigen();
  toast('Supersatz steht', () => {
    const l = S.aktiv?.ueb || [], k = l.indexOf(b); if (k < 0 || !l.includes(a)) return; SS.loese(l, k);
    if (!neu) { l.splice(k, 1); l.splice(j, 0, b); } else if (!b.saetze.some(x => x.ok)) l.splice(k, 1); V.offen = l.indexOf(a); sichere('aktiv'); zeichne();
  });
}
// Aus der ganzen Liste. Steht die Übung heute ohnehin noch an, wird sie genommen, sonst kommt sie dazu.
function ssDazu(n, id) {
  if (U(id).art === 'cardio') return toast('Mit Cardio geht kein Supersatz.'); const l = S.aktiv.ueb, j = SS.vorschlaege(l, n, U).find(x => x.e.id === id)?.j;
  if (j != null) return ssSetzen(n, j); l.splice(n + 1, 0, neueUebung(id)); ssSetzen(n, n + 1, true);
}
// Mit id geht es um einen Trainingstag im Plan, sonst um das laufende Training
// Ohne Geräte lässt sich das Gewicht nicht anpassen. Dort hat jede Übung ihren eigenen Bereich, eine Auswahl hätte keine Wirkung.
const mengeFrage = (a, b, j, ohne) => `${ohne ? '<h2>Wiederholungen</h2><p>Ohne Geräte gibt die Übung vor, wie viele Wiederholungen passen, zum Beispiel 8 bis 15 oder 15 bis 30. Du kannst ja kein Gewicht ändern. Wird eine Übung zu leicht, schlägt die App eine schwerere vor.</p>' : `<h2>Wie viele Wiederholungen?</h2>${bereichWahl(a, b, '', j)}<p class="leise klein">Muskeln wachsen in allen Bereichen ähnlich gut, wenn du nah ans Limit gehst. 8 bis 12 passt für die meisten am besten. Das Gewicht rechnet die App passend um.</p>`}
    <section class="block"><h2>Wie viele Sätze je Übung?</h2><div class="bwahl plan"><button data-a="${a}" data-k="s" data-w="0" aria-pressed="${!b.s}"><b>Wie im Plan</b><small class="gold">Empfohlen</small></button></div><div class="bwahl">${satzWahl(a, b.s)}</div><p class="leise klein">Wie im Plan heißt meistens 2 bis 4 Sätze, je nach Übung. Mehr Sätze bringen mehr, dauern aber länger. Für einzelne Übungen kannst du es unter „Ändern“ anders einstellen.</p></section>`;
BL.bereich = () => ({ t: 'Wie willst du trainieren?', r: mengeFrage('bereich', V.ber ||= { von: 8, bis: 12, s: 0, ...S.einst.bereich }, undefined, nurKoerper() && !S.plan.tage.some(t => t.ueb.some(mitBereich))), f: '<button class="knopf" data-a="bereich-ok">Übernehmen</button>' });
BL.supersatz = ({ n, id }) => {
  const l0 = id ? planTag(id)?.ueb : S.aktiv.ueb; if (!l0?.[n]) return { t: 'Supersatz', r: '' };
  const e = l0[n], v = SS.vorschlaege(l0, n, U), da = id ? `data-id="${id}"` : '', q = SS.INFO.quelle, teil = (t, l) => l.length ? `<section class="block"><h2>${t}</h2>${liste(l.map(x => `<li><button class="r" data-a="ss-mit" ${da} data-n="${n}" data-w="${x.j}">${fbild(x.u.id)}<span class="t">${esc(x.u.name)}<span>${x.text || GRUPPEN[x.u.gruppe]}</span></span>${sym('plus', 's')}</button></li>`))}</section>` : '';
  return { t: 'Supersatz', r: `<p>Welche Übung machst du im Wechsel mit <b>${ssName(e)}</b>?</p>${teil('Passt gut', v.filter(x => x.w > 1))}${teil('Geht auch', v.filter(x => x.w < 2))}${v.length ? '' : `<p class="leise" style="margin-top:14px">${id ? 'Sonst passt keine Übung aus diesem Tag.' : 'Heute ist sonst keine Übung mehr offen.'} Du kannst eine andere dazunehmen.</p>`}
    <button class="knopf zwei" style="margin-top:16px" data-a="ss-andere" ${da} data-n="${n}">Andere Übung</button><p class="leise klein" style="margin-top:20px">${SS.INFO.text} ${SS.INFO.dazu}</p><p class="leise klein" style="margin-top:6px">Quelle: <a href="${q.url}" target="_blank" rel="noopener noreferrer">${q.titel}</a></p>` };
};
Object.assign(A, {
  'ss-auf': ({ n }) => oeffne('supersatz', { n: Number(n) }), 'ss-planauf': ({ id, n }) => oeffne('supersatz', { id, n: Number(n) }), 'ss-mit': ({ n, w, id }) => id ? ssPlanSetzen(id, Number(n), Number(w)) : ssSetzen(Number(n), Number(w)),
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
// Einmal sagen, dass man wischen kann. Der Hinweis bleibt in dem Training stehen, in dem er zuerst da war, und kommt danach nie wieder.
const wischTipp = a => a.bearb || a.nach || a.ueb.length < 2 || S.einst.weg.wisch && S.einst.weg.wisch !== a.id ? '' : `<div class="wtipp">${sym(live(a) ? 'runter' : 'wisch')}<p>${live(a) ? '<b>Gerät besetzt?</b> Wisch nach unten und nimm eine andere Übung.' : '<b>Übungen kannst du wischen.</b> Nach rechts für einen Supersatz, nach links zum Wechseln.'}</p><button class="rund" data-a="wisch-ok" aria-label="Hinweis schließen">${sym('kreuz', 's')}</button></div>`;
// Leiste oben: runter zeigt mehr (Monat, Jahr), hoch wieder weniger, zur Seite blättert. Es drückt nur die Knöpfe, die dort stehen.
let gleitUm = null; // Übergang für den Tipp, der gerade läuft
const ziehbar = el => { el.addEventListener('click', e => { const k = e.target.closest('[data-a]'), a = k?.dataset.a; gleitUm = ['hwoche', 'hmonat', 'ewoche', 'emonat'].includes(a) ? uebergang(el, Number(k.dataset.w)) : ['hstufe', 'estufe', 'ejmonat'].includes(a) && k.getAttribute('aria-pressed') !== 'true' ? uebergang(el, 0) : null; }); ziehen(el, r => {
  const s = [...el.querySelectorAll('.stufen button')], i = s.findIndex(b => b.getAttribute('aria-pressed') === 'true');
  const b = r === 'runter' ? s[i + 1] : r === 'hoch' ? s[i - 1] : $$('[data-a=hwoche], [data-a=hmonat], [data-a=ewoche], [data-a=emonat]', el).find(x => x.dataset.w === (r === 'links' ? '1' : '-1')); return b && !b.disabled ? b : null;
}, b => { b.click(); V.sprung = performance.now(); }); };
document.addEventListener('click', () => { const g = gleitUm; gleitUm = null; g?.($('.ziehbar')); });
const wischer = wischen($('#inhalt'), {
  zeile: '.uebung', nicht: 'input, .steller, .reserve, .vinhalt, .vfest', gilt: '.satz, .reserve', los: () => { if (S.einst.weg.wisch !== 1) hinweisWeg('wisch'); },
  knopf: (el, seite) => {
    if (el.dataset.v) {
      const { v: id, n } = el.dataset, l = planTag(id)?.ueb, e = l?.[n]; if (!e) return null; const k = (a, s, t, farbe) => ({ a, n, id, farbe, html: `${sym(s)}<b>${t}</b><b>Loslassen</b>`, tu: () => A[a]({ id, n }) });
      return seite < 0 ? k('plantausch', 'tausch', 'Wechseln') : SS.partner(l, Number(n)) >= 0 ? k('ss-planweg', 'trennen', 'Auflösen') : SS.geht(e, U(e.id)) ? k('ss-planauf', 'paar', 'Supersatz', 'akz') : null;
    }
    const n = $('[data-a=oeffnen]', el)?.dataset.n, l = S.aktiv?.ueb, e = l?.[n]; if (!e) return null;
    const k = (a, s, t, farbe) => ({ a, n, farbe, html: `${sym(s)}<b>${t}</b><b>Loslassen</b>`, tu: () => { V.knopf = $('[data-a=ueb-menue], [data-a=oeffnen]', el); A[a]({ n }); } });
    return seite < 0 ? k('ueb-tausch', 'tausch', 'Wechseln') : SS.partner(l, Number(n)) >= 0 ? k('ss-weg', 'trennen', 'Auflösen') : SS.geht(e, U(e.id)) ? k('ss-auf', 'paar', 'Supersatz', 'akz') : null;
  },
}), wischBereit = lauf => { wischer(lauf); if (lauf && !S.einst.weg.wisch && $('.wtipp')) { S.einst.weg.wisch = S.aktiv.id; sichere('einst'); } };
// Nach dem Sprung zur anderen Übung liegt unter dem Finger etwas anderes. Ein doppelter Tipp darf dort nichts auslösen.
document.addEventListener('click', e => { if (V.sprung && e.timeStamp - V.sprung < 350 && e.target.closest('#inhalt')) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ==================== Sätze und Weiter ==================== */
// Aufgeklappt ist immer nur ein Satz: der angetippte, sonst der nächste offene. V.satz hängt an den Sätzen selbst, darum stimmt es auch nach dem Verschieben oder Wechseln.
const satzAuf = e => V.satz?.l === e.saetze && V.satz.j < e.saetze.length ? V.satz.j : AB.satzDran(e);
// Die Reserve startet beim Ziel, unter 16 sind das immer mindestens drei, mit 16 und 17 mindestens eine
const zielRir = e => AB.ziel(e, S.aktiv, JU.RESERVE[jugend()]), satzRir = (e, x) => AB.reserve(x, zielRir(e)), knapp = (x, u) => jugend() === 2 && !ohneRir(u) && x.ok && x.rir < 2 && !S.aktiv.bearb;
const KNAPP = 'Das war fast am Limit. Nimm beim nächsten Satz weniger Gewicht, damit drei übrig bleiben.';
const feldWert = w => w == null ? '' : fmt(w, 2).replace(/\./g, '');
const satzWorte = (u, e, x) => { const r = ohneRir(u) ? null : satzRir(e, x); return `<b>${AB.kurz(u, x)}${r == null ? '' : ','}</b>${r == null ? '' : ` <small class="ganz">${akku(r)}${AB.reserveWort(r)} in Reserve</small>`}`; };
const satzZeilen = (u, e, x) => AB.zeilen(u, ARTEN[u.art].kg, ohneKg(u, e), ohneRir(u)).map(z => z.k === 'kg' && x.kg > 0 && u.art !== 'hilfe' && T.gewichte(u, S.gew[e.id]).voll(x.kg) ? { ...z, s: `${z.s}, höchstes Gewicht` } : z);
const gewPlus = (u, e) => u.art === 'cardio' ? '' : `<button class="gewplus" data-a="blatt" data-w="gewger" data-id="${esc(e.id)}">${sym('plus', 's')}Gewicht fehlt? Hinzufügen</button>`;
function satzTeil(u, e, x, n, j) {
  const auf = satzAuf(e) === j, fest = fokusAn(), d = `data-n="${n}" data-j="${j}"`, nr = `Satz ${j + 1}`, taste = (z, r) => `<button data-a="schritt" ${d} data-k="${z.k}" data-r="${r}" aria-label="${r > 0 ? 'Mehr' : 'Weniger'} ${z.l}, ${nr}">${sym(r > 0 ? 'plus' : 'minus')}</button>`;
  const zahlen = z => z.k === 'rir' ? `<b>${AB.reserveWort(satzRir(e, x))}</b>` : `<input data-i="satz" ${d} data-k="${z.k}" inputmode="${z.k === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${feldWert(x[z.k])}" placeholder="–" aria-label="${z.l}${z.k === 'kg' ? ` in ${z.s}` : ''}, ${nr}">`;
  const scheiben = () => u.art === 'seite' || ARTEN[u.art].stange ? `<div class="plaettchen">${B.scheibenBild(L.jeSeite(u, x.kg || 0, ARTEN[u.art].stange))}</div>` : '';
  return `<div class="satz${x.ok ? ' ja' : ''}${auf ? ' auf' : j === AB.satzDran(e) ? ' dran' : ''}" ${d}><div class="skopf"><button class="szeile" data-a="satz-auf" ${d} aria-expanded="${auf}">${auf ? `<b>${nr}</b>` : `<span class="nr"><i class="nurvor">Satz </i>${j + 1}</span><span class="sw">${satzWorte(u, e, x)}</span>`}</button>${auf && e.saetze.length > 1 ? `<button class="sweg" data-a="satz-weg" ${d} aria-label="${nr} löschen">Löschen</button>` : ''}<button class="ab" data-a="satz-ok" ${d} aria-pressed="${x.ok}" aria-label="${nr} geschafft">${sym('haken')}</button></div>
    ${auf ? satzZeilen(u, e, x).map(z => `<div class="swert">${z.k === 'w' && fest && wdhGeht(e) ? `<button class="swdh" data-a="wdh-auf" data-n="${n}" aria-label="Wiederholungsbereich ändern, jetzt ${e.von} bis ${e.bis}">${z.n}<small>Ziel ${e.von} bis ${e.bis}${sym('runter', 's')}</small></button>` : `<span>${z.n}<small data-s="${z.k}">${z.s}</small></span>`}<div class="steller">${taste(z, -1)}${zahlen(z)}${taste(z, 1)}</div></div>${z.k === 'kg' && !fest ? scheiben() + gewPlus(u, e) : ''}`).join('') : ''}</div>`;
}
// Zahlen im aufgeklappten Satz und Text in den anderen, ohne neu zu zeichnen. Was sich von selbst mitändert, leuchtet kurz auf.
function werteZeigen(n, tippt) {
  const e = S.aktiv.ueb[n], u = U(e.id); ktZeigen(e, n);
  $$('.fs').forEach((z, j) => { const t = $('span', z), neu = e.saetze[j] && fsText(u, e.saetze[j]); if (neu && t.textContent !== neu) t.textContent = neu; });
  $$(`.satz[data-n="${n}"]`).forEach(z => {
    const x = e.saetze[z.dataset.j], t = $('.sw', z), r = $('.steller > b', z), s = $('[data-s=kg]', z); if (!x) return;
    if (t) { const neu = satzWorte(u, e, x); if (t.innerHTML !== neu) { t.innerHTML = neu; t.classList.remove('frisch'); void t.offsetWidth; t.classList.add('frisch'); } }
    $$('input', z).forEach(f => { if (f !== tippt) f.value = feldWert(x[f.dataset.k]); }); if (r) r.textContent = AB.reserveWort(satzRir(e, x)); if (s) s.textContent = satzZeilen(u, e, x).find(y => y.k === 'kg').s;
  });
}
// Geschaffte Sätze zählen mit den Zahlen, die jetzt dort stehen: Die offenen danach richten sich neu, als wären sie gleich so eingetragen worden
const nachgeregelt = e => { const u = U(e.id); if (ohneRir(u)) return 0; T.gewichtZurueck(e.saetze); return e.saetze.reduce((k, x, i) => x.ok && x.w > 0 && x.kg != null ? T.nachregeln(e.saetze, i, e.saetze.find((y, h) => h > i && !y.ok)?.rir ?? zielRir(e), { u, g: S.gew[e.id], koerper: kgJetzt(), von: e.von, bis: e.bis, ruhig: e.schon }) : k, 0); };
function satzGeaendert(n, j, tippt) {
  nachgeregelt(S.aktiv.ueb[n]); werteZeigen(n, tippt); scheibenNeu(n, j); aktivBald();
}
// Nach dem letzten Satz mit der Uhr ist schon die nächste Übung offen. Die Frage nach dem Abzug steht dann darüber.
function uhrRest(l) {
  const x = V.gestoppt?.x, i = x ? l.findIndex(e => e.saetze.includes(x)) : -1; if (i < 0 || i === V.offen || V.offen >= 0 && SS.partner(l, i) === V.offen) return '';
  const e = l[i], h = uhrZeile(U(e.id), e, i, e.saetze.indexOf(x)); return h && `<div class="uhrrest"><p><b>${ssName(e)}:</b> ${x.w} Sekunden eingetragen</p>${h}</div>`;
}

/* ---------- Eine Übung, ein fester Platz ---------- */
// Im laufenden Training steht immer nur eine Übung da, ohne Scrollen: Satz, Zahlen und Haken liegen bei jeder Übung an derselben Stelle.
// Nachgetragene und bearbeitete Trainings behalten die Liste, dort trägt man viele Sätze auf einmal ein.
const live = a => !!a && !a.nach && !a.bearb, fokusAn = () => V.training && live(S.aktiv) && !!S.aktiv.ueb[V.offen];
const fsText = (u, x) => x.kg == null || ['zeit', 'cardio', 'zusatz'].includes(u.art) ? AB.kurz(u, { ...x, kg: u.art === 'zusatz' || u.art === 'zeit' ? 0 : x.kg }) : `${fmt(x.kg, 2)} × ${x.w ?? '–'}`;
function fokusAnsicht(a, i) {
  const l = a.ueb, e = l[i], u = U(e.id), A0 = ARTEN[u.art], p = SS.partner(l, i); if (satzAuf(e) < 0) V.satz = { l: e.saetze, j: e.saetze.length - 1 };
  const j = satzAuf(e), x = e.saetze[j], v = T.bezug(ortW(e.id), e.id, a.tag, a.datum, a.id, staerke(u)), zuletzt = v && !v.start && L.letztes(ortW(e.id), e.id, a.id)?.datum === v.datum, g = l.reduce((k, y) => k + y.saetze.length, 0);
  const teil = y => y.saetze.filter(s => s.ok).length / y.saetze.length * 100, stange = u.art === 'seite' || A0.stange;
  return `<div class="ftop"><div><b>${esc(a.name)}</b><small>${satzZahl(a)} von ${g} Sätzen</small></div><p class="gzeit"><b id="gesamt" role="timer" aria-label="Gesamtzeit">${gesamtText()}</b><small id="lauf">${laufText()}</small></p><button data-a="ueb-zu" aria-label="Alle Übungen zeigen">Liste${sym('runter', 's')}</button></div>
    <div class="fuebs">${l.map((y, n) => `<button data-a="ueb-los" data-n="${n}" ${n === i ? 'aria-current="step"' : ''} aria-label="Übung ${n + 1} von ${l.length}: ${esc(U(y.id).name)}${AB.offen(y) ? '' : ', fertig'}"><i><i style="width:${teil(y)}%"></i></i></button>`).join('')}</div>
    <div class="fokus"><div class="uebung fkopf"><div class="zeile"><div><button data-a="oeffnen" data-n="${i}" aria-expanded="true"><h2>${esc(u.name)}</h2></button><p class="leise klein fziel">${GRUPPEN[u.gruppe]}${u.art === 'cardio' ? '' : `, Ziel ${e.von} bis ${e.bis} ${A0.wdh || 'Wdh.'}`}</p><p class="leise klein fvor">${v ? `${v.start ? 'Startwert' : zuletzt ? 'Letztes Mal' : `Zum Vergleich ${L.relativ(v.datum)}`}: <b class="wann">${v.saetze.map(s => `<span class="ganz">${satzText(u, s)}</span>`).join(', ')}</b>` : esc(u.hinweis)}</p></div><button class="filmknopf" data-a="geraet" data-id="${e.id}" aria-label="Ausführung von ${esc(u.name)} ansehen">${fbild(e.id)}<i>${sym('spielen')}</i></button><div class="fmehr"><button class="rund" data-a="ueb-menue" data-n="${i}" aria-label="Mehr zu ${esc(u.name)}">${sym('punkte')}</button><button class="rund voll" data-a="ueb-tausch" data-n="${i}" aria-label="Übung wechseln">${sym('tausch')}</button></div></div></div>
    <div class="finfo">${p < 0 ? '' : ssKopf(l, i)}${uhrRest(l)}${p < 0 ? '' : ssRest(l, p)}${e.saetze.map((y, k) => uhrZeile(u, e, i, k)).join('')}
      ${ktKarte(e, i)}${e.text ? `<div class="rat ${e.art === 'limit' ? 'voll' : ''}">${sym(RATSYM[e.art] || 'ziel', 's')}<span>${esc(e.text)}</span></div>` : ''}${S.unotiz[e.id] ? `<p class="klein"><span class="marke">Einstellung</span> ${esc(S.unotiz[e.id])}</p>` : ''}${stufenKnopf(e, i)}${aufwaermZeile(e, i, u, e.saetze[Math.max(0, AB.satzDran(e))])}${jugend() === 2 ? `<p class="leise klein">${JU.RUHIG.dabei}</p>` : ''}${wischTipp(a)}${stange ? `<div class="plaettchen">${B.scheibenBild(L.jeSeite(u, x.kg || 0, A0.stange))}</div>` : ''}</div></div>
    <div class="fsatz"><div class="fsl" role="group" aria-label="Sätze">${e.saetze.map((y, k) => `<button class="fs${y.ok ? ' ja' : ''}" data-a="satz-auf" data-n="${i}" data-j="${k}" aria-pressed="${k === j}" aria-label="Satz ${k + 1}${y.ok ? ', geschafft' : ''}"><b>${y.ok ? sym('haken', 's') : ''}${k + 1}</b><span>${fsText(u, y)}</span></button>`).join('')}</div>
      ${satzTeil(u, e, x, i, j)}<div class="sfuss"><button data-a="satz-dazu" data-n="${i}">${sym('plus', 's')}Satz</button>${mitKgKnopf(u, e, i) || (ohneKg(u, e) ? '' : gewPlus(u, e).replace(' Hinzufügen', ''))}</div></div>`;
}
/* Wiederholungsbereich mitten im Training wechseln. Das Gewicht der offenen Sätze rechnet die App passend um, Geschafftes bleibt. */
const wdhGeht = e => live(S.aktiv) && jugend() !== 2 && mitBereich(e) && e.saetze.some(x => !x.ok);
function mitWdh(e, von, bis) {
  const u = U(e.id), a = S.aktiv, r = zielRir(e), ph = phaseAm(a.datum), p = { id: e.id, s: e.saetze.length, von, bis, p: e.p }, fertig = e.saetze.filter(x => x.ok && x.w > 0 && x.kg != null), auf = e.saetze.find(x => !x.ok);
  // Woraus die App rechnet: was heute schon geschafft ist, sonst der Krafttest, sonst das letzte Mal oder das Startgewicht, sonst das Gewicht, das gerade dort steht
  const aus = l => T.vorschlag({ u, p, ref: { saetze: l, start: true, tage: 0, datum: a.datum }, ph: { art: 'normal', rir: r, basis: r, min: ph.min, mind: ph.mind }, g: S.gew[e.id], koerper: kgJetzt() });
  let v = fertig.length ? aus(fertig.map(x => ({ kg: x.kg, w: x.w, rir: x.rir ?? r }))) : e.kt?.ok != null && e.basis?.t?.length ? aus(e.basis.t.map(t => ({ kg: e.basis.kg, w: Math.max(1, Math.round(t - r)), rir: r }))) : vorschlagFuer(p, a.tag, a.datum, a.id, a.form);
  if ((v.art === 'neu' || v.saetze[0]?.kg == null) && auf?.kg > 0) v = aus([{ kg: auf.kg, w: auf.wb ? Math.round((e.von + e.bis) / 2) : auf.w, rir: r }]);
  // Reicht die Kraft mit diesem Gewicht rechnerisch nicht bis in den Bereich, einen Schritt leichter. Aber nicht, wenn es dann viel zu leicht wäre.
  if (v.basis?.t?.length && v.art !== 'deload' && v.art !== 'einstieg') { const G = T.gewichte(u, S.gew[e.id]), w = (kg, i) => T.wdhBei(u, v.basis, kg, i, v.rir, kgJetzt(), p); for (let k = 0; k < 3; k++) { const kg = v.saetze[0].kg, l = G.leichter(kg); if (w(kg, 0) >= von || l == null || w(l, 0) > bis) break; v = { ...v, saetze: v.saetze.map((_, i) => ({ kg: l, w: Math.max(1, Math.min(bis, w(l, i))) })) }; } }
  let i = 0; const saetze = e.saetze.map(x => { if (x.ok) return x; const y = v.saetze[Math.min(i++, v.saetze.length - 1)]; const w = e.schon ? Math.min(bis, y.w) : y.w; return { kg: y.kg ?? (u.art === 'zusatz' ? 0 : null), w, plan: w, ...(y.wb ? { wb: y.wb } : {}), ok: false }; }), n = saetze.find(x => !x.ok), kg = n?.kg;
  return { ...e, eig: 1, von, bis, saetze, basis: v.basis || e.basis, art: v.art === 'neu' ? 'neu' : 'halten', text: kg == null || v.art === 'neu' ? v.text : `${n.w < von || n.w > bis ? `Genau für ${von} bis ${bis} passt hier kein Gewicht. Mach` : `Für ${von} bis ${bis} Wiederholungen:`} ${n.w} mit ${fmt(kg, 2)} kg.` };
}
BL.wdhwahl = ({ n }) => {
  const e = S.aktiv?.ueb[n]; if (!e) return { t: '', r: '' }; const u = U(e.id), w = V.wdhw ||= { von: e.von, bis: e.bis }, l = bereiche(), da = l.some(x => x[0] === e.von && x[1] === e.bis) ? l : [[e.von, e.bis, 'Wie jetzt'], ...l], neu = w.von !== e.von || w.bis !== e.bis;
  const kg = (a, b) => { const x = (a === e.von && b === e.bis ? e : mitWdh(e, a, b)).saetze.find(y => !y.ok)?.kg; return x == null ? '' : `${fmt(x, 2)} kg`; };
  return { t: 'Wiederholungen', r: `<p class="leise">${ssName(e)}: Die App passt das Gewicht der offenen Sätze gleich mit an.</p>${da.map(([a, b, t]) => `<button class="wahl" data-a="wdh-w" data-n="${n}" data-w="${a}" data-k="${b}" aria-pressed="${w.von === a && w.bis === b}"><span><b>${a} bis ${b}</b><small>${t || 'Empfohlen für Muskeln'}</small></span><span class="wtermin">${kg(a, b)}</span></button>`).join('')}`,
    f: `<div class="paar">${S.aktiv.tag && imPlanTag(e.id) ? `<button class="knopf zwei" data-a="wdh-ok" data-n="${n}" data-w="immer" ${neu ? '' : 'disabled'}>Immer so</button>` : ''}<button class="knopf" data-a="wdh-ok" data-n="${n}" data-w="heute" ${neu ? '' : 'disabled'}>Nur heute</button></div>` };
};
const imPlanTag = id => S.plan.tage.find(t => t.id === S.aktiv?.tag)?.ueb.find(x => x.id === id);
Object.assign(A, {
  'wdh-auf': ({ n }) => { V.wdhw = null; oeffne('wdhwahl', { n: Number(n) }); },
  'wdh-w': ({ w, k }) => { V.wdhw = { von: Number(w), bis: Number(k) }; blatt(); },
  'wdh-ok': ({ n, w }) => {
    const a = S.aktiv, e = a?.ueb[n], z = V.wdhw; if (!e || !z) return; const neu = mitWdh(e, z.von, z.bis), q = w === 'immer' && imPlanTag(e.id), t = q && S.plan.tage.find(x => x.id === a.tag), alt = q && { von: q.von, bis: q.bis };
    a.ueb[n] = neu; V.wdhw = V.satz = null; if (q) { vorabMit(t, () => Object.assign(q, z)); sichere('plan'); } sichere('aktiv'); alleZu(); zeichne(); const kg = neu.saetze.find(x => !x.ok)?.kg;
    toast(`${q ? 'Ab jetzt' : 'Heute'} ${z.von} bis ${z.bis}${kg == null ? '' : `, mit ${fmt(kg, 2)} kg`}`, () => { const i = S.aktiv === a ? a.ueb.indexOf(neu) : -1; if (i >= 0) { const l = neu.saetze; a.ueb[i] = { ...e, saetze: l.some(x => x.ok && !e.saetze.includes(x)) ? l : e.saetze }; V.satz = null; sichere('aktiv'); } if (q) { vorabMit(t, () => Object.assign(q, alt)); sichere('plan'); } zeichne(); });
  },
});
const besetztTipp = a => { const e = live(a) && V.offen < 0 && a.ueb.find(y => y.id === V.zu); return e && AB.offen(e) && a.ueb.some(y => y !== e && AB.offen(y)) ? `<p class="besetzt"><b>${ssName(e)} geht gerade nicht?</b> Tippe eine andere Übung an. Danach kommt ${ssName(e)} wieder dran.</p>` : ''; };
// Nur wenn die Hinweise nicht ganz hinpassen, lassen sie sich schieben. Sonst zieht jeder Finger nach unten die Übung weg.
function fokusPasst() {
  const f = $('.finfo'), h = $('#inhalt'); h.classList.remove('eng'); h.scrollTop = 0; if (!f) return; f.classList.remove('voll'); const zuviel = f.scrollHeight - f.clientHeight > 2;
  f.classList.toggle('voll', zuviel); h.classList.toggle('eng', h.scrollHeight > h.clientHeight + 2 || zuviel && f.clientHeight < 40); // winziger Bildschirm: Dann schiebt man doch die ganze Seite
}
addEventListener('resize', () => fokusPasst());
runterwischen($('#inhalt'), { an: () => fokusAn() && !V.blatt.length && !$('#inhalt').classList.contains('eng'), nicht: 'input', rolle: '.finfo.voll', weg: () => A['ueb-zu']() });

/* ---------- Nichts springt ---------- */
// Neu zeichnen, ohne dass q auf dem Bildschirm wandert
function ruhig(q, ev) {
  const o = $(q), vor = o?.getBoundingClientRect().top, f = o && (o === document.activeElement || ev?.detail === 0); zeichne(); const z = $(q); if (!z) return;
  if (vor != null) scrollBy(0, z.getBoundingClientRect().top - vor); if (f) z.focus({ preventScroll: true });
}
const satzSehen = () => !fokusAn() && $('.satz.auf')?.scrollIntoView({ block: 'nearest' });
// Der Kopf der offenen Übung steht oben, beim Supersatz der ganze Block. Auf kleinen Handys geht es so weit, dass auch der Satz ganz zu sehen ist.
function uebOben(sanft) {
  const u = $('.uebung.auf'), z = $('.uhrrest') || u?.closest('.ssatz') || u, s = $('.satz.auf')?.getBoundingClientRect(); if (!z) return; const top = Math.max(z.getBoundingClientRect().top - parseFloat(getComputedStyle(z).scrollMarginTop), s ? s.bottom + 8 - leisteOben() : -1e6);
  scrollBy({ top, behavior: sanft && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
}
const uebNeu = n => { V.offen = n; V.satz = V.zu = V.waehl = null; V.fauf = false; zeichne(); uebOben(); $('.uebung.auf, .fokus')?.classList.add('kommt'); V.sprung = performance.now(); };
// Loslegen oder weiter trainieren: bei der offenen Übung, nach einem Neustart bei der angefangenen oder der nächsten. Passt auf kleinen Handys nicht alles hin, steht gleich die Übung oben.
function weiterMachen() {
  const a = S.aktiv, l = a.ueb, e = l[V.offen]; if (!a.bearb && !(V.offen < 0 && l.some(e => e.id === V.zu))) V.offen = e && AB.offen(e) ? SS.dran(l, V.offen) : Math.max(0, AB.weiterBei(l));
  zeichne(true); const z = $('.satz.auf')?.getBoundingClientRect(); if (z && (satzZahl(a) || z.bottom > leisteOben())) uebOben();
}
// Wird neu gezeichnet, während jemand tippt, bleiben Feld, Zahl und Schreibmarke, wie sie sind
function satzTippt() {
  const f = document.activeElement; if (f?.dataset?.i !== 'satz') return; feldFertig(); const { n, j, k } = f.dataset, w = f.value, a = f.selectionStart, b = f.selectionEnd, id = S.aktiv?.ueb[n]?.id;
  return () => { const g = S.aktiv?.ueb[n]?.id === id && $(`input[data-i=satz][data-n="${n}"][data-j="${j}"][data-k="${k}"]`); if (!g) return; g.focus({ preventScroll: true }); g.value = w; g.setSelectionRange(a, b); };
}
// Ein geschaffter Satz bleibt nie ohne Zahl zurück: Wer das Feld leert und weggeht, hat wieder den alten Wert
let feldVor = null; const feldFertig = () => { const f = feldVor; if (!f?.x.ok || f.w == null || (f.k === 'kg' ? f.x.kg != null : f.x.w > 0)) return false; f.x[f.k] = f.w; return true; };
$('#inhalt').addEventListener('focusin', e => { const { i, n, j, k } = e.target.dataset, x = i === 'satz' && S.aktiv?.ueb[n]?.saetze[j]; feldVor = x ? { x, k, w: x[k] } : null; });
$('#inhalt').addEventListener('focusout', e => { const { n, j } = e.target.dataset, da = feldFertig(); feldVor = null; if (da && e.target.isConnected && S.aktiv?.ueb[n]?.saetze[j]) satzGeaendert(Number(n), Number(j)); });
$('#inhalt').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.i === 'satz') e.target.blur(); });

/* ---------- Die feste Leiste unten ---------- */
// Für VoiceOver: kurz sagen, was jetzt dran ist
const ansage = document.body.appendChild(Object.assign(document.createElement('p'), { className: 'nurvor' })); ansage.setAttribute('role', 'status');
const sag = t => { ansage.textContent = ansage.textContent === t ? `${t}\u00a0` : t; };
const dranText = () => { const l = S.aktiv?.ueb || [], s = AB.stand(l, V.offen, l.findIndex(e => e.id === V.zu)), e = l[s.n], u = e && U(e.id); return s.art === 'satz' ? `${u.name}, Satz ${s.j + 1} von ${s.von}, ${AB.kurz(u, e.saetze[s.j])}` : s.art === 'ueb' ? `Weiter mit ${u.name}` : s.art === 'fertig' ? 'Alles geschafft' : ''; };
// Was auf dem großen Knopf steht (t groß, k klein) und was er tut (a). Im Supersatz steht dort, was danach kommt.
function leisteStand() {
  const a = S.aktiv, l = a.ueb, s = AB.stand(l, V.offen, l.findIndex(e => e.id === V.zu)), e = l[s.n], u = e && U(e.id), still = a.nach || a.bearb;
  if (s.art === 'leer') return { a: 'ueb-dazu', t: 'Übung hinzufügen' }; if (s.art === 'ueb') return { a: 'weiter', n: s.n, t: `Weiter: ${u.name}` };
  if (s.art === 'fertig') return a.bearb ? { a: 'beenden', t: 'Änderungen speichern' } : { a: 'beenden', t: 'Training beenden', k: 'Alles geschafft' };
  const satz = `Satz ${s.j + 1} von ${s.von}`, dann = s.dann >= 0 ? U(l[s.dann].id).name : '', pause = s.dann === -1 && !still && l.reduce((x, y) => x + y.saetze.filter(z => !z.ok).length, 0) > 1;
  if (u.art === 'zeit' && !still) return { a: 'uhr-start', n: s.n, j: s.j, t: 'Uhr starten', k: `${satz}${dann ? `, dann ${dann}` : ''}` };
  return { a: 'weiter', n: s.n, j: s.j, t: dann ? `Weiter: ${dann}` : pause ? 'Weiter: Pause' : 'Weiter', k: s.von > 1 ? `${satz} geschafft` : 'Geschafft' };
}
// Die Knöpfe werden nur einmal gebaut und danach beschriftet. So geht kein Tipp verloren, und der Daumen trifft immer dieselbe Stelle.
let leisteSinn = '', leisteSeit = 0;
function leisteZeigen(el, art, r) {
  if (!el.firstChild) el.innerHTML = '<div><p><span class="gross" role="timer"></span><small></small></p><button class="knopf leer" data-a="pause-mehr" aria-label="30 Sekunden länger Pause">+30 s</button><button class="knopf vor"><b></b><small></small></button></div>';
  const k = $('.vor', el), s = art === 'laeuft' ? { a: 'pause-weg', t: 'Weiter', k: 'gedrückt halten', h: 'Pause überspringen, gedrückt halten' } : leisteStand(), sinn = [s.a, s.n, s.j, s.t, s.k].join('|'), erst = el.hidden;
  if (art !== 'laeuft') haltAus(true); el.className = art; el.hidden = false; $('.gross', el).textContent = art === 'um' ? 'Pause vorbei' : art ? uhrzeit(r) : ''; const klein = $('p > small', el), dazu = art === 'laeuft' ? 'Pause' : art === 'um' && V.timer.spaet ? `seit ${uhrzeit(V.timer.spaet)}` : ''; if (klein.textContent !== dazu) klein.textContent = dazu; // nur bei Änderung, sonst arbeitet das Handy jede Sekunde doppelt
  if (sinn === leisteSinn && !erst) return; leisteSinn = sinn; leisteSeit = s.a === 'beenden' && (erst || S.aktiv.bearb) ? -1e4 : performance.now(); k.dataset.a = s.a; for (const x of ['n', 'j']) if (s[x] == null) delete k.dataset[x]; else k.dataset[x] = s[x];
  $('b', k).textContent = s.t; $('small', k).textContent = s.k || ''; if (s.h) k.setAttribute('aria-label', s.h); else k.removeAttribute('aria-label');
}
// Der Knopf tut gerade erst etwas anderes, oder ein Blatt darüber ging eben zu: Ein doppelter Tipp, oder einer genau beim Ende der Pause, hakt nicht aus Versehen einen Satz ab
$('#pause').addEventListener('click', e => { if (e.timeStamp - leisteSeit < 500) { e.stopPropagation(); e.preventDefault(); } }, true);
// Die Pause überspringt nur, wer den Knopf gedrückt hält, bis der graue Balken voll ist. Mit der Tastatur reicht Enter.
const HALTEN = 800; let halt = null, haltSchluck = false; // haltSchluck: Der Finger liegt noch auf dem Knopf, der inzwischen etwas anderes tut. Loslassen löst dann nichts aus
function haltAus(schluck) { if (!halt) return; clearTimeout(halt.uhr); halt.k.classList.remove('haelt'); halt = null; haltSchluck ||= !!schluck; }
$('#pause').addEventListener('pointerdown', e => {
  haltAus(); haltSchluck = false; const k = e.target.closest('.vor'); if (k?.dataset.a !== 'pause-weg' || !e.isPrimary || e.button) return;
  k.classList.add('haelt'); halt = { k, id: e.pointerId, uhr: setTimeout(() => { haltAus(true); A['pause-weg'](); }, HALTEN) };
});
document.addEventListener('pointermove', e => { if (e.pointerId !== halt?.id) return; const r = halt.k.getBoundingClientRect(); if (e.clientX < r.left - 24 || e.clientX > r.right + 24 || e.clientY < r.top - 24 || e.clientY > r.bottom + 24) haltAus(); });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { if (e.pointerId === halt?.id) haltAus(); });
$('#pause').addEventListener('contextmenu', e => e.preventDefault());
$('#pause').addEventListener('click', e => { if (haltSchluck && e.detail) { haltSchluck = false; e.stopPropagation(); e.preventDefault(); } }, true);
function leisteRuht() { if (!S.aktiv?.bearb) leisteSeit = performance.now(); }

Object.assign(A, {
  // Weggewischt: Die Übung bleibt offen, die Pause läuft weiter. Darunter steht die Liste, dort sucht man sich eine andere aus.
  'ueb-zu': () => { if (!fokusAn()) return; V.zu = S.aktiv.ueb[V.offen].id; V.offen = -1; V.satz = V.waehl = null; zeichne(true); $('.uebungen')?.classList.add('kommt'); V.sprung = performance.now(); sag('Alle Übungen'); },
  'ueb-los': ({ n }) => uebNeu(Number(n)),
  weiter: ({ n, j }) => j == null ? uebNeu(Number(n)) : A['satz-ok']({ n, j }),
  oeffnen: ({ n }, el, ev) => { n = Number(n); if (live(S.aktiv)) { if (V.offen >= 0) return A['ueb-zu'](); const e = S.aktiv.ueb[n]; V.waehl = V.waehl === e ? null : e; ruhig(`[data-a=oeffnen][data-n="${n}"]`, ev); return $('.ulos')?.scrollIntoView({ block: 'nearest' }); } const zu = V.offen === n; V.satz = null; V.zu = zu ? S.aktiv.ueb[n].id : null; V.offen = zu ? -1 : n; ruhig(`[data-a=oeffnen][data-n="${n}"]`, ev); if (!zu) uebOben(true); },
  'fertig-auf': (d, el, ev) => { V.fauf = !V.fauf; ruhig('[data-a=fertig-auf]', ev); },
  'satz-auf': ({ n, j }, el, ev) => { const e = S.aktiv.ueb[n]; j = Number(j); if (fokusAn() && satzAuf(e) === j) return; V.satz = satzAuf(e) !== j ? { l: e.saetze, j } : j === AB.satzDran(e) ? { l: e.saetze, j: -1 } : null; ruhig(`.szeile[data-n="${n}"][data-j="${j}"]`, ev); satzSehen(); },
  'satz-ok': ({ n, j }, el, ev) => {
    n = Number(n); j = Number(j); const a = S.aktiv, l = a.ueb, e = l[n], x = e.saetze[j], u = U(e.id), war = V.offen; let k = 0;
    if (ev && V.hakt?.x === x && ev.timeStamp - V.hakt.t < 400) return; // Ein doppelter Tipp nimmt den Haken nicht gleich wieder weg
    // Nach dem Abhaken rutscht der nächste Satz unter den Finger. Ein zweiter Tipp an derselben Stelle gilt darum kurz nicht für ihn.
    if (ev && V.hakt && ev.detail > 0 && ev.timeStamp - V.hakt.t < 700 && Math.hypot(ev.clientX - V.hakt.cx, ev.clientY - V.hakt.cy) < 28) return;
    if (!x.ok) {
      if (['zusatz', 'zeit', 'cardio'].includes(u.art)) x.kg ??= 0; const fehlt = x.kg == null ? 'kg' : x.w > 0 ? '' : 'w';
      if (fehlt) { if (V.offen !== n || satzAuf(e) !== j) { V.offen = n; V.satz = { l: e.saetze, j }; zeichne(); } satzSehen(); $(`input[data-n="${n}"][data-j="${j}"][data-k=${fehlt}]`)?.focus(); return toast(fehlt === 'kg' ? 'Trag erst das Gewicht ein.' : `Trag erst die ${{ zeit: 'Sekunden', cardio: 'Minuten' }[u.art] || 'Wiederholungen'} ein.`); }
      e.saetze.slice(j + 1).forEach(y => { if (!y.ok && y.kg == null) y.kg = x.kg; });
    }
    if (ev) V.hakt = { x, t: ev.timeStamp, cx: ev.clientX, cy: ev.clientY }; x.ok = !x.ok; V.satz = null; if (V.gestoppt?.x !== x) V.gestoppt = null;
    if (x.ok) {
      a.letzt = Date.now(); if (!ohneRir(u)) { x.rir ??= Math.min(4, zielRir(e)); k = nachgeregelt(e); }
      // Supersatz: ohne Pause zur anderen Übung. Ist hier alles geschafft, geht gleich die nächste Übung auf, die Pause läuft dabei.
      const p = SS.geschafft(l, n), zu = p ? p.zu : n; V.timer = null; if (l.some(AB.offen)) { V.offen = AB.offen(l[zu]) ? zu : AB.naechste(l, n); pauseStart(p ? p.pause : e.p); if (V.timer) V.timer.x = x; }
    } else { SS.zurueck(l, n); if (V.timer?.x === x) V.timer = null; }
    pauseMerken(); sichere('aktiv'); if (V.offen === war) { ruhig('.uebung.auf .saetze'); satzSehen(); } else if (SS.partner(l, war) === V.offen) { zeichne(); ssZeigen(true); } else uebNeu(V.offen);
    sag(x.ok ? `${AB.offen(e) ? `Satz ${j + 1}` : u.name} geschafft. ${V.timer ? 'Pause. ' : ''}${dranText()}` : `Satz ${j + 1} ist wieder offen.`); if (knapp(x, u)) toast(KNAPP); else if (k) { const y = e.saetze.find(z => !z.ok); toast(y?.kg0 != null ? `Das war zu schwer. Weiter mit ${fmt(y.kg, 2)} kg und ${y.w} Wiederholungen.` : `Die offenen Sätze sind auf ${y?.w} Wiederholungen angepasst`); }
  },
  'satz-dazu': ({ n }) => { S.aktiv.ueb[n].eig = 1; const l = S.aktiv.ueb[n].saetze, z = l.at(-1); l.push({ kg: z?.kg ?? null, w: z?.w ?? 8, plan: z?.w ?? 8, ...(z?.folgt || z?.hand ? { folgt: 1 } : {}), kgh: 1 + l.findLastIndex(s => s.ok), ok: false }); if (z?.rir != null) rirWeiter(S.aktiv.ueb[n], l.length - 2); V.satz = null; sichere('aktiv'); ruhig('.uebung.auf .saetze'); $$('.uebung.auf .satz').at(-1)?.scrollIntoView({ block: 'nearest' }); },
  'satz-weg': ({ n, j }) => {
    const e = S.aktiv.ueb[n], l = e.saetze, i = j == null ? l.length - 1 : Number(j); if (l.length < 2) return; const [x] = l.splice(i, 1); e.eig = 1; V.satz = null; sichere('aktiv'); ruhig('.uebung.auf .saetze');
    toast(`Satz ${i + 1} gelöscht`, () => { if (!S.aktiv?.ueb.some(y => y.saetze === l)) return; l.splice(i, 0, x); V.satz = null; sichere('aktiv'); ruhig('.uebung.auf .saetze'); });
  },
});

/* ==================== Urlaub, Krankheit, Pause ==================== */
const pausenSetzen = l => { S.pausen = l; sichere('pausen'); aktivNeu(); };
const auszeitStand = () => { const h = iso(), p = PS.am(S.pausen, h) || S.pausen.find(x => x.von > h); return p ? `${PS.ARTEN[p.art].name}, ${PS.zeitraum(p)}` : 'Trainings frei machen, Flammen behalten'; };
// Klein neben den Trainings der Woche. Steht bald etwas an, zeigt der Knopf das.
const auszeitKnopf = h => { const p = S.pausen.find(x => x.von > h && L.abstand(h, x.von) <= 14); return `<button class="knopf zwei kl" data-a="auszeit" ${p ? `data-id="${p.id}"` : ''}>${p ? `${PS.ARTEN[p.art].name} ab ${L.tagMonat(p.von)}` : 'Urlaub oder krank?'}</button>`; };
function auszeitHeld(p, h, fertig) {
  const a = PS.ARTEN[p.art];
  return `<section class="held auszeit ${p.art}">${B.scheibeGross()}<span class="auszeitbild">${sym(a.sym)}</span><div class="heldtext"><h1>${a.gruss}</h1><p class="leise"><b>${PS.dauerText(p, h)}</b></p></div><p class="leise">${fertig ? `${esc(fertig.name)} hast du heute trotzdem geschafft. ` : ''}Trainings sind so lange frei, deine Flammen bleiben.</p>
    <button class="knopf" data-a="wieder-da">Ich bin wieder da</button><div class="paar"><button class="knopf zwei" data-a="auszeit" data-id="${p.id}">Ändern</button><button class="knopf zwei" data-a="wahltraining">Trotzdem trainieren</button></div></section>`;
}
const danach = ph => !(S.zyk.an && S.zyk.start) ? 'Danach trainierst du wieder wie immer.' : ph.nr === 1 ? 'Danach startet dein Zyklus neu mit Woche 1.' : `Danach geht es mit Woche ${ph.nr} weiter.`;
// In den Wochen nach der Pause: warum es leichter ist und wie es weitergeht
const einstiegTafel = ph => ph.art !== 'einstieg' || S.aktiv ? '' : `<section class="tafel einstieg"><div class="zeile"><h2>Wiedereinstieg</h2><span class="marke">bis ${L.tagMonat(ph.b.einBis)}</span></div>${ph.b.krank ? `<p><b>Trainiere erst, wenn du ${PS.REGELN.krank[ph.b.krank === 'schwer' ? 'schwer' : 'leicht'].symptomfrei} Tage ganz ohne Beschwerden warst.</b></p>` : ''}<p>${PS.warum(ph.b)}</p><p class="leise klein">${PS.wieLeicht(ph, ph.rir)} ${danach(ph)}</p><button class="knopf zwei kl auto" data-a="blatt" data-w="zurueck">Mehr dazu</button></section>`;
function auszeitBand(ph) {
  const p = ph.art === 'pause' && PS.am(S.pausen, iso()), an = S.zyk.an && S.zyk.start;
  return `<section class="tafel" style="margin-bottom:16px"><div class="zeile"><h2>${p ? PS.ARTEN[p.art].name : 'Wiedereinstieg'}</h2>${p ? `<button class="knopf zwei kl auto" data-a="auszeit" data-id="${p.id}">Ändern</button>` : `<span class="marke">bis ${L.tagMonat(ph.b.einBis)}</span>`}</div><p>${p ? `${PS.dauerText(p)} Trainings sind so lange frei${an ? ', der Zyklus steht still' : ''}.` : `${PS.warum(ph.b)} ${PS.wieLeicht(ph, ph.rir)}`}</p>${an ? zyklusReihe(ph) : ''}<p class="leise klein" style="margin-top:8px">${danach(ph)}</p></section>`;
}
Object.assign(BL, {
  auszeit() {
    const p = V.ps, h = iso(), l = [...S.pausen].reverse().filter(x => x.id !== p.id).slice(0, 12), tage = p.bis && p.von ? L.abstand(p.von, p.bis) + 1 : 0;
    return { t: p.id ? `${PS.ARTEN[p.art].als} ändern` : 'Urlaub, krank oder Pause', r: `<div class="pskarten">${Object.entries(PS.ARTEN).map(([k, a]) => `<button data-a="ps-art" data-w="${k}" class="${k}" aria-pressed="${p.art === k}">${sym(a.sym)}<b>${a.name}</b></button>`).join('')}</div>
      ${p.art === 'krank' ? `<section class="block"><h2>Was hast du?</h2>${[['', 'Nur Nase und Hals', 'Schnupfen, Halsweh, heiser'], ['1', 'Fieber, Husten, Gliederschmerzen oder Magen-Darm', 'Auch, wenn nur eins davon stimmt']].map(([w, t, u]) => `<button class="wahl" data-a="ps-schwer" data-w="${w}" aria-pressed="${p.schwer != null && p.schwer === !!w}"><span><b>${t}</b><small>${u}</small></span></button>`).join('')}</section>` : ''}
      ${p.art ? `<section class="block"><h2>Wie lange?</h2><div class="paar">${feld('Von', 'psvon', p.von, 'type="date"')}${feld('Bis', 'psbis', p.bis, 'type="date"')}</div><div class="chips um" style="margin-top:10px">${[['', 'Ende offen'], [3, '3 Tage'], [7, '1 Woche'], [14, '2 Wochen']].map(([w, t]) => chip('ps-lang', w, t, Number(w) === tage)).join('')}</div>
      <p class="leise klein" style="margin-top:12px">Trainings in der Zeit sind frei, deine Flammen bleiben. Bist du wieder da, tippst du auf der Startseite einmal drauf.</p></section>` : '<p class="leise" style="margin-top:16px">Tippe an, was es ist. Geplante Trainings sind dann frei, und nichts gilt als verpasst.</p>'}
      ${p.id ? `<button class="knopf weg" style="margin-top:14px" data-a="ps-weg" data-id="${p.id}">Eintrag löschen</button>` : ''}
      ${l.length ? `<section class="block"><h2>Schon eingetragen</h2>${liste(l.map(x => zeileKnopf('auszeit', `${PS.ARTEN[x.art].name}${x.schwer ? ' mit Fieber oder Ähnlichem' : ''}`, `${PS.zeitraum(x, h)}`, `data-id="${x.id}"`)))}</section>` : ''}`, f: p.art ? `<button class="knopf" data-a="ps-ok">${p.id ? 'Speichern' : 'Eintragen'}</button>` : '' };
  },
  // Vor der Rückkehr nach Fieber und Ähnlichem, später als Erklärung zum Wiedereinstieg
  zurueck() {
    const h = iso(), p = PS.am(S.pausen, h), ph = phaseAm(h), b = ph.b, R = PS.REGELN, krank = p ? p.art === 'krank' : b?.krank, k = R.krank[p?.schwer || b?.krank === 'schwer' ? 'schwer' : 'leicht'], punkte = l => `<ul class="fehler">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
    return { t: p ? 'Bist du wieder fit?' : 'Wiedereinstieg', r: `<div class="stapel">${krank ? `<p><b>${p ? `Fang erst wieder an, wenn du ${k.symptomfrei} Tage ganz ohne Beschwerden bist` : `Trainiere erst, wenn du ${k.symptomfrei} Tage ganz ohne Beschwerden warst`}.</b> Das zählt nur ohne Mittel gegen Fieber oder Schmerzen.</p>${k.check ? `<p>${k.check}</p>` : ''}` : ''}
      ${p ? '<p>Danach steigst du sanft wieder ein. Die App passt Sätze, Gewicht und Reserve von selbst an.</p>' : b ? `<p>${PS.warum(b)} ${PS.wieLeicht(ph, ph.rir)}</p>${b.regel.woche2 ? `<p>In der zweiten Woche ist es schon etwas mehr.</p>` : ''}<p>${danach(ph)}</p>${krank ? '<p>Kommen Beschwerden beim ersten Training zurück, hör auf und zähl die Tage neu.</p>' : ''}` : ''}</div>
      ${krank ? `<section class="block"><h2>Damit zum Arzt</h2>${punkte(R.arzt)}<div class="hinweis warn" style="margin-top:12px">${R.notfall}</div></section>` : ''}
      <section class="block"><details class="squellen"><summary>Quellen</summary><p>Wie viel leichter genau, ist aus Leitlinien und Studien abgeleitet und keine feste Regel. Einen Arzt ersetzt die App nicht.</p><ul>${R.quellen.map(q => `<li><a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a></li>`).join('')}</ul></details></section>`,
      f: p ? `<div class="stapel"><button class="knopf" data-a="wieder-da" data-w="1">Ja, ich bin wieder da</button><button class="knopf zwei" data-a="ps-warten" data-w="${k.symptomfrei}">Noch ${k.symptomfrei} Tage warten</button></div>` : b ? '<button class="knopf zwei" data-a="einstieg-weg">Lieber gleich normal trainieren</button>' : '' };
  },
});
const pausenUndo = alt => () => { pausenSetzen(alt); neuzeichnen(); };
Object.assign(A, {
  auszeit: ({ id, w }) => { const p = S.pausen.find(x => x.id === id); V.ps = p ? { ...p, schwer: !!p.schwer } : { art: null, von: w || iso(), bis: null, schwer: null }; if (V.blatt.at(-1)?.typ === 'auszeit') blatt(true); else oeffne('auszeit'); },
  'ps-art': ({ w }) => { V.ps.art = w; blatt(); }, 'ps-schwer': ({ w }) => { V.ps.schwer = !!w; blatt(); }, 'ps-lang': ({ w }) => { const p = V.ps; p.n = Number(w); p.bis = p.n && p.von ? L.plus(p.von, p.n - 1) : null; blatt(); },
  'ps-ok': () => {
    const { id, art, von, bis, schwer, sofort } = V.ps, f = PS.fehler(V.ps); if (f) return toast(f); const alt = S.pausen, h = iso();
    pausenSetzen(PS.speichere(alt, { id: id || neuId(), art, von, bis, ...(art === 'krank' && schwer ? { schwer: true } : {}), ...(sofort ? { sofort } : {}), am: alt.find(x => x.id === id)?.am || h })); alleZu(); zeichne(V.tab === 'heute');
    toast(!id && PS.am(S.pausen, h)?.art === art ? PS.ARTEN[art].gruss : id ? 'Geändert' : `${PS.ARTEN[art].als} eingetragen`, pausenUndo(alt));
  },
  'ps-weg': ({ id }) => { const alt = S.pausen; pausenSetzen(alt.filter(x => x.id !== id)); alleZu(); zeichne(); toast('Eintrag gelöscht', pausenUndo(alt)); },
  // Nach Fieber und Ähnlichem kommt erst der Hinweis, sonst reicht ein Tipp
  'wieder-da': ({ w }) => {
    const h = iso(), p = PS.am(S.pausen, h), alt = S.pausen; if (!p) return zeichne(); if (p.schwer && !w) return oeffne('zurueck');
    pausenSetzen(PS.zurueck(alt, h)); alleZu(); V.tab = 'heute'; zeichne(true); toast(PS.am(S.pausen, h) ? `${PS.ARTEN[p.art].als} beendet` : phaseAm(h).b ? 'Schön, dass du wieder da bist' : `Willkommen zurück. ${PS.REGELN.pause[0].text}`, pausenUndo(alt));
  },
  'ps-warten': ({ w }) => { const h = iso(), alt = S.pausen, bis = L.plus(h, Number(w) - 1); pausenSetzen(PS.ordne(alt.map(x => x.art === 'krank' && x.von <= h && (x.bis == null || x.bis >= h) ? { ...x, bis } : x))); alleZu(); zeichne(true); toast(`Gute Besserung. Ab ${L.tagMonat(L.plus(bis, 1))} geht es sanft weiter.`, pausenUndo(alt)); },
  'einstieg-weg': () => { const alt = S.pausen, b = phaseAm(iso()).b; if (!b) return zu(); pausenSetzen(alt.map(x => b.teile.some(y => y.id === x.id) ? { ...x, sofort: true } : x)); alleZu(); zeichne(true); toast('Ab jetzt wieder normal. Hör auf deinen Körper.', pausenUndo(alt)); },
});
Object.assign(I, {
  // Nach „1 Woche“ wandert das Ende mit dem Anfang mit
  psvon: v => { const p = V.ps; p.von = v; if (p.n && v) { p.bis = L.plus(v, p.n - 1); const e = $('[data-i=psbis]'); if (e) e.value = p.bis; } },
  psbis: v => { const p = V.ps; p.bis = v || null; p.n = 0; const t = v && p.von ? L.abstand(p.von, v) + 1 : 0; $$('[data-a=ps-lang]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.w) === t)); },
});

/* ==================== Auswärts essen ==================== */
// Unter 16 stehen Bier und Wein nicht in der Liste
const awRund = x => Math.round(x / 10) * 10, awAlk = () => !(S.einst.person?.alter < 16), awKcal = l => L.addiere(l.map(x => L.naehr(x.p, x.g))).kcal, awName = p => p.wahl.map(x => AW.GERICHTE[x.i].n.split(' oder ')[0]).join(' und ').slice(0, 50);
const awCa = (m, z) => z.of ? AW.OFFIZIELL : z.et ? 0 : m.ca, awTeller = m => m.d.map(z => ({ kcal: L.naehr(z.tab && z.bls ? z.bls.p : z.p, z.g).kcal, ca: awCa(m, z) }));
const awSpanne = l => { const s = ohneKcal() ? null : AW.spanne(l); return s ? `<p class="awspanne"><b>Etwa ${fmt(awRund(s.kcal))} kcal</b><br>Eher zwischen ${fmt(s.von)} und ${fmt(s.bis)}. Ohne Waage geht es nicht genauer.</p>` : ''; };
// Unter „Teller prüfen“ und bei den angetippten Gerichten: Name, merken und auf Wunsch alles als ein Eintrag
const awSchalter = (i, t, u, an) => `<label class="schalter"><span>${t}${u ? `<br><small class="leise">${u}</small>` : ''}</span><input type="checkbox" data-i="${i}" ${an ? 'checked' : ''}></label>`;
const awMerk = (o, name, mehrere) => `<div class="awmerk">${mehrere ? awSchalter('aweins', 'Als ein Eintrag ins Tagebuch', '', o.eins) : ''}${awSchalter('awmerk', 'Fürs nächste Mal merken', 'Steht dann bei „Auswärts gegessen“ ganz oben', o.merk)}${o.merk || o.eins && mehrere ? feld('Name', 'awname', name, 'maxlength="50" autocomplete="off" placeholder="z. B. Döner am Bahnhof"') : ''}</div>`;
// Neu zeichnen, aber mit Tastatur und Vorlesen auf demselben Knopf bleiben
const awNeu = el => { const { a, i, w } = el.dataset, da = el === document.activeElement; blatt(); if (da) $(`#blatt ${i ? `[data-i="${i}"]` : `[data-a="${a}"]`}${w ? `[data-w="${w}"]` : ''}`)?.focus({ preventScroll: true }); };
const awOrt = () => V.blatt.at(-1)?.typ === 'vorschau' ? V.imp : V.aw;
function awMerken(o, n, l) { if (!o.merk) return false; const alt = S.mahl; S.mahl = [...alt.filter(m => m.n !== n), { id: neuId(), n, t: l, aw: 1 }]; sichere('mahl'); return alt; } // der alte Stand, falls es schon etwas mit diesem Namen gab
async function awEintragen(l, mz, was, gemerkt) {
  const d = essenTag(), vor = [...(S.f.get(d) || [])], oben = V.tab !== 'essen', bleib = V.tab === 'heute' && V.blatt.some(x => x.typ === 'auswaerts'); await eintragen(d, mz, l); V.aw = null; alleZu(); if (!bleib) { V.tab = 'essen'; V.essen = 'tagebuch'; V.etag = d; } zeichne(oben && !bleib);
  toast(`${was} eingetragen${gemerkt ? ' und gemerkt' : ''}`, () => { S.f.set(d, vor); sichereF(d); if (gemerkt) { S.mahl = gemerkt; sichere('mahl'); } zeichne(); });
}
// Was der Datenblock zusätzlich mitbringt. Von hier geöffnet gilt die Mahlzeit, die schon gewählt war.
const awImp = (o, d) => { const b = AW.ausBlock(o, V.blatt.some(x => x.typ === 'coach' && x.gesamt > 0)); return { ...b, eins: !!b.name && d.length > 1, merk: false, weg: Math.max(0, Math.min(40, o.zutaten.length) - d.length), mz: V.blatt.find(x => x.typ === 'auswaerts')?.mz || mzJetzt() }; };
async function tellerEintragen(m) {
  const n = (m.name || '').trim(), eins = m.eins && m.d.length > 1; if ((eins || m.merk) && !n) return toast('Gib dem Gericht einen Namen.');
  let l = m.d.filter(z => z.g > 0).map(z => { const ca = awCa(m, z); return { n: z.n, marke: '', q: z.tab ? 'bls' : 'claude', ref: z.tab ? z.bls.c : '', eh: 'g', g: z.g, p: NW.fuerEintrag(z.tab ? z.bls.p : z.p), ...(ca ? { ca } : {}) }; });
  if (!l.length) return toast('Trag bei mindestens einer Zutat Gramm ein.');
  if (eins) { const t = awTeller(m), k = t.reduce((a, x) => a + x.kcal, 0); l = [AW.alsEins(n, l, k ? Math.round(t.reduce((a, x) => a + x.kcal * x.ca, 0) / k) : m.ca)]; }
  await awEintragen(l, m.mz, n || 'Teller', awMerken(m, n, l));
}
function awListe(p) {
  const gem = S.mahl.filter(m => m.aw).slice(-8).reverse(), gruppe = (t, l) => l.length ? `<h3>${t}</h3><div class="chips um">${l.join('')}</div>` : '';
  return `<p class="leise">Tipp an, was es war. Wie groß es war, wählst du danach.</p>${gruppe('Gemerkt', gem.map(m => `<button class="chip" data-a="mahl-dazu" data-id="${m.id}">${esc(m.n)}${ohneKcal() ? '' : `<small>${m.t.some(x => x.ca) ? `etwa ${fmt(awRund(awKcal(MA.anteil(m))))}` : fmt(awKcal(MA.anteil(m)))} kcal${MA.porVon(m) > 1 ? ' je Portion' : ''}</small>`}</button>`))}
    ${AW.GRUPPEN.map((t, j) => gruppe(t, AW.GERICHTE.flatMap((g, i) => g.gruppe === j && (!g.alk || awAlk()) ? [chip('aw-dazu', i, g.n, p.wahl.some(x => x.i === i))] : []))).join('')}
    <div class="hinweis" style="margin-top:22px">Nicht dabei? Beschreib es kurz, dann schätzt Claude.<button class="knopf zwei kl" data-a="aw-teil" data-w="text">Beschreiben</button></div>
    <details class="squellen" style="margin-top:14px"><summary>Woher die Zahlen kommen</summary><p>Die Nährwerte kommen aus dem Bundeslebensmittelschlüssel, manche Gerichte sind aus mehreren Einträgen zusammengesetzt. Die Portionen sind übliche Größen und nicht nachgewogen. Dein Teller kann größer oder fetter sein, darum zeigt die App ${AW.VORGABE} % Spielraum nach oben und unten.</p><p style="margin-top:8px">Auch KI trifft eine einzelne Mahlzeit nicht genau. In einer Studie mit 802 abgewogenen Mahlzeiten lag sie im Schnitt 17 bis 25 % daneben, und das mit Fotos vor und nach dem Essen. Die Studie ist neu und noch nicht von anderen Fachleuten geprüft.</p><ul><li><a href="https://arxiv.org/pdf/2610.26538" target="_blank" rel="noopener noreferrer">Li 2026: Small Average Error, Wide Individual Error</a></li></ul></details>`;
}
const awGroesse = x => { const g = AW.GERICHTE[x.i]; return `${g.n}${x.s === g.std ? '' : `, ${g.st[x.s].n}`}`; };
const awKennt = p => { const l = AW.erkannt(p.wunsch, awAlk()); return l.length ? `<div class="hinweis" style="margin-top:10px">Das geht auch ohne Claude:<br>${l.map(x => `<span class="marke">${awGroesse(x)}</span>`).join(' ')}<button class="knopf zwei kl" data-a="aw-direkt">Aus der Liste nehmen</button></div>` : ''; };
function awText(p) {
  const { gr, foto } = p.gesamt;
  return `<label class="feld"><span>Was gab es?</span><textarea data-i="awtext" rows="3" maxlength="1000" placeholder="z. B. Döner mit allem und eine große Cola">${esc(p.wunsch)}</textarea></label><div id="awkennt" aria-live="polite">${awKennt(p)}</div>
    <div class="feld" style="margin-top:14px"><span>Wie groß war die Portion?</span>${segment('aw-port', gr, AW.PORTION)}</div>${awSchalter('awfoto', 'Foto habe ich auch', 'Ist etwas übrig, mach auch davon eins', foto)}
    <p style="margin:16px 0 14px">Claude ist eine eigene App. Du kopierst den Text dorthin und die Antwort wieder zurück.</p>
    <ol class="schritte"><li><button class="knopf" data-a="aw-kopieren">Text kopieren</button>${navigator.share ? '<button class="knopf leer kl" style="margin-top:8px;width:100%" data-a="aw-teilen">Oder direkt teilen</button>' : ''}</li><li>Öffne Claude, füge den Text ein${foto ? ' und das Foto dazu' : ''} und schick alles ab.</li><li>Kopiere die ganze Antwort und komm zurück.<button class="knopf zwei" style="margin-top:8px" data-a="aw-einfuegen">Antwort einfügen</button></li></ol>
    <details class="squellen"><summary>Das wird kopiert</summary><div class="vorschau" id="ctext" tabindex="0">${esc(coachText(p.art, p.wunsch, p.gesamt))}</div></details>`;
}
Object.assign(BL, {
  auswaerts: p => ({ t: 'Auswärts gegessen', r: `${segment('aw-teil', p.teil, [['liste', 'Antippen'], ['text', 'Beschreiben']])}<div class="aw">${p.teil === 'text' ? awText(p) : BLS.size ? awListe(p) : '<p class="leise">Lebensmittelliste wird geladen …</p>'}</div>`, f: p.teil !== 'text' && p.wahl.length ? `<button class="knopf" data-a="aw-weiter">Weiter mit ${p.wahl.length === 1 ? esc(AW.GERICHTE[p.wahl[0].i].n) : `${p.wahl.length} Sachen`}</button>` : '', nach: () => { if (!BLS.size) essenLaden().then(() => { if (BLS.size && V.blatt.at(-1) === p) blatt(); }); } }),
  // Angetippte Gerichte: Größe wählen, etwas dazu, eintragen
  awahl() {
    const p = V.aw, l = p.wahl.map(x => ({ ...x, g: AW.GERICHTE[x.i], e: AW.alsEintrag(AW.GERICHTE[x.i], x.s, BLS) })), s = L.addiere(l.map(x => L.naehr(x.e.p, x.e.g))), dazu = AW.DAZU.filter(i => !p.wahl.some(x => x.i === i) && (!AW.GERICHTE[i].alk || awAlk()));
    return { t: 'Wie groß war es?', r: `${l.map((x, j) => `<section class="awteil"><div class="zeile"><div><h3>${x.g.n}</h3><p class="leise klein">${fmt(x.e.g)} ${x.e.eh}${ohneKcal() ? '' : `, ${x.g.ca ? `etwa ${fmt(awRund(awKcal([x.e])))}` : fmt(awKcal([x.e]))} kcal`}${x.g.teile.length > 1 ? `<br>${AW.woraus(x.g, x.s)}` : ''}</p></div><button class="rund" data-a="aw-weg" data-n="${j}" aria-label="${x.g.n} entfernen">${sym('kreuz', 's')}</button></div><div role="group" aria-label="Größe von ${x.g.n}">${segment('aw-gr', `${j}-${x.s}`, x.g.st.map((y, k) => [`${j}-${k}`, y.n]))}</div></section>`).join('')}
      <div class="chips um" role="group" aria-label="Noch etwas dazu">${dazu.map(i => `<button class="chip" data-a="aw-dazu" data-w="${i}">+ ${AW.GERICHTE[i].n}</button>`).join('')}<button class="chip" data-a="zu">+ Etwas anderes</button></div>
      ${awSpanne(l.map(x => ({ kcal: awKcal([x.e]), ca: x.g.ca })))}<div class="vier" style="margin:16px 0 20px" id="awsumme">${tellerSumme({ ...s, kcal: l.some(x => x.g.ca) ? awRund(s.kcal) : s.kcal })}</div><div class="chips um">${Object.entries(MZ).map(([k, t]) => chip('aw-mz', k, t, p.mz === k)).join('')}</div>${awMerk(p, p.name ?? awName(p))}`, f: '<button class="knopf" data-a="aw-ok">Eintragen</button>' };
  },
});
Object.assign(A, {
  // Die letzte Beschreibung bleibt stehen, falls man zwischendurch alles zumacht
  auswaerts: ({ w, t }) => { if (V.tab !== 'essen') V.etag = iso(); const v = V.aw || {}; oeffne('auswaerts', { art: 'auswaerts', teil: t || v.teil || 'liste', wunsch: v.wunsch || '', gesamt: v.gesamt || { gr: 0, foto: false }, wahl: [], name: null, merk: false, mz: w || V.blatt.at(-1)?.mz || mzJetzt() }); V.aw = V.blatt.at(-1); },
  'aw-teil': ({ w }) => { V.aw.teil = w; V.aw.y = 0; blatt(true); if (w === 'text' && !V.aw.wunsch) $('[data-i=awtext]').focus(); },
  'aw-dazu': ({ w }) => { const i = Number(w), p = V.aw; if (!p.wahl.some(x => x.i === i)) p.wahl.push({ i, s: AW.GERICHTE[i].std }); if (V.blatt.at(-1).typ === 'awahl') blatt(); else oeffne('awahl'); },
  'aw-weiter': () => oeffne('awahl'), 'aw-direkt': async () => { await essenLaden(); if (!BLS.size) return; V.aw.wahl = AW.erkannt(V.aw.wunsch, awAlk()); if (V.aw.wahl.length) oeffne('awahl'); },
  'aw-gr': ({ w }, el) => { const [j, s] = w.split('-').map(Number); V.aw.wahl[j].s = s; awNeu(el); }, 'aw-mz': ({ w }, el) => { V.aw.mz = w; awNeu(el); }, 'aw-weg': ({ n }) => { V.aw.wahl.splice(n, 1); if (V.aw.wahl.length) blatt(); else zu(); },
  'aw-ok': async () => {
    const p = V.aw, n = (p?.name ?? (p ? awName(p) : '')).trim(); if (!p?.wahl.length) return; if (p.merk && !n) return toast('Gib dem Gericht einen Namen.');
    const l = p.wahl.map(x => AW.alsEintrag(AW.GERICHTE[x.i], x.s, BLS)), was = l.length > 1 ? `${l.length} Sachen` : l[0].n; p.wahl = []; await awEintragen(l, p.mz, was, awMerken(p, n, l)); // Gleich geleert, damit ein zweiter Tipp nichts doppelt einträgt
  },
  'aw-port': ({ w }, el) => { V.aw.gesamt = { ...V.aw.gesamt, gr: Number(w) }; awNeu(el); },
  'aw-kopieren': () => { const p = V.aw; if (!p.wunsch.trim() && !p.gesamt.foto) { $('[data-i=awtext]').focus(); return toast('Schreib kurz auf, was es gab.'); } return A['c-kopieren'](); },
  'aw-teilen': () => { const p = V.aw; if (!p.wunsch.trim() && !p.gesamt.foto) return toast('Schreib kurz auf, was es gab.'); return A['c-teilen'](); },
  'aw-einfuegen': () => { oeffne('einfuegen'); return A.ablage(); },
});
Object.assign(I, {
  awtext: v => { const p = V.aw; p.wunsch = v; $('#ctext').textContent = coachText(p.art, v, p.gesamt); const k = awKennt(p), o = $('#awkennt'); if (o.innerHTML !== k) o.innerHTML = k; }, awname: v => { awOrt().name = v; },
});
Object.assign(W, { awfoto: el => { V.aw.gesamt = { ...V.aw.gesamt, foto: el.checked }; awNeu(el); }, awmerk: el => { awOrt().merk = el.checked; awNeu(el); }, aweins: el => { awOrt().eins = el.checked; awNeu(el); } });
/* ==================== Rezepte, Rest des Tages, eigene Zeiten ==================== */
const mzTeile = mz => (S.f.get(V.etag) || []).filter(x => x.mz === mz).map(({ id, t, mz: _, ...x }) => x);
const jeText = s => ohneKcal() ? `${fmt(s.e)} g Eiweiß` : `${fmt(s.kcal)} kcal, ${fmt(s.e)} g Eiweiß`;
const mahlZeile = m => { const n = MA.porVon(m), s = MA.summeVon(MA.anteil(m)); return `<li class="r"><button class="t" data-a="mahl-dazu" data-id="${m.id}">${esc(m.n)}<span>${n > 1 ? `Für ${n} Portionen: ` : ''}${esc(m.t.map(x => x.n).join(', ').slice(0, 70))}</span></button>${ohneKcal() ? '' : `<span class="w">${fmt(s.kcal)}<small>kcal${n > 1 ? ' je Portion' : ''}</small></span>`}<button class="rund" data-a="rez-auf" data-id="${m.id}" aria-label="${esc(m.n)} ändern oder löschen">${sym('punkte')}</button></li>`; };
// „Zuletzt“ und „Häufig“ zeigen erst nur den Anfang. L1 in trefferListe kennt immer alle, darum stimmen die Nummern.
const kurzListe = (p, k, t, n) => { const l = V.listen[k], alle = p.mehr?.[k] || l.length <= n + 1; return l.length ? `<h3 style="margin:18px 0 6px">${t}</h3><ul class="liste" id="l-${k}">${(alle ? l : l.slice(0, n)).map((x, i) => essenZeile(x, i, k)).join('')}</ul>${alle ? '' : `<button class="knopf leer kl" style="margin-top:6px" data-a="mehr-zeigen" data-k="${k}" data-n="${n}" aria-label="${t}: mehr zeigen">Mehr zeigen</button>`}` : ''; };
const porText = (t, por) => `1 Portion: ${jeText(MA.summeVon(MA.anteil({ t, por })))}`;
const porWahl = (por, t, hilfe) => `<div><div class="zeile porz"><span>Für wie viele Portionen ist das?</span><div class="steller"><button data-a="por" data-r="-1" aria-label="Eine Portion weniger">${sym('minus')}</button><b id="porn" aria-live="polite">${por}</b><button data-a="por" data-r="1" aria-label="Eine Portion mehr">${sym('plus')}</button></div></div><p class="leise klein"><b id="porinfo">${porText(t, por)}</b><br>${hilfe}</p></div>`;
// Gleicher Name oder gleiche Nummer wird ersetzt und bleibt an seinem Platz
function mahlSetzen(m) {
  const alt = S.mahl, neu = m.por > 1 ? m : MA.ohnePor(m), i = alt.findIndex(x => x.id === m.id), j = i < 0 ? alt.findIndex(x => x.n === m.n) : i;
  S.mahl = j < 0 ? [...alt, neu] : alt.flatMap((x, k) => k === j ? [neu] : x.n === m.n ? [] : [x]); sichere('mahl');
  toast(`${m.n} gespeichert`, () => { S.mahl = alt; sichere('mahl'); neuzeichnen(); });
}
async function mahlEintragen(m, mz, k = 1) {
  const d = essenTag(), vor = [...(S.f.get(d) || [])]; await eintragen(d, mz, MA.anteil(m, k)); alleZu(); zeichne();
  toast(`${m.n}${MA.porVon(m) > 1 ? `, ${k === 0.5 ? 'halbe Portion' : mehrzahl(k, 'Portion', 'Portionen')}` : ''} eingetragen`, () => { S.f.set(d, vor); sichereF(d); zeichne(); });
}
// V.rez: das Rezept, das gerade offen ist. Gespeichert wird erst mit dem Knopf.
const rezInfo = () => { const r = V.rez; return r.t.length ? `<div class="vier">${tellerSumme(MA.summeVon(MA.anteil(r)))}</div>` : '<p class="leise">Noch keine Zutaten.</p>'; };
function rezNeu() { const o = $('#rezinfo'); if (o) o.innerHTML = rezInfo(); }
function rezWeg() { const r = V.rez; V.rez = null; if (r?.neu) toast('Rezept nicht gespeichert', () => { V.rez = r; oeffne('rezept'); }); }
function rezDazu(x) { V.rez.t.push(x); V.rez.neu = true; while (V.blatt.length && V.blatt.at(-1).typ !== 'rezept') V.blatt.pop(); blatt(true); }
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
const mzabStand = () => { const z = S.einst.mzab || MA.ZEITEN0; return `Mittag ab ${MA.zeitText(z.mittag)}, Snacks ab ${MA.zeitText(z.snack)}, Abend ab ${MA.zeitText(z.abend)}`; };
function mzabSetzen(z, t) { const alt = S.einst.mzab, setze = x => { S.einst.mzab = x; sichere('einst'); V.mzt = null; neuzeichnen(); }; if (V.blatt.at(-1)?.typ === 'mzzeiten') V.blatt.pop(); setze(z); toast(t, () => setze(alt)); }
Object.assign(BL, {
  rezept() {
    const r = V.rez ||= { n: '', por: 1, t: [] };
    return { t: r.id ? 'Mahlzeit ändern' : 'Rezept anlegen', r: `<div class="stapel">${feld('Name', 'rezn', r.n, 'maxlength="50" autocomplete="off" placeholder="z. B. Chili für die Woche"')}
      <section><h3>Zutaten für das ganze Rezept</h3>${r.t.length ? `<ul class="liste rezl">${r.t.map((x, i) => `<li><span class="t">${esc(x.n)}${x.marke ? `<small class="leise">${esc(x.marke)}</small>` : ''}</span><input data-i="rezg" data-n="${i}" inputmode="decimal" autocomplete="off" value="${fmt(x.g, 1).replace(/\./g, '')}" aria-label="Menge ${esc(x.n)} in ${x.eh === 'ml' ? 'Milliliter' : 'Gramm'}"><span class="leise">${esc(x.eh || 'g')}</span><button class="rund" data-a="rez-raus" data-n="${i}" aria-label="${esc(x.n)} entfernen">${sym('kreuz', 's')}</button></li>`).join('')}</ul>` : ''}<button class="knopf zwei kl" style="margin-top:12px" data-a="rez-dazu">${sym('plus', 's')}Zutat hinzufügen</button></section>
      <div class="zeile porz"><span>Für wie viele Portionen ist das?</span><div class="steller"><button data-a="por" data-r="-1" aria-label="Eine Portion weniger">${sym('minus')}</button><b id="porn" aria-live="polite">${r.por}</b><button data-a="por" data-r="1" aria-label="Eine Portion mehr">${sym('plus')}</button></div></div>
      <section><h3>In einer Portion</h3><div id="rezinfo" style="margin-top:8px">${rezInfo()}</div></section>${r.id ? '<button class="knopf weg" data-a="rez-weg">Mahlzeit löschen</button>' : ''}</div>`, f: `<button class="knopf" data-a="rez-ok">${r.id ? 'Änderung speichern' : 'Rezept speichern'}</button>` };
  },
  mport(p) {
    const m = S.mahl.find(x => x.id === p.id); if (!m) return { t: 'Portionen', r: '<p>Diese Mahlzeit gibt es nicht mehr.</p>' };
    const n = MA.porVon(m);
    return { t: m.n, r: `<p class="leise">Das Rezept ist für ${n} Portionen. Wie viel hast du gegessen?</p><div class="chips um" style="margin:12px 0 16px">${MA.auswahl(n).map(k => chip('mport-k', k, `${k === 0.5 ? 'Halbe Portion' : mehrzahl(k, 'Portion', 'Portionen')}${k === n ? '<small>alles</small>' : ''}`, p.k === k)).join('')}</div><div class="vier">${tellerSumme(MA.summeVon(MA.anteil(m, p.k)))}</div>
      <p class="leise klein" style="margin:14px 0">${MA.anteil(m, p.k).map(x => `<span class="ganz">${fmt(x.g, x.g < 10 ? 1 : 0)} ${esc(x.eh || 'g')}</span> ${esc(x.n)}`).join(', ')}</p><div class="chips um">${Object.entries(MZ).map(([k, t]) => chip('mport-mz', k, t, p.mz === k)).join('')}</div>`, f: '<button class="knopf" data-a="mport-ok">Eintragen</button>' };
  },
  mzzeiten() {
    const z = V.mzt ||= Object.fromEntries(Object.entries(S.einst.mzab || MA.ZEITEN0).map(([k, m]) => [k, MA.zeitText(m)]));
    return { t: 'Zeiten für Mahlzeiten', r: `<div class="stapel"><p class="leise">Beim Eintragen wählt die App die Mahlzeit nach der Uhrzeit. Stell hier ein, ab wann welche gilt.</p>${Object.keys(MA.ZEITEN0).map(k => `<label class="zeile mzab"><span>${MZ[k]} ab</span><input type="time" data-i="mzab" data-k="${k}" value="${z[k]}"></label>`).join('')}<p class="leise klein">Bei Nachtschicht geht auch Frühstück ab 15:00 und Abendessen ab 03:00. Ein neuer Tag beginnt im Tagebuch weiter um Mitternacht.</p>${S.einst.mzab ? '<button class="knopf zwei" data-a="mzab-null">Übliche Zeiten nehmen</button>' : ''}</div>`, f: '<button class="knopf" data-a="mzab-ok">Speichern</button>' };
  },
});
Object.assign(A, {
  'mehr-zeigen': ({ k, n }) => { const p = V.blatt.at(-1); p.mehr = { ...p.mehr, [k]: 1 }; $('#treffer').innerHTML = trefferListe(p); $(`#l-${k} > :nth-child(${Number(n) + 1}) button`)?.focus({ preventScroll: true }); },
  por: ({ r }) => { const p = V.blatt.at(-1), rez = p.typ === 'rezept', o = rez ? V.rez : p; o.por = MA.porOk(o.por + Number(r)); $('#porn').textContent = o.por; if (rez) { o.neu = true; rezNeu(); } else $('#porinfo').textContent = porText(mzTeile(p.mz), o.por); },
  'rez-neu': () => { V.rez = null; oeffne('rezept'); }, 'rez-auf': ({ id }) => { const m = S.mahl.find(x => x.id === id); if (!m) return; V.rez = { id, n: m.n, por: MA.porVon(m), t: m.t.map(x => ({ ...x })) }; oeffne('rezept'); },
  'rez-dazu': () => { oeffne('suche', { rez: true, mz: mzJetzt() }); $('[data-i=esuche]').focus(); },
  'rez-raus': ({ n }) => { const r = V.rez, alt = [...r.t], [x] = r.t.splice(n, 1); r.neu = true; blatt(); toast(`${x.n} entfernt`, () => { if (V.rez !== r) return; r.t = alt; if (V.blatt.at(-1)?.typ === 'rezept') blatt(); }); },
  'rez-ok': () => {
    const r = V.rez, n = r.n.trim(); if (!n) return toast('Gib dem Rezept einen Namen.'); if (!r.t.length) return toast('Nimm mindestens eine Zutat dazu.'); if (r.t.some(x => !(x.g > 0))) return toast('Trag bei jeder Zutat eine Menge ein.');
    V.rez = null; zu(); mahlSetzen({ ...S.mahl.find(m => m.id === r.id), id: r.id || neuId(), n, t: r.t, por: r.por }); blatt();
  },
  'rez-weg': () => { const alt = S.mahl, { id, n } = V.rez; V.rez = null; S.mahl = alt.filter(x => x.id !== id); sichere('mahl'); zu(); toast(`${n} gelöscht`, () => { S.mahl = alt; sichere('mahl'); neuzeichnen(); }); },
  'mport-k': ({ w }, el) => { V.blatt.at(-1).k = Number(w); awNeu(el); }, 'mport-mz': ({ w }, el) => { V.blatt.at(-1).mz = w; awNeu(el); }, 'mport-ok': () => { const p = V.blatt.at(-1), m = S.mahl.find(x => x.id === p.id); return m ? mahlEintragen(m, p.mz, p.k) : zu(); },
  'rest-dazu': async ({ n }) => {
    const x = V.rest?.[n], d = iso(), mz = mzJetzt(); if (!x) return; const m = x.mahl && S.mahl.find(y => y.id === x.mahl), vor = [...(S.f.get(d) || [])];
    const { id, t, mz: _, pn, tage, ...e } = x.x || {}; await eintragen(d, mz, m ? MA.anteil(m) : [{ ...e, g: x.g }]); zeichne(); toast(`${x.n} bei ${MZ[mz]} eingetragen`, () => { S.f.set(d, vor); sichereF(d); zeichne(); });
  },
  'mzab-ok': () => { const z = Object.fromEntries(Object.entries(V.mzt).map(([k, t]) => [k, MA.zeitZahl(t)])), f = MA.zeitenFehler(z); if (f) return toast(f); mzabSetzen(MA.zeitenPruefe(z), 'Zeiten gespeichert'); },
  'mzab-null': () => mzabSetzen(undefined, 'Es gelten wieder die üblichen Zeiten'),
});
Object.assign(I, {
  rezn: v => { V.rez.n = v; V.rez.neu = true; }, rezg: (v, { n }) => { const g = zahl(v); V.rez.t[n].g = g > 0 && g <= 20000 ? g : 0; V.rez.neu = true; rezNeu(); }, mzab: (v, { k }) => { V.mzt[k] = v; },
});
/* ==================== Ohne Geräte ==================== */
const nurKoerper = () => { const l = S.plan.tage.flatMap(t => t.ueb); return l.length > 0 && l.every(p => U(p.id).ohne); };
// Nach dem Gewicht fragt die App hier nur, wenn schon welches dran ist oder man es will
const ohneKg = (u, e) => !!u.ohne && !e.mitkg && !e.saetze.some(s => s.kg > 0);
const mitKgKnopf = (u, e, i) => !u.ohne || !(u.schritt > 0 || u.art === 'zeit') || e.saetze.some(s => s.kg > 0) ? '' : `<button class="pslink mitkg" data-a="mitkg" data-n="${i}">${e.mitkg ? 'Doch ohne Gewicht' : 'Mit Zusatzgewicht'}</button>`;
// Die nächste schwerere (hoch) oder leichtere (tief) Übung, die heute nicht schon dran ist
function stufe(id, r, da = []) { for (let x = U(id).ohne?.[r]; x; x = U(x).ohne?.[r]) if (!da.includes(x) && !S.uaus.includes(x)) return x; return null; }
const stufeFuer = (e, auch) => ['variante', 'leichter'].includes(e.art) && (auch || !e.saetze.some(s => s.ok)) ? stufe(e.id, e.art === 'variante' ? 'hoch' : 'tief', S.aktiv.ueb.map(x => x.id)) : null;
// Nach dem ersten Satz ist der Knopf nur noch blass, damit die Sätze darunter nicht hochrutschen
const stufenKnopf = (e, i) => { const id = stufeFuer(e, AB.offen(e)), acht = U(e.id).ohne?.acht; return (acht && L.letztes(alleW(), e.id, S.aktiv.id) ? `<p class="klein" style="margin-top:8px"><b>Wichtig:</b> ${esc(acht)}</p>` : '') + (id ? `<button class="knopf zwei kl stufe" data-a="variante" data-n="${i}" ${e.saetze.some(s => s.ok) ? 'disabled' : ''}>${e.art === 'variante' ? 'Ab jetzt' : 'Lieber'} ${esc(U(id).name)}</button>` : ''); };
// Hat die schwerere Übung in den letzten vier Wochen noch nicht geklappt, schickt die App nicht gleich wieder dorthin
const nochZuSchwer = (u, datum) => { const l = u.ohne?.hoch && L.letztes(alleW(), u.ohne.hoch); return !!l && L.abstand(l.datum, datum) <= 28 && l.saetze.every(s => s.w < 5); };
// Bestwert ohne Gerät: mehr Wiederholungen als je zuvor mit dem gleichen Gewicht
function mehrWdh(vor, jetzt) {
  const kg = jetzt.satz.kg || 0, meist = x => Math.max(0, ...x.saetze.filter(s => (s.kg || 0) === kg).map(s => s.w)), alt = Math.max(...vor.map(meist));
  return alt ? meist(jetzt) > alt : jetzt.v > Math.max(...vor.map(x => x.v)) + 0.01;
}
function stufenTafel(u) {
  const z = (id, t, text) => id ? `<li><button class="r" data-a="geraet" data-id="${id}">${fbild(id)}<span class="t">${esc(U(id).name)}<span>${t}</span></span>${sym('weiter', 's')}</button></li>` : text ? `<li class="r"><span class="t">${t}<span>${esc(text)}</span></span></li>` : '';
  return `<section class="block"><h2>Leichter oder schwerer</h2><ul class="liste">${z(u.ohne.tief, 'Leichter', u.ohne.weniger)}${z(u.ohne.hoch, 'Schwerer', u.ohne.mehr?.replace(/ jetzt\b/, ''))}</ul></section>`;
}
// Im neuen Plan: warum viele Wiederholungen reichen und was ohne Geräte zu kurz kommt. Die Grenzen sind die gleichen wie in planer.js.
function ohneGeraete(v, ziele, n, stufe) {
  const jung = JU.leicht(planAlter(), stufe), mind = k => { const i = ziele.findIndex(z => PL.ZIELE[z][1].includes(k)); return i < 0 ? n === 1 ? 2 : 4 : Math.min(jung ? PL.JUNG[stufe].mind : 99, n === 1 ? 4 : n === 2 && i ? 8 : 10); }, kurz = Object.keys(v).filter(k => v[k] < mind(k)).map(k => PL.TEILE[k][0]);
  return `<section class="block"><h2>Ohne Geräte</h2><div class="stapel">${kurz.length ? `<div class="hinweis warn">Zu kurz ${kurz.length === 1 ? 'kommt' : 'kommen'} in diesem Plan: ${kurz.join(', ')}.</div>` : ''}<p>Muskeln wachsen auch mit vielen Wiederholungen, etwa 10 bis 30 pro Satz. Hör erst auf, wenn nur noch wenige gehen. Für die reine Kraft sind schwere Gewichte besser.</p><p>Schaffst du überall die meisten Wiederholungen, schlägt dir die App eine schwerere Übung vor.</p>
    <p>Rücken und Bizeps sind so am schwierigsten zu treffen, die seitliche Schulter geht kaum. Am meisten hilft Rudern unter einem schweren, festen Tisch. Hast du keinen, tausch es gegen Rudern im Türrahmen.</p><a class="quelle leise klein" href="https://pubmed.ncbi.nlm.nih.gov/33433148/" target="_blank" rel="noopener noreferrer">Lopez und andere 2021: Leichte und schwere Gewichte im Vergleich</a></div></section>`;
}
/* Schnell für unterwegs: ganzer Körper, der eigene Plan bleibt dabei, wie er ist */
const schnellListe = datum => PL.schnell(UM, { aus: S.uaus, zuletzt: id => L.letztes(alleW(), id)?.datum, rat: p => vorschlagFuer(p, null, datum).art });
function ohneZuerst(datum, tage) {
  const l = schnellListe(datum), z = l.length ? [zeileKnopf('ohne-start', 'Ohne Geräte, ganzer Körper', `${mehrzahl(l.length, 'Übung', 'Übungen')}${dauerText(l, ', ')}`, `data-d="${datum}"`)] : [];
  return PS.am(S.pausen, datum) ? [...z, ...tage] : [...tage, ...z];
}
Object.assign(A, {
  'ohne-start': ({ d }) => { const datum = d || iso(); return starte(null, datum, undefined, { name: 'Ganzer Körper ohne Geräte', region: 'g', ueb: schnellListe(datum) }); },
  mitkg: ({ n }) => { const e = S.aktiv.ueb[n]; if (e.mitkg) delete e.mitkg; else e.mitkg = 1; sichere('aktiv'); zeichne(); },
  // Heute und im Plan zur schwereren oder leichteren Übung wechseln
  variante: ({ n }) => {
    const a = S.aktiv, e = a.ueb[n], id = stufeFuer(e); if (!id) return; const u = U(id), basis = { id, s: e.s, von: u.von, bis: u.bis, p: e.p }, l = planTag(a.tag)?.ueb, i = l ? l.findIndex(x => x.id === e.id) : -1, alt = l?.[i], drin = i >= 0 && !l.some(x => x.id === id), neu = { ...basis, ...SS.mit(alt) }; // Der Supersatz bleibt, heute und im Plan
    a.ueb[n] = neueUebung(id, { ...basis, ...SS.mit(e) }); sichere('aktiv'); if (drin) { l[i] = neu; sichere('plan'); } zeichne();
    toast(drin ? `Auch im Plan getauscht: ${u.name}` : `Heute: ${u.name}`, () => { if (S.aktiv === a) { a.ueb[a.ueb.findIndex(x => x.id === id)] = e; sichere('aktiv'); } if (drin && l.includes(neu)) { l[l.indexOf(neu)] = alt; sichere('plan'); } zeichne(); });
  },
});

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
// Lesefehler oder beschädigte Daten: vor allem nichts schreiben, sonst ersetzt ein leerer Stand die echten Einträge
function rettung() {
  V.not = true; alleZu(); $('#leiste').hidden = true;
  $('#inhalt').innerHTML = `<div class="stapel" style="padding-top:6vh"><h1>Deine Daten lassen sich nicht öffnen</h1><p>Sie liegen noch auf dem Handy. Schließ die App ganz und öffne sie neu. Klappt es dann immer noch nicht, speichere erst eine Sicherung und spiel danach eine ältere ein.</p><button class="knopf" data-a="neuladen">Noch einmal versuchen</button><button class="knopf zwei" data-a="sichern">Sicherung speichern</button><label class="knopf zwei">Sicherung einspielen<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label><button class="knopf leer" data-a="ansehen">Ohne Speichern ansehen</button><button class="knopf weg" data-a="alles-weg">Alle Daten löschen</button></div>`;
}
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
function neueVersion() { V.neuDa = true; zuruecknehmen = null; toastNeu('<span>Eine neue Version ist da.</span><button data-a="neuladen">Neu laden</button>', 'neu'); }
// Ganz oben in den Einstellungen: welche Version läuft, und ein fester Knopf, falls man den Hinweis verpasst hat
function versionZeile() {
  const n = V.neuDa; return `<div class="zeile versionz"><p><b class="zahl">Version ${VERSION}</b>${n ? '<br><small class="leise">Eine neue ist da. Deine Einträge bleiben.</small>' : ''}</p><button class="knopf ${n ? '' : 'zwei'} kl auto" data-a="${n ? 'neuladen' : 'version'}">${n ? 'Neu laden' : 'Update suchen'}</button></div>`;
}
// Fragt beim Server nach und lädt die neue Fassung, wenn es eine gibt
async function versionSuchen(d, el) {
  const knopf = t => { if (el) { el.disabled = true; el.textContent = t; } }; knopf('Sucht …');
  try {
    const neu = /training-([\d.]+)/.exec(await (await fetch(`sw.js?${Date.now()}`, { cache: 'no-store' })).text())?.[1]; if (!neu) throw Error('keine Version');
    if (neu === VERSION) { blatt(); return toast('Du hast schon die neueste Version.'); }
    knopf('Lädt …'); const a = await navigator.serviceWorker?.getRegistration(), w = a && (await a.update(), a.installing || a.waiting);
    if (w) await new Promise((ok, nein) => { const f = () => w.state === 'activated' ? ok() : w.state === 'redundant' && nein(Error('abgebrochen')); w.addEventListener('statechange', f); setTimeout(nein, 9e4, Error('zu lange')); f(); });
    if (a && !await caches.has(`training-${neu}`)) { blatt(); return toast('Die neue Version wird gerade verteilt. Versuch es in ein paar Minuten noch einmal.'); }
    try { sessionStorage.setItem('geladen', '1'); } catch { /* ohne Bestätigung */ } location.reload();
  } catch (e) { console.warn(e); blatt(); toast('Das hat nicht geklappt. Prüf dein Internet und versuch es noch einmal.'); }
}
