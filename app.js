import * as L from './logik.js';
import { UEBUNGEN, MUSKELN, REGIONEN, GRUPPEN, ARTEN, NAMENSHILFE } from './uebungen.js';
import { START_PLAN, HAEUFIG, MAHLZEITEN, STUECK } from './vorlagen.js';
import * as DB from './speicher.js';
import * as B from './bild.js';
import * as C from './coach.js';
import * as SU from './suppl.js';
import * as T from './steigerung.js';
import * as M from './momentum.js';
import * as K from './kalorien.js';
import * as AK from './aktiv.js';
import * as PL from './planer.js';
import * as BF from './befinden.js';
import * as NW from './naehrwerte.js';
import * as PS from './pause.js';
import { erklaerung } from './erklaerung.js';
import { koerperBild, FARBSTUFEN } from './koerper.js';

const VERSION = '2.3.0';
const { iso, fmt, zahl } = L;
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const neuId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sym = B.symbol, mehrzahl = (n, e, m) => `${fmt(n, 1)} ${n === 1 ? e : m}`;
const tonnen = (kg, x = '') => { const t = fmt(kg / 1000, 1); return kg >= 50 ? `, ${t} ${t === '1' ? 'Tonne' : 'Tonnen'}${x}` : ''; };

/* ==================== Zustand und Speicher ==================== */
const LEER = () => ({
  einst: { farbe: 'bunt', ton: true, wach: false, ziel: null, modus: null, auto: true, person: null, sicherung: null, weg: {} },
  plan: null, versch: {}, kg: [], eigen: [], off: {}, mahl: [], eplan: null, ueig: [], unotiz: {}, uaus: [], aktiv: null, merk: {},
  suppl: SU.leer(), pausen: [],
  akt: [], soll: [], zyk: { ...T.ZYKLUS0 }, gew: {}, kfa: [], check: null, verb: null,
});
const S = { ...LEER(), w: new Map(), f: new Map() };
const V = { tab: 'heute', plan: 'kalender', monat: iso().slice(0, 7), tag: iso(), essen: 'tagebuch', etag: iso(), pwt: L.wtag(iso()), verlauf: 'momentum', spanne: '3m', woche: L.montag(iso()), offen: 0, training: false, blatt: [], timer: null, gsuche: '', ggruppe: '' };
let UM = new Map(), BLS = new Map(), IDX = null; const suchIndex = () => IDX ||= L.index([...BLS.values()]); // wird erst bei der ersten Suche gebaut

function uebungenNeu() { UM = new Map([...UEBUNGEN, ...S.ueig].map(u => [u.id, u])); }
const U = id => UM.get(id) || { id, name: 'Unbekannte Übung', gruppe: 'ei', art: 'ges', prim: [], sek: [], schritt: 2.5, von: 8, bis: 12, pause: 120, hinweis: '' };
const voll = u => `${u.name} (${GRUPPEN[u.gruppe]})`;
const finde = n => n ? L.uebungFinden(n, [...UM.values()], NAMENSHILFE, voll) : null;
const alleW = () => [...S.w.values()];
const da = () => [...UM.values()].filter(u => !S.uaus.includes(u.id));

async function sichere(k, v = S[k]) {
  if (k !== 'aktiv') mSpeicher = null;
  try { await DB.schreibe(k, v); return true; } catch (e) { console.error(e); toast('Speichern hat nicht geklappt. Ist der Handyspeicher voll? Mach gleich eine Sicherung in den Einstellungen.'); return false; }
}
const sichereW = w => { S.w.set(w.id, w); return sichere(`w:${w.id}`, w); };
const sichereF = d => { const t = S.f.get(d); if (t?.length) return sichere(`f:${d}`, t); S.f.delete(d); return loesche(`f:${d}`); };
const loesche = k => DB.loesche(k).catch(e => { console.error(e); toast('Löschen hat nicht geklappt. Schließ die App ganz und versuch es noch einmal.'); });
let spaeter; const aktivBald = () => { clearTimeout(spaeter); spaeter = setTimeout(() => sichere('aktiv'), 350); };

function uebernimm(m) {
  Object.assign(S, LEER(), { w: new Map(), f: new Map() });
  for (const [k, v] of m) {
    if (k.startsWith('w:')) S.w.set(v.id, v); else if (k.startsWith('f:')) S.f.set(k.slice(2), v);
    else if (k === 'einst') S.einst = { ...S.einst, ...v, weg: { ...(v.weg || {}) } }; else if (k in S) S[k] = v;
  }
  S.suppl = SU.pruefe(S.suppl); S.pausen = PS.pruefe(S.pausen);
  uebungenNeu();
  // Bis Version 2.2 hatte der Zyklus eine eigene Woche Overreaching
  { const alt = !(S.zyk?.v >= 2); S.zyk = T.zyklusNeu(S.zyk); if (alt && m.size) sichere('zyk'); }
  // Aus Version 1: neues Farbschema und Ziel als Modus
  if (!(S.einst.v >= 2)) { if (S.einst.farbe === 'kreide') S.einst.farbe = 'bunt'; S.einst.modus ||= { mehr: 'aufbau', halten: 'halten', weniger: 'abnehmen' }[S.einst.person?.ziel] || 'reko'; S.einst.v = 2; if (m.size) sichere('einst'); }
  // Auch aus einer Sicherung: unter 18 kein Abnehmen, kein Ziel unter dem Minimum
  { const e = S.einst, z = e.ziel, p = e.person && { ...e.person, kg: kgJetzt() }, g = L.umsatzTeile(p || {})?.grund, n = g && Math.ceil(Math.min(g, K.mindestens(p)) / 10) * 10; if (p?.alter < 18 && e.modus === 'abnehmen') e.modus = 'halten'; if (z?.kcal < n) e.ziel = { ...z, kcal: n, k: z.k + Math.round((n - z.kcal) / 4) }; }
  // Bis Version 2.0 gab es statt der Schritte drei grobe Stufen
  if (S.einst.person?.alltag) { const { alltag, ...p } = S.einst.person; S.einst.person = { ...(alltag === 'gemischt' ? { schritte: 9500 } : alltag === 'schwer' ? { hart: true } : {}), ...p }; }
  V.frisch = !m.size;
  if (!S.plan) { S.plan = { seit: iso(), tage: START_PLAN.tage.map(t => ({ ...t, ueb: t.ueb.map(([id, s]) => { const u = U(id); return { id, s, von: u.von, bis: u.bis, p: u.pause }; }) })) }; sichere('plan'); }
  // Bis Version 2.1.0 waren die Satzpausen kürzer
  if (!(S.einst.v >= 3)) { S.plan = pausenNeu(S.plan); S.einst.v = 3; if (m.size) { sichere('plan'); sichere('einst'); } }
  document.documentElement.dataset.farbe = S.einst.farbe;
}
// Hebt nur Pausen an, die noch auf dem früheren Vorgabewert stehen. Von Hand geänderte bleiben.
const pausenNeu = plan => ({ ...plan, tage: plan.tage.map(t => ({ ...t, ueb: t.ueb.map(x => x.p > 0 && x.p === U(x.id).pauseAlt ? { ...x, p: U(x.id).pause } : x) })) });

/* ==================== Meldungen und Rückfragen ==================== */
let toastUhr, zuruecknehmen = null; const toastEl = $('#toast');
const toastZeigen = () => { const o = $('#blatt').open ? $('#blatt') : document.body; if (toastEl.parentNode !== o || toastEl !== o.lastElementChild) o.append(toastEl); toastEl.style.setProperty('--fuss', `${$('#blatt > footer')?.offsetHeight || 0}px`); };
function toast(t, undo) {
  const el = toastEl; zuruecknehmen = undo || null;
  el.innerHTML = `<span>${esc(t)}</span>${undo ? '<button data-a="undo">Rückgängig</button>' : ''}`; el.hidden = false;
  toastZeigen();
  clearTimeout(toastUhr); toastUhr = setTimeout(() => { el.hidden = true; zuruecknehmen = null; }, undo ? 6000 : 3500);
}
function frage(titel, text, ja, art = '', zwei = '') { // Antwort: true, false oder 'zwei' für den zweiten Weg
  return new Promise(ok => {
    const d = $('#frage');
    d.innerHTML = `<h2 id="frage-titel">${esc(titel)}</h2><p>${esc(text)}</p>${zwei ? `<div class="stapel"><button class="knopf ${art}" data-ja>${esc(ja)}</button><button class="knopf zwei" data-zwei>${esc(zwei)}</button><button class="knopf leer" data-nein>Abbrechen</button></div>` : `<div class="paar"><button class="knopf zwei" data-nein>Abbrechen</button><button class="knopf ${art}" data-ja>${esc(ja)}</button></div>`}`;
    const zu = v => { d.onclick = d.oncancel = null; if (d.open) d.close(); ok(v); };
    d.onclick = e => { if (e.target.closest('[data-ja]')) zu(true); else if (e.target.closest('[data-zwei]')) zu('zwei'); else if (e.target.closest('[data-nein]') || e.target === d) zu(false); };
    d.oncancel = e => { e.preventDefault(); zu(false); };
    d.showModal();
  });
}

/* ==================== Bausteine ==================== */
const punkt = t => t.endsWith('.') ? t : `${t}.`;
const breite = () => Math.max(260, Math.min(innerWidth, 560) - 32);
const segment = (a, w, l) => `<div class="segment">${l.map(([k, t]) => `<button data-a="${a}" data-w="${k}" aria-pressed="${k === w}">${t}</button>`).join('')}</div>`;
const chip = (a, w, t, an, x = '') => `<button class="chip" data-a="${a}" data-w="${esc(w)}" aria-pressed="${!!an}" ${x}>${t}</button>`;
const feld = (t, i, w, x = '') => `<label class="feld"><span>${t}</span><input data-i="${i}" value="${esc(w ?? '')}" ${x}></label>`;
const zahlfeld = (t, i, w, x = '') => feld(t, i, w == null ? '' : fmt(w, 2).replace(/\./g, ''), `inputmode="decimal" autocomplete="off" ${x}`);
const muskelText = u => u.prim.map(m => MUSKELN[m][0]).join(', ');
const ohneRir = u => ['zeit', 'cardio'].includes(u.art);
const uhrzeit = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const satzText = (u, s) => u.art === 'cardio' ? `${s.w} Min.${s.kg ? `, ${fmt(s.kg, 2)} km` : ''}` : u.art === 'zeit' ? `${s.w} s${s.kg ? ` mit ${fmt(s.kg, 2)} kg` : ''}` : u.art === 'zusatz' && !s.kg ? `${s.w} Wdh.` : `${fmt(s.kg || 0, 2)} × ${s.w}`;
const uebZeile = (u, a, x = '') => `<li><button class="r" data-a="${a}" data-id="${u.id}">${fbild(u.id)}<span class="t">${esc(u.name)}<span>${GRUPPEN[u.gruppe]}${u.prim.length ? `, ${muskelText(u)}` : ''}</span></span>${x || sym('weiter', 's')}</button></li>`;
const balken = (t, w, z, f) => `<div><div class="kopfz"><span>${t}</span><span class="z">${fmt(w)}${z ? ` von ${fmt(z)}` : ''} g</span></div><div class="spur"><i style="width:${z ? Math.min(100, w / z * 100) : 0}%;background:${f}"></i></div></div>`;
const MZ = { frueh: 'Frühstück', mittag: 'Mittagessen', abend: 'Abendessen', snack: 'Snacks' };
// Übliche Aufteilung des Tagesziels, nur als Orientierung
const MZANTEIL = { frueh: 0.25, mittag: 0.3, abend: 0.3, snack: 0.15 }, MZSYM = { frueh: 'sonnenauf', mittag: 'sonne', abend: 'mond', snack: 'apfel' };
const mzJetzt = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 10.5 ? 'frueh' : h < 15 ? 'mittag' : h < 17.5 ? 'snack' : 'abend'; };

/* ==================== Heute ==================== */
function wochenstand(mo) {
  const ws = alleW();
  // Was in Urlaub, Krankheit oder Pause fällt, ist frei. Wer trotzdem trainiert, hat es geschafft. Tage, an denen es den Plan noch nicht gab, sind nicht verpasst.
  return L.termine(S.plan, S.versch, mo).map(t => { const w = L.erledigt(ws, t.id, mo), frei = !w && !!PS.am(S.pausen, t.datum); return { ...t, w, frei, aus: t.aus || frei }; }).filter(t => t.w || !S.plan.seit || t.datum >= S.plan.seit);
}
function naechstes(ab) {
  for (let i = 0, mo = L.montag(ab); i < 3; i++, mo = L.plus(mo, 7)) { const t = wochenstand(mo).find(x => !x.aus && !x.w && x.datum >= ab); if (t) return t; }
  return null;
}
// Vor dem Start des Zyklus gab es noch keine Phasen, nachgetragene Trainings zählen dort normal
// Der Zyklus mit den Pausen darin: Freie Wochen zählen nicht mit, danach kommt der Wiedereinstieg
let pzSpeicher = null; // Neu gerechnet wird nur, wenn sich Pausen, Trainingstage, Plan oder der Tag geändert haben
const pausenBloecke = () => { if (!S.pausen.length) return []; const trainiert = alleW().filter(w => w.ende && !w.start0).map(w => w.datum), n = S.plan.tage.length, k = `${trainiert}|${n}|${iso()}`; if (pzSpeicher?.p !== S.pausen || pzSpeicher.k !== k) pzSpeicher = { p: S.pausen, k, b: PS.bloecke(S.pausen, { trainiert, n }) }; return pzSpeicher.b; }, zykMit = () => ({ ...S.zyk, pausen: pausenBloecke() });
const phaseAm = d => T.phase(S.zyk.start && L.montag(d) < S.zyk.start ? { an: false, pausen: pausenBloecke() } : zykMit(), d), kgJetzt = () => L.glatt(S.kg).at(-1)?.m ?? S.einst.person?.kg;
const reserveText = r => r === 0 ? 'Keine Wiederholung in Reserve' : `${r} in Reserve lassen`, phasenMarke = (art, nr) => `<span class="phase ${art}">${nr && !['einstieg', 'pause'].includes(art) ? `Woche ${nr}, ` : ''}${T.PHASEN[art].kurz}</span>`;
// Vorschlag für eine Übung aus dem Plan, passend zu Wochenphase, letzter Einheit und Gewichten am Gerät
function vorschlagFuer(p, tag, datum = iso(), ohne, form) {
  const u = U(p.id), ph = phaseAm(datum), f = BF.anpassen(ph, u, form), weg = f.weg && p.s > 2 ? 1 : 0, ref = T.bezug(alleW(), p.id, tag, datum, ohne);
  const v = T.vorschlag({ u, p: weg ? { ...p, s: p.s - 1 } : p, ref, ph: { ...ph, rir: f.rir, basis: ph.rir }, g: S.gew[p.id], koerper: kgJetzt() }), warum = form ? BF.grund(f, ph, form, weg) : '';
  if (weg) v.weg = 1; // Den Satz hat die App gestrichen, er fehlt im Momentum nicht
  // Bei Muskelkater oder müde: erst der Grund, dann was sich ändert
  if (warum) { if (f.rir > ph.rir) v.schon = true; v.text = `${warum}${!ref ? '' : v.art === 'weniger' ? ` Nimm ${fmt(v.saetze[0].kg, 2)} kg.` : v.schon && ['wdh', 'halten'].includes(v.art) ? ' Gleiches Gewicht, weniger Wiederholungen.' : ` ${v.text}`}`; if (v.schon && v.art === 'wdh') v.art = 'halten'; }
  return v;
}
function vorgabe(u, l) {
  const a = l[0]; if (!a) return ''; if (ohneRir(u)) return satzText(u, a); if (a.kg == null) return mehrzahl(l.length, 'Satz', 'Sätze');
  const w = l.filter(x => x.kg === a.kg).map(x => x.w), von = Math.min(...w), bis = Math.max(...w), t = von === bis ? `${von}` : `${von}–${bis}`; return u.art === 'zusatz' && !a.kg ? `${t} Wdh.` : `${fmt(a.kg, 2)} × ${t}`;
}
const RICHTUNG = { mehr: 'auf', stufe: 'auf', limit: 'auf', wdh: 'auf', weniger: 'ab', deload: 'ab' };
// 3D-Vorschaubild, wird erst gezeichnet, wenn es zu sehen ist
const fbild = (id, k = 'fbild', ton = '') => String(id).startsWith('ei-') ? (k === 'fbild' ? `<span class="fbild leer">${sym('hantel')}</span>` : '') : `<img class="${k}" data-figur="${id}" data-ton="${ton}" style="--f:${B.FIGURTON[regionVon(U(id))]}" alt="" src="${bildCache.get(`${id}|${k}|${ton}`) || LEERBILD}">`;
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
async function filmStart(id) {
  const c = $('.buehne canvas'); if (!c || c.dataset.an) return; c.dataset.an = 1; const u = U(id), E = erklaerung(id);
  try { const F = await figuren(); if (!c.isConnected) return; filmStopp(); film = F.abspielen(c, id, u, B.FIGURTON[regionVon(u)], { beiTeil: (t, rund) => { const w = $('.buehne .wort'); if (w && E) w.textContent = rund ? E.hin : [E.hin, 'Kurz halten', E.zurueck, 'Kurz halten'][t]; }, beiEnde: () => { const k = $('[data-a=film-an]'); if (k) k.innerHTML = sym('spielen', 's'); } }); } catch (e) { console.warn(e); film = null; }
  if (!film) c.closest('.buehne').outerHTML = koerperKlein(u); else $('[data-a=film-an]').innerHTML = sym(film.spielt() ? 'pause' : 'spielen', 's');
}
const koerperKlein = u => { const v = Object.fromEntries([...u.prim.map(m => [m, 6]), ...u.sek.map(m => [m, 2.2])]); return `<div class="koerper">${koerperBild(v, {})}</div>`; };
function heute() {
  const h = iso(), st = wochenstand(L.montag(h)), dran = st.find(t => t.datum === h && !t.aus && !t.w), fertig = alleW().find(w => w.ende && !w.start0 && w.datum === h), ph = phaseAm(h), an = S.zyk.an && S.zyk.start || ph.art === 'einstieg', pz = PS.am(S.pausen, h);
  const erster = alleW().reduce((a, w) => w.ende && !w.start0 && w.datum < a ? w.datum : a, '9999'), offen = ph.b ? [] : st.filter(t => t.datum < h && t.datum >= erster && !t.aus && !t.w), next = naechstes(dran ? L.plus(h, 1) : h), g = gewaehlt(h), karte = tagKarte(g, h, dran);
  let k;
  if (S.aktiv) k = held(S.aktiv.region, S.aktiv.ueb[Math.max(0, V.offen)]?.id, `<h1>${esc(S.aktiv.name)} läuft</h1><p class="leise">${aktivStand()}</p>`, '<button class="knopf" data-a="fortsetzen">Weiter trainieren</button>');
  else if (pz) k = auszeitHeld(pz, h, fertig);
  else if (dran) {
    const v = dran.t.ueb.map(p => ({ p, u: U(p.id), v: vorschlagFuer(p, dran.id, h) })), sz = v.reduce((a, x) => a + x.v.saetze.length, 0);
    k = held(dran.t.region, dran.t.ueb[0]?.id, `${an ? phasenMarke(ph.art, ph.nr) : ''}<h1>${esc(dran.t.name)}</h1><p class="leise">${mehrzahl(dran.t.ueb.length, 'Übung', 'Übungen')}, ${mehrzahl(sz, 'Satz', 'Sätze')}.<br>${reserveText(ph.rir)}</p>`, `<button class="knopf" data-a="starten" data-id="${dran.id}">Training starten</button>
      ${dran.t.alt > L.wtag(h) ? `<button class="knopf zwei" data-a="legen" data-id="${dran.id}" data-w="${dran.t.alt}">Auf ${L.TAGE[dran.t.alt]} legen</button>` : `<button class="knopf zwei" data-a="verschieben" data-id="${dran.id}" data-mo="${L.montag(h)}">Verschieben</button>`}${auszeitKnopf(h)}
      <ul class="uebersicht">${v.map(({ u, v: x }) => `<li><span>${esc(u.name)}</span><span class="z">${['mehr', 'weniger'].includes(x.art) ? sym(RICHTUNG[x.art], 's') : ''}${vorgabe(u, x.saetze)}</span></li>`).join('')}</ul>`);
  } else k = held(fertig ? 'fertig' : 'ruhe', null, `${an && !fertig ? phasenMarke(ph.art, ph.nr) : ''}<h1>${fertig ? 'Training geschafft' : 'Heute ist Ruhetag'}</h1><p class="leise">${fertig ? `${esc(fertig.name)}, ${mehrzahl(satzZahl(fertig), 'Satz', 'Sätze')}. ` : ''}${next ? `Als Nächstes: ${esc(next.t.name)} ${next.datum === h ? 'heute' : L.abstand(h, next.datum) === 1 ? 'morgen' : L.abstand(h, next.datum) > 6 ? `am ${L.tagMonat(next.datum)}` : `am ${L.TAGE[L.wtag(next.datum)]}`}`.replace(/\.?$/, '.') : 'Diese Woche ist nichts mehr geplant.'}</p>`, `<button class="knopf zwei" data-a="wahltraining">${fertig ? 'Noch ein Training starten' : 'Trotzdem trainieren'}</button>${auszeitKnopf(h)}`);
  const naechste = !S.aktiv && !dran && next && (!pz || pz.bis) ? `<section class="tafel" style="margin-top:12px"><div class="zeile"><h2>${esc(next.t.name)}</h2><span class="marke">${L.abstand(h, next.datum) === 1 ? 'morgen' : `${L.TAGE[L.wtag(next.datum)]}${L.abstand(h, next.datum) > 6 ? `, ${L.tagMonat(next.datum)}` : ''}`}</span></div><div class="streifen">${next.t.ueb.map(p => { const u = U(p.id); return `<button data-a="geraet" data-id="${p.id}">${fbild(p.id)}<b>${vorgabe(u, vorschlagFuer(p, next.id, next.datum).saetze)}</b><span>${esc(u.name)}</span></button>`; }).join('')}</div></section>` : '';
  return `<div class="kopf"><p class="leise">${L.langDatum(h)}</p><button class="rund" data-a="blatt" data-w="einstellungen" aria-label="Einstellungen">${sym('regler')}</button></div>${supplTafel(h, true)}
    ${wocheOben(h)}
    ${karte ? '' : zyklusFrage(ph) + einstiegTafel(ph)}${S.aktiv || !karte ? k : ''}${karte}${karte && gleich(g, next) ? '' : naechste}
    ${offen.length && !S.aktiv && !gleich(g, offen[0]) ? `<div class="hinweis warn" style="margin-top:12px">${esc(offen[0].t.name)} vom ${L.TAGE[L.wtag(offen[0].datum)]} ist noch offen.<div class="paar"><button class="knopf zwei kl" data-a="nachholen" data-id="${offen[0].id}">Heute nachholen</button><button class="knopf leer kl" data-a="auslassen" data-id="${offen[0].id}" data-mo="${L.montag(h)}">Auslassen</button></div></div>` : ''}
    <div style="margin-top:12px">${serienTafel(h)}${tippTafel(h)}${momentumKurz(h)}${essenKurz(h)}${supplTafel(h)}${aktivKurz(h)}${gewichtKurz(h)}</div>${einrichten()}${sicherungHinweis()}`;
}
const held = (art, id, text, unten) => `<section class="held ${{ r: 'g' }[art] || art}">${B.scheibeGross()}${id ? fbild(id, 'heldbild', art === 'g' || art === 'r' ? '#1c5fff' : '#ffd23f') : ''}<div class="heldtext">${text}</div>${unten}</section>`;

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
function wochenText(l, mo, h, kurz) {
  const alles = l.filter(x => x.t), p = alles.filter(x => !x.frei), frei = alles.length - p.length, n = p.filter(x => x.w).length, extra = l.length - alles.length, dazu = (extra ? `, dazu&nbsp;${extra}&nbsp;extra` : '') + (frei ? `, ${frei}&nbsp;frei` : ''), alle = mehrzahl(extra, 'Training', 'Trainings');
  if (!kurz) return p.length ? `${n} von ${mehrzahl(p.length, 'Training', 'Trainings')} diese Woche${dazu}` : extra ? `${alle} diese Woche geschafft` : frei ? 'Diese Woche hast du frei' : 'Diese Woche ist kein Training mehr geplant';
  return `${mo === L.montag(h) ? 'Diese Woche' : wochenDatum(mo, h)}: ${mo > h ? `${p.filter(x => !x.aus).length || 'nichts'}&nbsp;geplant` : p.length ? `${n}&nbsp;von&nbsp;${p.length}${dazu}` : !extra ? frei ? 'frei' : 'kein Training' : extra > AK.sollAm(S.soll, mo) ? alle : `${extra}&nbsp;von&nbsp;${AK.sollAm(S.soll, mo)}`}`;
}
function wocheOben(h) {
  const v = wahlJetzt(h), diese = L.montag(h), mo = v?.mo || diese, l = scheibenVon(mo, h);
  const pfeil = (w, t, geht) => `<button class="rund" data-a="hwoche" data-w="${w}" aria-label="${t}" aria-describedby="wstand" ${geht ? '' : 'disabled'}>${sym(w < 0 ? 'zurueck' : 'weiter')}</button>`;
  return `${B.wochenhantel(l.map(x => ({ id: esc(x.id), kurz: L.KURZ[L.wtag(x.d)], region: x.region, lage: x.lage, an: x.id === v?.id, name: esc(`${mo === diese ? L.TAGE[L.wtag(x.d)] : L.langDatum(x.d)}, ${x.name}, ${LAGE[x.lage]}`) })))}
    <div class="wzeile"><p class="leise" id="wstand" tabindex="-1">${wochenText(l, mo, h, !!v)}</p>${v ? '<button class="knopf zwei kl" data-a="hheute">Heute</button>' : ''}${pfeil(-1, 'Woche zurück', mo > L.montag(ersterTag(h)))}${pfeil(1, 'Woche vor', mo <= diese)}</div>${mo !== diese && !gewaehlt(h) && !S.aktiv ? '<h2 class="wheute">Heute</h2>' : ''}`;
}
const besterSatz = (w, e) => { const u = U(e.id), s = L.verlauf([w], u, S.kg)[0]?.satz || e.saetze.find(x => x.ok); return s ? satzText(u, s) : ''; };
// Die große Karte zur gewählten Scheibe. Für das laufende Training und das, was heute dran ist, gibt es sie schon.
function tagKarte(x, h, dran) {
  if (!x || x.lage === 'laeuft' || x.id === dran?.id && x.lage === 'heute' && !S.aktiv) return '';
  const nb = t => t.replace(/(\d\.?) /g, '$1&nbsp;'), tag = nb(L.langDatum(x.d)), marke = (t, y = '') => `<span class="phase stand">${y}${t}</span>`, knopf = (a, t, z = '', mehr = '') => `<button class="knopf ${z}" data-a="${a}" data-id="${esc(x.id)}" data-mo="${x.mo}" ${mehr}>${t}</button>`, start = (...k) => S.aktiv ? '' : knopf(...k);
  const zeilen = l => `<ul class="uebersicht">${l.map(([u, t]) => `<li><span>${esc(u.name)}</span><span class="z">${t}</span></li>`).join('')}</ul>`;
  if (x.w) {
    const w = x.w, to = L.tonnage(w, UM), l = w.ueb.map(e => [U(e.id), besterSatz(w, e)]).filter(y => y[1]);
    return held(x.region, w.ueb[0]?.id, `${marke('geschafft', sym('haken', 's'))}<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${nb(`${w.nach || w.alt ? '' : `${dauer(w)}, `}${mehrzahl(satzZahl(w), 'Satz', 'Sätze')}.`)}${to ? `<br>${fmt(to)}&nbsp;kg bewegt.` : ''}</p>`, `<button class="knopf" data-a="training" data-id="${esc(w.id)}">Ansehen</button>${l.length ? `<h3>Beste Sätze</h3>${zeilen(l)}` : ''}`);
  }
  if (x.lage === 'frei') { const p = PS.am(S.pausen, x.d); return held('ruhe', null, `<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>Frei, du ${x.d < h ? 'warst' : 'bist'} ${PS.ARTEN[p.art].war}.</p>`, `<button class="knopf zwei" data-a="auszeit" data-id="${p.id}">${PS.ARTEN[p.art].als} ändern</button>${x.d < h ? start('starten', 'Nachtragen', 'zwei', `data-d="${x.d}"`) : start('starten', 'Trotzdem trainieren', 'zwei')}`); }
  if (x.lage === 'nicht' || x.lage === 'aus') return held('ruhe', null, `<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${x.lage === 'aus' ? 'Ausgelassen.' : 'Nicht gemacht.'}</p>`, x.mo < L.montag(h) ? start('starten', 'Nachtragen', 'zwei', `data-d="${x.d}"`) : knopf('verschieben', 'Wieder einplanen', 'zwei'));
  const offen = x.lage === 'offen', bald = x.mo > h, d = offen ? h : x.d, ph = phaseAm(d), v = x.t.ueb.map(p => [U(p.id), vorschlagFuer(p, x.id, d)]);
  return held(x.region, x.t.ueb[0]?.id, `${S.zyk.an && S.zyk.start || ph.b ? phasenMarke(ph.art, ph.nr) : ''}${offen ? marke('noch offen') : ''}<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${nb(`${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}, ${v.reduce((a, y) => a + y[1].saetze.length, 0)} Sätze.`)}<br>${reserveText(ph.rir)}</p>`,
    `${offen ? start('nachholen', 'Heute nachholen') + knopf('auslassen', 'Auslassen', 'zwei') : start('starten', x.d === h ? 'Training starten' : 'Jetzt starten') + knopf('verschieben', 'Verschieben', 'zwei')}${bald && !S.aktiv ? '<p class="leise klein">Startest du es heute, zählt es für diese Woche.</p>' : ''}${zeilen(v.map(([u, y]) => [u, `${['mehr', 'weniger'].includes(y.art) ? sym(RICHTUNG[y.art], 's') : ''}${vorgabe(u, y.saetze)}`]))}`);
}
// Nach dem Zeichnen bleibt der Fokus, wo er war, damit Vorleser nicht an den Anfang springen
function waehle(mo, id, fokus) {
  V.wahl = id || mo !== L.montag(iso()) ? { mo, id, d: iso(), a: S.aktiv?.id || '' } : null; zeichne();
  const e = $$('.wochenhantel button, .wzeile > *').find(e => fokus(e) && !e.disabled); e?.focus({ preventScroll: true }); if (e?.closest('.viele')) e.scrollIntoView({ block: 'nearest', inline: 'center' });
}

/* ---------- Momentum ---------- */
let mSpeicher = null;
const mKontext = (datum = iso()) => ({ ws: alleW(), plan: S.plan, map: UM, zyklus: zykMit(), versch: S.versch, gewichte: S.kg, modus: S.einst.modus, datum, heuteOffen: datum === iso() });
const momentumJetzt = () => { const k = iso(); if (mSpeicher?.k !== k) mSpeicher = { k, m: M.momentum(mKontext()) }; return mSpeicher.m; };
const AMPELWORT = { gruen: 'stark', gelb: 'geht noch mehr', rot: 'zu wenig', grau: 'noch keine Daten' };
const mRinge = (m, g = 82) => `<div class="dreier">${[['Volumen', m.volumen.wert], ['Progression', m.progression.wert], ['Gewicht', m.gewicht.wert]].map(([t, w]) => `<span>${B.ring(w, { g, s: 9, f: B.AMPEL[M.ampel(w)], mitte: w ?? '–' })}${t}</span>`).join('')}</div>`;
function momentumKurz() {
  const m = momentumJetzt(); if (m.volumen.wert == null && m.progression.wert == null) return '';
  return `<button class="tafel" data-a="momentum" aria-label="Momentum ansehen, ${m.wert} von 100"><span class="zeile"><h2>Momentum</h2><span class="gross" style="font-size:34px;color:${B.AMPEL[M.ampel(m.wert)]}">${m.wert}</span>${sym('weiter', 's')}</span>${mRinge(m)}</button>`;
}

/* ---------- Empfehlungen ---------- */
const checkErster = () => S.einst.zielSeit || [...S.f.keys()].sort()[0], checkFaellig = h => S.einst.auto !== false && S.einst.ziel && [...S.f.keys()].filter(d => d < h).length >= 5 && PS.checkAb(S.pausen, h) == null && K.checkinFaellig(S.check, h, checkErster());
function tipps(h) {
  if (PS.am(S.pausen, h)) return []; // in Urlaub, Krankheit und Pause mahnt nichts
  const l = [], z = zielAm(h), s = tagesSumme(h), g = L.glatt(S.kg).at(-1), p = S.einst.person;
  if (checkFaellig(h)) l.push(['gruen2', 'ziel', 'Zeit für den Wochen-Check-in', 'Die App vergleicht Essen und Gewicht und passt dein Ziel an.', '<button class="knopf kl auto" data-a="blatt" data-w="checkin">Ansehen</button>']);
  if (z && s.kcal > 0 && new Date().getHours() >= 15 && z.e - s.e > 25) { const q = BLS.get('M713100'), r = z.e - s.e; l.push(['blau2', 'besteck', `Noch ${fmt(r)} g Eiweiß bis zum Ziel`, q ? `Zum Beispiel ${fmt(Math.min(500, Math.round(r / 2 / q.p.e * 10) * 10))} g Magerquark, dann fehlt nur noch die Hälfte.` : 'Quark, Skyr, Hähnchen oder Eier helfen am schnellsten.', '']); }
  if (S.kg.length ? L.abstand(g.d, h) >= 3 : z) l.push(['gelb2', 'waage', 'Morgen früh wiegen', `${g ? `Dein letzter Eintrag ist ${L.abstand(g.d, h)} Tage alt. ` : ''}Mit drei Einträgen pro Woche treffen Ziel und Momentum genauer.`, '']);
  const m = momentumJetzt(), w = m.volumen.gruppen.filter(x => x.wert != null && x.wert < 80 && x.soll - x.ist >= 2).sort((a, b) => a.wert - b.wert)[0];
  if (w && !m.volumen.fehlt.length) l.push(['rot2', 'hantel', `${w.name}: ${fmt(w.soll - w.ist, 1)} Sätze zu wenig`, `In den letzten 7 Tagen waren es ${fmt(w.ist, 1)} von ${fmt(w.soll, 1)}.`, '']);
  const x = m.progression.uebungen.find(y => y.steht); if (x) l.push(['gelb2', 'verlauf', `${x.name} steht seit drei Wochen`, 'Tausch das Gerät oder nimm einen Satz mehr dazu.', '']);
  if (z && p?.cm && S.kg.length) { const e = empfehlung(); if (e.modus !== S.einst.modus && !abgelehnt(e.modus)) l.push(['gruen2', 'ziel', `Passender wäre: ${K.MODI[e.modus].name}`, e.text, '<button class="knopf zwei kl auto" data-a="blatt" data-w="ziel">Ziel ansehen</button>']); }
  if (z && p?.cm && kfaFehlt()) l.push(['gelb2', 'figur', 'Körperfett schätzen', 'Ein Blick in den Spiegel reicht. Damit weiß die App besser, wann Aufbau oder Abnehmen dran ist.', kfaKnopf('')]);
  return l;
}
const tippTafel = h => { const l = S.einst.tipps === false ? [] : tipps(h).slice(0, 3); return l.length ? `<section class="tafel"><h2>Empfehlungen</h2>${l.map(([f, i, t, x, k]) => `<div class="tipp" style="--f:var(--${f})"><i>${sym(i, 's')}</i><div><b>${esc(t)}</b><p>${esc(x)}</p>${k}</div></div>`).join('')}</section>` : ''; };
const kgAm = d => { const g = L.glatt(S.kg), n = g.length ? g.reduce((a, b) => Math.abs(L.abstand(b.d, d)) < Math.abs(L.abstand(a.d, d)) ? b : a) : null; return n && Math.abs(L.abstand(n.d, d)) <= 14 ? n.m : null; };
const kfaJetzt = () => K.kfaHeute(S.kfa, iso(), kgJetzt(), kgAm, S.einst.person?.g), phaseSeit = () => S.einst.modusSeit || S.einst.zielSeit;
const phasenWochen = () => phaseSeit() ? Math.floor(L.abstand(phaseSeit(), iso()) / 7) : 0;
// Einen abgelehnten Wechsel schlägt die App erst nach vier Wochen wieder vor. Wer beim Halten bleiben will, wird nicht mehr gefragt.
const abgelehnt = m => S.einst.nein?.m === m && (S.einst.nein.immer || L.abstand(S.einst.nein.d, iso()) < 28);
const empfehlung = () => { const p = S.einst.person || {}, m = momentumJetzt(); return K.empfehleModus({ modus: S.einst.modus, vorher: S.einst.vorher, kg: kgJetzt(), cm: p.cm, alter: p.alter, g: p.g, kfa: kfaJetzt(), wochen: phasenWochen(), progression: m.progression.wert }); };

const satzZahl = w => w.ueb.reduce((a, e) => a + e.saetze.filter(s => s.ok).length, 0);
function aktivStand() { const a = S.aktiv, g = a.ueb.reduce((x, e) => x + e.saetze.length, 0); return `${satzZahl(a)} von ${g} Sätzen erledigt`; }
function einrichten() {
  const w = S.einst.weg, l = [
    !w.planer && !S.plan.wunsch && !alleW().length && ['planer', 'Trainingsplan nach Wunsch', 'Deine Tage und Schwerpunkte, den Rest macht die App'],
    !(S.einst.ziel && S.einst.person?.alter && S.einst.person.schritte) && !w.ziel && ['ziel', S.einst.ziel ? S.einst.person?.alter ? 'Schritte eintragen' : 'Alter und Schritte eintragen' : 'Kalorienziel ausrechnen', S.einst.ziel ? 'Nötig für Verbrauch und den Wechsel zwischen Aufbau und Abnehmen' : 'Größe, Gewicht und Ziel eintragen'],
    !S.zyk.start && S.zyk.an && !w.zyklus && ['zyklus', 'Wochenphasen festlegen', 'Vier Wochen Aufbau, dann Peak Week und Deload'],
    !Object.keys(S.gew).length && !w.gewichte && ['gewichte', 'Gewichte der Geräte eintragen', 'Schritte und höchstes Gewicht, für genaue Vorschläge'],
    !w.alt && !alleW().some(x => x.alt || x.start0) && ['alt', 'Bisherige Daten übernehmen', 'Aus Screenshots, als Startgewichte oder als Tabelle'],
    !w.suppl && !S.suppl.l.length && ['suppl', 'Supplemente aussuchen', 'Kreatin, Eisen und mehr, dann täglich hier abhaken'],
    !w.geraete && ['geraete', 'Geräte prüfen', 'Ausblenden, was es in deinem Studio nicht gibt'],
  ].filter(Boolean);
  return l.length ? `<section class="block"><h2>Noch einrichten</h2><ul class="liste">${l.map(([k, t, u]) => `<li class="r"><button class="t" data-a="einrichten" data-w="${k}">${t}<span>${u}</span></button><button class="rund" data-a="weglassen" data-w="${k}" aria-label="${t} ausblenden">${sym('kreuz', 's')}</button></li>`).join('')}</ul></section>` : '';
}
function sicherungHinweis() {
  if (alleW().filter(w => !w.start0).length < 4 || (S.einst.sicherung && L.abstand(S.einst.sicherung, iso()) < 30)) return '';
  return `<div class="hinweis warn block">Deine Daten liegen nur auf diesem Handy. ${S.einst.sicherung ? 'Die letzte Sicherung ist über 30 Tage alt.' : 'Es gibt noch keine Sicherung.'}<button class="knopf zwei kl" data-a="sichern">Jetzt sichern</button></div>`;
}
// Fehlt einem Eintrag ein Wert, hilft die Quelle aus, aus der er stammt. Gespeichert wird das nicht.
const werteVon = e => NW.ergaenzt(e.p, e.q === 'bls' ? BLS.get(e.ref)?.p : e.q === 'off' ? S.off[e.ref]?.p : e.q === 'eigen' ? S.eigen.find(x => x.id === e.ref || x.code && x.code === e.ref)?.p : null);
const tagesSumme = d => L.addiere((S.f.get(d) || []).map(e => L.naehr(werteVon(e), e.g)));
/* ---------- Aktivitäten und Serien ---------- */
const aktAm = d => AK.amTag(d, { akt: S.akt, ws: alleW(), kg: kgJetzt(), modus: S.einst.modus, alter: S.einst.person?.alter }), bonus = d => AK.gutschrift(aktAm(d));
// Wer richtig krank ist, bekommt kein Defizit: Dann gilt der Verbrauch als Ziel, danach wieder das alte
const krankGrund = d => { const z = S.einst.ziel; if (!z || S.einst.modus !== 'abnehmen' || !PS.am(S.pausen, d)?.schwer) return z; const v = startKcal({ ...S.einst.person, kg: kgJetzt() }) || z.kcal / 0.85; return AK.zielMit(z, Math.max(0, Math.round((v - z.kcal) / 10) * 10)); };
const zielAm = d => AK.zielMit(krankGrund(d), bonus(d));
const aktZeile = a => `${AK.ARTEN[a.art][0]}, ${mehrzahl(a.min, 'Minute', 'Minuten')}`;
const bonusText = d => { const l = aktAm(d), b = AK.gutschrift(l); return (krankGrund(d) !== S.einst.ziel ? `<p class="bonus">${sym('fieber', 's')}<span>${PS.REGELN.essen.schwer}</span></p>` : '') + (S.einst.ziel && b ? `<p class="bonus">${sym('berg', 's')}<span>${fmt(b)} kcal mehr durch ${esc(l.map(a => AK.ARTEN[a.art][0]).join(', '))}</span></p>` : ''); };
// Merkt sich, ab wann wie viele Trainings geplant waren
function sollMerken(h = iso()) { const s = AK.sollNeu(S.soll, S.plan, h, !alleW().some(w => w.ende && !w.start0)); if (s !== S.soll) { S.soll = s; sichere('soll'); } }
function serien(h) {
  sollMerken(h);
  // Freie Trainings dieser Woche. Hatte die Woche einen anderen Plan, wird nach Tagen gerechnet.
  const frei = m => { if (!S.pausen.length) return 0; const n = AK.sollAm(S.soll, m), t = L.termine(S.plan, S.versch, m); return t.length === n ? t.filter(x => PS.am(S.pausen, x.datum)).length : Math.ceil(n * PS.freieTage(S.pausen, m, L.plus(m, 6)) / 7); };
  return { essen: AK.essenSerie(d => !!S.f.get(d)?.length, h, d => !!PS.am(S.pausen, d)), training: AK.trainingSerie(alleW(), S.soll, h, S.akt, frei) };
}
const flamme = (n, e, m, text, k = '') => `<div class="serie ${n ? 'an' : ''} ${k}">${sym('flamme')}<div><b>${mehrzahl(n, e, m)}</b><small>${text}</small></div></div>`;
function serienTafel(h) {
  const { essen: e, training: n } = serien(h), pz = PS.am(S.pausen, h), offen = !S.f.get(h)?.length && !pz;
  if (S.einst.flammen === false) return ''; // gezählt wird weiter
  return `<section class="tafel serien" aria-label="Am Stück geschafft">${flamme(e, 'Tag', 'Tage', !e ? pz ? 'Essen eingetragen' : 'Trag heute Essen ein' : offen ? 'Essen, heute noch offen' : e > 1 ? 'am Stück Essen eingetragen' : 'Essen eingetragen')}${flamme(n, 'Training', 'Trainings', !n ? 'Das nächste zählt sofort' : n > 1 ? 'am Stück geschafft' : 'geschafft')}</section>`;
}
// Nach dem Beenden steht oben im Blatt einmal die neue Zahl, wenn das Training die Flamme größer gemacht hat
function flammeNeu(p = V.blatt.at(-1)) {
  if (V.flamme != null) { const n = serien(iso()).training; p.flamme = n > V.flamme ? n : 0; V.flamme = null; }
  return p.flamme && S.einst.flammen !== false ? flamme(p.flamme, 'Training', 'Trainings', p.flamme > 1 ? 'am Stück geschafft' : 'geschafft, deine Flamme brennt', 'neu') : '';
}
const aktivKurz = h => { const l = aktAm(h), b = AK.gutschrift(l); return `<section class="tafel zeile"><div><h2>Aktivität</h2><p class="leise">${l.length ? `${esc(l.map(aktZeile).join('. '))}${S.einst.ziel && b ? `. ${fmt(b)} kcal mehr zu essen` : ''}` : 'Skifahren, Laufen, Fußball und mehr'}</p></div><button class="knopf zwei kl auto" data-a="blatt" data-w="aktiv">Eintragen</button></section>`; };
function vCardio() {
  const h = iso(), wo = Array.from({ length: 8 }, (_, i) => { const mo = L.plus(L.montag(h), -7 * i); return { mo, l: Array.from({ length: 7 }, (_, j) => aktAm(L.plus(mo, j))).flat() }; }), w = wo[0].l, m = AK.whoMinuten(w), jung = S.einst.person?.alter < 18, alt = wo.flatMap(x => x.l).sort((a, b) => a.d < b.d ? 1 : -1), max = Math.max(150, ...wo.map(x => AK.whoMinuten(x.l)));
  return `<section class="tafel"><div class="mitring">${B.ring(jung ? 0 : m / 150 * 100, { g: 84, s: 9, f: 'var(--gruen2)', mitte: `${fmt(m)}<small>Min.</small>` })}<div class="t"><b>Diese Woche</b><p class="leise klein">${jung ? 'Unter 18 empfiehlt die WHO im Schnitt eine Stunde Bewegung am Tag, Schule und Wege zählen mit.' : `${m >= 150 ? 'Geschafft: ' : ''}Die WHO empfiehlt 150 Minuten Ausdauer pro Woche. Anstrengende Minuten zählen doppelt.`}</p></div></div></section>
    <button class="knopf" style="margin:14px 0" data-a="blatt" data-w="aktiv">Aktivität eintragen</button>
    ${alt.length ? `<section class="block"><h2>Letzte acht Wochen</h2>${[...wo].reverse().map(x => { const v = AK.whoMinuten(x.l); return `<div class="cwoche"><span>${L.tagMonat(x.mo)}</span><div class="spur"><i style="width:${v / max * 100}%;background:var(--gruen2)"></i></div><span class="z">${fmt(v)} Min.</span></div>`; }).join('')}</section>
    <section class="block"><h2>Einträge</h2><ul class="liste">${alt.slice(0, 30).map(a => `<li class="r"><span class="t">${esc(AK.ARTEN[a.art][0])}<span>${L.langDatum(a.d)}, ${fmt(a.min)} Min.${a.auto ? ', aus dem Training' : ''}</span></span><span class="w">${fmt(a.kcal)}<small>kcal</small></span>${a.auto ? '' : `<button class="rund" data-a="akt-weg" data-id="${a.id}" aria-label="${esc(AK.ARTEN[a.art][0])} löschen">${sym('kreuz', 's')}</button>`}</li>`).join('')}</ul></section>` : '<p class="leise">Hier landet alles neben dem Krafttraining. Cardiogeräte aus deinem Trainingsplan zählen von selbst mit.</p>'}`;
}
function essenKurz(h) {
  return `<section class="tafel"><div class="zeile"><h2>Essen heute</h2>${S.einst.ziel ? `<span class="marke">${K.MODI[krankGrund(h) !== S.einst.ziel ? 'halten' : S.einst.modus]?.name || ''}</span>` : ''}</div>${kalorien(tagesSumme(h), zielAm(h))}${bonusText(h)}<div class="paar" style="margin-top:16px"><button class="knopf zwei kl" data-a="scannen">${sym('scan', 's')}Scannen</button><button class="knopf zwei kl" data-a="suchen">${sym('lupe', 's')}Suchen</button></div></section>`;
}
function kalorien(s, z) {
  const r = z ? z.kcal - s.kcal : 0, zuviel = z && s.kcal > z.kcal * 1.1;
  return `<div class="energie">${B.ring(z ? s.kcal / z.kcal * 100 : 0, { g: 124, s: 12, f: zuviel ? 'var(--gelb2)' : 'var(--gruen2)', mitte: `${z ? fmt(Math.abs(r)) : fmt(s.kcal)}<small>kcal ${z ? (r >= 0 ? 'übrig' : 'darüber') : 'gegessen'}</small>` })}
    <div class="balken">${balken('Eiweiß', s.e, z?.e, 'var(--blau)')}${balken('Kohlenhydrate', s.k, z?.k, 'var(--gelb)')}${balken('Fett', s.f, z?.f, 'var(--rot)')}</div></div>${z ? `<p class="leise klein" style="margin-top:12px">${fmt(s.kcal)} von ${fmt(z.kcal)} kcal gegessen</p>` : ''}`;
}
function gewichtKurz(h) {
  const g = L.glatt(S.kg).at(-1), l = L.glatt(S.kg).filter(x => L.abstand(x.d, h) <= 60).map(x => ({ d: x.d, v: x.m }));
  return `<section class="tafel zeile"><div><h2>Körpergewicht</h2><p class="leise">${g ? `<span class="z" style="color:var(--text);font-weight:700">${fmt(g.kg, 1)} kg</span> ${L.relativ(g.d, h)}` : 'Noch nichts eingetragen'}</p></div>${l.length > 2 ? B.mini(l, 'var(--gruen2)') : ''}<button class="knopf zwei kl auto" data-a="blatt" data-w="wiegen">Eintragen</button></section>`;
}

/* ==================== Plan ==================== */
function planAnsicht() {
  sollMerken();
  return `<div class="kopf"><h1>Plan</h1></div>${segment('planteil', V.plan, [['kalender', 'Kalender'], ['wochenplan', 'Training'], ['geraete', 'Geräte']])}${{ kalender, wochenplan, geraete }[V.plan]()}`;
}
const PHASENFARBE = { normal: 'var(--gelb2)', peak: 'var(--rot2)', deload: 'var(--gruen2)', einstieg: 'var(--blau2)', pause: 'var(--leise)' };
const pausenName = b => b.krank ? 'Krank' : PS.ARTEN[b.teile.at(-1).art].name;
// Was gilt in der Woche überwiegend?
const wochenPhase = mo => { if (!S.pausen.length) return phaseAm(mo); const l = [0, 1, 2, 3, 4, 5, 6].map(i => phaseAm(L.plus(mo, i))), p = l.filter(x => x.art === 'pause'); return p.length > 3 ? p[0] : l.find(x => x.art === 'einstieg') || l.find(x => x.art !== 'pause'); };
function kalender() {
  const [j, m] = V.monat.split('-').map(Number), erster = `${V.monat}-01`, h = iso(), ws = alleW().filter(w => w.ende && !w.start0);
  let d = L.montag(erster); const letzter = iso(new Date(j, m, 0, 12)), z = [];
  const jeTag = new Map(); for (const w of ws) (jeTag.get(w.datum) || jeTag.set(w.datum, []).get(w.datum)).push(w);
  while (d <= letzter) {
    const st = wochenstand(d), { art: a, nr, fest, b } = wochenPhase(d); if (b || !fest) z.push(`<span class="wphase" style="--p:${PHASENFARBE[a]}">${a === 'pause' ? pausenName(b) : b ? T.PHASEN[a].kurz : `Woche ${nr}, ${T.PHASEN[a].kurz}`}</span>`);
    for (let i = 0; i < 7; i++) {
      const t = L.plus(d, i), pz = PS.am(S.pausen, t, h), g = [...(jeTag.get(t) || []).map(w => [w.region, 1]), ...(t >= h ? st.filter(x => x.datum === t && !x.aus && !x.w).map(x => [x.t.region, 0]) : [])];
      z.push(`<button data-a="tag" data-w="${t}" class="${t.slice(0, 7) !== V.monat ? 'fern' : ''} ${t === h ? 'heute' : ''} ${pz ? `frei ${pz.art}` : ''}" aria-pressed="${t === V.tag}" aria-label="${L.langDatum(t)}${pz ? `, ${PS.ARTEN[pz.art].name}` : ''}${g.length ? `, ${g.some(x => x[1]) ? 'trainiert' : 'geplant'}` : ''}">${Number(t.slice(8))}<i>${g.slice(0, 3).map(([r, f]) => `<b class="${f ? 'ja' : ''}" style="--c:${B.regionFarbe(r)}"></b>`).join('')}</i></button>`);
    }
    d = L.plus(d, 7);
  }
  return `<div class="zeile"><h2>${L.MONATE[m - 1]} ${j}</h2><button class="rund" data-a="monat" data-w="-1" aria-label="Voriger Monat">${sym('zurueck')}</button><button class="rund" data-a="monat" data-w="1" aria-label="Nächster Monat">${sym('weiter')}</button></div>
    <div class="monat">${L.KURZ.map(t => `<span>${t}</span>`).join('')}${z.join('')}</div>${tagDetail(V.tag)}`;
}
function tagDetail(t) {
  const h = iso(), mo = L.montag(t), fertig = alleW().filter(w => w.ende && !w.start0 && w.datum === t), geplant = wochenstand(mo).filter(x => x.datum === t && !x.w && !x.aus), pz = PS.am(S.pausen, t);
  return `<section class="block"><h2>${L.langDatum(t)}</h2><ul class="liste">${pz ? `<li class="r"><i class="pbild ${pz.art}">${sym(PS.ARTEN[pz.art].sym, 's')}</i><span class="t">${PS.ARTEN[pz.art].name}<span>${PS.zeitraum(pz)}</span></span><button class="knopf zwei kl" data-a="auszeit" data-id="${pz.id}">Ändern</button></li>` : ''}${fertig.map(w => `<li><button class="r" data-a="training" data-id="${w.id}"><i class="punkt" style="background:${B.regionFarbe(w.region)}"></i><span class="t">${esc(w.name)}<span>${mehrzahl(satzZahl(w), 'Satz', 'Sätze')}${w.nach || w.alt ? '' : `, ${dauer(w)}`}</span></span>${sym('weiter', 's')}</button></li>`).join('')}
    ${geplant.map(x => `<li class="r"><i class="punkt" style="box-shadow:inset 0 0 0 2px ${B.regionFarbe(x.t.region)}"></i><span class="t">${esc(x.t.name)}<span>${t < h ? 'nicht trainiert' : `geplant, ${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}`}</span></span>${L.plus(mo, 6) < h ? '' : `<button class="knopf zwei kl" data-a="${t === h ? 'starten' : 'verschieben'}" data-id="${x.id}" data-mo="${mo}">${t === h ? 'Starten' : 'Verschieben'}</button>`}</li>`).join('')}
    ${!fertig.length && !geplant.length && !pz ? '<li class="r leise">Ruhetag</li>' : ''}</ul><div class="knopfreihe">${t <= h ? `<button class="knopf leer kl" data-a="wahltraining" data-w="${t}">${t === h ? 'Anderes Training starten' : 'Training nachtragen'}</button>` : ''}${pz ? '' : `<button class="knopf leer kl" data-a="auszeit" data-w="${t}">Urlaub oder krank?</button>`}</div></section>`;
}
// Wer das Beenden vergisst: Ist der letzte Satz länger als 45 Minuten her, endet das Training kurz danach
const endeVon = a => a.letzt > a.start && Date.now() - a.letzt > 27e5 ? a.letzt + 6e4 : Date.now();
const dauer = w => { const m = Math.max(1, Math.round((w.ende - w.start) / 6e4)); return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std. ${m % 60} Min.`; };
function zyklusBand() {
  const z = S.zyk, ph = phaseAm(iso());
  if (ph.b) return auszeitBand(ph);
  if (!z.an || !z.start) return `<section class="tafel" style="margin-bottom:16px"><h2>Wochenphasen</h2><p class="leise">${z.an ? 'Sag der App, in welcher Woche du gerade bist. Dann steuert sie Reserve, Gewicht und Deload.' : 'Die Wochenphasen sind aus. Jede Woche läuft gleich.'}</p><button class="knopf kl auto" style="margin-top:12px" data-a="blatt" data-w="zyklus">${z.an ? 'Festlegen' : 'Einschalten'}</button></section>`;
  return `<section class="tafel" style="margin-bottom:16px"><div class="zeile"><h2>Woche ${ph.nr}: ${T.PHASEN[ph.art].name}</h2><button class="knopf zwei kl auto" data-a="blatt" data-w="zyklus">Ändern</button></div><p>${reserveText(ph.rir)}.</p>${zyklusReihe(ph)}<p class="leise klein">${T.PHASEN[ph.art].info}</p></section>`;
}
const zyklusReihe = ph => `<div class="zyklus" role="img" aria-label="Woche ${ph.nr} von ${ph.von}">${T.folge(S.zyk).map((a, i) => `<i class="${a}${i === ph.nr - 1 ? ' jetzt' : ''}">${a === 'normal' ? i + 1 : T.PHASEN[a].kurz}</i>`).join('')}</div>`;
// Nach dem Umstieg auf den neuen Zyklus einmal nachfragen, ob die Woche stimmt
const zyklusFrage = ph => !S.zyk.frage || !S.zyk.an || S.aktiv || ph.b ? '' : `<section class="tafel" style="margin-bottom:12px"><h2>In welcher Woche bist du?</h2><p>Der Zyklus läuft jetzt so: ${S.zyk.auf === 4 ? 'vier' : S.zyk.auf} Wochen Aufbau, dann Peak Week, dann Deload. In der Peak Week gibst du alles, im Deload trainierst du leicht und erholst dich.</p><p style="margin-top:8px">Bisher rechnet die App mit Woche ${ph.nr}. Tippe auf deine Woche, auch wenn das schon stimmt.</p><div class="wochenwahl">${T.folge(S.zyk).map((a, i) => `<button data-a="zyk-woche" data-w="${i}" aria-pressed="${i === ph.nr - 1}"><b>${i + 1}</b><span>${T.PHASEN[a].kurz}</span></button>`).join('')}</div></section>`;
function wochenplan() {
  const v = L.volumenPlan(S.plan, UM), n = Object.values(S.plan.tage).reduce((a, t) => a + t.ueb.reduce((b, p) => b + p.s, 0), 0);
  return `${zyklusBand()}<ul class="liste">${[...S.plan.tage].sort((a, b) => a.wtag - b.wtag).map(t => `<li><button class="r" data-a="blatt" data-w="tagplan" data-id="${t.id}"><i class="punkt" style="background:${B.regionFarbe(t.region)}"></i><span class="t">${esc(t.name)}<span>${L.TAGE[t.wtag]}${t.alt != null ? ` oder ${L.TAGE[t.alt]}` : ''}, ${mehrzahl(t.ueb.length, 'Übung', 'Übungen')}</span></span>${sym('weiter', 's')}</button></li>`).join('')}</ul>
    <div class="stapel" style="margin-top:14px"><button class="knopf zwei" data-a="tagneu">Trainingstag hinzufügen</button><button class="knopf zwei" data-a="blatt" data-w="planer">Plan nach Wunsch erstellen</button><button class="knopf zwei" data-a="auszeit">Urlaub, Krankheit oder Pause</button></div>
    <section class="block"><h2>Geplante Sätze pro Woche</h2><p class="leise" style="margin-bottom:10px">${n} Sätze insgesamt. Nebenmuskeln zählen halb.</p>${muskelListe(v, v, true)}</section>`;
}
function geraete() {
  return `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="gsuche" value="${esc(V.gsuche)}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('ggruppe', V.ggruppe)}</div><button class="tafel zeile" style="margin:12px 0 4px" data-a="blatt" data-w="gewichte"><span><b>Gewichte der Geräte</b><br><span class="leise klein">Schritte und höchstes Gewicht eintragen</span></span>${sym('stapel')}</button><div id="gliste">${geraeteListe()}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>`;
}
const gruppenChips = (a, w) => `<div class="chips">${chip(a, '', 'Alle', !w)}${Object.entries(GRUPPEN).filter(([k]) => k !== 'ei' || S.ueig.length).map(([k, t]) => chip(a, k, t, w === k)).join('')}</div>`;
function filtere(l, q, g, m) {
  const t = L.norm(q).split(' ').filter(Boolean);
  return l.filter(u => (!g || u.gruppe === g) && (!m || u.prim.includes(m)) && t.every(x => L.norm(`${voll(u)} ${[...u.prim, ...u.sek].map(y => MUSKELN[y][0]).join(' ')}`).includes(x)));
}
function geraeteListe() {
  const l = filtere([...UM.values()], V.gsuche, V.ggruppe), an = l.filter(u => !S.uaus.includes(u.id)), aus = l.filter(u => S.uaus.includes(u.id));
  return `<p class="leise" style="margin:6px 0 10px">${mehrzahl(an.length, 'Eintrag', 'Einträge')}</p><ul class="liste">${an.map(u => uebZeile(u, 'geraet')).join('') || '<li class="r leise">Nichts gefunden</li>'}</ul>${aus.length ? `<h3 style="margin:22px 0 8px">Ausgeblendet</h3><ul class="liste">${aus.map(u => uebZeile(u, 'geraet')).join('')}</ul>` : ''}`;
}

/* ==================== Training läuft ==================== */
function neueUebung(id, p) {
  const u = U(id), a = S.aktiv; p ||= { id, s: u.art === 'cardio' ? 1 : 3, von: u.von, bis: u.bis, p: u.pause };
  const v = vorschlagFuer(p, a?.tag, a?.datum, a?.id, a?.form), null0 = ['zusatz', 'zeit', 'cardio'].includes(u.art);
  return { id, s: p.s, von: p.von, bis: p.bis, p: p.p, rir: v.rir, ...(v.schon ? { schon: true } : {}), ...(v.weg ? { weg: 1 } : {}), art: v.art, text: v.text, basis: v.basis, saetze: v.saetze.map(x => ({ kg: x.kg ?? (null0 ? 0 : null), w: x.w, plan: x.w, ok: false })) };
}
async function starte(tagId, datum = iso(), form) {
  if (S.aktiv && !await frage('Es läuft schon ein Training', `${S.aktiv.name} wird verworfen, wenn du ein neues startest.`, 'Neu starten')) return;
  const t = S.plan.tage.find(x => x.id === tagId);
  S.aktiv = { id: neuId(), tag: t?.id || null, name: t?.name || 'Freies Training', region: t?.region || 'g', datum, start: Date.now(), nach: datum !== iso(), phase: phaseAm(datum).art, rir: phaseAm(datum).rir, ...(form ? { form } : {}), ueb: [] };
  S.aktiv.ueb = (t?.ueb || []).map(p => neueUebung(p.id, p));
  V.training = true; V.offen = 0; V.timer = null; V.blatt = []; blatt(); await sichere('aktiv'); zeichne(true); wachbleiben();
}
function trainingAnsicht() {
  const a = S.aktiv, g = a.ueb.reduce((x, e) => x + e.saetze.length, 0);
  return `<div class="kopf"><div><h1>${esc(a.name)}</h1><p class="leise" id="stand">${a.nach || a.bearb ? `${L.langDatum(a.datum)}. ` : ''}${aktivStand()}</p></div><button class="rund voll" data-a="pausieren" aria-label="Zur Übersicht">${sym('runter')}</button></div>
    <div class="fort" aria-hidden="true"><i style="width:${g ? satzZahl(a) / g * 100 : 0}%"></i></div>
    ${a.phase && !a.bearb ? `<button class="phasenzeile" data-a="blatt" data-w="zyklus">${S.zyk.an && S.zyk.start && a.phase !== 'pause' ? phasenMarke(a.phase) : ''}<span>${reserveText(a.rir)}</span>${sym('weiter', 's')}</button>` : ''}${a.form && !a.bearb ? `<button class="phasenzeile form" data-a="form-auf">${sym('figur', 's')}<span>${esc(BF.kurz(a.form))}</span>${sym('weiter', 's')}</button>` : ''}
    <div style="margin-top:6px">${a.ueb.map((e, i) => i === V.offen ? uebungOffen(e, i) : uebungZu(e, i)).join('')}</div>
    <div class="stapel" style="margin-top:16px"><button class="knopf zwei" data-a="ueb-dazu">Übung hinzufügen</button><button class="knopf" data-a="beenden">Training beenden</button><button class="knopf weg" data-a="verwerfen">${a.bearb ? 'Änderungen verwerfen' : 'Training verwerfen'}</button></div>`;
}
function uebungZu(e, i) {
  const u = U(e.id), n = e.saetze.filter(s => s.ok).length, f = n && n === e.saetze.length;
  return `<div class="uebung"><button class="uzeile" data-a="oeffnen" data-n="${i}" aria-expanded="false">${fbild(e.id)}<span class="t">${esc(u.name)}<br><small class="leise">${n ? e.saetze.filter(s => s.ok).map(s => satzText(u, s)).join(', ') : `${mehrzahl(e.saetze.length, 'Satz', 'Sätze')}${e.saetze[0]?.kg == null ? '' : `, ${vorgabe(u, e.saetze)}`}`}</small></span>${f ? sym('haken', 'fertig') : n ? `<span class="z leise">${n}/${e.saetze.length}</span>` : ''}${sym('runter', 's')}</button></div>`;
}
const RATSYM = { mehr: 'auf', stufe: 'auf', limit: 'stapel', wdh: 'auf', weniger: 'ab', deload: 'ab', einstieg: 'ab', halten: 'gleich', neu: 'ziel' };
function uebungOffen(e, i) {
  const u = U(e.id), A = ARTEN[u.art], l = T.bezug(alleW(), e.id, S.aktiv.tag, S.aktiv.datum, S.aktiv.id), zuletzt = l && !l.start && L.letztes(alleW(), e.id, S.aktiv.id)?.datum === l.datum, naechster = e.saetze.findIndex(s => !s.ok), s = e.saetze[naechster < 0 ? e.saetze.length - 1 : naechster], je = s ? L.jeSeite(u, s.kg || 0, A.stange) : null;
  const wdh = A.wdh || 'Wdh.', cardio = u.art === 'cardio', G = T.gewichte(u, S.gew[e.id]), fertig = naechster < 0, offen = k => S.aktiv.ueb.findIndex((y, m) => k(m) && y.saetze.some(z => !z.ok)), danach = fertig ? offen(m => m > i) : -1, dann = fertig && danach < 0 ? offen(m => m < i) : danach;
  const letzter = e.saetze.findLastIndex(x => x.ok), fragt = V.reserve?.n === i ? V.reserve.j : letzter;
  return `<div class="uebung auf"><div class="zeile"><button data-a="oeffnen" data-n="${i}" aria-expanded="true"><h2>${esc(u.name)}</h2><p class="leise klein">${GRUPPEN[u.gruppe]}${cardio ? '' : `, Ziel ${e.von} bis ${e.bis} ${wdh}`}</p></button><button class="filmknopf" data-a="geraet" data-id="${e.id}" aria-label="Ausführung von ${esc(u.name)} ansehen">${fbild(e.id)}<i>${sym('spielen')}</i></button><button class="rund" data-a="ueb-menue" data-n="${i}" aria-label="Mehr zu ${esc(u.name)}">${sym('punkte')}</button></div>
    ${S.unotiz[e.id] ? `<p class="klein" style="margin-top:6px"><span class="marke">Einstellung</span> ${esc(S.unotiz[e.id])}</p>` : ''}
    ${e.text ? `<div class="rat ${e.art === 'limit' ? 'voll' : ''}">${sym(RATSYM[e.art] || 'ziel', 's')}<span>${esc(e.text)}</span></div>` : ''}
    <p class="leise klein" style="margin-top:8px">${l ? `${l.start ? 'Startwert' : `${zuletzt ? 'Letztes Mal' : 'Zum Vergleich'} ${L.relativ(l.datum)}`}: ${l.saetze.map(x => satzText(u, x)).join(', ')}` : esc(u.hinweis)}</p>
    ${aufwaermZeile(e, i, u, s)}
    <div class="spalten" aria-hidden="true"><span></span><span>${A.kg}</span><span>${wdh}</span><span></span></div>
    ${e.saetze.map((x, j) => satzZeile(u, x, i, j, A, wdh) + (j === fragt && x.ok && !ohneRir(u) ? reserveZeile(x, i, j) : '')).join('')}
    ${je > 0 ? `<div class="plaettchen">${B.scheibenBild(je)}</div>` : ''}
    ${s?.kg > 0 && G.voll(s.kg) && u.art !== 'hilfe' ? '<p class="leise klein" style="margin-top:10px">Das ist das höchste Gewicht an diesem Gerät.</p>' : ''}
    ${fertig && dann >= 0 ? `<button class="knopf" style="margin-top:14px" data-a="oeffnen" data-n="${dann}">Weiter: ${esc(U(S.aktiv.ueb[dann].id).name)}</button>` : ''}
    <div class="zeile" style="margin-top:12px"><button class="knopf zwei kl" data-a="satz-dazu" data-n="${i}">Satz hinzufügen</button><button class="knopf leer kl" data-a="satz-weg" data-n="${i}" ${e.saetze.length < 2 ? 'disabled' : ''}>Satz entfernen</button></div></div>`;
}
// Vor der ersten Übung für einen Muskel zwei leichte Sätze. Nur ein Hinweis, gespeichert und gezählt wird nichts.
function aufwaermZeile(e, i, u, s) {
  const a = S.aktiv; if (a.nach || a.bearb || a.phase === 'deload' || e.saetze.some(x => x.ok) || u.prim[0] === 'ba' || a.ueb.slice(0, i).some(y => { const v = U(y.id); return [...v.prim, ...v.sek].some(m => u.prim.includes(m)); })) return '';
  const l = T.aufwaermen(u, s?.kg, S.gew[e.id]); return l.length ? `<p class="leise klein" style="margin-top:6px"><b>Zum Aufwärmen:</b> ${l.map(([kg, w]) => satzText(u, { kg, w })).join(', dann ')}. Nicht eintragen.</p>` : '';
}
const reserveZeile = (x, i, j) => `<div class="reserve"><p>Satz ${j + 1}: Wie viele wären noch gegangen?</p><div>${[0, 1, 2, 3, 4].map(k => `<button data-a="reserve" data-n="${i}" data-j="${j}" data-w="${k}" aria-pressed="${x.rir === k}">${k === 4 ? '4+' : k}</button>`).join('')}</div></div>`;
const satzZeile = (u, x, i, j, A, wdh) => `<div class="satz ${x.ok ? 'ja' : ''}">${x.ok && x.rir != null ? `<button class="nr" data-a="reserve-auf" data-n="${i}" data-j="${j}" aria-label="Satz ${j + 1}, ${x.rir} in Reserve, ändern">${j + 1}<small>+${x.rir}</small></button>` : `<span class="nr">${j + 1}</span>`}
  <div class="steller"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="kg" data-r="-1" aria-label="Weniger ${A.kg}">${sym('minus', 's')}</button><input data-i="satz" data-n="${i}" data-j="${j}" data-k="kg" inputmode="decimal" autocomplete="off" value="${x.kg == null ? '' : fmt(x.kg, 2).replace(/\./g, '')}" placeholder="–" aria-label="Satz ${j + 1}, ${A.kg}"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="kg" data-r="1" aria-label="Mehr ${A.kg}">${sym('plus', 's')}</button></div>
  <div class="steller"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="w" data-r="-1" aria-label="Weniger ${wdh}">${sym('minus', 's')}</button><input data-i="satz" data-n="${i}" data-j="${j}" data-k="w" inputmode="numeric" autocomplete="off" value="${x.w ?? ''}" aria-label="Satz ${j + 1}, ${wdh}"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="w" data-r="1" aria-label="Mehr ${wdh}">${sym('plus', 's')}</button></div>
  <button class="ab" data-a="satz-ok" data-n="${i}" data-j="${j}" aria-pressed="${x.ok}" aria-label="Satz ${j + 1} geschafft">${sym('haken')}</button></div>`;
// Neues Gewicht für Satz j: Die offenen Sätze danach gehen mit, die Wiederholungen werden passend umgerechnet
function kgSetzen(e, j, kg) {
  const x = e.saetze[j], alt = x.kg ?? x.kv, u = U(e.id); x.kg = kg; delete x.kv;
  e.saetze.forEach((y, i) => { if (y.ok || i < j) return; if (i > j && (y.kg === alt || y.kg == null)) y.kg = kg; if (y.kg === kg && !y.hand && e.basis) y.w = y.plan = T.wdhBei(u, e.basis, kg, i, e.rir ?? 2, kgJetzt(), e); });
}
const saetzeZeigen = n => $$(`input[data-i=satz][data-n="${n}"]`).forEach(f => { if (f === document.activeElement) return; const x = S.aktiv.ueb[n].saetze[f.dataset.j], w = x?.[f.dataset.k]; f.value = w == null ? '' : fmt(w, 2).replace(/\./g, ''); });

/* Pausenuhr: rechnet mit der Uhrzeit, läuft also auch nach dem Sperren richtig weiter */
let uhrTakt, ton, tonUhr;
// Ein offener Ton-Kontext weckt das Gerät ständig, auch wenn nichts zu hören ist. Darum läuft er nur kurz beim Antippen (Freigabe auf dem iPhone) und beim Piepen.
const tonAn = (ms, f) => { clearTimeout(tonUhr); ton.resume().then(() => { f?.(); clearTimeout(tonUhr); tonUhr = setTimeout(() => ton?.suspend().catch(() => {}), ms); }).catch(() => {}); };
function pauseStart(s) {
  if (!s || S.aktiv.nach || S.aktiv.bearb) return;
  V.timer = { ende: Date.now() + s * 1000 }; if (S.einst.ton) { try { ton ||= new (window.AudioContext || window.webkitAudioContext)(); tonAn(300); } catch { ton = null; } }
  pauseZeigen();
}
function pauseZeigen() {
  const el = $('#pause'); clearTimeout(uhrTakt);
  if (!V.timer || !V.training) { el.hidden = true; return; }
  const rest = V.timer.ende - Date.now(), r = Math.ceil(rest / 1000), um = r <= 0;
  if (um && !V.timer.um) { V.timer.um = true; V.timer.weg = Date.now() + 15000; V.timer.spaet = r > -3 ? 0 : -r; if (r > -3) piep(); }
  if (um && (Date.now() >= V.timer.weg || r < -900)) { V.timer = null; el.hidden = true; return; }
  // Die Knöpfe bleiben beim Weiterzählen stehen, sonst geht ein Tipp in genau dem Moment verloren
  if (el.hidden || el.classList.contains('um') !== um) { el.className = um ? 'um' : ''; el.innerHTML = `<div><span class="gross" role="timer"></span>${um && V.timer.spaet ? `<small class="leise">seit ${uhrzeit(V.timer.spaet)}</small>` : ''}${um ? '' : '<button class="knopf leer kl" data-a="pause-mehr">+30 s</button>'}<button class="knopf kl" data-a="pause-weg">${um ? 'Schließen' : 'Fertig'}</button></div>`; el.hidden = false; }
  $('.gross', el).textContent = um ? 'Weiter geht’s' : uhrzeit(r);
  // Nur aufwachen, wenn sich die Anzeige ändert: zur nächsten Sekunde, am Ende einmal zum Ausblenden
  if (!document.hidden) uhrTakt = setTimeout(pauseZeigen, um ? V.timer.weg - Date.now() : rest - (r - 1) * 1000);
}
function piep() {
  if (!ton || !S.einst.ton) return;
  tonAn(1200, () => [0, 0.22, 0.44].forEach(t => { const o = ton.createOscillator(), g = ton.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.35, ton.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ton.currentTime + t + 0.18); o.connect(g).connect(ton.destination); o.start(ton.currentTime + t); o.stop(ton.currentTime + t + 0.2); }));
}
let sperre = null;
async function wachbleiben() { if (sperre?.released) sperre = null; try { if (S.einst.wach && V.training && S.aktiv && !document.hidden) sperre ||= await navigator.wakeLock?.request('screen'); else { await sperre?.release(); sperre = null; } } catch { sperre = null; } }

function rekorde(w) {
  const l = [];
  for (const e of w.ueb) {
    const u = U(e.id); if (['cardio'].includes(u.art)) continue;
    if (['deload', 'einstieg'].includes(w.phase)) continue;
    const vor = L.verlauf(alleW().filter(x => x.id !== w.id && x.datum <= w.datum), u, S.kg).filter(x => !x.leicht), jetzt = L.verlauf([{ ...w, ende: w.ende || 1 }], u, S.kg)[0];
    if (vor.length && jetzt && jetzt.e === vor[0].e && jetzt.v > Math.max(...vor.map(x => x.v)) + 0.01) l.push(`${u.name}: ${satzText(u, jetzt.satz)}`);
  }
  return l;
}

/* ==================== Essen ==================== */
function essen() {
  return `<div class="kopf"><h1>Essen</h1></div>${segment('essenteil', V.essen, [['tagebuch', 'Tagebuch'], ['plan', 'Essensplan']])}${V.essen === 'plan' ? essensplanAnsicht() : tagebuch()}`;
}
// Wann ist der nächste Check-in? Ohne Automatik gibt es keinen festen Termin.
const checkTermin = h => { const am = L.plus(S.check?.letzter || checkErster() || h, 7), ab = PS.checkAb(S.pausen, h) || h; return am < ab ? ab : am; };
function checkinTafel(h) {
  if (!S.einst.ziel || S.einst.auto === false) return '';
  if (PS.checkAb(S.pausen, h) === '' || PS.krank(S.pausen, h)) return `<section class="tafel mitring">${B.ring(0, { g: 58, s: 6, mitte: sym('pause', 's') })}<div class="t"><b>Der Check-in macht Pause</b><p class="leise klein">Solange du krank bist, ändert die App dein Ziel nicht.</p></div></section>`;
  const am = checkTermin(h), n = L.abstand(h, am), da = checkFaellig(h), t = [...S.f.keys()].filter(d => d < h).length;
  return `<button class="tafel mitring" data-a="blatt" data-w="checkin">${B.ring(da ? 100 : n ? (7 - n) / 7 * 100 : t * 20, { g: 58, s: 6, f: 'var(--gruen2)', mitte: da || !n ? sym('ziel', 's') : `${n}<small>${n === 1 ? 'Tag' : 'Tage'}</small>` })}<span class="t"><b>${da ? 'Check-in ist fällig' : 'Nächster Check-in'}</b><br><span class="leise klein">${da ? 'Tippe hier, dann passt die App dein Ziel an.' : n > 0 ? `${L.langDatum(am)}. ${K.MODI[S.einst.modus].name}, ${fmt(S.einst.ziel.kcal)} kcal` : `Dafür braucht die App fünf Tage mit Essen, ${t} ${t === 1 ? 'ist' : 'sind'} schon da.`}</span></span>${sym('weiter', 's')}</button>`;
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
const kfaKnopf = (w, x = '') => S.einst.person?.alter < 18 ? '' : `<button class="knopf zwei kl auto" ${x} data-a="kfas-auf" data-w="${w}">Körperfett schätzen</button>`, kfaFehlt = () => S.einst.person?.alter >= 18 && (!S.kfa.length || L.abstand(S.kfa.at(-1).d, iso()) > 60);
// Was die Angaben für die Übungen heute bedeuten
function formWirkung(ueb) {
  const ph = phaseAm(iso()), f = V.form, l = ueb.map(e => ({ n: U(e.id).name, r: BF.anpassen(ph, U(e.id), f), s: e.s })).filter(x => x.r.rir !== ph.rir || x.r.weg && x.s > 2), stark = Object.values(f.k).some(x => x >= 9);
  const g = new Map(); for (const x of l) { const t = `${x.r.rir === ph.rir ? '' : `${x.r.rir} statt ${ph.rir} in Reserve`}${x.r.weg && x.s > 2 ? `${x.r.rir === ph.rir ? 'Ein' : ', ein'} Satz weniger` : ''}`; g.set(t, [...(g.get(t) || []), x.n]); }
  return `<section class="tafel">${ph.art === 'deload' ? '<p>Diese Woche ist Deload, das Training ist schon leicht.</p>' : ph.art === 'einstieg' && !l.length ? '<p>Du steigst gerade sanft wieder ein, das Training ist schon angepasst.</p>' : l.length ? [...g].map(([t, n]) => `<p><b>${t}</b><br><span class="leise">${esc(n.length === ueb.length && n.length > 2 ? 'Bei allen Übungen' : n.join(', '))}</span></p>`).join('') : `<p>Training wie geplant, ${reserveText(ph.rir).replace(' lassen', '').replace('Keine', 'keine')}.</p>`}${stark ? '<p class="leise klein">Bei so starkem Muskelkater ist ein Tag Pause oft besser. Sticht es in Gelenk oder Sehne, lass die Übung weg.</p>' : ''}</section>`;
}
const aktRechnen = a => { const kg = kgJetzt() || 70, k = a.hand > 0 ? a.hand : a.min > 0 ? AK.verbrannt({ ...a, kg }) : 0, q = AK.quote(S.einst.modus, S.einst.person?.alter); return k ? `<section class="tafel"><p><span class="gross">${fmt(k)}</span> <span class="leise">kcal zusätzlich verbrannt</span></p>${S.einst.ziel ? `<p style="margin-top:6px"><b>${fmt(Math.round(k * q / 10) * 10)} kcal</b> davon kannst du an dem Tag mehr essen, das sind ${q * 100} %.</p>` : ''}<p class="leise klein" style="margin-top:8px">Nicht alles, weil Uhren und Formeln oft danebenliegen und der Körper einen Teil an anderer Stelle wieder spart.${kgJetzt() ? '' : ' Dein Gewicht fehlt noch, darum rechnet die App mit 70 kg.'}</p></section>` : ''; };
/* ---------- Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren ---------- */
const richtAm = d => NW.richtwerte({ kcal: (d ? zielAm(d) : S.einst.ziel)?.kcal, alter: S.einst.person?.alter, g: S.einst.person?.g });
// Die Lebensmittelliste lädt beim Start von selbst. Ist sie noch unterwegs, kommen fehlende Werte nach.
const mitListe = (id, f) => { if (!BLS.size) laden?.then(() => { const o = $(`#${id}`); if (o && BLS.size) o.innerHTML = f(); }); return `<div id="${id}">${f()}</div>`; };
function naehrFelder(d) {
  if (!S.f.get(d)?.length) return ''; const s = tagesSumme(d);
  return L.MEHR.every(k => NW.luecke(s, k) > 0.999) ? '<p class="leise klein nwleer">Zu Zucker, Ballaststoffen, Salz und gesättigten Fettsäuren gibt es an diesem Tag keine Angaben.</p>' : NW.felder(s, richtAm(d), d);
}
// Die letzten 14 Tage mit Essen. Heute zählt erst mit, wenn es sonst nichts gibt.
const essenTage = () => { const h = iso(), da = Array.from({ length: 14 }, (_, i) => L.plus(h, i - 13)).filter(d => tagesSumme(d).kcal > 0), voll = da.filter(d => d !== h); return voll.length ? voll : da; };
function naehrSchnitt() {
  const s = NW.schnitt(essenTage().map(tagesSumme));
  return `<h3 style="margin-top:24px">Weitere Nährwerte im Schnitt</h3>${L.MEHR.some(k => !s.ohne[k]) ? `${NW.felder(s, richtAm(''))}<p class="leise klein" style="margin-top:14px">Es zählen nur Tage, an denen fast alle Angaben da sind.</p>` : '<p class="leise" style="margin-top:8px">Für Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren braucht die App drei Tage, an denen fast alle Angaben da sind.</p>'}`;
}
// Oben im Tagebuch: die Woche mit einer Säule je Tag, darunter der gewählte Tag. Gerechnet werden nur diese sieben Tage.
function essLeiste(d, h) {
  const w = L.essWoche(d, h, t => S.f.get(t)?.length ? tagesSumme(t).kcal : null, t => zielAm(t)?.kcal), n = L.abstand(L.montag(h), w.mo) / 7, s = w.schnitt;
  const pfeil = (r, t, i) => `<button class="rund" data-a="ewoche" data-w="${r}" aria-label="${t}" ${L.wocheWeiter(d, r, h) ? '' : 'disabled'}>${sym(i)}</button>`;
  return `<section class="wleiste" aria-label="Woche"><div class="wkopf"><p><b>${{ 0: 'Diese Woche', '-1': 'Letzte Woche', 1: 'Nächste Woche' }[n] || `${L.tagMonat(w.mo)} bis ${L.tagMonat(w.so)}${w.mo.slice(0, 4) === h.slice(0, 4) ? '' : w.so.slice(0, 4)}`}</b>${s ? `<small>Schnitt ${fmt(s.kcal)}${s.ziel ? ` von ${fmt(s.ziel)}` : ''} kcal</small>` : ''}</p>${pfeil(-1, 'Woche zurück', 'zurueck')}${pfeil(1, 'Woche vor', 'weiter')}</div>${B.wochenleiste(w, d, h)}</section>
    <div class="zeile wtagname"><h2>${d === h ? 'Heute' : d === L.plus(h, -1) ? 'Gestern' : L.langDatum(d).replace(/\d.*/, '<span>$&</span>')}</h2>${n ? `<button class="knopf zwei kl" data-a="etag" data-w="${h}">Heute</button>` : ''}</div>`;
}
// Dieselbe Mahlzeit vom letzten Tag, an dem sie eingetragen ist, höchstens sechs Tage zurück
const letzteMz = (d, k) => { for (let i = 1; i < 7; i++) { const t = L.plus(d, -i), l = (S.f.get(t) || []).filter(x => x.mz === k); if (l.length) return { l, wann: i === 1 ? 'gestern' : `am ${L.TAGE[L.wtag(t)]}` }; } return null; };
function tagebuch() {
  const d = V.etag, h = iso(), zt = zielAm(d), l = S.f.get(d) || [];
  return `${essLeiste(d, h)}
    <section class="tafel">${kalorien(tagesSumme(d), zielAm(d))}${bonusText(d)}${mitListe('naehrfelder', () => naehrFelder(V.etag))}</section>${S.einst.ziel ? '' : '<button class="knopf leer kl" style="margin-top:12px" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button>'}
    <div class="paar" style="margin-top:18px"><button class="knopf" data-a="scannen">${sym('scan')}Scannen</button><button class="knopf zwei" data-a="suchen">${sym('lupe')}Suchen</button></div><div style="height:14px"></div>${d === h ? checkinTafel(h) : ''}
    ${l.filter(x => x.mz === 'mci').map(x => `<section class="tafel mahl"><div class="zeile"><div><h3>Aus der alten App</h3><p class="leise">${fmt(x.p.kcal)} kcal, ${fmt(x.p.e)} g Eiweiß, ${fmt(x.p.k)} g Kohlenhydrate, ${fmt(x.p.f)} g Fett</p></div><button class="rund" data-a="alt-weg" data-id="${x.id}" aria-label="Summe aus der alten App löschen">${sym('kreuz', 's')}</button></div></section>`).join('')}
    ${Object.entries(MZ).map(([k, t]) => {
      const e = l.filter(x => x.mz === k), s = L.addiere(e.map(x => L.naehr(x.p, x.g))), alt = letzteMz(d, k), ge = alt?.l || [], soll = zt ? Math.round(zt.kcal * MZANTEIL[k] / 10) * 10 : 0;
      return `<section class="tafel mahl"><div class="mitring">${B.ring(soll ? s.kcal / soll * 100 : 0, { g: 52, s: 5, f: soll && s.kcal > soll * 1.25 ? 'var(--gelb2)' : 'var(--gruen2)', mitte: sym(MZSYM[k], 's') })}<div class="t"><h3>${t}</h3><p class="leise klein">${soll ? `${fmt(s.kcal)} von etwa ${fmt(soll)} kcal` : `${fmt(s.kcal)} kcal`}${e.length ? `<br>${fmt(s.e)} g Eiweiß` : ''}</p></div>${e.length ? `<button class="rund" data-a="mzmenue" data-w="${k}" aria-label="Mehr zu ${t}">${sym('punkte')}</button>` : ''}<button class="rund voll" data-a="suchen" data-w="${k}" aria-label="Zu ${t} hinzufügen">${sym('plus')}</button></div>
        ${e.length ? `<ul class="liste">${e.map(x => `<li><button class="r" data-a="eintrag" data-id="${x.id}"><span class="t">${esc(x.n)}<span>${fmt(x.g)} ${x.eh || 'g'}${x.marke ? `, ${esc(x.marke)}` : ''}</span></span><span class="w">${fmt(x.p.kcal * x.g / 100)}<small>${fmt((x.p.e || 0) * x.g / 100)} g Eiweiß</small></span></button></li>`).join('')}</ul>` : ge.length ? `<button class="leise" style="min-height:44px;text-decoration:underline;text-underline-offset:3px" data-a="wiegestern" data-w="${k}">Wie ${alt?.wann}: ${esc((t => t.length > 60 ? `${t.slice(0, 60).replace(/,? \S*$/, '')} …` : t)(ge.map(x => x.n).join(', ')))}</button>` : ''}</section>`;
    }).join('')}`;
}
function essensplanAnsicht() {
  if (!S.einst.ziel) return '<div class="stapel"><p>Der Essensplan richtet sich nach deinem Kalorienziel. Rechne es zuerst aus.</p><button class="knopf" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button></div>';
  if (!S.eplan) return `<div class="stapel"><p>Sieben Tage mit einfachen Gerichten, die Mengen passend zu ${fmt(S.einst.ziel.kcal)} kcal und ${S.einst.ziel.e} g Eiweiß. Was nicht passt, tauschst du aus.</p><button class="knopf" data-a="eplan-neu">Essensplan erstellen</button><button class="knopf zwei" data-a="coach" data-w="essensplan">Mit Claude nach deinen Wünschen</button></div>`;
  const t = S.eplan.tage[V.pwt], s = L.addiere(t.flatMap(m => m.t.map(x => L.naehr(x.p, x.g))));
  return `<div class="wt" style="margin-bottom:16px">${L.KURZ.map((k, i) => `<button data-a="pwt" data-w="${i}" aria-pressed="${i === V.pwt}">${k}</button>`).join('')}</div>
    <p class="leise">Zusammen <b class="z" style="color:var(--text)">${fmt(s.kcal)} kcal</b>, ${fmt(s.e)} g Eiweiß, ${fmt(s.k)} g Kohlenhydrate, ${fmt(s.f)} g Fett</p>
    ${t.map((m, i) => { const x = L.addiere(m.t.map(y => L.naehr(y.p, y.g))); return `<section class="mahlzeit"><div class="zeile"><h3>${esc(m.n)}</h3><span class="z leise">${fmt(x.kcal)} kcal</span></div><p class="leise" style="margin:2px 0 8px">${MZ[m.mz]}: ${m.t.map(y => `${fmt(y.g)} g ${esc(y.n)}`).join(', ')}</p><div class="zeile"><button class="knopf zwei kl" data-a="eplan-essen" data-n="${i}">Heute eintragen</button>${S.eplan.art === 'vorlage' ? `<button class="knopf leer kl" data-a="eplan-tausch" data-n="${i}">${sym('tausch', 's')}Tauschen</button>` : ''}</div></section>`; }).join('') || '<p class="leise" style="margin-top:14px">Für diesen Tag ist nichts geplant.</p>'}
    <div class="stapel block"><button class="knopf zwei" data-a="coach" data-w="essensplan">Mit Claude neu erstellen</button><button class="knopf weg" data-a="eplan-neu">Neuer Plan aus Vorlagen</button></div>`;
}
const blsName = c => HAEUFIG.find(h => h.c === c)?.n || BLS.get(c)?.n || c;
const alsPlan = tage => tage.map(t => t.map(m => ({ mz: m.mz, k: m.k, n: m.n, t: m.t.map(x => ({ c: x.c, g0: x.g0, r: x.r, g: x.g, n: blsName(x.c), p: BLS.get(x.c).p })) })));

/* Ein Lebensmittel für Liste, Menge und Eintrag */
const quelle = x => x.c ? 'bls' : x.code && !x.eigen ? 'off' : 'eigen', schluessel = x => x.c ? `b${x.c}` : x.eigen ? `e${x.id}` : `o${x.code}`;
const zuletzt = () => Object.values(S.merk).sort((a, b) => b.t - a.t);
function essenZeile(x, i, liste) {
  const m = S.merk[schluessel(x)];
  return `<li><button class="r" data-a="waehlen" data-l="${liste}" data-n="${i}"><span class="t">${esc(x.n)}<span>${esc([x.marke, `${fmt(x.p.e || 0, 1)} g Eiweiß`, liste === 'zuletzt' && m ? `zuletzt ${fmt(m.g)} ${x.einheit || 'g'}` : ''].filter(Boolean).join(', '))}</span></span><span class="w">${fmt(x.p.kcal)}<small>kcal je 100 ${x.einheit || 'g'}</small></span></button></li>`;
}

/* ==================== Verlauf ==================== */
function verlaufAnsicht() {
  return `<div class="kopf"><h1>Verlauf</h1></div>${segment('verlaufteil', V.verlauf, [['momentum', 'Momentum'], ['kraft', 'Kraft'], ['gewicht', 'Gewicht'], ['essen', 'Essen'], ['cardio', 'Cardio']])}${{ momentum: vMomentum, kraft: vKraft, gewicht: vGewicht, essen: vEssen, cardio: vCardio }[V.verlauf]()}`;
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
  const h = iso(), teile = M.GRUPPEN6[k][1]; for (let i = 0; i < 2; i++) for (const t of wochenstand(L.plus(L.montag(h), i * 7))) if (!t.aus && !t.w && t.datum >= h) { const p = t.t.ueb.find(p => U(p.id).prim.some(m => teile.includes(m))); if (p) return ` Häng ${t.datum === h ? 'heute' : `am ${L.TAGE[L.wtag(t.datum)]}`} bei ${U(p.id).name} einen Satz an.`; } return '';
}
function vMomentum() {
  const h = iso(), mo = V.woche, so = L.plus(mo, 6), jetzt = mo === L.montag(h), m = jetzt ? momentumJetzt() : M.momentum(mKontext(so)), g = M.erklaere(m, { modus: S.einst.modus }), teil = t => g.filter(x => x.teil === t), art = phaseAm(jetzt ? h : mo).art;
  const ist = L.volumen(alleW(), mo, so, UM), soll = L.volumenPlan(S.plan, UM), ws = alleW().filter(w => w.ende && !w.start0 && w.datum >= mo && w.datum <= so), to = ws.reduce((a, w) => a + L.tonnage(w, UM), 0), roh = M.momentumReihe(mKontext(jetzt ? h : so), 8), reihe = roh.slice(Math.min(4, Math.max(0, roh.findIndex(x => x.v != null))));
  return `<div class="zeile" style="margin-bottom:12px"><h2>${jetzt ? 'Letzte 7 Tage' : `${L.tagMonat(mo)} bis ${L.tagMonat(so)}`}</h2><button class="rund" data-a="woche" data-w="-7" aria-label="Vorige Woche">${sym('zurueck')}</button><button class="rund" data-a="woche" data-w="7" aria-label="Nächste Woche" ${jetzt ? 'disabled style="opacity:.3"' : ''}>${sym('weiter')}</button></div>
    ${m.wert == null ? '<section class="tafel"><p>Nach deinem ersten Training zeigt dir die App hier, wie gut Volumen, Kraft und Gewicht zusammenpassen.</p></section>' : `<section class="tafel"><div class="energie">${B.ring(m.wert, { g: 124, s: 13, f: B.AMPEL[M.ampel(m.wert)], mitte: `<b style="font-size:38px">${m.wert}</b><small>von 100</small>` })}<div><h2>${{ gruen: 'Läuft richtig gut', gelb: 'Guter Weg, da geht mehr', rot: 'Hier fehlt noch einiges' }[M.ampel(m.wert)]}</h2><p class="leise klein" style="margin-top:6px">Volumen und Progression zählen je 40 %, das Gewicht 20 %.</p></div></div></section>`}
    <section class="tafel">${teilKopf('Volumen', m.volumen.wert)}<p class="leise klein">Sätze der letzten 7 Tage im Vergleich zu deinem Plan${art === 'deload' ? ' im Deload' : art === 'einstieg' ? ' im Wiedereinstieg' : ''}. Nebenmuskeln zählen halb.${PS.freieTage(S.pausen, L.plus(jetzt ? h : so, -6), jetzt ? h : so) ? ' Freie Tage zählen nicht mit.' : ''}</p>${B.netz(m.volumen.gruppen.map(x => ({ ...x, ampel: M.ampel(x.wert) })))}
      ${teil('volumen').map(x => grund({ ...x, text: x.text + (jetzt && x.wert != null && x.wert < 80 && !m.volumen.fehlt.length ? satzTipp(x.k) : '') })).join('')}</section>
    <section class="tafel">${teilKopf('Progression', m.progression.wert)}${teil('progression').map(grund).join('')}<button class="knopf zwei kl auto" style="margin-top:10px" data-a="verlaufteil" data-w="kraft">Alle Kurven</button></section>
    <section class="tafel">${teilKopf('Körpergewicht', m.gewicht.wert)}${teil('gewicht').map(grund).join('')}<button class="knopf zwei kl auto" style="margin-top:10px" data-a="verlaufteil" data-w="gewicht">Zum Gewicht</button></section>
    ${reihe.filter(x => x.v != null).length > 1 ? `<section class="tafel"><h2>Momentum im Verlauf</h2><div class="reihe" role="img" aria-label="Momentum der letzten acht Wochen">${reihe.map(x => `<span style="--f:${B.AMPEL[M.ampel(x.v)]}"><b>${x.v ?? ''}</b><i style="height:${(x.v ?? 0) * 0.52}px"></i>${L.tagMonat(x.d)}</span>`).join('')}</div></section>` : ''}
    <section class="block"><h2>Muskeln im Detail</h2><p class="leise" style="margin-bottom:12px">${jetzt ? 'Diese Woche seit Montag' : 'Diese Woche'}: ${ws.reduce((a, w) => a + satzZahl(w), 0)} Sätze${tonnen(to, ' bewegt')}.</p><div class="koerper">${koerperBild(ist, soll)}</div><div class="stufenlegende klein leise">wenig ${FARBSTUFEN.map(f => `<i style="background:${f}"></i>`).join('')} Plan geschafft</div>
    ${muskelListe(ist, soll)}</section>`;
}
const SPANNEN = { '4w': ['4 Wochen', 28], '3m': ['3 Monate', 91], '1j': ['1 Jahr', 365], alle: ['Alles', 99999] };
const spannenChips = () => `<div class="chips um" style="margin-bottom:16px">${Object.entries(SPANNEN).map(([k, [t]]) => chip('spanne', k, t, V.spanne === k)).join('')}</div>`;
function kraftListe() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]);
  return [...UM.values()].map(u => { const p = L.verlauf(alleW(), u, S.kg).filter(x => x.d >= ab && !x.leicht); return { u, p, a: L.aenderung(p) }; }).filter(x => x.p.length).sort((x, y) => (y.a ?? -1e9) - (x.a ?? -1e9));
}
const regionVon = u => MUSKELN[u.prim[0]]?.[1] || 'g', prozent = a => a == null ? '' : `${a >= 0.5 ? '+' : ''}${fmt(a, Math.abs(a) < 10 ? 1 : 0)} %`;
function vKraft() {
  const l = kraftListe(), mit = l.filter(x => x.a != null && !['cardio'].includes(x.u.art)), m = mit.length ? mit.reduce((a, x) => a + x.a, 0) / mit.length : null;
  return `${spannenChips()}${l.length ? `${m == null ? '<p class="leise">Ab dem zweiten Training mit einer Übung siehst du hier, wie stark du geworden bist.</p>' : `<p><span class="gross">${prozent(m)}</span> <span class="leise">im Schnitt über ${mehrzahl(mit.length, 'Übung', 'Übungen')}</span></p>`}
    <ul class="liste" style="margin-top:16px">${l.map(({ u, p, a }) => `<li><button class="r" data-a="kraft" data-id="${u.id}">${fbild(u.id)}<span class="t">${esc(u.name)}<span>zuletzt ${satzText(u, p.at(-1).satz)}</span></span>${B.mini(p, B.regionFarbe(regionVon(u)))}<span class="w" style="min-width:58px">${prozent(a) || '–'}</span></button></li>`).join('')}</ul>
    <p class="leise klein" style="margin-top:12px">Verglichen wird das geschätzte Maximalgewicht aus dem besten Satz, mit deiner Reserve eingerechnet. Deload-Wochen zählen nicht.</p>` : '<p>In diesem Zeitraum gibt es noch keine Trainings. Nach dem ersten Eintrag beginnt hier deine Kurve.</p>'}`;
}
function vGewicht() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]), g = L.glatt(S.kg).filter(x => x.d >= ab), p = g.map(x => ({ d: x.d, v: x.kg, m: x.m, t: 'Mittel aus 7 Tagen' }));
  const diff = p.length > 1 ? p.at(-1).m - p[0].m : null;
  return `${spannenChips()}${p.length ? `<p><span class="gross">${fmt(p.at(-1).m, 1)}</span> <span class="leise">kg im Mittel${diff == null ? '' : `, ${diff >= 0 ? '+' : ''}${fmt(diff, 1)} kg`}</span></p>${B.linie('kg', p, { b: breite(), farbe: 'var(--gruen)' })}` : '<p>Noch kein Gewicht eingetragen. Am besten morgens nach dem Aufstehen wiegen.</p>'}
    <button class="knopf ${p.length ? 'zwei' : ''}" style="margin:14px 0" data-a="blatt" data-w="wiegen">Gewicht eintragen</button>${zielTafel()}
    <ul class="liste">${[...g].reverse().slice(0, 30).map(x => `<li class="r"><span class="t">${L.langDatum(x.d)}</span><span class="w">${fmt(x.kg, 1)} kg</span><button class="rund" data-a="kg-weg" data-w="${x.d}" aria-label="Eintrag vom ${L.tagMonat(x.d)} löschen">${sym('kreuz', 's')}</button></li>`).join('')}</ul>`;
}
function zielTafel() {
  const p = S.einst.person || {}, kg = kgJetzt(); if (!kg) return '';
  if (!(p.alter > 0 && p.cm > 0)) return `<section class="tafel" style="margin:4px 0 18px"><h2>Zielgewicht</h2><p class="leise">Mit Alter und Größe sagt dir die App, welches Gewicht zu dir passt und wann sich ein neues Ziel lohnt.</p><button class="knopf kl auto" style="margin-top:12px" data-a="blatt" data-w="ziel">Eintragen</button></section>`;
  const z = K.zielgewicht(p), e = empfehlung(), kf = S.kfa.at(-1), a = z && Math.min(z.normVon - 2, kg - 2), b = z && Math.max(z.normBis + 2, kg + 2), x = v => `${((v - a) / (b - a) * 100).toFixed(1)}%`;
  return `<section class="tafel" style="margin:4px 0 18px"><div class="zeile"><h2>${z ? 'Zielgewicht' : 'Dein Ziel'}</h2><span class="marke">${K.MODI[S.einst.modus].name}</span></div>${z ? `<div class="skala"><i style="left:${x(z.von)};width:${((z.bis - z.von) / (b - a) * 100).toFixed(1)}%"></i><b style="left:${x(kg)}">${fmt(kg, 1)} kg</b><span style="left:${x(z.von)}">${z.von}</span><span style="left:${x(z.bis)}">${z.bis}</span></div><p class="leise klein">Grün ist der Bereich, der mit Krafttraining gut zu ${fmt(p.cm)} cm passt${kf ? `. Körperfett zuletzt ${fmt(kf.v, 1)} % ${L.relativ(kf.d).replace(/\.$/, '')}` : ''}.</p>` : ''}<p style="margin-top:10px">${esc(e.text)}</p>${e.weiter ? `<p class="leise klein" style="margin-top:6px">Danach: <b>${e.weiter[0]}</b>, ${e.weiter[1]}.</p>` : ''}<div class="knopfreihe">${e.modus !== S.einst.modus ? `<button class="knopf kl auto" data-a="modus" data-w="${e.modus}">Zu ${K.MODI[e.modus].name} wechseln</button>` : ''}${kfaKnopf('')}</div></section>`;
}
// Ohne eigene Angabe zählen die Trainingstage aus dem Plan
const persVoll = p => p && { ...p, sport: p.sport ?? S.plan.tage.length };
// Der gelernte Verbrauch ist der Start. Ändern sich Schritte oder Trainings, wandert er um den Unterschied mit.
function startKcal(p) {
  const f = K.formel(persVoll(p)), a = S.einst.person; if (!S.verb?.kcal) return f;
  const vorher = a?.schritte && p?.schritte ? K.formel(persVoll({ ...p, schritte: a.schritte, sport: a.sport, hart: a.hart })) : null; return S.verb.kcal + (f && vorher ? f - vorher : 0);
}
// Krankheit und Urlaub ohne Einträge verfälschen den Verbrauch: Diese Tage fehlen, und der Gewichtstrend wird davor und danach getrennt gerechnet
const verbrauchFuer = p => { const weg = PS.ohneLernen(S.pausen, d => !!S.f.get(d)?.length), da = d => !weg.some(x => d >= x.von && d <= x.bis); return K.verbrauch({ tage: [...S.f.keys()].filter(d => d >= L.plus(iso(), -40) && da(d)).map(d => ({ d, kcal: tagesSumme(d).kcal - bonus(d) })), gewichte: weg.length ? S.kg.filter(x => da(x.d)) : S.kg, start: startKcal(p), startSd: S.verb?.sd || 250, heute: iso(), wechsel: [...(S.einst.phasen || []).map(x => x.d), ...weg.flatMap(x => [x.von, L.plus(x.bis, 1)])] }); };
const SICHER = { gut: 'gut gemessen', mittel: 'wird genauer', niedrig: 'noch grob geschätzt' };
function verbrauchTafel() {
  const v = verbrauchFuer(S.einst.person); if (!v.kcal) return '';
  return `<section class="tafel" style="margin-bottom:18px"><div class="zeile"><h2>Dein Verbrauch</h2><span class="marke">${SICHER[v.sicher]}</span></div><p><span class="gross">${fmt(Math.round(v.kcal / 10) * 10)}</span> <span class="leise">kcal am Tag</span></p><p class="leise klein" style="margin-top:8px">${v.gemessen ? 'Gerechnet aus dem, was du isst, und wie sich dein Gewicht bewegt.' : 'Startwert. Mit sieben Tagen Essen und drei Mal Wiegen rechnet die App deinen echten Verbrauch aus.'}</p>${S.einst.ziel ? '<button class="knopf zwei kl auto" style="margin-top:12px" data-a="blatt" data-w="checkin">Wochen-Check-in</button>' : ''}</section>`;
}
function vEssen() {
  const h = iso(), t = Array.from({ length: 14 }, (_, i) => { const d = L.plus(h, i - 13); return { d, ...tagesSumme(d) }; }), z = S.einst.ziel, da = t.filter(x => x.kcal > 0), voll = da.filter(x => x.d !== h), mit = voll.length ? voll : da, m = k => mit.reduce((a, x) => a + x[k], 0) / (mit.length || 1);
  if (!mit.length) return `${verbrauchTafel()}<p>In den letzten 14 Tagen ist nichts eingetragen.</p>`;
  return `${verbrauchTafel()}<h2>Letzte 14 Tage</h2><p style="margin-top:8px"><span class="gross">${fmt(m('kcal'))}</span> <span class="leise">kcal pro Tag im Schnitt aus ${mehrzahl(mit.length, 'Tag', 'Tagen')}${voll.length && da.length > voll.length ? ', ohne heute' : ''}</span></p>${B.saeulen('kcal', t.map(x => ({ d: x.d, v: x.kcal, z: zielAm(x.d)?.kcal })), { b: breite(), ziel: z?.kcal })}${z ? '<p class="leise klein">Grün: höchstens 10 % vom Ziel entfernt.</p>' : ''}
    <div class="balken" style="margin-top:18px">${balken('Eiweiß im Schnitt', m('e'), z?.e, 'var(--blau)')}${balken('Kohlenhydrate im Schnitt', m('k'), z?.k, 'var(--gelb)')}${balken('Fett im Schnitt', m('f'), z?.f, 'var(--rot)')}</div>${mitListe('naehrschnitt', naehrSchnitt)}`;
}

/* ==================== Coach ==================== */
function coach() {
  return `<div class="kopf"><h1>Coach</h1></div><p style="margin-bottom:16px">Die App schreibt den Text, deine Claude-App antwortet. So läuft alles über dein eigenes Konto.</p>
    <ul class="liste">${Object.entries(C.THEMEN).map(([k, t]) => `<li><button class="r" data-a="coach" data-w="${k}"><span class="t">${t.titel}<span>${t.kurz}</span></span>${sym('weiter', 's')}</button></li>`).join('')}</ul>
    <button class="knopf zwei" style="margin-top:16px" data-a="blatt" data-w="einfuegen">Antwort von Claude einfügen</button>`;
}
function coachText(art, wunsch, gesamt) {
  const h = iso(), ab = L.plus(h, -91), v = L.volumen(alleW(), L.plus(h, -6), h, UM), z = S.einst.ziel, g = L.glatt(S.kg).filter(x => x.d >= ab), e = Array.from({ length: 7 }, (_, i) => tagesSumme(L.plus(h, -i))).filter(x => x.kcal);
  return C.text(art, {
    wunsch, gesamt, heute: h, plan: C.planText(S.plan, UM, voll), leistung: C.leistungText(alleW(), UM, S.kg, voll, ab), geraete: C.geraeteListe(da(), voll),
    phase: S.zyk.an && S.zyk.start ? (p => p.b ? `Gerade ist ${p.art === 'pause' ? 'Trainingspause' : `Wiedereinstieg nach einer Pause, Ziel sind ${p.rir} Wiederholungen in Reserve`}. Danach geht es mit Woche ${p.nr} von ${p.von} weiter.` : `Diese Woche ist ${T.PHASEN[p.art].name} (Woche ${p.nr} von ${p.von}), Ziel sind ${p.rir} Wiederholungen in Reserve.`)(phaseAm(h)) : '', modus: K.MODI[S.einst.modus]?.name, momentum: (m => m.wert == null ? '' : `${m.wert} von 100 (Volumen ${m.volumen.wert ?? '–'}, Progression ${m.progression.wert ?? '–'}, Körpergewicht ${m.gewicht.wert ?? '–'})`)(momentumJetzt()),
    ziel: z ? `${z.kcal} kcal, ${z.e} g Eiweiß, ${z.k} g Kohlenhydrate, ${z.f} g Fett` : '2500 kcal, 140 g Eiweiß',
    suppl: SU.coachZeile(S.suppl, supplJung()), pause: PS.coachZeile(S.pausen, h),
    volumen: Object.entries(v).map(([m, n]) => `${MUSKELN[m][0]} ${fmt(n, 1)}`).join(', '),
    aktiv: Array.from({ length: 7 }, (_, i) => aktAm(L.plus(h, -i))).flat().map(a => `${AK.ARTEN[a.art][0]} ${a.min} Minuten`).join(', '),
    essen: e.length ? `im Schnitt ${fmt(e.reduce((a, x) => a + x.kcal, 0) / e.length)} kcal und ${fmt(e.reduce((a, x) => a + x.e, 0) / e.length)} g Eiweiß pro Tag${z ? `, Ziel ${z.kcal} kcal und ${z.e} g` : ''}` : '',
    gewicht: g.length ? `${fmt(g.at(-1).m, 1)} kg${g.length > 1 ? `, seit ${g[0].d} ${fmt(g.at(-1).m - g[0].m, 1)} kg` : ''}` : '',
  });
}

/* ==================== Blätter (Unterseiten) ==================== */
const liste = l => `<ul class="liste">${l.join('')}</ul>`, zeileKnopf = (a, t, u = '', x = '') => `<li><button class="r" data-a="${a}" ${x}><span class="t">${t}${u ? `<span>${u}</span>` : ''}</span>${sym('weiter', 's')}</button></li>`;
const BL = {
  einstellungen() {
    const e = S.einst, F = { bunt: '', kreide: '#f2efe6', blau: '#6ba3ff', gelb: '#ffc933', rot: '#ff6f66', gruen: '#3ed285' }, N = { bunt: 'Bunt, jeder Bereich hat seine Farbe', kreide: 'Weiß', blau: 'Blau', gelb: 'Gelb', rot: 'Rot', gruen: 'Grün' }, ph = phaseAm(iso());
    return { t: 'Einstellungen', r: `${liste([zeileKnopf('blatt', 'Ziel und Kalorien', e.ziel ? `${K.MODI[e.modus].name}, ${fmt(e.ziel.kcal)} kcal, ${e.ziel.e} g Eiweiß` : 'Noch nicht festgelegt', 'data-w="ziel"'), zeileKnopf('blatt', 'Wochenphasen', S.zyk.an ? S.zyk.start ? ph.b ? `Gerade ${ph.art === 'pause' ? pausenName(ph.b) : 'Wiedereinstieg'}, danach Woche ${ph.nr}` : `Gerade ${T.PHASEN[ph.art].name}, Woche ${ph.nr} von ${ph.von}` : 'Noch nicht festgelegt' : 'Aus', 'data-w="zyklus"'), zeileKnopf('blatt', 'Gewichte der Geräte', 'Schritte und höchstes Gewicht', 'data-w="gewichte"'), zeileKnopf('blatt', 'Bisherige Daten übernehmen', 'Screenshots, Tabelle oder Startgewichte', 'data-w="alt"')])}
      ${liste([zeileKnopf('suppl-auf', 'Supplemente', S.suppl.l.length ? esc(S.suppl.l.map(x => x.n).join(', ')) : 'Aussuchen und abhaken'), zeileKnopf('auszeit', 'Urlaub, Krankheit, Pause', auszeitStand())])}
      <section class="block"><h2>Farbe</h2><div class="farben">${Object.entries(F).map(([k, c]) => `<button data-a="farbe" data-w="${k}" class="${k}" style="--c:${c}" aria-pressed="${e.farbe === k}" aria-label="${N[k]}"></button>`).join('')}</div></section>
      <section class="block"><h2>Startseite</h2><label class="schalter"><span>Flammen zeigen<br><small class="leise">Wie oft du am Stück dabei warst</small></span><input type="checkbox" data-i="flammen" ${e.flammen !== false ? 'checked' : ''}></label><label class="schalter"><span>Empfehlungen zeigen</span><input type="checkbox" data-i="tipps" ${e.tipps !== false ? 'checked' : ''}></label></section>
      <section class="block"><h2>Beim Training</h2><label class="schalter"><span>Vorher nach Befinden fragen<br><small class="leise">Muskelkater und Müdigkeit passen das Training an</small></span><input type="checkbox" data-i="abfrage" ${e.abfrage !== false ? 'checked' : ''}></label><label class="schalter"><span>Ton am Ende der Pause<br><small class="leise">Nur bei offener App</small></span><input type="checkbox" data-i="ton" ${e.ton ? 'checked' : ''}></label><label class="schalter"><span>Bildschirm anlassen<br><small class="leise">Braucht mehr Akku</small></span><input type="checkbox" data-i="wach" ${e.wach ? 'checked' : ''}></label></section>
      <section class="block"><h2>Sicherung</h2><p class="leise" style="margin-bottom:12px">Alle Einträge liegen nur auf diesem Gerät. ${e.sicherung ? `Letzte Sicherung ${punkt(L.relativ(e.sicherung))}` : 'Es gibt noch keine Sicherung.'}</p><div class="stapel"><button class="knopf" data-a="sichern">Sicherung speichern</button><label class="knopf zwei">Sicherung einspielen<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label></div></section>
      <section class="block">${liste([zeileKnopf('blatt', 'Datenquellen und Lizenzen', '', 'data-w="quellen"')])}<button class="knopf weg" style="margin-top:14px" data-a="alles-weg">Alle Daten löschen</button><p class="leise klein" style="text-align:center;margin-top:10px">Version ${VERSION}</p></section>` };
  },
  quellen: () => ({ t: 'Datenquellen', r: `<div class="stapel"><p><b>Lebensmittelliste:</b> Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, DOI 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.</p><p><b>Barcodes und Marken:</b> Open Food Facts, Lizenz ODbL 1.0. Freiwillige pflegen die Daten ein, deshalb können Werte falsch sein. Beim Scannen und bei der Online-Suche geht die Nummer oder das Suchwort an Open Food Facts, dazu wie bei jeder Internetseite deine IP-Adresse. Deine Einträge gehen nie mit.</p><p><b>Kalorienziel:</b> Startwert nach Mifflin-St Jeor für Erwachsene und Schofield für 10 bis 17 Jahre, dazu Schritte und Trainings. Die Formel rechnet absichtlich etwas vorsichtig, weil man beim Eintragen leicht etwas vergisst. Danach rechnet die App mit deinem Essen und deinem Gewichtstrend, 7.700 kcal je Kilogramm. Richtwert für Fett: Deutsche Zeitschrift für Sportmedizin, September 2020.</p><p><b>Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren:</b> Richtwerte der Deutschen Gesellschaft für Ernährung, der Weltgesundheitsorganisation, der EFSA und der EU-Verordnung 1169/2011. Mehr steht dort, wenn du einen Wert antippst.</p><p><b>Supplemente, Krankheit und Pause:</b> Die Quellen stehen direkt auf den Seiten.</p><p><b>Trainingssteuerung:</b> Maximalkraft nach Epley, Wiederholungen in Reserve zählen mit. Eine leichte Woche etwa alle fünf bis sechs Wochen ist im Kraftsport üblich (Rogerson und andere 2024, Sports Medicine Open). Mehr Muskeln durch einen Deload sind nicht belegt, eine ganze Woche Pause kostete etwas Kraft (Coleman und andere 2024, PeerJ). Im Aufbau sinkt die Reserve von Woche zu Woche, das brachte so viel wie immer eine Wiederholung vor Schluss (Martikainen und andere 2025, Journal of Science in Sport and Exercise). Mehr Wiederholungen bringen ähnlich viel wie mehr Gewicht (Plotkin und andere 2022, PeerJ). Mehr als eine Minute Satzpause bringt beim Muskelaufbau einen kleinen Vorteil, ab 90 Sekunden ist kaum noch ein Unterschied messbar (Singer und andere 2024, Frontiers in Sports and Active Living). Für volle Kraft gibt die App 2 bis 3 Minuten vor. Zum Aufwärmen reichen leichte Sätze derselben Übung (Iversen und andere 2021, Sports Medicine). 40 und 80 % vom Trainingsgewicht mit je sechs Wiederholungen machten die ersten schweren Sätze etwas schneller (Ribeiro und andere 2021, Journal of Men’s Health).</p><p><b>Aktivitäten:</b> Compendium of Physical Activities 2024. Vom zusätzlichen Verbrauch bleiben im Schnitt nur 72 % übrig, weil der Körper anderswo spart (Careau und andere 2021, Current Biology). Die Anteile von 50 und 75 % sind eine Faustregel.</p><p><b>Phasen:</b> Aufbau mit kleinem Überschuss (Iraki und andere 2019, Sports), Abnehmen mit 0,5 bis 1 % Gewicht pro Woche (Helms und andere 2014). Die Obergrenze beim Körperfett folgt Gallagher und anderen 2000 (American Journal of Clinical Nutrition), die übrigen Grenzen sind übliche Praxisregeln.</p><p><b>Körperfett:</b> Der erste Vorschlag kommt aus der Formel von Deurenberg und anderen 1991 (British Journal of Nutrition), sie liegt im Schnitt gut vier Prozentpunkte daneben. Die Beschreibungen und Figuren sind Anhaltspunkte. Bei den Figuren bleibt die Muskelmasse gleich, Gewicht und Bauchumfang passen zum Körperfett (Formel der US Navy, Hodgdon und Beckett 1984). Der normale Bereich folgt Gallagher und anderen 2000.</p><p><b>Figuren:</b> MakeHuman, Lizenz CC0, für diese App umgerechnet.</p><p><b>Befinden und Muskelkater:</b> Je näher am Versagen, desto mehr Ermüdung und Muskelkater (Refalo und andere 2023, Sports Medicine Open). Ab welchem Wert die App mehr Reserve lässt, ist eine Praxisregel.</p><p><b>Urlaub und Krankheit:</b> Wie lange du nach einem Infekt wartest, folgt der Deutschen Herzstiftung 2023 und dem IOC-Konsens 2022, der sanfte Anfang nach langer Pause CSCCa und NSCA 2019. Die genauen Zahlen für Sätze, Gewicht und Reserve sind daraus abgeleitet.</p><p><b>Plan nach Wunsch:</b> American College of Sports Medicine 2026, Pelland und andere 2026 (Sports Medicine), Remmert und andere 2025 (Vorabveröffentlichung).</p><p><b>3D-Figur und Übungstexte:</b> für diese App gemacht.</p><p><b>Barcode-Leser:</b> zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). <b>Schrift:</b> Saira (SIL OFL 1.1).</p><p>Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste eines Studios.</p></div>` }),
  ziel() {
    const p = V.pers ||= persNeu();
    return { t: 'Ziel und Kalorien', r: `<div class="stapel"><div class="segment">${[['m', 'Mann'], ['w', 'Frau']].map(([k, t]) => `<button data-a="pers" data-k="g" data-w="${k}" aria-pressed="${p.g === k}">${t}</button>`).join('')}</div>
      <div class="paar">${zahlfeld('Alter', 'pers', p.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'pers', p.cm, 'data-k="cm"')}</div><div class="paar">${zahlfeld('Körpergewicht in kg', 'pers', p.kg, 'data-k="kg"')}${zahlfeld('Körperfett in %', 'pers', p.kfa, 'data-k="kfa" placeholder="wenn bekannt"')}</div>${p.alter < 18 ? '' : '<button class="knopf zwei kl auto" data-a="kfas-auf" data-w="ziel">Körperfett schätzen</button>'}
      <div class="feld"><span>Schritte am Tag, im Schnitt</span><div class="chips um">${L.SCHRITTE.map(([n, t]) => chip('pers', n, t, L.schrittStufe(p.schritte) === n, 'data-k="schritte"')).join('')}</div></div>
      <div class="feld"><span>Trainings pro Woche</span><div class="chips um">${[0, 1, 2, 3, 4, 5, 6].map(n => chip('pers', n, n === 6 ? '6 oder mehr' : n, Math.min(6, p.sport ?? S.plan.tage.length) === n, 'data-k="sport"')).join('')}</div></div>
      <label class="schalter"><span>Körperlich harte Arbeit<br><small class="leise">Zum Beispiel auf dem Bau oder in der Pflege</small></span><input type="checkbox" data-i="hart" ${p.hart ? 'checked' : ''}></label></div>
      <section class="block"><h2>Dein Ziel</h2><div id="modi">${modi()}</div></section>
      <div id="zielwerte" class="block">${zielwerte()}</div>
      <label class="schalter" style="margin-top:14px"><span>Ziel jede Woche anpassen<br><small class="leise">Der Check-in schlägt vor, du entscheidest</small></span><input type="checkbox" data-i="auto" ${S.einst.auto !== false ? 'checked' : ''}></label>`, f: '<button class="knopf" data-a="ziel-ok">Speichern</button>' };
  },
  checkin() {
    const h = iso(), kp = PS.checkAb(S.pausen, h), jetzt = S.einst.auto === false ? kp == null && K.checkinFaellig(S.check, h, '2000-01-01') : checkFaellig(h), c = V.check = checkinRechnen(), d = c.neu ? c.neu.kcal - (c.alt?.kcal || 0) : 0, e = S.einst.person?.alter && S.einst.person?.cm ? empfehlung() : null, w = c.phase = jetzt && e && e.modus !== S.einst.modus && !abgelehnt(e.modus) ? checkinRechnen(e.modus) : null, zurPhase = w?.neu && w.neu.modus === e.modus;
    return { t: 'Wochen-Check-in', r: `${jetzt ? '' : `<div class="hinweis" style="margin-bottom:16px">${kp === '' || PS.krank(S.pausen, h) ? 'Solange du krank bist, macht der Check-in Pause. Dein Ziel bleibt, wie es ist.' : `Das ist ein Zwischenstand. ${checkTermin(h) > h ? `Der nächste Check-in ist am ${L.langDatum(checkTermin(h))}, erst dann ändert sich dein Ziel.` : 'Für den Check-in braucht die App fünf Tage mit Essen.'}`}</div>`}<div class="stapel">${c.text.slice(0, jetzt && !(zurPhase && c.alt) ? 9 : 3).map(t => `<p>${esc(t)}</p>`).join('')}</div>${c.neu && !zurPhase ? `<section class="tafel" style="margin-top:20px"><div class="wechsel"><div><p class="leise klein">Bisher</p><span class="gross">${c.alt ? fmt(c.alt.kcal) : '–'}</span></div>${sym('weiter')}<div><p class="leise klein">${jetzt ? 'Neu' : 'Stand heute'}</p><span class="gross" style="color:var(--gruen2)">${fmt(c.neu.kcal)}</span></div></div><ul class="uebersicht" style="margin-top:14px">${[['Eiweiß', 'e'], ['Kohlenhydrate', 'k'], ['Fett', 'f']].map(([t, k]) => `<li><span>${t}</span><span class="z">${c.alt ? `${c.alt[k]} → ` : ''}<b style="color:var(--text)">${c.neu[k]} g</b></span></li>`).join('')}</ul></section>` : ''}
      ${zurPhase ? `<section class="tafel phasenneu"><p class="leise klein">Zeit für die nächste Phase</p><h2>${K.MODI[S.einst.modus].name} ${sym('weiter', 's')} ${K.MODI[e.modus].name}</h2><p>${esc(e.text)}</p><div class="wechsel" style="margin-top:16px"><div><p class="leise klein">Bisher</p><span class="gross">${c.alt ? fmt(c.alt.kcal) : '–'}</span></div>${sym('weiter')}<div><p class="leise klein">Neu</p><span class="gross" style="color:var(--gruen2)">${fmt(w.neu.kcal)}</span></div></div><p class="leise" style="margin-top:10px">${makroText(w.neu)}</p></section>${kfaFehlt() ? kfaKnopf('', 'style="margin-top:14px"') : ''}` : e ? `<p class="leise" style="margin-top:18px">${esc(e.text)}</p>${kfaFehlt() ? kfaKnopf('', 'style="margin-top:12px"') : ''}` : `<div class="hinweis" style="margin-top:18px">Mit Alter und Größe sagt dir die App auch, wann sich ein anderes Ziel lohnt.<button class="knopf zwei kl" data-a="blatt" data-w="ziel">Eintragen</button></div>`}
      ${S.check?.liste?.length ? `<section class="block"><h2>Frühere Check-ins</h2><ul class="liste">${[...S.check.liste].reverse().slice(0, 12).map(x => `<li class="r"><span class="t">${L.langDatum(x.d)}<span>Verbrauch etwa ${fmt(x.v)} kcal</span></span><span class="w">${fmt(x.kcal)}<small>kcal Ziel</small></span></li>`).join('')}</ul></section>` : ''}`,
      f: c.neu && !jetzt ? '<button class="knopf zwei" data-a="zu">Schließen</button>' : c.neu && zurPhase ? `<div class="stapel"><button class="knopf" data-a="checkin-ok" data-w="phase">Zu ${K.MODI[e.modus].name} wechseln</button><button class="knopf zwei" data-a="checkin-ok" data-w="neu">Bei ${K.MODI[S.einst.modus].name} bleiben, ${fmt(c.neu.kcal)} kcal</button></div>` : c.neu ? `<div class="stapel"><button class="knopf" data-a="checkin-ok" data-w="neu">${d ? 'Neues Ziel übernehmen' : 'Passt, weiter so'}</button>${d || !c.alt ? '<button class="knopf zwei" data-a="checkin-ok" data-w="alt">Beim alten Ziel bleiben</button>' : ''}</div>` : '<button class="knopf" data-a="blatt" data-w="ziel">Ziel eintragen</button>' };
  },
  form(p) {
    const f = V.form, ueb = p.laeuft ? S.aktiv.ueb : planTag(p.id).ueb, alle = BF.muskeln(ueb, U), zeig = p.alle ? alle : alle.filter((k, i) => i < 3 || f.k[k] > 0);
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
      ${zahlfeld('Aktive kcal von Uhr oder Handy', 'aktkcal', a.hand, 'placeholder="wenn bekannt"')}</div><div id="aktinfo" style="margin-top:16px">${b}</div>
      <p class="leise klein" style="margin-top:14px">Zähl nur die Zeit, in der du dich bewegst, beim Skifahren also ohne Lift und Pause. Dein Krafttraining und deine üblichen Schritte sind schon eingerechnet.</p>`, f: '<button class="knopf" data-a="akt-ok">Eintragen</button>' };
  },
  planer() {
    const p = V.pl ||= { schritt: 0, ziele: [], tage: [], stufe: 'neu', ort: 'studio', ich: {} }, s = p.schritt, n = p.tage.length, hoechst = PL.hoechstens(n), weiter = (t, an = true) => `<button class="knopf" data-a="pl-schritt" data-r="1" ${an ? '' : 'disabled'}>${t}</button>`, zurueck = s ? '<button class="knopf zwei" data-a="pl-schritt" data-r="-1">Zurück</button>' : V.frisch ? '<button class="knopf zwei" data-a="plan-spaeter">Später, erst mal umsehen</button>' : '';
    const kopf = `<div class="plschritte" role="img" aria-label="Schritt ${s + 1} von 4">${[0, 1, 2, 3].map(i => `<i class="${i <= s ? 'an' : ''}"></i>`).join('')}</div>`, fuss = b => `<div class="stapel">${b}${zurueck}</div>`;
    if (s === 0) return { t: V.frisch ? 'Willkommen bei Training' : 'Trainingsplan nach Wunsch', r: `${kopf}${V.frisch ? `<section class="ich"><h2>Wer bist du?</h2>${segment('pl-ich', p.ich.g, [['m', 'Mann'], ['w', 'Frau']])}<div class="drei">${[['alter', 'Alter'], ['cm', 'Größe in cm'], ['kg', 'Gewicht in kg']].map(([k, t]) => zahlfeld(t, 'plich', p.ich[k], `data-k="${k}"`)).join('')}</div><p class="leise klein">Damit passen Kalorien, Körperfett und Figur zu dir. Die Zahlen kannst du auch später eintragen.</p></section>` : ''}<h2>An welchen Tagen trainierst du?</h2><p class="leise" style="margin:6px 0 14px">Tippe deine Tage an. Zwei bis vier sind für die meisten ideal.</p><div class="wt gross">${L.KURZ.map((k, i) => `<button data-a="pl-tag" data-w="${i}" aria-pressed="${p.tage.includes(i)}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div>
      <p style="margin-top:14px">${n ? `<b>${mehrzahl(n, 'Tag', 'Tage')} pro Woche.</b> ${n === 1 ? 'Das reicht für den Anfang. Mit zwei Tagen wirst du deutlich schneller stärker.' : n === 7 ? 'Lass mindestens einen Tag frei, Muskeln wachsen in der Pause.' : n <= 3 && PL.nebeneinander(p.tage) ? 'Du trainierst jedes Mal den ganzen Körper. Besser ist ein freier Tag dazwischen, wenn du das einrichten kannst.' : n <= 3 ? 'Du trainierst jedes Mal den ganzen Körper.' : 'Oberkörper und Unterkörper wechseln sich ab.'}` : ''}</p>${V.frisch ? '<label class="knopf leer kl auto" style="margin-top:18px">Ich habe schon eine Sicherung<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label>' : ''}`, f: fuss(weiter('Weiter', n > 0 && n < 7)) };
    if (s === 1) return { t: 'Was ist dir wichtig?', r: `${kopf}<h2>Was soll zuerst wachsen?</h2><p class="leise" style="margin:6px 0 14px">${hoechst === 1 ? 'Bei einem Trainingstag geht ein Schwerpunkt.' : `Tippe bis zu ${hoechst} an, das Wichtigste zuerst.`} Oder lass alles frei, dann wird der ganze Körper gleichmäßig trainiert.</p><div class="plziele">${Object.entries(PL.ZIELE).map(([k, [t]]) => { const i = p.ziele.indexOf(k); return `<button data-a="pl-ziel" data-w="${k}" aria-pressed="${i >= 0}"><b>${t}</b>${i >= 0 ? `<i>${i + 1}</i>` : ''}</button>`; }).join('')}</div><p class="leise klein" style="margin-top:16px">Der Schwerpunkt kommt im Training zuerst dran und bekommt die meisten Sätze pro Woche. Alles andere bleibt dabei.</p>`, f: fuss(weiter(p.ziele.length ? 'Weiter' : 'Ganzen Körper gleichmäßig')) };
    if (s === 2) { const w = (k, v, t, u) => `<button class="wahl" data-a="pl-wert" data-k="${k}" data-w="${v}" aria-pressed="${p[k] === v}"><span><b>${t}</b><small>${u}</small></span></button>`; return { t: 'Noch zwei Fragen', r: `${kopf}<h2>Wie viel Erfahrung hast du?</h2>${w('stufe', 'neu', 'Neu dabei', 'Weniger als ein halbes Jahr oder nach langer Pause')}${w('stufe', 'geuebt', 'Geübt', 'Ich trainiere seit mindestens einem halben Jahr')}<section class="block"><h2>Wo trainierst du?</h2>${w('ort', 'studio', 'Im Fitnessstudio', 'Mit Geräten und Kabelzügen')}${w('ort', 'zuhause', 'Zu Hause', 'Mit Kurzhanteln und einer Bank')}</section><p class="leise klein" style="margin-top:16px">Hast du Schmerzen, eine Krankheit oder bist schwanger, sprich vorher mit deiner Ärztin oder deinem Arzt.</p>`, f: fuss(weiter('Plan ansehen')) }; }
    const T = p.plan ||= PL.erstelle({ ...p, aus: S.uaus }, UM), v = PL.saetzeJeTeil(T, UM), fok = new Set(p.ziele.flatMap(z => PL.ZIELE[z][1])), max = Math.max(...Object.values(v));
    return { t: 'Dein Plan', r: `${kopf}<p>${p.ziele.length ? `<b>${esc(p.ziele.map(z => PL.ZIELE[z][0]).join(', '))}</b> ${p.ziele.length > 1 ? 'kommen' : 'kommt'} zuerst und ${p.ziele.length > 1 ? 'bekommen' : 'bekommt'} die meisten Sätze.` : 'Der ganze Körper wird gleichmäßig trainiert.'}</p>
      ${T.map(t => `<section class="tafel" style="margin-top:12px"><div class="zeile"><h2>${L.TAGE[t.wtag]}</h2><span class="marke">etwa ${PL.minuten(t)} Min.</span></div><p class="leise" style="margin:-8px 0 8px">${t.name}</p><ul class="uebersicht">${t.ueb.map(x => `<li><span>${esc(U(x.id).name)}${x.f ? ' <i class="marke fok">Schwerpunkt</i>' : ''}</span><span class="z">${mehrzahl(x.s, 'Satz', 'Sätze')}</span></li>`).join('')}</ul></section>`).join('')}
      <section class="block"><h2>Sätze pro Woche</h2><p class="leise klein" style="margin-bottom:10px">Muskeln, die nur mithelfen, zählen halb.${fok.has('quads') && !fok.has('po') ? ' Der Po arbeitet bei fast allen Beinübungen voll mit, darum hat er hier so viele Sätze.' : ''}</p>${Object.entries(v).map(([k, x]) => `<div class="cwoche"><span>${PL.TEILE[k][0]}</span><div class="spur"><i style="width:${x / max * 100}%;background:${fok.has(k) ? 'var(--akzent)' : 'var(--linie2)'}"></i></div><span class="z">${fmt(x, 1)}</span></div>`).join('')}</section>
      <section class="block"><h2>Warum so?</h2><div class="stapel"><p>Ab etwa zehn Sätzen pro Muskel und Woche wachsen Muskeln besonders gut, unter vier tut sich wenig. Darum bekommt dein Schwerpunkt am meisten, und der Rest fällt nicht zurück.</p><p>Was du zuerst trainierst, wird schneller stärker. Für das Wachstum allein ist die Reihenfolge egal.</p><p class="leise klein">Quellen: American College of Sports Medicine 2026, Pelland und andere 2026, Remmert und andere 2025.</p></div></section>`,
      f: `<div class="stapel"><button class="knopf" data-a="pl-ok">Diesen Plan nehmen</button>${zurueck}</div>` };
  },
  zyklus() {
    const z = S.zyk, ph = phaseAm(iso());
    return { t: 'Wochenphasen', r: `<p class="leise">Dein Training läuft in Runden: ${z.auf} Wochen Aufbau, in denen du dich jede Woche etwas steigerst, dann eine Woche alles geben und eine Woche erholen. Gewicht und Wiederholungen passen sich von selbst an.</p><p class="leise" style="margin-top:8px">„3 in Reserve“ heißt: Hör mit dem Satz auf, wenn du noch drei Wiederholungen schaffen würdest.</p><label class="schalter" style="margin-top:8px"><span>Wochenphasen nutzen</span><input type="checkbox" data-i="zyk-an" ${z.an ? 'checked' : ''}></label>
      ${z.an ? `<section class="block"><h2>Diese Woche ist</h2>${z.start ? '' : '<p class="leise">Fängst du gerade erst an, nimm Woche 1.</p>'}${ph.b && z.start ? `<div class="hinweis">${ph.art === 'pause' ? `${pausenName(ph.b)}: Der Zyklus steht still und geht danach mit Woche ${ph.nr} weiter.` : `Wiedereinstieg bis ${L.tagMonat(ph.b.einBis)}, danach kommt Woche ${ph.nr}. Tippst du hier eine Woche an, endet er.`}</div>` : ''}${T.folge(z).map((a, i) => `<button class="wahl" data-a="zyk-woche" data-w="${i}" aria-pressed="${!!z.start && !ph.b && ph.nr - 1 === i}"><span><b>Woche ${i + 1}: ${T.PHASEN[a].name}</b><small>${reserveText(T.reserve(z, i))}${a === 'deload' ? ', weniger Sätze, leichter' : ''}</small></span></button>`).join('')}</section>
      <section class="block"><h2>Anpassen</h2>${stellZeile('Wochen Aufbau', 'zyk-auf', '', z.auf)}${[['von', 'Reserve in Woche 1'], ['bis', `Reserve in Woche ${z.auf}`], ['peak', 'Reserve in der Peak Week'], ['deload', 'Reserve im Deload']].map(([k, t]) => stellZeile(t, 'zyk-rir', k, z.rir[k])).join('')}</section>
      <section class="block"><h2>Warum so?</h2><div class="stapel"><p>Kraftsportler machen im Schnitt alle fünf bis sechs Wochen eine leichte Woche, damit sich die Müdigkeit nicht aufstaut.</p><p>Im Aufbau lässt du jede Woche etwas weniger in Reserve. Das bringt so viel wie immer kurz vor dem Limit, fühlt sich aber leichter an.</p><p>Mehr Muskeln durch den Deload selbst sind nicht belegt. Er ist zum Erholen da. Ganz pausieren kostet etwas Kraft, darum trainierst du leicht weiter.</p><p class="leise klein">Quellen: Rogerson und andere 2024, Martikainen und andere 2025, Coleman und andere 2024.</p></div></section>` : ''}` };
  },
  gewichte() {
    const ids = [...new Set(S.plan.tage.flatMap(t => t.ueb.map(p => p.id)))].filter(id => !ohneRir(U(id)));
    return { t: 'Gewichte der Geräte', r: `<p class="leise" style="margin-bottom:8px">Schau beim nächsten Mal auf den Gewichtsblock: Wie groß sind die Schritte, und wo ist Schluss? Leere Felder schätzt die App. Mehr Einstellungen gibt es, wenn du auf das Gerät tippst.</p><ul class="liste">${ids.map(id => { const u = U(id), g = S.gew[id] || {}; return `<li style="padding:12px 0"><button class="zeile" style="width:100%;min-height:54px" data-a="geraet" data-id="${id}"><span>${esc(u.name)}<br><small class="leise">${(x => x ? `zuletzt ${satzText(u, x.saetze.at(-1))}` : g.start ? `Start mit ${fmt(g.start, 2)} kg` : `${GRUPPEN[u.gruppe]}, ${ARTEN[u.art].kg}`)(L.letztes(alleW(), id))}</small></span>${fbild(id)}</button><div class="paar" style="margin-top:8px">${zahlfeld('Schritt', 'gew', g.schritt, `data-id="${id}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}"`)}${zahlfeld('Höchstes', 'gew', g.max, `data-id="${id}" data-k="max" placeholder="offen"`)}</div></li>`; }).join('')}</ul>` };
  },
  // Körperfett grob auswählen. Von Gewicht oder Ziel aus geöffnet landet der Wert dort im Feld, sonst wird er gleich gespeichert.
  kfa() {
    const k = V.kfas, jung = k.alter > 0 && k.alter < 18;
    return { t: 'Körperfett schätzen', r: `${k.fehlt ? `<div class="stapel" style="margin-bottom:18px">${segment('kfasg', k.g, [['m', 'Mann'], ['w', 'Frau']])}<div class="paar">${zahlfeld('Alter', 'kfasf', k.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'kfasf', k.cm, 'data-k="cm"')}</div>${k.ohneKg ? zahlfeld('Gewicht in kg', 'kfasf', k.kg, 'data-k="kg"') : ''}</div>` : ''}<div id="kfaliste">${kfaListe()}</div>`, f: jung ? '<button class="knopf zwei" data-a="zu">Schließen</button>' : '<button class="knopf" data-a="kfas-ok">Übernehmen</button>', immer: () => { menschZeigen(); kfaZeigen(); } };
  },
  wiegen: () => ({ t: 'Körpergewicht', r: `<div class="stapel">${zahlfeld('Gewicht in kg', 'kgneu', V.kgneu?.kg ?? null, `placeholder="${S.kg.length ? fmt(L.glatt(S.kg).at(-1).kg, 1) : 'z. B. 80,5'}"`)}<label class="feld"><span>Datum</span><input type="date" data-i="kgdatum" value="${V.kgneu?.d || iso()}" max="${iso()}"></label>${zahlfeld('Körperfett in %, wenn du es weißt', 'kfaneu', V.kgneu?.kfa ?? null, S.kfa.length ? `placeholder="zuletzt ${fmt(S.kfa.at(-1).v, 1)}"` : '')}${kfaKnopf('wiegen', 'style="justify-self:start"')}</div>`, f: '<button class="knopf" data-a="kg-ok">Eintragen</button>' }),
  tagplan({ id }) {
    const t = S.plan.tage.find(x => x.id === id); if (!t) return { t: 'Trainingstag', r: '' };
    return { t: t.name, r: `<div class="stapel">${feld('Name', 'tagname', t.name, `data-id="${id}" maxlength="40"`)}
      <div class="feld"><span>Wochentag</span><div class="wt">${L.KURZ.map((k, i) => `<button data-a="tagwt" data-id="${id}" data-w="${i}" aria-pressed="${t.wtag === i}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div></div>
      <div class="feld"><span>Ausweichtag</span><div class="wt">${L.KURZ.map((k, i) => `<button data-a="tagalt" data-id="${id}" data-w="${i}" aria-pressed="${t.alt === i}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div></div>
      <div class="feld"><span>Bereich</span><div class="chips um">${[['o', 'Oberkörper'], ['u', 'Unterkörper'], ['g', 'Ganzer Körper']].map(([k, n]) => chip('tagregion', k, n, t.region === k, `data-id="${id}"`)).join('')}</div></div></div>
      <section class="block"><h2>Übungen</h2><ul class="liste">${t.ueb.map((p, i) => { const u = U(p.id), auf = V.planoffen === i, E = ARTEN[u.art].wdh || 'Wdh.';
        return `<li><button class="r" data-a="planoffen" data-n="${i}" aria-expanded="${auf}">${fbild(p.id)}<span class="t">${esc(u.name)}<span>${GRUPPEN[u.gruppe]}, ${mehrzahl(p.s, 'Satz', 'Sätze')} mit ${p.von} bis ${p.bis} ${E}${p.p ? `<br>${uhrzeit(p.p)} Min. Pause` : ''}</span></span>${sym(auf ? 'hoch' : 'runter', 's')}</button>
        ${auf ? `<div class="stapel" style="padding-bottom:16px">${[['s', 'Sätze', 1], ['von', `Von ${E}`, 1], ['bis', `Bis ${E}`, 1], ['p', 'Pause in Minuten', 15]].map(([k, n, s]) => `<div class="zeile"><span>${n}</span><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${-s}" aria-label="${n} weniger">${sym('minus', 's')}</button><b class="z" style="width:44px;text-align:center;font-size:21px">${k === 'p' ? uhrzeit(p.p) : p[k]}</b><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${s}" aria-label="${n} mehr">${sym('plus', 's')}</button></div>`).join('')}
          <div class="chips um" style="margin-top:14px"><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="-1" ${i ? '' : 'disabled style="opacity:.4"'}>Nach oben</button><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="1" ${i < t.ueb.length - 1 ? '' : 'disabled style="opacity:.4"'}>Nach unten</button><button class="chip" data-a="geraet" data-id="${p.id}">Ausführung</button><button class="chip" data-a="plantausch" data-id="${id}" data-n="${i}">Tauschen</button><button class="chip" data-a="planweg" data-id="${id}" data-n="${i}">Entfernen</button></div></div>` : ''}</li>`; }).join('')}</ul>
      <button class="knopf zwei" style="margin-top:14px" data-a="plandazu" data-id="${id}">Übung hinzufügen</button><button class="knopf weg" style="margin-top:10px" data-a="tagweg" data-id="${id}">Trainingstag löschen</button></section>` };
  },
  waehle(p) {
    return { t: p.titel || 'Übung wählen', r: `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="wsuche" value="${esc(p.q || '')}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('wgruppe', p.g || '')}${p.m ? `<div class="chips um">${chip('wmuskel', '', `Nur ${MUSKELN[p.m][0]}`, true)}</div>` : ''}</div><div id="wliste" style="margin-top:8px">${waehleListe(p)}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>` };
  },
  geraet({ id }) {
    const u = U(id), l = L.letztes(alleW(), id), eigen = S.ueig.some(x => x.id === id), aus = S.uaus.includes(id), E = erklaerung(id), g = S.gew[id] || {}, f = B.FIGURTON[regionVon(u)], frei = ohneRir(u), punkteL = (l, art) => l.map(x => `<li>${esc(x)}</li>`).join('');
    return { t: u.name, r: `${E ? `<div class="buehne" style="--f:${f}"><canvas aria-label="3D-Animation: ${esc(u.name)}"></canvas><p class="wort" aria-hidden="true"></p><div class="film"><button data-a="film-seite" aria-label="Figur umdrehen">${sym('drehen', 's')}</button><button data-a="film-langsam" aria-pressed="false">Langsam</button><button data-a="film-an" aria-label="Animation anhalten oder abspielen">${sym('pause', 's')}</button></div></div>` : koerperKlein(u)}
      ${u.prim.length ? `<p class="legende" style="--f:${f}"><span><i></i>${muskelText(u)}</span>${u.sek.length ? `<span class="leise"><i style="opacity:.45"></i>hilft mit: ${u.sek.map(m => MUSKELN[m][0]).join(', ')}</span>` : ''}</p>` : ''}
      ${u.hinweis ? `<p style="margin-top:14px"><b>${esc(u.hinweis)}</b></p>` : ''}
      ${E ? `<section class="block"><h2>So geht’s</h2><ol class="schritte">${punkteL([...E.aufbau, ...E.ablauf])}</ol><p class="leise">${esc(E.atmung)}</p></section><section class="block"><h2>Häufige Fehler</h2><ul class="fehler">${punkteL(E.fehler)}</ul></section>` : ''}
      ${frei ? '' : `<section class="block"><h2>Gewichte am Gerät</h2><p class="leise" style="margin-bottom:12px">${ARTEN[u.art].text}. Danach richten sich die Vorschläge.</p><div class="stapel"><div class="paar">${zahlfeld('Schritt in kg', 'gew', g.schritt, `data-id="${id}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}"`)}${zahlfeld('Höchstes Gewicht', 'gew', g.max, `data-id="${id}" data-k="max" placeholder="offen"`)}</div><div class="paar">${zahlfeld('Kleinstes Gewicht', 'gew', g.min, `data-id="${id}" data-k="min" placeholder="${fmt(T.gewichte(u, {}).min, 2)}"`)}${zahlfeld('Startgewicht', 'gew', g.start, `data-id="${id}" data-k="start" placeholder="${l ? 'nicht nötig' : 'geschätzt'}"`)}</div>${feld('Ungleiche Schritte? Alle Gewichte auflisten', 'gew', (g.liste || []).map(x => fmt(x, 2)).join('  '), `data-id="${id}" data-k="liste" placeholder="z. B. 5  10  15  22,5  30" inputmode="text" autocomplete="off"`)}</div></section>`}
      <section class="block">${feld('Deine Einstellung am Gerät', 'unotiz', S.unotiz[id], `data-id="${id}" maxlength="80" placeholder="z. B. Sitz 4, Lehne 2"`)}</section>
      <section class="block"><h2>Verlauf</h2>${l ? `<p class="leise">Zuletzt ${L.relativ(l.datum)}: ${l.saetze.map(s => satzText(u, s)).join(', ')}</p><button class="knopf zwei kl auto" style="margin-top:10px" data-a="kraft" data-id="${id}">Kurve ansehen</button>` : '<p class="leise">Noch nicht trainiert.</p>'}</section>
      <div class="stapel block">${eigen ? `<button class="knopf zwei" data-a="blatt" data-w="uebneu" data-id="${id}">Bearbeiten</button>` : ''}<button class="knopf leer" data-a="ausblenden" data-id="${id}">${aus ? 'Wieder einblenden' : 'Gibt es in meinem Studio nicht'}</button></div>`, immer: () => filmStart(id) };
  },
  uebneu({ id }) {
    const u = V.uneu ||= id ? { ...U(id) } : { name: '', art: 'ges', prim: [], sek: [], von: 8, bis: 12, pause: 120, schritt: 2.5, hinweis: '' };
    return { t: id ? 'Gerät bearbeiten' : 'Eigenes Gerät', r: `<div class="stapel">${feld('Name', 'uneu', u.name, 'data-k="name" maxlength="60" placeholder="So, wie es am Gerät steht"')}
      <div class="feld"><span>So wird das Gewicht notiert</span><div class="chips um">${Object.entries(ARTEN).map(([k, a]) => chip('uneu', k, a.text, u.art === k, 'data-k="art"')).join('')}</div></div>
      <div class="feld"><span>Hauptmuskeln</span><div class="chips um">${Object.entries(MUSKELN).map(([k, [n]]) => chip('umuskel', k, n, u.prim.includes(k))).join('')}</div></div>
      ${feld('Notiz zur Ausführung', 'uneu', u.hinweis, 'data-k="hinweis" maxlength="140"')}</div>`, f: '<button class="knopf" data-a="ueb-sichern">Gerät speichern</button>' };
  },
  training({ id }) {
    const w = S.w.get(id); if (!w) return { t: 'Training', r: '' };
    const to = L.tonnage(w, UM), rk = rekorde(w);
    return { t: w.name, r: `${flammeNeu()}<p class="leise">${punkt(`${L.langDatum(w.datum)}${w.nach || w.alt ? '' : `, ${dauer(w)}`}`)} ${mehrzahl(satzZahl(w), 'Satz', 'Sätze')}${tonnen(to)}.</p>${rk.length ? `<div class="hinweis" style="margin-top:14px"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''}
      ${w.phase && w.phase !== 'pause' ? `<p style="margin-top:12px">${phasenMarke(w.phase)}</p>` : ''}${w.form ? `<p class="leise" style="margin-top:10px">Vorher: ${esc(BF.kurz(w.form))}</p>` : ''}<ul class="liste block">${w.ueb.filter(e => e.saetze.some(s => s.ok)).map(e => { const u = U(e.id), n = naechsteVorgabe(w, e.id); return `<li class="r">${fbild(e.id)}<span class="t">${esc(u.name)}<span>${e.saetze.filter(s => s.ok).map(s => satzText(u, s)).join(', ')}</span>${n ? `<span>Nächstes Mal: <b style="color:var(--text)">${n}</b></span>` : ''}</span></li>`; }).join('')}</ul>${w.ohne?.length ? `<p class="leise klein" style="margin-top:12px">Ohne Werte aus der alten App: ${w.ohne.map(x => esc(U(x.id).name)).join(', ')}.</p>` : ''}
      <div class="stapel block"><button class="knopf zwei" data-a="bearbeiten" data-id="${id}">Bearbeiten</button><button class="knopf weg" data-a="training-weg" data-id="${id}">Training löschen</button></div>` };
  },
  wahltraining({ datum }) {
    return { t: datum === iso() ? 'Training wählen' : `Nachtragen für ${L.tagMonat(datum)}`, r: liste([...S.plan.tage.map(t => zeileKnopf('starten', esc(t.name), mehrzahl(t.ueb.length, 'Übung', 'Übungen'), `data-id="${t.id}" data-d="${datum}"`)), zeileKnopf('starten', 'Freies Training', 'Übungen nach und nach hinzufügen', `data-id="" data-d="${datum}"`)]) };
  },
  verschieben({ id, mo }) {
    const t = S.plan.tage.find(x => x.id === id), jetzt = L.termine(S.plan, S.versch, mo).find(x => x.id === id);
    return { t: `${t.name} verschieben`, r: `<p class="leise" style="margin-bottom:14px">Gilt nur für diese Woche. Dauerhaft änderst du den Tag unter Plan, Training.</p>${liste(L.TAGE.map((n, i) => { const d = L.plus(mo, i), pz = PS.am(S.pausen, d), a = [...(pz ? [PS.ARTEN[pz.art].name] : []), ...wochenstand(mo).filter(x => x.datum === d && !x.aus && x.id !== id).map(x => x.t.name)]; return `<li><button class="r" data-a="legen" data-id="${id}" data-w="${i}" data-mo="${mo}" ${d < iso() ? 'disabled style="opacity:.4"' : ''}><span class="t">${n}, ${L.tagMonat(d)}${a.length ? `<span>${esc(a.join(', '))}</span>` : ''}</span>${jetzt.datum === d && !jetzt.aus ? sym('haken', 's') : ''}</button></li>`; }))}<button class="knopf leer" style="margin-top:16px" data-a="auslassen" data-id="${id}" data-mo="${mo}">Diese Woche auslassen</button>` };
  },
  uebmenue({ n }) {
    const e = S.aktiv.ueb[n], u = U(e.id);
    return { t: u.name, r: `<div class="stapel"><button class="knopf" data-a="ueb-tausch" data-n="${n}">Gerät besetzt? Anderes nehmen</button><button class="knopf zwei" data-a="geraet" data-id="${e.id}">${sym('figur', 's')}Ausführung und Gewichte</button></div><section class="block">${feld('Deine Einstellung am Gerät', 'unotiz', S.unotiz[e.id], `data-id="${e.id}" maxlength="80" placeholder="z. B. Sitz 4, Lehne 2"`)}</section><div class="stapel block">${stackKnopf(e, n)}<div class="paar"><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="-1" ${n > 0 ? '' : 'disabled'}>Nach oben</button><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="1" ${n < S.aktiv.ueb.length - 1 ? '' : 'disabled'}>Nach unten</button></div><button class="knopf weg" data-a="ueb-raus" data-n="${n}">Übung für heute entfernen</button></div>` };
  },
  fertig() {
    const w = S.aktiv, n = satzZahl(w), g = w.ueb.reduce((a, e) => a + e.saetze.length, 0), rk = rekorde(w), to = L.tonnage(w, UM);
    return { t: 'Training beenden', r: `<p><span class="gross">${n}</span> <span class="leise">von ${g} Sätzen${tonnen(to, ' bewegt')}${w.nach || w.bearb ? '' : `, ${dauer({ start: w.start, ende: endeVon(w) })}`}</span></p>${n < g ? '<p class="leise" style="margin-top:12px">Offene Sätze werden nicht gespeichert.</p>' : ''}${rk.length ? `<div class="hinweis block"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''}`, f: `<div class="stapel"><button class="knopf" data-a="speichern-training" ${n ? '' : 'disabled'}>Training speichern</button><button class="knopf zwei" data-a="zu">Weiter trainieren</button></div>` };
  },
  kraft({ id }) {
    const u = U(id), ab = L.plus(iso(), -SPANNEN[V.spanne][1]), alle = L.verlauf(alleW(), u, S.kg).filter(x => x.d >= ab), p = alle.filter(x => !x.leicht), a = L.aenderung(p), e = p.at(-1)?.e || 'kg';
    return { t: u.name, r: `${spannenChips()}${p.length ? `<p><span class="gross">${fmt(p.at(-1).v, 1)}</span> <span class="leise">${e === 'kg' ? 'kg geschätztes Maximum' : e}${a == null ? '' : `, ${prozent(a)}`}</span></p>${p.length > 1 ? B.linie('kraft', p.map(x => ({ d: x.d, v: x.v, t: satzText(u, x.satz) })), { b: breite(), farbe: B.regionFarbe(regionVon(u)), einheit: e }) : '<p class="leise" style="margin-top:12px">Ab dem zweiten Eintrag siehst du hier eine Kurve.</p>'}
      <ul class="liste block">${[...alle].reverse().slice(0, 60).map(x => `<li class="r"><span class="t">${L.langDatum(x.d)}${x.leicht ? ` <span class="marke" style="display:inline">${x.ein ? 'Wiedereinstieg' : 'Deload'}</span>` : ''}${x.start ? '<span>Startwert</span>' : `<span>${x.saetze.map(s => satzText(u, s)).join(', ')}</span>`}</span><span class="w">${fmt(x.v, 1)}<small>${e}</small></span></li>`).join('')}</ul>` : '<p>In diesem Zeitraum gibt es keine Einträge.</p>'}` };
  },
  suche(p) {
    return { t: `Zu ${MZ[p.mz]} hinzufügen`, r: `<label class="suche">${sym('lupe')}<input type="search" data-i="esuche" value="${esc(p.q || '')}" placeholder="Lebensmittel suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Lebensmittel suchen"></label><div class="paar" style="margin:12px 0"><button class="knopf zwei kl" data-a="scannen" data-w="${p.mz}">${sym('scan', 's')}Barcode</button><button class="knopf zwei kl" data-a="eigenes">${sym('plus', 's')}Selbst anlegen</button></div><div id="treffer">${trefferListe(p)}</div>`, nach: () => { if (!BLS.size) essenLaden().then(() => { if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p); }); } };
  },
  scanner(p) {
    return { t: 'Barcode scannen', r: `<div class="kamera"><video playsinline muted aria-label="Kamerabild"></video></div><p id="kamerainfo" class="leise" style="margin:12px 0" aria-live="polite">Halte den Barcode etwa eine Handlänge vor die Kamera.</p><div class="paar"><button class="knopf zwei kl" data-a="licht" id="licht" hidden>${sym('licht', 's')}Licht</button><label class="knopf zwei kl">Foto nehmen<input type="file" accept="image/*" capture="environment" data-i="codefoto" hidden></label></div><form data-f="code" class="zeile" style="margin-top:14px;align-items:end">${feld('Oder Nummer eintippen', 'code', p.code, 'inputmode="numeric" autocomplete="off" maxlength="14"')}<button class="knopf zwei kl" style="min-height:50px">Suchen</button></form>`, nach: kameraStart };
  },
  menge() {
    const m = V.menge, x = m.x, eh = x.einheit || 'g', l = S.merk[schluessel(x)], o = [...new Map([[l?.g, 'zuletzt'], [x.pg, x.pn || '1 Portion'], [x.ganz, 'ganze Packung'], [100, ''], [200, '']].filter(([g]) => g > 0)).entries()].slice(0, 5);
    return { t: x.n, r: `<p class="leise klein">${esc([x.marke || (x.c && BLS.get(x.c)?.n !== x.n ? BLS.get(x.c)?.n : ''), `${fmt(x.p.kcal)} kcal je 100 ${eh}`].filter(Boolean).join(', '))}</p>${x.c || L.stimmig(x.p) ? '' : `<div class="hinweis warn" style="margin-top:10px">Kalorien und Nährwerte passen hier nicht zusammen. Vergleiche sie mit der Packung.<button class="knopf zwei kl" data-a="korrigieren">Werte ändern</button></div>`}
      <div class="anzeige ${m.neu ? 'neu' : ''}" style="margin:12px 0 12px" aria-live="polite"><span class="gross" id="mg">${m.g || '0'}</span><span class="z leise" style="font-size:24px">${eh}</span></div><div class="vier" id="mw">${mengenWerte()}</div>
      <div class="chips" style="margin-top:14px">${o.map(([g, t]) => `<button class="chip" data-a="gramm" data-w="${g}">${fmt(g)} ${eh}${t ? `<small>${esc(t)}</small>` : ''}</button>`).join('')}</div>
      <div class="tastatur" style="margin:8px 0 12px">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0'].map(z => `<button data-a="ziffer" data-w="${z}">${z}</button>`).join('')}<button data-a="ziffer" data-w="x" aria-label="Löschen">${sym('loeschen')}</button></div>
      <div class="chips um">${Object.entries(MZ).map(([k, t]) => chip('mmz', k, t, m.mz === k)).join('')}</div>${m.id ? '<button class="knopf weg" style="margin-top:12px" data-a="eintrag-weg">Eintrag löschen</button>' : x.code || x.eigen ? '<button class="leise" style="min-height:44px;margin-top:8px;text-decoration:underline" data-a="korrigieren">Nährwerte ändern</button>' : ''}`, f: `<button class="knopf" data-a="menge-ok">${m.id ? 'Änderung speichern' : 'Eintragen'}</button>` };
  },
  lebensmittel() {
    const x = V.ess; const f = (k, t) => zahlfeld(t, 'ess', x.p[k], `data-k="${k}"`);
    return { t: x.id ? 'Lebensmittel ändern' : 'Lebensmittel anlegen', r: `${x.info ? `<div class="hinweis" style="margin-bottom:14px">${esc(x.info)}</div>` : ''}<div class="stapel">${feld('Name', 'ess', x.n, 'data-k="n" maxlength="80"')}${feld('Marke', 'ess', x.marke, 'data-k="marke" maxlength="60"')}<div class="segment">${['g', 'ml'].map(e => `<button data-a="ess-eh" data-w="${e}" aria-pressed="${(x.einheit || 'g') === e}">Angaben je 100 ${e}</button>`).join('')}</div><div class="paar">${f('kcal', 'Kalorien (kcal)')}${f('e', 'Eiweiß in g')}</div><div class="paar">${f('k', 'Kohlenhydrate in g')}${f('f', 'Fett in g')}</div><div class="paar">${f('z', 'davon Zucker')}${f('gf', 'davon gesättigt')}</div><div class="paar">${f('b', 'Ballaststoffe in g')}${f('s', 'Salz in g')}</div><p class="leise klein">Zucker, gesättigte Fettsäuren, Ballaststoffe und Salz sind freiwillig. Leer heißt unbekannt.</p>${zahlfeld('Eine Portion in Gramm, falls bekannt', 'ess', x.pg, 'data-k="pg"')}${x.code ? `<p class="leise klein">Barcode ${esc(x.code)}. Beim nächsten Scan kennt die App das Produkt.</p>` : ''}</div>`, f: '<button class="knopf" data-a="ess-ok">Speichern und weiter</button>' };
  },
  // Ein Wert im Einzelnen, für einen Tag (d) oder als Schnitt der letzten 14 Tage
  naehrwert({ k, d }) {
    const R = NW.RICHT[k], h = iso(), alle = d ? [d] : essenTage(), tage = d ? alle : alle.filter(t => NW.reicht(tagesSumme(t), k)), r = richtAm(d)[k], a = NW.anzeige(k, d ? tagesSumme(d) : NW.schnitt(alle.map(tagesSumme)), r), ziel = `${fmt(r.wert, 1)} g`;
    const { top, fehlt } = NW.beitraege(tage.flatMap(t => (S.f.get(t) || []).map(e => ({ ...e, n: e.mz === 'mci' ? 'Summe aus der alten App' : e.n, p: werteVon(e) }))), k, tage.length);
    return { t: R.name, r: `<p class="leise">${d === h ? 'Heute' : !d ? `Im Schnitt am Tag, aus ${mehrzahl(tage.length, 'Tag', 'Tagen')}` : d === L.plus(h, -1) ? 'Gestern' : L.langDatum(d)}</p><p>${a.art === 'mindestens' ? '<span class="leise">mindestens</span> ' : ''}<span class="gross">${a.text}</span> <span class="leise">${a.hoch ? 'von höchstens' : 'Ziel: mindestens'} ${ziel}</span></p><div class="nwgross">${NW.spur(a)}</div><p>${NW.satz(a, !!d)}</p>
      ${top.length ? `<section class="block"><h2>${d === h ? 'Das meiste kommt heute von' : 'Das meiste kam von'}</h2><ul class="uebersicht">${top.map(x => `<li><span>${esc(x.n)}${d ? `<small class="leise">, ${fmt(x.g)} ${esc(x.eh)}</small>` : ''}</span><span class="z"><b style="color:var(--text)">${NW.gramm(k, x.v)}</b></span></li>`).join('')}</ul></section>` : ''}
      ${d && fehlt.length ? `<p class="leise klein" style="margin-top:12px">Ohne Angabe: ${esc(fehlt.slice(0, 3).join(', '))}${fehlt.length > 3 ? ` und ${fehlt.length - 3} weitere` : ''}. In Wahrheit ist es also eher mehr.</p>` : ''}
      <section class="block"><h2>Was ist das?</h2><div class="stapel"><p>${R.was} ${R.kurz}</p><p>${R.tipp}</p></div></section>
      <section class="block"><h2>Woher der Richtwert kommt</h2><div class="stapel"><p>${R.woher}${S.einst.person?.alter < 18 && R.unter18 ? ` ${R.unter18}` : ''}${r.bis ? ` Bis ${r.bis} Jahre gelten ${ziel}.` : ''}${r.jeKcal ? r.standard ? ` Gerechnet mit ${fmt(r.kcal)} kcal, weil du noch kein Kalorienziel hast.` : ` Gerechnet mit deinem Ziel von ${fmt(r.kcal)} kcal.` : ''}</p>${R.quellen.map(q => `<a class="quelle leise klein" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a>`).join('')}</div></section>` };
  },
  mzmenue({ mz }) {
    return { t: MZ[mz], r: `<div class="stapel"><button class="knopf" data-a="suchen" data-w="${mz}">Lebensmittel hinzufügen</button>${feld('Als eigene Mahlzeit speichern', 'mzname', '', 'placeholder="z. B. Mein Frühstück" maxlength="50"')}<button class="knopf zwei" data-a="mz-merken" data-w="${mz}">Mahlzeit speichern</button><button class="knopf weg" data-a="mz-leeren" data-w="${mz}">Alle Einträge löschen</button></div>` };
  },
  alt: () => ({ t: 'Bisherige Daten', r: `<p style="margin-bottom:14px">So kommen deine Trainings aus der bisherigen App hierher:</p>${liste([zeileKnopf('coach', 'Screenshots mit Claude auslesen', 'Für alte Trainings und Körpergewicht', 'data-w="altdaten"'), zeileKnopf('blatt', 'Startgewichte eintragen', 'Schnell: letztes Gewicht je Übung', 'data-w="startwerte"'), zeileKnopf('blatt', 'Tabelle einfügen', 'Zeilen mit Datum; Übung; kg; Wiederholungen', 'data-w="einfuegen"')])}<p class="leise klein" style="margin-top:16px">Du kannst beim Support der alten App auch eine Kopie deiner Daten anfordern. Eine Tabelle daraus lässt sich hier einfügen.</p>` }),
  startwerte() {
    const ids = [...new Set(S.plan.tage.flatMap(t => t.ueb.map(p => p.id)))]; V.start ||= {};
    return { t: 'Startgewichte', r: `<p class="leise" style="margin-bottom:12px">Was hast du zuletzt geschafft? Lass leer, was du nicht weißt.</p><ul class="liste">${ids.map(id => { const u = U(id), a = V.start[id] || {}; return `<li style="padding:10px 0"><p>${esc(u.name)} <span class="leise klein">${GRUPPEN[u.gruppe]}</span></p><div class="paar" style="margin-top:6px">${zahlfeld(ARTEN[u.art].kg, 'start', a.kg, `data-id="${id}" data-k="kg"`)}${zahlfeld(ARTEN[u.art].wdh || 'Wdh.', 'start', a.w, `data-id="${id}" data-k="w"`)}</div></li>`; }).join('')}</ul>`, f: '<button class="knopf" data-a="start-ok">Startgewichte speichern</button>' };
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
  const p = V.pers, e = p.cm > 0 && p.alter > 0 && p.kg > 0 ? K.empfehleModus({ ...p, modus: S.einst.modus || p.modus, vorher: S.einst.vorher, kfa: p.kfa > 3 && p.kfa !== S.kfa.at(-1)?.v ? K.kfaHeute([...S.kfa.filter(x => x.d !== iso()), { d: iso(), v: p.kfa }], iso(), p.kg, kgAm, p.g) : kfaJetzt(), wochen: phasenWochen() }) : null;
  return `${Object.entries(K.MODI).map(([k, m]) => `<button class="wahl" data-a="pers" data-k="modus" data-w="${k}" aria-pressed="${p.modus === k}"><span><b>${m.name}</b><small>${m.kurz}</small></span>${e?.modus === k ? '<i class="marke" style="font-style:normal">empfohlen</i>' : ''}</button>`).join('')}${e ? `<p class="leise klein" style="margin-top:12px">${esc(e.text)}</p>` : ''}`;
}
function stackKnopf(e, n) {
  const u = U(e.id), kg = e.saetze.findLast(s => s.ok)?.kg ?? e.saetze.find(s => !s.ok)?.kg; if (ohneRir(u) || u.art === 'hilfe' || kg == null) return '';
  const max = S.gew[e.id]?.max; return max != null && max === kg ? `<button class="knopf zwei" data-a="stackvoll" data-n="${n}" data-w="">Doch mehr als ${fmt(kg, 2)} kg möglich</button>` : `<button class="knopf zwei" data-a="stackvoll" data-n="${n}" data-w="${kg}">${u.art === 'zusatz' && !kg ? 'Immer ohne Zusatzgewicht' : `${fmt(kg, 2)} kg ist das höchste Gewicht`}</button>`;
}
const stellZeile = (t, a, k, v) => `<div class="zeile" style="min-height:56px"><span>${t}</span><button class="rund voll" data-a="${a}" data-k="${k}" data-r="-1" aria-label="${t} weniger">${sym('minus', 's')}</button><b class="z" style="width:36px;text-align:center;font-size:21px">${v}</b><button class="rund voll" data-a="${a}" data-k="${k}" data-r="1" aria-label="${t} mehr">${sym('plus', 's')}</button></div>`;
// Vorschlag für das nächste Mal, nur bei der neuesten Einheit eines Plantages
function naechsteVorgabe(w, id) {
  const t = S.plan.tage.find(x => x.id === w.tag), p = t?.ueb.find(x => x.id === id); if (!p || L.abstand(w.datum, iso()) > 1 || alleW().some(x => x.tag === w.tag && x.datum > w.datum)) return '';
  return vorgabe(U(id), vorschlagFuer(p, w.tag, L.plus(w.datum, 7)).saetze);
}
function zielRechnung(p) {
  const v = verbrauchFuer(p); if (!v.kcal || !(p.kg > 25)) return null; const z = K.neuesZiel({ v, modus: p.modus, kg: p.kg, cm: p.cm, alter: p.alter, person: p.alter && p.cm ? p : null, frei: true }); return z && { ...z, v };
}
// Wechselt die Phase und merkt sich, was davor war
function setzeModus(m) { if (m !== S.einst.modus) { if (S.einst.modus) { S.einst.vorher = S.einst.modus; S.einst.phasen = [...(S.einst.phasen || []), { d: iso(), m }].slice(-60); } S.einst.modusSeit = iso(); S.einst.nein = null; } S.einst.modusSeit ||= S.einst.zielSeit || iso(); S.einst.modus = m; }
function checkinRechnen(m = S.einst.modus) {
  const p = S.einst.person || {}, v = verbrauchFuer(p), kg = kgJetzt(), alt = S.einst.ziel, neu = kg && v.kcal ? K.neuesZiel({ v, modus: m, frei: m !== S.einst.modus, kg, cm: p.cm, alter: p.alter, altes: alt, person: p.alter && p.cm ? { ...p, kg } : null }) : null, modus = neu?.modus || m;
  return { v, neu, alt, modus, text: K.checkinText(v, modus, alt, neu) };
}
const MAKRO = ['kcal', 'e', 'k', 'f'], makroText = z => `${z.e} g Eiweiß, ${z.k} g Kohlenhydrate, ${z.f} g Fett`;
// Welche Zahlen gelten gerade im Blatt: von Hand, das bisherige Ziel oder frisch gerechnet?
function zielStand() {
  const p = V.pers, z = zielRechnung(p), alt = S.einst.ziel, anders = !!(z && alt) && MAKRO.some(k => Math.abs(z[k] - alt[k]) > 2), wahl = V.zielwahl || (S.verb && p.modus === S.einst.modus ? 'alt' : 'neu');
  return { z, alt, anders, wahl, w: V.zielneu || (alt && (wahl === 'alt' || !z) ? alt : z) };
}
function zielwerte() {
  const p = V.pers, { z, alt, anders, wahl, w } = zielStand(), t = L.umsatzTeile(persVoll(p)), r10 = x => fmt(Math.round(x / 10) * 10), ab = p.modus === 'abnehmen';
  const woher = !z ? 'Trag Alter, Größe und Gewicht ein, dann rechnet die App dein Ziel aus.'
    : z.v.gemessen || S.verb ? `Dein Verbrauch liegt nach ${z.v.gemessen ? 'deinen Einträgen' : 'deinem bisherigen Ziel'} bei etwa ${r10(z.v.kcal)} kcal am Tag.${t ? ` Die Formel schätzt ${r10(t.umsatz)}. Genauer als jede Formel ist dein Gewicht: ${{ aufbau: 'Steigt es langsam', abnehmen: 'Sinkt es langsam' }[p.modus] || 'Bleibt es über zwei bis drei Wochen gleich'}, stimmt dein Ziel.` : ''}`
    : `Dein Verbrauch liegt geschätzt bei ${r10(z.v.kcal)} kcal am Tag${t ? `: ${r10(t.alltag)} für Körper und Alltag, ${r10(t.gehen)} für Schritte und ${r10(t.training)} fürs Training` : ''}. Das kann um einige hundert kcal danebenliegen. Mit Essen und Wiegen wird es jede Woche genauer.`;
  const grenze = ab && z && z.modus !== 'abnehmen' ? z.leicht ? ' Für deine Größe bist du schon leicht, darum plant die App kein Defizit.' : p.alter ? ' Unter 18 rechnet die App kein Kaloriendefizit. Wenn du abnehmen willst, besprich das mit einer Ärztin oder einem Arzt.' : ' Für ein Kaloriendefizit braucht die App dein Alter.' : '';
  const karte = (k, titel, x) => `<button class="wahl" data-a="zielwahl" data-w="${k}" aria-pressed="${!V.zielneu && wahl === k}"><span><b>${titel}: ${fmt(x.kcal)} kcal</b><small>${makroText(x)}</small></span></button>`;
  return `<h2 style="margin-bottom:8px">Ziel pro Tag</h2><p class="leise" style="margin-bottom:12px">${woher}${grenze}</p>${anders ? `<div style="margin-bottom:14px">${karte('alt', 'Behalten', alt)}${karte('neu', 'Neu gerechnet', z)}</div>` : ''}
    <div class="paar">${zahlfeld('Kalorien', 'zielneu', w?.kcal, 'data-k="kcal"')}${zahlfeld('Eiweiß in g', 'zielneu', w?.e, 'data-k="e"')}</div><div class="paar" style="margin-top:10px">${zahlfeld('Kohlenhydrate in g', 'zielneu', w?.k, 'data-k="k"')}${zahlfeld('Fett in g', 'zielneu', w?.f, 'data-k="f"')}</div><p class="leise klein" style="margin-top:10px">Du kannst jeden Wert von Hand ändern, zum Beispiel auf dein Ziel aus einer anderen App. Die App rechnet dann damit weiter.</p><div id="zielhinweis">${zielHinweis(w, t)}</div>`;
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
function waehleListe(p) { const l = filtere(da(), p.q || '', p.g, p.m).filter(u => u.id !== p.ausser); return `<ul class="liste">${l.map(u => uebZeile(u, 'gewaehlt', sym('plus', 's'))).join('') || '<li class="r leise">Nichts gefunden</li>'}</ul>`; }
const mengenWerte = () => { const m = V.menge, g = zahl(m.g) || 0, n = L.naehr(m.x.p, g); return [['kcal', n.kcal, 0], ['Eiweiß', n.e, 1], ['Kohlenh.', n.k, 1], ['Fett', n.f, 1]].map(([t, v, d]) => `<div>${fmt(v, v < 10 ? d : 0)}<small>${t}</small></div>`).join('') + NW.zeile(n); };
function trefferListe(p) {
  const L1 = V.listen = { zuletzt: [], haeufig: [], treffer: [], online: p.online || [] }, k = (t, l) => l.length ? `<h3 style="margin:18px 0 6px">${t}</h3><ul class="liste">${l.join('')}</ul>` : '';
  if (!BLS.size) return '<p class="leise">Lebensmittelliste wird geladen …</p>';
  if (!p.q?.trim()) {
    L1.zuletzt = zuletzt().slice(0, 15); L1.haeufig = HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p }));
    return k('Meine Mahlzeiten', S.mahl.map(m => `<li class="r"><button class="t" data-a="mahl-dazu" data-id="${m.id}">${esc(m.n)}<span>${esc(m.t.map(x => x.n).join(', ').slice(0, 70))}</span></button><span class="w">${fmt(L.addiere(m.t.map(x => L.naehr(x.p, x.g))).kcal)}<small>kcal</small></span><button class="rund" data-a="mahl-weg" data-id="${m.id}" aria-label="${esc(m.n)} löschen">${sym('kreuz', 's')}</button></li>`)) + k('Zuletzt', L1.zuletzt.map((x, i) => essenZeile(x, i, 'zuletzt'))) + k('Häufig', L1.haeufig.map((x, i) => essenZeile(x, i, 'haeufig')));
  }
  const eig = [...S.eigen.map(x => ({ ...x, bonus: 3.5 })), ...Object.values(S.off).filter(x => x.voll).map(x => ({ ...x, id: x.code, bonus: 2.5 })), ...HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 }))];
  L1.treffer = L.suche([...L.index(eig), ...suchIndex()], p.q, 40);
  return `${L1.treffer.length ? `<ul class="liste">${L1.treffer.map((x, i) => essenZeile(x, i, 'treffer')).join('')}</ul>` : '<p class="leise">In der Liste ist nichts Passendes.</p>'}${L1.online.length ? k('Marken von Open Food Facts', L1.online.map((x, i) => essenZeile(x, i, 'online'))) : p.onlineInfo ? `<p class="leise" style="margin-top:14px">${esc(p.onlineInfo)}</p>` : ''}${L1.online.length ? '' : `<button class="knopf zwei" style="margin-top:16px" data-a="online" ${p.laedt ? 'disabled' : ''}>${p.laedt ? 'Wird gesucht …' : 'Marken online suchen'}</button>`}`;
}

/* ---------- Vorschau für eingefügte Daten ---------- */
function vorschau(m) {
  const d = m.d;
  if (m.typ === 'trainingsplan') return { t: 'Neuer Trainingsplan', r: `${d.tage.map(t => `<section style="margin-bottom:22px"><h2>${esc(t.name)}</h2><p class="leise">${L.TAGE[t.wtag]}</p><ul class="uebersicht" style="margin-top:8px">${t.ueb.map(p => `<li><span>${esc(p.id ? U(p.id).name : p.name)}${p.id ? '' : ' <span class="marke">neu</span>'}</span><span class="z">${p.s} × ${p.von}–${p.bis}</span></li>`).join('')}</ul></section>`).join('')}<p class="leise">Der Plan ersetzt deinen bisherigen. Deine Trainings bleiben erhalten.</p>`, f: '<button class="knopf" data-a="imp-ok">Plan übernehmen</button>' };
  if (m.typ === 'essensplan') return { t: 'Neuer Essensplan', r: `${d.map((t, i) => { const s = L.addiere(t.flatMap(x => x.t.map(z => L.naehr(z.p, z.g)))); return t.length ? `<section style="margin-bottom:18px"><div class="zeile"><h3>${L.TAGE[i]}</h3><span class="z leise">${fmt(s.kcal)} kcal, ${fmt(s.e)} g Eiweiß</span></div><p class="leise">${t.map(x => esc(x.n)).join(', ')}</p></section>` : ''; }).join('')}<p class="leise">Die Summen rechnet die App selbst nach. Nährwerte kommen aus der Lebensmittelliste, wenn die Zutat dort eindeutig ist.</p>`, f: '<button class="knopf" data-a="imp-ok">Essensplan übernehmen</button>' };
  if (m.typ === 'teller') { const s = L.addiere(d.map(z => L.naehr(z.tab && z.bls ? z.bls.p : z.p, z.g))); return { t: 'Teller prüfen', r: `<p class="leise" style="margin-bottom:10px">Passe die Gramm an, wenn etwas nicht stimmt.</p><ul class="liste">${d.map((z, i) => `<li style="padding:12px 0"><div class="zeile"><span>${esc(z.n)}</span><input data-i="tellerg" data-n="${i}" class="z" style="width:84px;height:44px;text-align:right;background:var(--eisen2);border:0;border-radius:9px;padding:0 10px;font-size:20px" inputmode="decimal" value="${z.g}" aria-label="Gramm ${esc(z.n)}"><span class="leise">g</span></div>${z.bls ? `<div class="chips um" style="margin-top:8px">${chip('tellertab', i, `Tabelle: ${esc(z.bls.n)}, ${fmt(z.bls.p.kcal)} kcal`, z.tab, 'data-t="1"')}${z.p ? chip('tellertab', i, `Claude: ${fmt(z.p.kcal)} kcal`, !z.tab, 'data-t=""') : ''}</div>` : '<p class="leise klein">Nährwerte von Claude geschätzt</p>'}</li>`).join('')}</ul><div class="vier" style="margin:18px 0" id="tellersumme">${tellerSumme(s)}</div><div class="chips um">${Object.entries(MZ).map(([k, t]) => chip('impmz', k, t, m.mz === k)).join('')}</div>`, f: '<button class="knopf" data-a="imp-ok">Alles eintragen</button>' }; }
  const sz = d.trainings.reduce((a, t) => a + t.ueb.reduce((b, u) => b + u.saetze.length, 0), 0), da0 = d.trainings.map(t => t.datum).sort();
  return { t: 'Alte Daten prüfen', r: `<p><span class="gross">${d.trainings.length}</span> <span class="leise">${d.trainings.length === 1 ? 'Training' : 'Trainings'} mit ${sz} Sätzen${da0.length ? `, ${L.tagMonat(da0[0])}${da0[0].slice(0, 4)} bis ${L.tagMonat(da0.at(-1))}${da0.at(-1).slice(0, 4)}` : ''}</span></p><p style="margin-top:8px">${mehrzahl(d.gewicht.length, 'Eintrag', 'Einträge')} zum Körpergewicht.</p>${d.weg ? `<div class="hinweis warn" style="margin-top:12px">${mehrzahl(d.weg, 'Angabe war', 'Angaben waren')} unvollständig und ${d.weg === 1 ? 'fehlt' : 'fehlen'} hier.</div>` : ''}
    ${d.neu.length ? `<section class="block"><h2>Unbekannte Übungen</h2><p class="leise" style="margin-bottom:10px">Ordne sie einem Gerät zu oder lass sie neu anlegen.</p>${d.neu.map((n, i) => `<label class="feld" style="margin-bottom:12px"><span>${esc(n)}</span><select data-i="zuordnen" data-n="${i}"><option value="">Neu anlegen</option>${Object.entries(GRUPPEN).map(([g, t]) => { const l = [...UM.values()].filter(u => u.gruppe === g); return l.length ? `<optgroup label="${t}">${l.map(u => `<option value="${u.id}" ${m.karte[n] === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>`).join('')}</section>` : ''}
    <section class="block"><h2>Trainings</h2><ul class="uebersicht">${d.trainings.slice(0, 40).map(t => `<li><span>${L.tagMonat(t.datum)}${t.datum.slice(0, 4)} ${esc(t.name)}</span><span class="z">${t.ueb.reduce((a, u) => a + u.saetze.length, 0)} Sätze</span></li>`).join('')}</ul></section>`, f: '<button class="knopf" data-a="imp-ok">Daten übernehmen</button>' };
}
const tellerSumme = s => [['kcal', s.kcal], ['Eiweiß', s.e], ['Kohlenh.', s.k], ['Fett', s.f]].map(([t, v]) => `<div>${fmt(v)}<small>${t}</small></div>`).join('') + NW.zeile(s);

/* ==================== Zeichnen ==================== */
const TABS = { heute: ['Heute', 'hantel', heute], plan: ['Plan', 'kalender', planAnsicht], essen: ['Essen', 'besteck', essen], verlauf: ['Verlauf', 'verlauf', verlaufAnsicht], coach: ['Coach', 'blase', coach] };
let vorher = '';
function zeichne(nachOben) {
  const lauf = V.training && S.aktiv, k = lauf ? 'training' : V.tab, y = scrollY;
  const ru = S.aktiv?.region || wochenstand(L.montag(iso())).find(t => t.datum === iso() && !t.aus && !t.w)?.t.region; document.documentElement.dataset.bereich = lauf || V.tab === 'heute' ? { r: 'g' }[ru] || ru || 'heute' : V.tab;
  $('#inhalt').innerHTML = lauf ? trainingAnsicht() : TABS[V.tab][2]();
  $('#leiste').hidden = !!lauf;
  if (!lauf) $('#leiste').innerHTML = `<div>${Object.entries(TABS).map(([n, [t, s]]) => `<button data-a="tab" data-w="${n}" ${n === V.tab ? 'aria-current="page"' : ''}>${sym(s)}${t}</button>`).join('')}</div>`;
  scrollTo(0, nachOben || k !== vorher ? 0 : y); vorher = k; pauseZeigen(); figurBilder();
  // Alle Blätter zu: Der Fokus geht zurück auf den Knopf, der das erste geöffnet hat. Sonst springen Vorlesen und Tastatur an den Seitenanfang.
  if (V.vor && !V.blatt.length) { const v = Object.entries(V.vor); V.vor = null; if (!$('#inhalt').contains(document.activeElement)) $$('#inhalt [data-a]').find(e => v.every(([k, x]) => e.dataset[k] === x))?.focus({ preventScroll: true }); }
}
function blatt(neu) {
  const el = $('#blatt'), p = V.blatt.at(-1);
  if (!p || p.typ !== 'scanner' || neu) kameraStopp();
  filmStopp(); if (p?.typ !== 'kfa') menschWeg();
  if (!p) { if (el.open) { el.close(); document.body.classList.remove('zu'); toastZeigen(); } return; }
  const b = BL[p.typ](p), y = neu ? p.y || 0 : $('.rumpf', el)?.scrollTop || 0; delete p.y;
  el.innerHTML = `<header><h2 id="blatt-titel" tabindex="-1">${esc(b.t)}</h2><button class="rund" data-a="zu" aria-label="${V.blatt.length > 1 ? 'Zurück' : 'Schließen'}">${sym(V.blatt.length > 1 ? 'zurueck' : 'kreuz')}</button></header><div class="rumpf">${b.r}</div><footer>${b.f || ''}</footer>`;
  if (!el.open) { el.showModal(); document.body.classList.add('zu'); }
  toastZeigen();
  $('.rumpf', el).scrollTop = y; if (neu) $('#blatt-titel').focus({ preventScroll: true });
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
  const r = await hole(`https://world.openfoodfacts.org/api/v3/product/${code}.json?fields=${OFF_FELDER}`);
  return r?.product && r.status !== 'failure' ? L.offProdukt(r.product, code) : null;
}
async function gescannt(code) {
  const mz = V.blatt.at(-1)?.mz || mzJetzt(), info = t => { const e = $('#kamerainfo'); if (e) e.textContent = t; };
  const eigen = S.eigen.find(x => x.code === code), alt = eigen || S.off[code];
  if (alt?.voll || eigen) return mengeAuf(alt, mz);
  info(`Barcode ${code} erkannt. Das Produkt wird gesucht …`);
  let p;
  try { p = await offHolen(code); } catch (e) {
    console.warn(e); if (V.blatt.at(-1)?.typ !== 'scanner') return;
    V.ess = { n: '', marke: '', code, p: {}, einheit: 'g', info: navigator.onLine ? 'Open Food Facts antwortet gerade nicht. Du kannst die Werte von der Packung eintragen.' : 'Kein Internet. Du kannst die Werte von der Packung eintragen.' }; V.essmz = mz; V.blatt.pop(); return oeffne('lebensmittel');
  }
  if (!['scanner', 'suche'].includes(V.blatt.at(-1)?.typ)) return;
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
    if (V.menge?.x === x) { V.menge.x = p; if (V.blatt.at(-1)?.typ === 'menge') blatt(); }
  } catch (e) { console.warn(e); }
}
function merkeOff(p) { S.off[p.code] = p; const k = Object.keys(S.off); if (k.length > 600) delete S.off[k[0]]; sichere('off'); }
let kameraAus = null;
function kameraStopp() { kameraAus?.(); kameraAus = null; }
async function kameraStart(p) {
  kameraStopp(); const v = $('.kamera video'), info = t => { const e = $('#kamerainfo'); if (e) e.textContent = t; };
  try {
    const { starte: an } = await import('./scanner.js');
    const stopp = await an(v, {
      gefunden: c => { kameraAus = null; gescannt(c); },
      zeitUm: () => { kameraAus = null; const e = $('#kamerainfo'); if (e) e.innerHTML = 'Die Kamera ist aus, um Akku zu sparen. <button data-a="kamera" style="text-decoration:underline;min-height:44px">Weiter scannen</button>'; },
      licht: f => { const b = $('#licht'); if (b) { b.hidden = false; b.onclick = async () => b.setAttribute('aria-pressed', await f()); } },
    });
    if (V.blatt.at(-1) !== p) stopp(); else kameraAus = stopp;
  } catch (e) {
    console.warn(e); if (V.blatt.at(-1) !== p) return;
    info(e.name === 'NotAllowedError' ? 'Die Kamera ist nicht erlaubt. Schließe die App ganz, öffne sie neu und tippe bei der Frage auf Erlauben. Bis dahin geht „Foto nehmen“ oder die Nummer.' : 'Die Kamera lässt sich hier nicht öffnen. Nimm ein Foto vom Barcode oder tippe die Nummer ein.');
  }
}
function mengeAuf(x, mz, start) {
  const m = S.merk[schluessel(x)]; x = { ...x, p: werteVon({ p: x.p, q: quelle(x), ref: x.c || x.code || x.id }) };
  V.menge = { x, g: String(start || m?.g || x.pg || 100).replace('.', ','), neu: true, mz: mz || mzJetzt(), d: V.etag };
  while (V.blatt.length && V.blatt.at(-1).typ !== 'suche') V.blatt.pop();
  oeffne('menge');
  offNachholen(x);
}
function eintragen(d, mz, l) {
  const t = S.f.get(d) || []; for (const x of l) t.push({ id: neuId(), t: Date.now(), mz, ...x });
  S.f.set(d, t); return sichereF(d);
}
const alsEintrag = (x, g) => ({ n: x.n, marke: x.marke || '', q: quelle(x), ref: x.c || x.code || x.id || '', eh: x.einheit || 'g', g, pg: x.pg || null, p: NW.fuerEintrag(x.p) });
const essenTag = () => V.tab === 'essen' ? V.etag : iso();
// Zutat aus der Lebensmittelliste suchen, aber nur nehmen, wenn die Kalorien dazu passen
function tabellenWert(z) {
  const k = L.suche([...L.index(HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 }))), ...suchIndex()], z.n, 6);
  return k.find(x => !z.p || Math.abs(x.p.kcal - z.p.kcal) <= Math.max(25, z.p.kcal * 0.3)) || (z.p ? null : k[0]) || null;
}

/* ==================== Eingefügten Text prüfen und übernehmen ==================== */
async function pruefe(text) {
  const p = V.blatt.at(-1), nein = t => { p.text = text; p.fehler = t; blatt(); };
  let o = L.jsonAusText(text); if (Array.isArray(o)) o = o.length && o[0]?.datum ? { trainings: o } : { tage: o };
  if (!o) o = L.csvAltdaten(text);
  if (!o) return nein(text.trim() ? 'Darin steckt kein Datenblock. Kopiere die ganze Antwort von Claude, auch den grauen Kasten.' : 'Das Feld ist noch leer.');
  const typ = o.typ || (o.trainings || o.gewicht ? 'altdaten' : o.zutaten ? 'teller' : o.tage?.[0]?.uebungen ? 'trainingsplan' : o.tage ? 'essensplan' : '');
  if (typ === 'trainingsplan') { const d = L.lesePlan(o, finde); if (!d.tage.length) return nein('Im Datenblock steht kein Training.'); V.imp = { typ, d }; }
  else if (typ === 'altdaten') { const d = L.leseAltdaten(o, finde); if (!d.trainings.length && !d.gewicht.length) return nein('Im Datenblock stehen keine lesbaren Trainings oder Gewichte.'); V.imp = { typ, d, karte: {} }; }
  else if (typ === 'teller' || typ === 'essensplan') {
    await essenLaden(); if (!BLS.size) return nein('Die Lebensmittelliste fehlt noch. Öffne die App einmal mit Internet.');
    if (typ === 'teller') { const d = L.leseZutaten(o.zutaten).map(z => { const b = tabellenWert(z); return { ...z, bls: b, tab: !!b && !(z.et && z.p) }; }).filter(z => z.p || z.bls); if (!d.length) return nein('Im Datenblock stehen keine Zutaten.'); V.imp = { typ, d, mz: mzJetzt() }; }
    else { const d = L.leseEssensplan(o); if (!d) return nein('Im Datenblock steht kein Essensplan.'); d.forEach(t => t.forEach(m => { m.t = m.t.map(z => { const b = tabellenWert(z); return { n: z.n, g: z.g, p: b?.p || z.p }; }).filter(z => z.p); })); V.imp = { typ, d }; }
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
  const { typ, d, karte = {}, mz } = V.imp;
  if (typ === 'trainingsplan') {
    const alt = S.plan, versch = S.versch, neu = {}, id = p => p.id || (neu[p.name] ||= eigeneUebung(p.name));
    S.plan = { tage: tagIds(d.tage.map(t => { const ueb = t.ueb.map(p => ({ id: id(p), s: p.s, von: p.von, bis: p.bis, p: p.p })), r = { o: 0, u: 0 }; ueb.forEach(p => { const g = regionVon(U(p.id)); if (g in r) r[g] += p.s; }); return { name: t.name, region: r.o > r.u * 2 ? 'o' : r.u > r.o * 2 ? 'u' : 'g', wtag: t.wtag, ueb }; })), seit: iso() }; S.versch = {};
    await Promise.all([sichere('plan'), sichere('versch'), sichere('ueig')]); alleZu(); V.tab = 'plan'; V.plan = 'wochenplan'; zeichne(true); toast('Neuer Plan übernommen', () => { S.plan = alt; S.versch = versch; sichere('plan'); sichere('versch'); zeichne(); }); return;
  }
  if (typ === 'essensplan') { const alt = S.eplan; S.eplan = { art: 'claude', tage: d }; await sichere('eplan'); alleZu(); V.tab = 'essen'; V.essen = 'plan'; zeichne(true); toast('Essensplan übernommen', alt && (() => { S.eplan = alt; sichere('eplan'); zeichne(); })); return; }
  if (typ === 'teller') { const t = essenTag(); await eintragen(t, mz, d.filter(z => z.g > 0).map(z => ({ n: z.n, marke: '', q: z.tab ? 'bls' : 'claude', ref: z.tab ? z.bls.c : '', eh: 'g', g: z.g, p: NW.fuerEintrag(z.tab ? z.bls.p : z.p) }))); alleZu(); V.tab = 'essen'; V.essen = 'tagebuch'; V.etag = t; zeichne(true); toast('Teller eingetragen'); return; }
  const neu = {}, map = u => u.id || karte[u.name] || (neu[u.name] ||= eigeneUebung(u.name)), zaehler = {}, paare = [];
  for (const t of d.trainings) {
    const nr = zaehler[t.datum] = (zaehler[t.datum] || 0) + 1, id = `alt-${t.datum}-${nr}`, st = L.vonIso(t.datum).getTime();
    const r = { o: 0, u: 0 }, ueb = t.ueb.map(u => ({ id: map(u), saetze: u.saetze.map(s => ({ ...s })) })); ueb.forEach(e => { const g = regionVon(U(e.id)); if (g in r) r[g] += e.saetze.length; });
    const w = { id, tag: null, name: t.name, region: r.o > r.u * 2 ? 'o' : r.u > r.o * 2 ? 'u' : 'g', datum: t.datum, start: st, ende: st + 36e5, alt: true, ueb }; S.w.set(id, w); paare.push(DB.schreibe(`w:${id}`, w));
  }
  for (const g of d.gewicht) gewichtSetzen(g.d, g.kg);
  try { await Promise.all(paare); } catch (e) { console.error(e); return toast('Speichern hat nicht geklappt. Versuch es noch einmal.'); }
  await Promise.all([sichere('kg'), sichere('ueig')]); alleZu(); V.tab = 'verlauf'; V.verlauf = d.trainings.length ? 'kraft' : 'gewicht'; V.spanne = '1j'; zeichne(true); toast(`${mehrzahl(d.trainings.length, 'Training', 'Trainings')} übernommen`);
}
const kfaSetzen = (d, v, s) => { S.kfa = [...S.kfa.filter(x => x.d !== d), { d, v, ...(s ? { s: 1 } : {}) }].sort((a, b) => a.d < b.d ? -1 : 1); sichere('kfa'); };
// Angaben vom ersten Start: alles freiwillig, aber wenn, dann mögliche Werte
const ICH = { alter: [10, 100, 'dein Alter in Jahren'], cm: [120, 230, 'deine Größe in cm'], kg: [25, 300, 'dein Gewicht in kg'] }, ichFalsch = () => Object.entries(ICH).find(([k, [a, b]]) => V.pl?.ich?.[k] != null && !(V.pl.ich[k] >= a && V.pl.ich[k] <= b));
// Mann oder Frau muss sein, wenn es weitergeht: Davon hängen Kalorien, Körperfett und Figur ab
const ichOk = r => { const f = ichFalsch(), g = V.frisch && !V.pl.schritt && r > 0 && !V.pl.ich.g; if (f) toast(`Prüf ${f[1][2]}.`); else if (g) toast('Tippe oben noch an, ob Mann oder Frau.'); return !f && !g; };
function ichMerken() {
  const { g, alter, cm, kg } = V.pl?.ich || {}; if (ichFalsch() || ![g, alter, cm, kg].some(x => x != null)) return;
  S.einst.person = { ...S.einst.person, ...Object.fromEntries(Object.entries({ g, alter, cm }).filter(([, x]) => x != null)) }; sichere('einst'); if (kg) { gewichtSetzen(iso(), kg); sichere('kg'); }
}
const gewichtSetzen = (d, kg) => { S.kg = [...S.kg.filter(x => x.d !== d), { d, kg }].sort((a, b) => a.d < b.d ? -1 : 1); };

/* ==================== Sicherung ==================== */
async function sichern() {
  // Was gerade nur im Arbeitsspeicher steht, weil das Speichern nicht geklappt hat, kommt mit
  const jetzt = V.not ? [] : [...Object.keys(LEER()).map(k => [k, S[k]]), ...[...S.w.values()].map(w => [`w:${w.id}`, w]), ...[...S.f].map(([d, l]) => [`f:${d}`, l])];
  const paare = [...await DB.alles().catch(() => []), ...jetzt]; if (!paare.length) return toast('Die Daten lassen sich gerade nicht lesen. Schließ die App ganz und öffne sie neu.');
  const name = `training-sicherung-${iso()}.json`, text = JSON.stringify({ app: 'training', version: 2, datum: iso(), daten: Object.fromEntries(paare) });
  const datei = new File([text], name, { type: 'application/json' }); let ok = false;
  try {
    if (navigator.canShare?.({ files: [datei] })) { await navigator.share({ files: [datei] }); ok = true; }
  } catch (e) { if (e.name === 'AbortError') return; }
  if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  if (V.not) return toast('Sicherung erstellt'); S.einst.sicherung = iso(); await sichere('einst'); neuzeichnen(); toast('Sicherung erstellt');
}
async function einspielen(datei) {
  let o; try { o = JSON.parse(await datei.text()); } catch { return toast('Diese Datei ist keine Sicherung.'); }
  if (!istStand(o)) return toast('Diese Datei ist keine Sicherung aus dieser App.'); return standDazu(o);
}
// Zeichnet jede Ansicht einmal, ohne sie zu zeigen. Klappt das, startet die App mit diesen Daten auch
const probe = () => { for (const d of S.f.keys()) tagesSumme(d); [heute, kalender, wochenplan, geraete, tagebuch, essensplanAnsicht, vMomentum, vKraft, vGewicht, vEssen, vCardio, BL.einstellungen, BL.suppl, S.aktiv && trainingAnsicht].forEach(f => f && f()); };
const istStand = o => o?.app === 'training' && !!o.daten && typeof o.daten === 'object' && !!o.daten.plan?.tage;
async function standDazu(o) {
  const k = L.sauber(o.daten); if ('suppl' in k) k.suppl = SU.pruefe(k.suppl); if ('pausen' in k) k.pausen = PS.pruefe(k.pausen);
  const n = Object.keys(k).filter(x => x.startsWith('w:')).length, t = Object.keys(k).filter(x => x.startsWith('f:')).length, wann = /^\d{4}-\d\d-\d\d$/.test(o.datum) ? `${L.tagMonat(o.datum)}${o.datum.slice(0, 4)}` : 'unbekannten Datum', inhalt = `${mehrzahl(n, 'Training', 'Trainings')} und ${mehrzahl(t, 'Tag', 'Tage')} Essen`, leer = V.not || !alleW().length && !S.f.size && !S.kg.length;
  const wie = o.art === 'uebernahme' ? await frage('Alte Daten übernehmen?', `Dabei sind ${inhalt}, dazu Plan, Kalorienziel und Gewichte der Geräte. Deine eigenen Trainings und Einträge bleiben.`, 'Übernehmen') && 'dazu'
    : leer ? await frage('Sicherung einspielen?', `Stand vom ${wann}: ${inhalt}.`, 'Einspielen') && 'alles'
    : { true: 'alles', zwei: 'dazu' }[await frage('Sicherung einspielen?', `Stand vom ${wann}: ${inhalt}. Ersetzen löscht, was jetzt in der App steht. Zusammenführen ergänzt nur, was fehlt.`, 'Alles ersetzen', '', 'Zusammenführen')];
  if (!wie) return;
  let alt; try {
    alt = [...await DB.alles()]; if (wie === 'alles') await DB.ersetzeAlles(Object.entries(k)); else await DB.schreibeAlle(zusammen(k, o.art === 'uebernahme'));
    uebernimm(await DB.alles()); mSpeicher = null; probe();
  } catch (e) { // Schaden fällt oft erst beim Zeichnen auf. Dann alles zurück auf den Stand davor
    console.error(e); try { if (alt) { await DB.ersetzeAlles(alt); uebernimm(new Map(alt)); mSpeicher = null; } zeichne(); } catch { return rettung(); }
    return toast('Diese Daten sind beschädigt. Auf deinem Handy ist alles wie vorher.');
  }
  V.not = V.frisch = false; alleZu(); V.tab = 'heute'; zeichne(true); toast(wie === 'alles' ? 'Sicherung eingespielt' : 'Daten übernommen');
}
// Zusammenführen: Eigene Einträge gewinnen. Bei der Übernahme aus der alten App kommen Plan, Ziel und Phasen aus der Datei.
function zusammen(k, neuAn) {
  const p = [], jeTag = (a, b) => [...a.filter(x => !b.some(y => y.d === x.d)), ...b].sort((x, y) => x.d < y.d ? -1 : 1), jeId = (a, b) => [...a.filter(x => !b.some(y => y.id === x.id)), ...b];
  for (const [n, v] of Object.entries(k)) {
    if (n.startsWith('w:')) { if (neuAn && v.id !== 'start' || !S.w.has(v.id)) p.push([n, v]); }
    else if (n.startsWith('f:')) { const d = S.f.get(n.slice(2)); if (!d?.length || d.every(x => x.q === 'alt')) p.push([n, v]); }
    else if (n === 'kg' || n === 'kfa') p.push([n, jeTag(v, S[n])]);
    else if (n === 'einst') { const e = { ...S.einst, weg: { ...(v.weg || {}), ...S.einst.weg }, person: { ...(v.person || {}), ...Object.fromEntries(Object.entries(S.einst.person || {}).filter(([, x]) => x != null)) } }; if (neuAn || !S.einst.ziel) { for (const x of ['ziel', 'modus', 'zielSeit', 'phasen']) if (v[x]) e[x] = v[x]; if (v.modus) { e.modusSeit = v.modusSeit || v.zielSeit; e.vorher = v.vorher; e.nein = null; } } if (neuAn) e.sicherung ||= v.sicherung; p.push([n, e]); }
    else if (['ueig', 'eigen', 'mahl', 'akt'].includes(n)) p.push([n, jeId(v, S[n])]);
    else if (n === 'soll') { if (v.length > S.soll.length) p.push([n, v]); }
    else if (n === 'suppl') p.push([n, SU.dazu(v, S.suppl)]); else if (n === 'pausen') p.push([n, PS.pruefe(jeId(v, S.pausen))]);
    else if (n === 'uaus') p.push([n, [...new Set([...v, ...S.uaus])]]);
    else if (['unotiz', 'gew', 'off', 'merk'].includes(n)) p.push([n, { ...v, ...S[n] }]);
    else if (['plan', 'zyk', 'check', 'verb'].includes(n) && neuAn) p.push([n, n === 'plan' ? pausenNeu(v) : v]);
  }
  return p;
}

/* ==================== Aktionen ==================== */
const hinweisWeg = k => { S.einst.weg[k] = 1; sichere('einst'); };
const planTag = id => S.plan.tage.find(t => t.id === id), planSpeichern = () => { sichere('plan'); blatt(); zeichne(); };
const verschiebe = (mo, id, v) => { const t = planTag(id); if (v === L.plus(mo, t.wtag)) delete S.versch[`${mo}|${id}`]; else S.versch[`${mo}|${id}`] = v; const alt = L.plus(iso(), -60); for (const k of Object.keys(S.versch)) if (k.slice(0, 10) < alt) delete S.versch[k]; return sichere('versch'); };
const A = {
  undo: () => { zuruecknehmen?.(); toastEl.hidden = true; }, zu: () => { const { typ } = V.blatt.at(-1) || {}; if (typ === 'planer' && V.frisch) A['plan-spaeter'](); if (typ === 'uebneu') V.uneu = null; zu(); zeichne(); },
  momentum: () => { V.tab = 'verlauf'; V.verlauf = 'momentum'; V.woche = L.montag(iso()); zeichne(true); },
  tab: ({ w }) => { if (w === 'essen' && V.tab !== 'essen') V.etag = iso(); if (w === V.tab) { if (w === 'heute' && V.wahl) { V.wahl = null; zeichne(); } scrollTo(0, 0); return; } V.tab = w; zeichne(true); },
  blatt: ({ w, id }) => { if (w === 'wiegen') V.kgneu = null; if (w === 'ziel') { V.pers = null; V.zielneu = V.zielwahl = null; } if (w === 'uebneu') V.uneu = null; if (w === 'aktiv') V.akt = null; if (w === 'planer') V.pl = null; if (w === 'startwerte') V.start = {}; if (w === 'tagplan') V.planoffen = null; oeffne(w, { id }); },
  planteil: ({ w }) => { V.plan = w; zeichne(); }, essenteil: ({ w }) => { V.essen = w; zeichne(); }, verlaufteil: ({ w }) => { V.verlauf = w; zeichne(true); },
  monat: ({ w }) => { const [j, m] = V.monat.split('-').map(Number); V.monat = iso(new Date(j, m - 1 + Number(w), 1, 12)).slice(0, 7); zeichne(); },
  tag: ({ w }) => { V.tag = w; if (w.slice(0, 7) !== V.monat) V.monat = w.slice(0, 7); zeichne(); }, woche: ({ w }) => { V.woche = L.plus(V.woche, Number(w)); zeichne(); }, spanne: ({ w }) => { V.spanne = w; neuzeichnen(); },
  etag: ({ w }, el, e) => { V.etag = w; leisteNeu(`.wtage [data-w="${w}"]`, el, e); }, ewoche: ({ w }, el, e) => { V.etag = L.wocheWeiter(V.etag, Number(w), iso()) || V.etag; leisteNeu(`[data-a=ewoche][data-w="${w}"]:enabled`, el, e); }, pwt: ({ w }) => { V.pwt = Number(w); zeichne(); }, ggruppe: ({ w }) => { V.ggruppe = w; zeichne(); },
  einrichten: ({ w }) => { if (w === 'geraete') { hinweisWeg('geraete'); V.tab = 'plan'; V.plan = 'geraete'; zeichne(true); } else if (w === 'suppl') A['suppl-auf'](); else A.blatt({ w }); }, weglassen: ({ w }) => { hinweisWeg(w); zeichne(); },
  farbe: ({ w }) => { S.einst.farbe = w; document.documentElement.dataset.farbe = w; sichere('einst'); blatt(); }, sichern, 'alles-weg': async () => {
    if (!await frage('Alle Daten löschen?', 'Trainings, Essen, Gewicht und Plan werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen')) return;
    await DB.ersetzeAlles([]); V.not = false; uebernimm(new Map()); alleZu(); V.tab = 'heute'; zeichne(true); toast('Alles gelöscht');
  },
  /* Kalorienziel und Gewicht */
  pers: ({ k, w }) => { V.pers[k] = k === 'schritte' || k === 'sport' ? Number(w) : w; if (k === 'modus') V.zielwahl = null; V.zielneu = null; blatt(); }, modus: ({ w }) => { V.pers = persNeu(w); V.zielneu = V.zielwahl = null; oeffne('ziel'); },
  zielwahl: ({ w }) => { V.zielwahl = w; V.zielneu = null; $('#zielwerte').innerHTML = zielwerte(); $(`[data-a=zielwahl][data-w=${w}]`)?.focus(); },
  'ziel-ok': () => {
    const p = V.pers, { z: frisch, alt, w: z } = zielStand(), falsch = [['alter', 10, 100, 'dein Alter in Jahren'], ['cm', 120, 230, 'deine Größe in cm'], ['kg', 25, 300, 'dein Gewicht in kg']].find(([k, a, b]) => p[k] != null && !(p[k] >= a && p[k] <= b)); if (falsch) return toast(`Prüf ${falsch[3]}.`);
    if (!z || MAKRO.some(k => !(z[k] >= 0)) || !(z.kcal > 0 && z.kcal <= 8000)) return toast('Trag Kalorien und Nährstoffe als Zahlen ein.');
    // Auch von Hand nie unter das Minimum und unter 18 kein Defizit
    const unten = Math.min(K.mindestens(persVoll(p)), frisch?.kcal ?? Infinity); if (z.kcal < unten) return toast(`${p.alter < 18 ? 'Unter 18 plant die App kein Defizit. ' : 'Das ist zu wenig. '}Nimm mindestens ${fmt(unten)} kcal.`);
    const { modus: m0, kfa, kfas, ...person } = p, modus = frisch?.modus || (m0 === 'abnehmen' && !(p.alter >= 18) ? 'halten' : m0), neu = Object.fromEntries(MAKRO.map(k => [k, Math.round(z[k])]));
    // Schritte oder Trainings geändert: Der gelernte Verbrauch wandert mit
    const mit = S.verb?.kcal ? startKcal(p) - S.verb.kcal : 0; if (Math.abs(mit) > 1) { S.verb = { ...S.verb, kcal: S.verb.kcal + mit }; sichere('verb'); }
    // Ziel von Hand, zum Beispiel aus einer anderen App: Daraus lernt die App den Verbrauch
    if (V.zielneu && (!S.verb || S.verb.hand) && Math.abs(neu.kcal - (frisch?.kcal || 0)) > 40) { S.verb = { kcal: neu.kcal / (1 + (modus === 'abnehmen' && p.kg / (p.cm / 100) ** 2 >= 27 ? -0.2 : K.MODI[modus].faktor)), sd: 180, d: iso(), hand: true }; sichere('verb'); }
    if (!alt || modus !== S.einst.modus || MAKRO.some(k => neu[k] !== alt[k])) S.einst.zielSeit = iso();
    setzeModus(modus); S.einst.person = person; S.einst.ziel = neu; if (p.kg > 25 && p.kg <= 300 && (!S.kg.length || Math.abs(p.kg - kgJetzt()) > 0.06)) { gewichtSetzen(iso(), p.kg); sichere('kg'); } if (kfa > 3 && kfa < 60 && (kfas || kfa !== S.kfa.at(-1)?.v)) kfaSetzen(iso(), kfa, kfas);
    if (S.eplan?.art === 'vorlage') S.eplan = null, sichere('eplan'); sichere('einst'); zu(); zeichne(); toast('Gespeichert');
  },
  'checkin-ok': ({ w }) => {
    const c = V.check, z = w === 'phase' ? c.phase.neu : w === 'neu' ? c.neu : c.alt; if (w === 'phase') setzeModus(c.phase.neu.modus); else if (c.phase?.neu) S.einst.nein = { m: c.phase.neu.modus, d: iso(), immer: S.einst.modus === 'halten' }; S.einst.ziel = { kcal: z.kcal, e: z.e, k: z.k, f: z.f }; S.check = { letzter: iso(), liste: [...(S.check?.liste || []), { d: iso(), kcal: z.kcal, v: Math.round(c.v.kcal / 10) * 10 }].slice(-60) };
    if (c.v.gemessen) S.verb = { kcal: c.v.kcal, sd: Math.max(150, c.v.sd), d: iso() }; if (S.eplan?.art === 'vorlage' && w !== 'alt' && z.kcal !== c.alt?.kcal) S.eplan = null, sichere('eplan');
    ['einst', 'check', 'verb'].forEach(k => sichere(k)); alleZu(); zeichne(); toast(w === 'phase' ? `${K.MODI[S.einst.modus].name}: ${fmt(z.kcal)} kcal` : w === 'neu' ? `Neues Ziel: ${fmt(z.kcal)} kcal` : 'Dein Ziel bleibt, wie es ist');
  },
  /* Wochenphasen */
  'zyk-woche': ({ w }) => { const alt = S.zyk, gefragt = alt.frage; S.zyk = T.zyklusAb(S.zyk, iso(), Number(w)); zykSpeichern(); if (gefragt && !V.blatt.length) toast(`Diese Woche ist Woche ${Number(w) + 1}: ${T.PHASEN[phaseAm(iso()).art].name}`, () => { S.zyk = alt; zykSpeichern(); }); },
  'zyk-auf': ({ r }) => { const z = S.zyk, ph = phaseAm(iso()), n = Math.min(8, Math.max(2, z.auf + Number(r))), i = T.folge(z)[ph.nr - 1] === 'normal' ? Math.min(ph.nr - 1, n - 1) : ph.nr - 1 + n - z.auf; S.zyk = z.start ? T.zyklusAb({ ...z, auf: n }, ph.art === 'einstieg' ? ph.b.bis : iso(), i) : { ...z, auf: n }; zykSpeichern(); },
  'zyk-rir': ({ k, r }) => { const x = S.zyk.rir, n = Math.min(6, Math.max(0, x[k] + Number(r))); S.zyk.rir = { ...x, [k]: n, ...(k === 'von' && n < x.bis ? { bis: n } : k === 'bis' && n > x.von ? { von: n } : {}) }; zykSpeichern(); },
  /* 3D-Figur */
  'film-an': (_, el) => { if (film) el.innerHTML = sym(film.um() ? 'pause' : 'spielen', 's'); }, 'film-langsam': (_, el) => el.setAttribute('aria-pressed', !!film?.langsam()), 'film-seite': () => film?.wenden(),
  'alt-weg': async ({ id }) => { const d = V.etag, alt = S.f.get(d) || []; S.f.set(d, alt.filter(x => x.id !== id)); await sichereF(d); zeichne(); toast('Summe gelöscht', () => { S.f.set(d, alt); sichereF(d); zeichne(); }); },
  'kg-ok': async () => { const kg = V.kgneu?.kg, d = V.kgneu?.d || iso(), kfa = V.kgneu?.kfa; if (!(kg >= 25 && kg <= 300)) return toast('Trag dein Gewicht in Kilogramm ein.'); if (kfa && !(kfa >= 3 && kfa <= 60)) return toast('Prüf den Körperfettwert.'); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > iso()) return toast('Wähl ein Datum bis heute.'); const vor = kgAm(d); if (vor && Math.abs(kg / vor - 1) > 0.06 && !await frage('Stimmt das Gewicht?', `Zuletzt waren es ${fmt(vor, 1)} kg, jetzt ${fmt(kg, 1)} kg.`, 'Ja, eintragen')) return; gewichtSetzen(d, kg); sichere('kg'); if (kfa) kfaSetzen(d, kfa, V.kgneu.kfas); zu(); zeichne(); toast(`${fmt(kg, 1)} kg eingetragen`); },
  'kg-weg': ({ w }) => { const alt = S.kg; S.kg = S.kg.filter(x => x.d !== w); sichere('kg'); zeichne(); toast('Eintrag gelöscht', () => { S.kg = alt; sichere('kg'); zeichne(); }); },
  /* Termine */
  wahltraining: ({ w }) => oeffne('wahltraining', { datum: w || iso() }), verschieben: ({ id, mo }) => oeffne('verschieben', { id, mo }),
  legen: async ({ id, w, mo }) => { mo ||= L.montag(iso()); await verschiebe(mo, id, L.plus(mo, Number(w))); alleZu(); zeichne(); toast(`${planTag(id).name} liegt jetzt auf ${L.TAGE[w]}`); },
  auslassen: async ({ id, mo }) => { const alt = S.versch[`${mo}|${id}`]; S.versch[`${mo}|${id}`] = 'aus'; sichere('versch'); alleZu(); zeichne(); toast(`${planTag(id).name} fällt diese Woche aus`, () => { if (alt) S.versch[`${mo}|${id}`] = alt; else delete S.versch[`${mo}|${id}`]; sichere('versch'); zeichne(); }); },
  nachholen: async ({ id }) => { await verschiebe(L.montag(iso()), id, iso()); zeichne(); A.starten({ id }); },
  /* Hantel */
  scheibe: ({ id }) => { const v = wahlJetzt(iso()); waehle(v?.mo || L.montag(iso()), v?.id === id ? null : id, e => e.dataset.id === id); },
  hwoche: ({ w }) => waehle(L.plus(wahlJetzt(iso())?.mo || L.montag(iso()), 7 * w), null, e => e.dataset.a === 'hwoche' && (e.dataset.w === w || $(`.wzeile [data-w="${w}"]`).disabled)),
  hheute: () => waehle(L.montag(iso()), null, e => e.id === 'wstand'),
  /* Plan bearbeiten */
  aktwert: ({ k, w }) => { V.akt[k] = k === 'stufe' ? Number(w) : w; blatt(); },
  'akt-ok': () => {
    const a = V.akt, kg = kgJetzt() || 70, kcal = Math.round(a.hand > 0 ? a.hand : AK.verbrannt({ ...a, kg })); if (!(a.min > 0 && a.min <= 1000) || !(a.d > '2000' && a.d <= iso())) return toast('Trag Minuten und Tag ein.'); if (kcal > 6000) return toast('So viele Kalorien sind nicht möglich. Prüf die Zahl.');
    const x = { id: neuId(), d: a.d, art: a.art, stufe: a.stufe, min: Math.round(a.min), kcal, q: AK.quote(S.einst.modus, S.einst.person?.alter) }; S.akt = [...S.akt, x]; sichere('akt'); V.akt = null; zu(); zeichne();
    const b = AK.gutschrift([x]); toast(S.einst.ziel && b ? `Eingetragen, ${fmt(b)} kcal mehr zu essen` : 'Eingetragen');
  },
  'akt-weg': ({ id }) => { const alt = S.akt; S.akt = alt.filter(a => a.id !== id); sichere('akt'); zeichne(); toast('Aktivität gelöscht', () => { S.akt = alt; sichere('akt'); zeichne(); }); },
  'kfas-auf': ({ w }) => { const p = w === 'ziel' ? V.pers : S.einst.person || {}, kg = w === 'ziel' ? p.kg : w === 'wiegen' && V.kgneu?.kg || kgJetzt(); V.kfas = { ziel: w, g: p.g || 'm', alter: p.alter, cm: p.cm, kg, wert: null, fehlt: !(p.g && p.alter > 0 && p.cm > 120 && kg > 25), ohneKg: !(kg > 25) }; oeffne('kfa'); },
  kfasg: ({ w }) => { V.kfas.g = w; V.kfas.wert = null; blatt(); }, 'kfas-wahl': ({ w }) => { V.kfas.wert = Math.round(K.kfaMitte(K.KFASTUFEN[V.kfas.g === 'w' ? 'w' : 'm'][w])); kfaZeigen(); }, 'kfas-vor': () => { V.kfas.wert = V.kfas.vor; kfaZeigen(); },
  'mensch-seite': ({ w }) => { V.kfas.seite = Number(w); $$('[data-a=mensch-seite]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === String(w))); mensch?.f?.seite(SEITEN[w]); },
  'kfas-ok': () => {
    const k = V.kfas; if (!kfasDa(k)) return toast('Trag Alter, Größe und Gewicht ein.'); const v = k.alter < 18 ? null : k.wert, wert = v ? { kfa: v, kfas: true } : {};
    if (k.ziel === 'ziel') { Object.assign(V.pers, { g: k.g, alter: k.alter, cm: k.cm, kg: k.kg }, wert); return zu(); }
    if (k.fehlt) { S.einst.person = { ...S.einst.person, g: k.g, alter: k.alter, cm: k.cm, ...(k.ohneKg ? { kg: k.kg } : {}) }; sichere('einst'); }
    if (k.ziel === 'wiegen') { V.kgneu = { ...V.kgneu, ...wert }; return zu(); }
    if (v) kfaSetzen(iso(), v, true); zu(); zeichne(); toast(v ? `Körperfett: etwa ${fmt(v, 1)} %` : 'Alter gespeichert');
  },
  'pl-tag': ({ w }) => { const p = V.pl, i = Number(w); p.tage = p.tage.includes(i) ? p.tage.filter(x => x !== i) : [...p.tage, i]; p.ziele = p.ziele.slice(0, PL.hoechstens(p.tage.length)); p.plan = null; blatt(); },
  'pl-ziel': ({ w }) => { const p = V.pl, m = PL.hoechstens(p.tage.length); if (p.ziele.includes(w)) p.ziele = p.ziele.filter(x => x !== w); else if (p.ziele.length < m) p.ziele = [...p.ziele, w]; else if (m === 1) p.ziele = [w]; else return toast(`Höchstens ${m} Schwerpunkte, sonst ist keiner mehr einer.`); p.plan = null; blatt(); },
  'pl-wert': ({ k, w }) => { V.pl[k] = w; V.pl.plan = null; blatt(); }, 'pl-ich': ({ w }) => { V.pl.ich.g = w; blatt(); }, 'pl-schritt': ({ r }) => { if (!ichOk(Number(r))) return; V.pl.schritt = Math.max(0, Math.min(3, V.pl.schritt + Number(r))); blatt(true); },
  'plan-spaeter': () => { hinweisWeg('start'); ichMerken(); V.frisch = false; V.pl = null; alleZu(); zeichne(); },
  'pl-ok': async () => {
    const { plan, ziele, stufe, ort } = V.pl, alt = S.plan, versch = S.versch; if (S.aktiv && !await frage('Es läuft gerade ein Training', 'Der neue Plan gilt ab dem nächsten Training. Das laufende bleibt.', 'Weiter')) return;
    S.plan = { tage: tagIds(plan.map(t => ({ ...t, ueb: t.ueb.map(({ f, ...x }) => x) }))), seit: iso(), wunsch: { ziele, stufe, ort } }; S.versch = {}; ichMerken(); if (S.zyk.an && !S.zyk.start) { S.zyk = T.zyklusAb(S.zyk, iso(), 0); sichere('zyk'); } await Promise.all([sichere('plan'), sichere('versch')]); const neu = V.frisch; V.frisch = false; V.pl = null; hinweisWeg('planer'); alleZu(); if (!neu) { V.tab = 'plan'; V.plan = 'wochenplan'; } zeichne(true); if (neu) oeffne('supplwahl', { erst: true });
    toast('Dein Plan steht', neu ? undefined : () => { S.plan = alt; S.versch = versch; sichere('plan'); sichere('versch'); zeichne(); });
  },
  tagneu: () => { const frei = [0, 1, 2, 3, 4, 5, 6].find(i => !S.plan.tage.some(t => t.wtag === i)) ?? 0, t = { id: neuId(), name: 'Neues Training', region: 'g', wtag: frei, ueb: [] }; S.plan.tage.push(t); sichere('plan'); V.planoffen = null; oeffne('tagplan', { id: t.id }); zeichne(); },
  tagwt: ({ id, w }) => { const t = planTag(id); t.wtag = Number(w); if (t.alt === t.wtag) delete t.alt; planSpeichern(); }, tagalt: ({ id, w }) => { const t = planTag(id), n = Number(w); if (t.alt === n || n === t.wtag) delete t.alt; else t.alt = n; planSpeichern(); }, tagregion: ({ id, w }) => { planTag(id).region = w; planSpeichern(); },
  tagweg: async ({ id }) => { const alt = S.plan; if (!await frage('Trainingstag löschen?', 'Deine bisherigen Trainings bleiben im Verlauf.', 'Löschen')) return; S.plan = { ...S.plan, tage: S.plan.tage.filter(t => t.id !== id) }; sichere('plan'); zu(); zeichne(); toast('Trainingstag gelöscht', () => { S.plan = alt; sichere('plan'); zeichne(); }); },
  planoffen: ({ n }) => { V.planoffen = V.planoffen === Number(n) ? null : Number(n); blatt(); },
  planwert: ({ id, n, k, r }) => { const p = planTag(id).ueb[n], g = { s: [1, 10], von: [1, 600], bis: [1, 600], p: [0, 600] }[k]; p[k] = Math.min(g[1], Math.max(g[0], p[k] + Number(r))); if (k === 'von' && p.bis < p.von) p.bis = p.von; if (k === 'bis' && p.von > p.bis) p.von = p.bis; planSpeichern(); },
  planzug: ({ id, n, r }) => { const l = planTag(id).ueb, i = Number(n), j = i + Number(r); [l[i], l[j]] = [l[j], l[i]]; V.planoffen = j; planSpeichern(); },
  planweg: ({ id, n }) => { const t = planTag(id), [p] = t.ueb.splice(n, 1); V.planoffen = null; planSpeichern(); toast(`${U(p.id).name} entfernt`, () => { t.ueb.splice(n, 0, p); planSpeichern(); }); },
  plandazu: ({ id }) => oeffne('waehle', { zweck: 'plan', tag: id }), plantausch: ({ id, n }) => { const u = U(planTag(id).ueb[n].id); oeffne('waehle', { zweck: 'plantausch', tag: id, n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id }); },
  wgruppe: ({ w }) => { V.blatt.at(-1).g = w; blatt(); }, wmuskel: () => { delete V.blatt.at(-1).m; blatt(); },
  gewaehlt: ({ id }) => {
    const p = V.blatt.at(-1), u = U(id), neu = { id, s: u.art === 'cardio' ? 1 : 3, von: u.von, bis: u.bis, p: u.pause };
    if (p.zweck === 'plan') { planTag(p.tag).ueb.push(neu); sichere('plan'); } else if (p.zweck === 'plantausch') { const l = planTag(p.tag).ueb, a = l[p.n]; l[p.n] = { ...neu, s: a.s, p: a.p }; sichere('plan'); }
    else if (p.zweck === 'dazu') { S.aktiv.ueb.push(neueUebung(id)); V.offen = S.aktiv.ueb.length - 1; sichere('aktiv'); alleZu(); zeichne(); return; }
    else if (p.zweck === 'tausch') { const a = S.aktiv.ueb[p.n]; S.aktiv.ueb[p.n] = neueUebung(id, { ...neu, s: a.s, p: a.p }); V.offen = p.n; sichere('aktiv'); alleZu(); zeichne(); return; }
    zu(); zeichne(); toast(`${u.name} hinzugefügt`);
  },
  /* Geräte */
  geraet: ({ id }) => oeffne('geraet', { id }), ausblenden: ({ id }) => { const aus = S.uaus.includes(id); S.uaus = aus ? S.uaus.filter(x => x !== id) : [...S.uaus, id]; sichere('uaus'); zu(); zeichne(); toast(aus ? 'Wieder in der Liste' : 'Ausgeblendet'); },
  uneu: ({ k, w }) => { V.uneu[k] = w; blatt(); }, umuskel: ({ w }) => { const l = V.uneu.prim; V.uneu.prim = l.includes(w) ? l.filter(x => x !== w) : [...l, w]; blatt(); },
  'ueb-sichern': () => { const u = V.uneu; u.name = u.name.trim(); if (!u.name) return toast('Gib dem Gerät einen Namen.'); if (u.id) S.ueig = S.ueig.map(x => x.id === u.id ? u : x); else S.ueig.push({ ...u, id: `ei-${neuId()}`, gruppe: 'ei', ...(u.art === 'cardio' ? { von: 10, bis: 30, pause: 0, schritt: 0 } : u.art === 'zeit' ? { von: 30, bis: 60, schritt: 0 } : {}) }); V.uneu = null; uebungenNeu(); sichere('ueig'); zu(); zeichne(); toast(`${u.name} gespeichert`); },
  /* Training */
  // Vor dem Training erst fragen, wie es geht. Nachgetragene Trainings und reine Cardiotage brauchen das nicht.
  starten: ({ id, d }) => { const t = planTag(id); if (S.einst.abfrage === false || d && d !== iso() || !t || !BF.muskeln(t.ueb, U).length) return starte(id, d || iso()); V.form = { b: 2, k: {} }; oeffne('form', { id }); },
  'form-auf': () => { V.form = structuredClone(S.aktiv.form); oeffne('form', { laeuft: true }); }, 'form-b': ({ w }) => { V.form.b = Number(w); blatt(); }, 'form-mehr': () => { V.blatt.at(-1).alle = true; blatt(); },
  'form-ok': async () => { const p = V.blatt.at(-1), f = { b: V.form.b, k: Object.fromEntries(Object.entries(V.form.k).filter(([, x]) => x > 0)) }; if (!p.laeuft) { await starte(p.id, iso(), f); if (V.blatt.at(-1)?.typ === 'form') zu(); return; } S.aktiv.form = f; aktivNeu(); zu(); zeichne(); toast('Dein Training ist angepasst'); }, fortsetzen: () => { V.training = true; zeichne(true); wachbleiben(); }, pausieren: () => { V.training = false; V.tab = 'heute'; zeichne(true); wachbleiben(); },
  oeffnen: ({ n }) => { V.offen = V.offen === Number(n) ? -1 : Number(n); V.reserve = null; zeichne(); if (V.offen >= 0) $('.uebung.auf')?.scrollIntoView({ block: 'nearest' }); },
  schritt: ({ n, j, k, r }) => {
    const e = S.aktiv.ueb[n], x = e.saetze[j], u = U(e.id), G = T.gewichte(u, S.gew[e.id]), rauf = Number(r) > 0;
    if (k === 'kg' && !G.ohne && (G.schritt > 0 || G.liste)) {
      const neu = x.kg == null ? G.min ?? 0 : rauf ? G.mehr(x.kg) : G.wenig(x.kg);
      if (neu == null) return toast(rauf ? `${fmt(x.kg, 2)} kg ist das höchste Gewicht an diesem Gerät.` : 'Weniger geht an diesem Gerät nicht.');
      kgSetzen(e, Number(j), neu);
    } else { const s = k === 'w' ? (u.art === 'zeit' ? 5 : 1) : u.art === 'cardio' ? 0.5 : 2.5; x[k] = Math.max(0, Math.round(((x[k] || 0) + s * Number(r)) * 100) / 100); if (k === 'w') x.hand = true; }
    saetzeZeigen(n); if (k === 'kg') scheibenNeu(n, j); aktivBald();
  },
  'satz-ok': ({ n, j }) => {
    const e = S.aktiv.ueb[n], x = e.saetze[j], u = U(e.id);
    if (!x.ok) {
      if (x.kg == null) { const f = $(`input[data-n="${n}"][data-j="${j}"][data-k="kg"]`); f?.focus(); return toast('Trag erst das Gewicht ein.'); }
      if (!(x.w > 0)) return toast('Trag erst die Wiederholungen ein.');
      e.saetze.slice(Number(j) + 1).forEach(y => { if (!y.ok && y.kg == null) y.kg = x.kg; });
    }
    x.ok = !x.ok; V.reserve = null; if (x.ok) S.aktiv.letzt = Date.now();
    if (x.ok) { if (!ohneRir(u)) { x.rir ??= Math.min(4, e.rir ?? S.aktiv.rir ?? 2); T.nachregeln(e.saetze, Number(j), e.rir ?? 2); } if (S.aktiv.ueb.some(y => y.saetze.some(z => !z.ok))) pauseStart(e.p); else V.timer = null; } else delete x.rir;
    sichere('aktiv'); zeichne(); if (x.ok) $('.uebung.auf .knopf[data-a=oeffnen], .uebung.auf .reserve')?.scrollIntoView({ block: 'nearest' });
  },
  'reserve-auf': ({ n, j }) => { V.reserve = V.reserve?.j === Number(j) ? null : { n: Number(n), j: Number(j) }; zeichne(); },
  reserve: ({ n, j, w }) => { const e = S.aktiv.ueb[n]; e.saetze[j].rir = Number(w); const k = T.nachregeln(e.saetze, Number(j), e.rir ?? 2); V.reserve = null; sichere('aktiv'); zeichne(); if (k) toast(`Die offenen Sätze sind auf ${e.saetze.find(y => !y.ok)?.w} Wiederholungen angepasst`); },
  'satz-dazu': ({ n }) => { const l = S.aktiv.ueb[n].saetze, z = l.at(-1); l.push({ kg: z?.kg ?? null, w: z?.w ?? 8, plan: z?.w ?? 8, ok: false }); sichere('aktiv'); zeichne(); },
  'satz-weg': ({ n }) => { const l = S.aktiv.ueb[n].saetze; if (l.length > 1) l.pop(); sichere('aktiv'); zeichne(); },
  'pause-mehr': () => { V.timer.ende = Math.max(Date.now(), V.timer.ende) + 30000; V.timer.um = false; pauseZeigen(); }, 'pause-weg': () => { V.timer = null; pauseZeigen(); },
  'ueb-menue': ({ n }) => oeffne('uebmenue', { n: Number(n) }), 'ueb-dazu': () => oeffne('waehle', { zweck: 'dazu' }),
  'ueb-tausch': ({ n }) => { const u = U(S.aktiv.ueb[n].id); oeffne('waehle', { zweck: 'tausch', n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id }); },
  stackvoll: ({ n, w }) => { const id = S.aktiv.ueb[n].id, g = { ...(S.gew[id] || {}) }; if (w === '') delete g.max; else g.max = Number(w); if (Object.keys(g).length) S.gew[id] = g; else delete S.gew[id]; sichere('gew'); aktivNeu(id); alleZu(); zeichne(); toast(w === '' ? 'Grenze entfernt' : 'Gemerkt. Ab jetzt steigen hier die Wiederholungen.'); },
  'ueb-zug': ({ n, r }) => { const l = S.aktiv.ueb, i = Number(n), j = i + Number(r); [l[i], l[j]] = [l[j], l[i]]; V.offen = j; V.blatt.at(-1).n = j; sichere('aktiv'); neuzeichnen(); },
  'ueb-raus': ({ n }) => { const [e] = S.aktiv.ueb.splice(n, 1); V.offen = Math.min(V.offen, S.aktiv.ueb.length - 1); sichere('aktiv'); alleZu(); zeichne(); toast(`${U(e.id).name} entfernt`, () => { S.aktiv?.ueb.splice(n, 0, e); sichere('aktiv'); zeichne(); }); },
  beenden: () => { V.flamme = serien(iso()).training; oeffne('fertig'); },
  'speichern-training': async () => {
    const a = S.aktiv, w = { ...a, ueb: a.ueb.map(e => ({ id: e.id, ...(e.schon ? { schon: true } : {}), ...(e.weg ? { weg: 1 } : {}), saetze: e.saetze.filter(s => s.ok).map(({ kg, w: r, rir }) => ({ kg, w: r, ...(rir == null ? {} : { rir }), ok: true })) })).filter(e => e.saetze.length), ende: a.bearb ? a.endeAlt : a.nach ? a.start + 1 : endeVon(a) }; delete w.bearb; delete w.endeAlt; delete w.letzt;
    // Hat das Speichern nicht geklappt, bleibt das Training offen
    const davor = S.w.get(w.id); if (!await sichereW(w)) { if (davor) S.w.set(w.id, davor); else S.w.delete(w.id); return; } S.aktiv = null; V.timer = null; V.training = false; await sichere('aktiv'); alleZu(); V.tab = 'heute'; zeichne(true); wachbleiben(); oeffne('training', { id: w.id });
  },
  verwerfen: async () => { const b = S.aktiv.bearb; if (satzZahl(S.aktiv) && !await frage(b ? 'Änderungen verwerfen?' : 'Training verwerfen?', b ? 'Das gespeicherte Training bleibt, wie es war.' : 'Die eingetragenen Sätze gehen verloren.', 'Verwerfen')) return; S.aktiv = null; V.timer = null; V.training = false; sichere('aktiv'); zeichne(true); wachbleiben(); },
  training: ({ id }) => oeffne('training', { id }),
  bearbeiten: async ({ id }) => { if (S.aktiv && !await frage('Es läuft gerade ein Training', `${S.aktiv.name} wird verworfen, wenn du ein altes bearbeitest.`, 'Bearbeiten')) return; const w = structuredClone(S.w.get(id)); S.aktiv = { ...w, bearb: true, endeAlt: w.ende, ende: undefined, ueb: w.ueb.map(e => { const u = U(e.id), p = S.plan.tage.find(t => t.id === w.tag)?.ueb.find(x => x.id === e.id); return { s: e.saetze.length, von: p?.von ?? u.von, bis: p?.bis ?? u.bis, p: u.pause, rir: w.rir, ...e }; }) }; V.training = true; V.offen = 0; sichere('aktiv'); alleZu(); zeichne(true); },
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
  waehlen: ({ l, n }) => { const x = V.listen[l][n]; if (l === 'online') merkeOff(x); mengeAuf(x, V.blatt.at(-1)?.mz); },
  online: async () => {
    const p = V.blatt.at(-1), q = p.q.trim(); p.laedt = true; p.online = []; p.onlineInfo = ''; $('#treffer').innerHTML = trefferListe(p);
    try { const r = await hole(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=de&page_size=24&fields=${OFF_FELDER}`); if (p.q.trim() !== q) { p.laedt = false; return V.blatt.at(-1) === p && ($('#treffer').innerHTML = trefferListe(p)); } const da2 = new Set(); p.online = (r?.hits || []).map(h => L.offProdukt(h)).filter(x => x?.voll && !da2.has(x.code) && da2.add(x.code)); p.onlineInfo = p.online.length ? '' : 'Dazu gibt es online keine Produkte mit vollständigen Nährwerten.'; } catch (e) { console.warn(e); p.onlineInfo = navigator.onLine ? 'Die Online-Suche antwortet gerade nicht. Versuch es gleich noch einmal.' : 'Kein Internet. Die Liste oben funktioniert trotzdem.'; }
    p.laedt = false; if (V.blatt.at(-1) === p && p.q.trim() === q) $('#treffer').innerHTML = trefferListe(p);
  },
  eigenes: () => { const p = V.blatt.at(-1); V.ess = { n: p.q || '', marke: '', p: {}, einheit: 'g' }; V.essmz = p.mz; oeffne('lebensmittel'); }, 'ess-eh': ({ w }) => { V.ess.einheit = w; blatt(); },
  korrigieren: () => { const { x, mz, id, d, g } = V.menge; V.ess = { ...x, eintrag: id && { id, d, g }, id: x.eigen ? x.id : undefined, p: { ...x.p }, info: x.code && !x.eigen ? 'Deine Werte gelten nur auf diesem Handy.' : '' }; V.essmz = mz; V.blatt.pop(); oeffne('lebensmittel'); },
  'ess-ok': () => {
    const x = V.ess, p = {}; x.n = (x.n || '').trim(); if (!x.n) return toast('Gib dem Lebensmittel einen Namen.');
    for (const k of ['kcal', 'e', 'k', 'f']) { const v = x.p[k]; if (!(v >= 0 && v <= (k === 'kcal' ? 930 : 100))) return toast(`Prüf die Angabe für ${{ kcal: 'Kalorien', e: 'Eiweiß', k: 'Kohlenhydrate', f: 'Fett' }[k]}. Gemeint sind Werte je 100 ${x.einheit}.`); p[k] = v; }
    const mehr = NW.pruefe(x.p, x.einheit || 'g'); if (mehr.fehler) return toast(mehr.fehler); Object.assign(p, mehr.p);
    const neu = { eigen: true, id: x.id || neuId(), n: x.n, marke: (x.marke || '').trim(), code: x.code || '', p, einheit: x.einheit || 'g', pg: x.pg > 0 ? x.pg : null, voll: true };
    S.eigen = [...S.eigen.filter(y => y.id !== neu.id && !(neu.code && y.code === neu.code)), neu]; sichere('eigen');
    // Die alten Werte dürfen unter „Zuletzt“ und in der Suche nicht weiterleben
    const m = S.merk[`e${neu.id}`] || S.merk[`o${neu.code}`]; delete S.merk[`o${neu.code}`]; if (m) S.merk[`e${neu.id}`] = { ...neu, g: m.g, t: m.t }; sichere('merk'); if (S.off[neu.code]) { delete S.off[neu.code]; sichere('off'); } V.blatt.pop(); mengeAuf(neu, V.essmz, x.eintrag?.g); if (x.eintrag) { Object.assign(V.menge, x.eintrag, { werte: true }); blatt(); }
  },
  gramm: ({ w }) => { V.menge.g = String(w).replace('.', ','); V.menge.neu = true; mengeNeu(); },
  ziffer: ({ w }) => { const m = V.menge; if (w === 'x') m.g = m.neu ? '' : m.g.slice(0, -1); else if (w === ',') m.g = m.neu ? '0,' : m.g.includes(',') ? m.g : `${m.g || '0'},`; else { const g = m.neu ? w : m.g === '0' ? w : m.g + w; if (/^\d{0,4}(,\d?)?$/.test(g)) m.g = g; } m.neu = false; mengeNeu(); },
  mmz: ({ w }) => { V.menge.mz = w; blatt(); },
  'menge-ok': async () => {
    const m = V.menge, g = zahl(m.g.replace(/,$/, '')); if (!(g > 0)) return toast('Trag das Gewicht in Gramm ein.');
    if (m.id) { const l = S.f.get(m.d), e = l.find(x => x.id === m.id); if (m.werte) Object.assign(e, alsEintrag(m.x, g)); e.g = g; e.mz = m.mz; await sichereF(m.d); alleZu(); zeichne(); return toast('Eintrag geändert'); }
    await eintragen(m.d, m.mz, [alsEintrag(m.x, g)]); const { bonus, id: _, ...x } = m.x; S.merk[schluessel(m.x)] = { ...(m.x.eigen ? m.x : x), g, t: Date.now() }; const k = Object.entries(S.merk); if (k.length > 80) { k.sort((a, b) => a[1].t - b[1].t); delete S.merk[k[0][0]]; } sichere('merk');
    alleZu(); if (V.tab !== 'heute') V.tab = 'essen'; zeichne(); toast(`${m.x.n} eingetragen`);
  },
  eintrag: ({ id }) => { const e = S.f.get(V.etag).find(x => x.id === id); V.menge = { x: { n: e.n, marke: e.marke, p: werteVon(e), einheit: e.eh, pg: e.pg, ...(e.q === 'bls' && e.ref ? { c: e.ref } : {}) }, g: fmt(e.g, 1).replace(/\./g, ''), neu: true, mz: e.mz, d: V.etag, id }; oeffne('menge'); },
  'eintrag-weg': async () => { const { d, id } = V.menge, l = S.f.get(d), i = l.findIndex(x => x.id === id), [e] = l.splice(i, 1); await sichereF(d); alleZu(); zeichne(); toast(`${e.n} gelöscht`, () => { const t = S.f.get(d) || []; t.splice(i, 0, e); S.f.set(d, t); sichereF(d); zeichne(); }); },
  naehrwert: ({ k, d }) => oeffne('naehrwert', { k, d }),
  mzmenue: ({ w }) => oeffne('mzmenue', { mz: w }), wiegestern: async ({ w }) => { const d = V.etag, m = letzteMz(d, w), vor = [...(S.f.get(d) || [])]; if (!m) return; await eintragen(d, w, m.l.map(({ id, t, mz, ...x }) => x)); zeichne(); toast(`${MZ[w]} von ${m.wann.replace('am ', '')} übernommen`, () => { S.f.set(d, vor); sichereF(d); zeichne(); }); },
  'mz-merken': ({ w }) => { const n = ($('[data-i=mzname]').value || '').trim(), l = (S.f.get(V.etag) || []).filter(x => x.mz === w); if (!n) return toast('Gib der Mahlzeit einen Namen.'); S.mahl = [...S.mahl.filter(m => m.n !== n), { id: neuId(), n, t: l.map(({ id, t, mz, ...x }) => x) }]; sichere('mahl'); zu(); toast(`${n} gespeichert`); },
  'mz-leeren': async ({ w }) => { const d = V.etag, alt = S.f.get(d) || []; S.f.set(d, alt.filter(x => x.mz !== w)); await sichereF(d); alleZu(); zeichne(); toast(`${MZ[w]} geleert`, () => { S.f.set(d, alt); sichereF(d); zeichne(); }); },
  'mahl-dazu': async ({ id }) => { const m = S.mahl.find(x => x.id === id), mz = V.blatt.at(-1).mz; await eintragen(essenTag(), mz, m.t); alleZu(); zeichne(); toast(`${m.n} eingetragen`); }, 'mahl-weg': ({ id }) => { const alt = S.mahl; S.mahl = S.mahl.filter(x => x.id !== id); sichere('mahl'); blatt(); toast('Mahlzeit gelöscht', () => { S.mahl = alt; sichere('mahl'); blatt(); }); },
  'eplan-neu': async () => { await essenLaden(); if (!BLS.size) return; const alt = S.eplan, start = ((S.eplan?.start ?? -1) + 1) % 60; S.eplan = { art: 'vorlage', start, tage: alsPlan(L.essensplan(S.einst.ziel, MAHLZEITEN, BLS, STUECK, start).tage) }; sichere('eplan'); zeichne(true); if (alt) toast('Neuer Essensplan erstellt', () => { S.eplan = alt; sichere('eplan'); zeichne(); }); },
  'eplan-tausch': async ({ n }) => { await essenLaden(); if (!BLS.size) return; const t = S.eplan.tage[V.pwt], m = t[n], l = MAHLZEITEN[m.k || m.mz], v = l[(l.findIndex(x => x.n === m.n) + 1) % l.length], roh = t.map((y, i) => i === Number(n) ? { mz: y.mz, k: y.k, n: v.n, t: v.t.map(([c, g, r]) => ({ c, g0: g, g, r })) } : { mz: y.mz, k: y.k, n: y.n, t: y.t.map(z => ({ c: z.c, g0: z.g0, g: z.g, r: z.r })) }); S.eplan.tage[V.pwt] = alsPlan([L.skaliere(roh, S.einst.ziel, BLS, STUECK)])[0]; sichere('eplan'); zeichne(); },
  'eplan-essen': async ({ n }) => { const m = S.eplan.tage[V.pwt][n]; await eintragen(iso(), m.mz, m.t.map(x => ({ n: x.n, marke: '', q: x.c ? 'bls' : 'claude', ref: x.c || '', eh: 'g', g: x.g, p: NW.fuerEintrag(x.p) }))); zeichne(); toast(`${m.n} für heute eingetragen`); },
  /* Coach */
  coach: ({ w }) => oeffne('coach', { art: w }), 'c-kopieren': async () => { const p = V.blatt.at(-1); try { await navigator.clipboard.writeText(coachText(p.art, p.wunsch, p.gesamt)); toast('Text kopiert. Jetzt in Claude einfügen.'); } catch { const r = document.createRange(); r.selectNodeContents($('#ctext')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Markiert. Tippe auf Kopieren.'); } },
  'c-teilen': async () => { const p = V.blatt.at(-1); try { await navigator.share({ text: coachText(p.art, p.wunsch, p.gesamt) }); } catch (e) { if (e.name !== 'AbortError') toast('Teilen geht hier nicht. Nimm „Text kopieren“.'); } },
  ablage: async () => { try { const t = await navigator.clipboard.readText(); V.blatt.at(-1).text = t; pruefe(t); } catch { toast('Halte den Finger ins Textfeld und tippe auf Einfügen.'); } }, pruefen: () => pruefe($('[data-i=antwort]').value),
  tellertab: ({ w, t }) => { V.imp.d[w].tab = !!t; blatt(); }, impmz: ({ w }) => { V.imp.mz = w; blatt(); }, 'imp-ok': uebernehmen, neuladen: () => location.reload(), ansehen: () => { DB.nurLesen(); V.not = false; uebernimm(new Map()); zeichne(true); essenLaden(); toast('Nur zum Ansehen: Was du jetzt einträgst, wird nicht gespeichert.'); }, trotzdem: () => { sessionStorage.setItem('browser', '1'); los(); },
};
const persNeu = modus => ({ g: 'm', ...(S.einst.person || {}), kg: kgJetzt() ? Math.round(kgJetzt() * 10) / 10 : S.einst.person?.kg, kfa: S.kfa.at(-1)?.v, modus: modus || S.einst.modus || 'reko' });
// Phase oder Gerät geändert: Übungen ohne erledigten Satz im laufenden Training neu vorschlagen
function aktivNeu(id) {
  const a = S.aktiv; if (!a || a.bearb) return; const ph = phaseAm(a.datum); a.phase = ph.art; a.rir = ph.rir;
  a.ueb = a.ueb.map(e => id && e.id !== id ? e : e.saetze.some(s => s.ok) ? { ...e, rir: BF.anpassen(ph, U(e.id), a.form).rir } : neueUebung(e.id, { id: e.id, s: e.s, von: e.von, bis: e.bis, p: e.p })); sichere('aktiv');
}
function zykSpeichern() { sichere('zyk'); aktivNeu(); blatt(); zeichne(); }
function scheibenNeu(n, j) { const e = S.aktiv.ueb[n], u = U(e.id), je = L.jeSeite(u, e.saetze[j].kg || 0, ARTEN[u.art].stange), p = $('.uebung.auf .plaettchen'); if (p) p.innerHTML = je > 0 ? B.scheibenBild(je) : ''; }
function mengeNeu() { $('#mg').textContent = V.menge.g || '0'; $('#mw').innerHTML = mengenWerte(); $('.anzeige').classList.toggle('neu', V.menge.neu); }

let sucheUhr, gewUhr, notizUhr;
const zahlPers = (v, k) => { const z = zahl(v); return k === 'cm' && z < 3 ? Math.round(z * 100) : z; }; // 1,80 heißt 180 cm
const I = {
  plich: (v, { k }) => { V.pl.ich[k] = v.trim() ? zahlPers(v, k) : undefined; }, gsuche: v => { V.gsuche = v; $('#gliste').innerHTML = geraeteListe(); figurBilder(); }, wsuche: v => { const p = V.blatt.at(-1); p.q = v; $('#wliste').innerHTML = waehleListe(p); figurBilder(); },
  esuche: v => { const p = V.blatt.at(-1); p.q = v; p.online = []; p.onlineInfo = ''; clearTimeout(sucheUhr); sucheUhr = setTimeout(() => { if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p); }, 130); },
  satz: (v, { n, j, k }) => { const e = S.aktiv.ueb[n], x = e.saetze[j], z = zahl(v); if (v.trim() === '') { if (k === 'kg' && x.kg != null) x.kv = x.kg; x[k] = null; } else if (z >= 0 && z <= 3600) { if (k === 'kg') { kgSetzen(e, Number(j), z); saetzeZeigen(n); } else { x.w = Math.round(z); x.hand = true; } } if (k === 'kg') scheibenNeu(n, j); aktivBald(); },
  pers: (v, { k }) => { const z = zahlPers(v, k); V.pers[k] = z > 0 ? z : undefined; V.zielneu = null; $('#zielwerte').innerHTML = zielwerte(); $('#modi').innerHTML = modi(); },
  gew: (v, { id, k }) => { const g = { ...(S.gew[id] || {}) }, z = zahl(v); if (k === 'liste') { const l = v.split(/[;\s]+/).map(zahl).filter(x => x >= 0); if (l.length > 1) g.liste = l; else delete g.liste; } else if (z > 0 || z === 0 && k !== 'schritt') g[k] = z; else delete g[k]; if (Object.keys(g).length) S.gew[id] = g; else delete S.gew[id]; clearTimeout(gewUhr); gewUhr = setTimeout(() => { sichere('gew'); aktivNeu(id); }, 400); },
  zielneu: (v, { k }) => { const z = zielStand().w || {}; V.zielneu = { ...Object.fromEntries(MAKRO.map(m => [m, z[m]])), [k]: zahl(v) }; $$('[data-a=zielwahl]').forEach(b => b.setAttribute('aria-pressed', 'false')); $('#zielhinweis').innerHTML = zielHinweis(V.zielneu, L.umsatzTeile(persVoll(V.pers))); },
  hart: (v, d, el) => { V.pers.hart = el.checked || undefined; V.zielneu = null; $('#zielwerte').innerHTML = zielwerte(); },
  kgneu: v => { V.kgneu = { ...V.kgneu, kg: zahl(v) }; }, kfaneu: v => { V.kgneu = { ...V.kgneu, kfa: zahl(v) || undefined, kfas: false }; }, kfasf: (v, { k }) => { const z = zahlPers(v, k); V.kfas[k] = z; V.kfas.wert = null; $('#kfaliste').innerHTML = kfaListe(); menschZeigen(); kfaZeigen(); }, kfaregler: v => { V.kfas.wert = Number(v); kfaZeigen(); }, kgdatum: v => { V.kgneu = { ...V.kgneu, d: v }; }, tagname: (v, { id }) => { planTag(id).name = v.slice(0, 40) || 'Training'; sichere('plan'); zeichne(); $('#blatt-titel').textContent = planTag(id).name; },
  unotiz: (v, { id }) => { if (v.trim()) S.unotiz[id] = v; else delete S.unotiz[id]; clearTimeout(notizUhr); notizUhr = setTimeout(() => sichere('unotiz'), 400); }, uneu: (v, { k }) => { V.uneu[k] = v; }, ess: (v, { k }) => { if (k === 'n' || k === 'marke') V.ess[k] = v; else if (k === 'pg') V.ess.pg = zahl(v); else V.ess.p[k] = v.trim() ? zahl(v) : undefined; },
  kater: (v, { k }, el) => { V.form.k[k] = Number(v); el.nextElementSibling.textContent = v; el.style.setProperty('--w', `${v * 10}%`); const p = V.blatt.at(-1); $('#formwirkung').innerHTML = formWirkung(p.laeuft ? S.aktiv.ueb : planTag(p.id).ueb); },
  aktmin: v => { V.akt.min = zahl(v); $('#aktinfo').innerHTML = aktRechnen(V.akt); }, aktkcal: v => { V.akt.hand = zahl(v) || undefined; $('#aktinfo').innerHTML = aktRechnen(V.akt); }, aktd: v => { V.akt.d = v; },
  start: (v, { id, k }) => { (V.start[id] ||= {})[k] = zahl(v); }, cwunsch: v => { const p = V.blatt.at(-1); p.wunsch = v; $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt); }, cgesamt: v => { const p = V.blatt.at(-1), z = zahl(v); p.gesamt = z > 0 ? z : ''; $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt); },
  code: v => { V.blatt.at(-1).code = v; }, tellerg: (v, { n }) => { const z = zahl(v), d = V.imp.d; d[n].g = z >= 0 ? z : 0; $('#tellersumme').innerHTML = tellerSumme(L.addiere(d.map(y => L.naehr(y.tab && y.bls ? y.bls.p : y.p, y.g)))); },
  antwort: v => { V.blatt.at(-1).text = v; },
};
const W = {
  'zyk-an': el => { S.zyk.an = el.checked; zykSpeichern(); }, auto: el => { S.einst.auto = el.checked; sichere('einst'); },
  abfrage: el => { S.einst.abfrage = el.checked; sichere('einst'); }, flammen: el => { S.einst.flammen = el.checked; sichere('einst'); zeichne(); }, tipps: el => { S.einst.tipps = el.checked; sichere('einst'); zeichne(); }, ton: el => { S.einst.ton = el.checked; sichere('einst'); }, wach: el => { S.einst.wach = el.checked; sichere('einst'); wachbleiben(); }, einspielen: el => { const f = el.files[0]; el.value = ''; if (f) einspielen(f); }, zuordnen: el => { V.imp.karte[V.imp.d.neu[el.dataset.n]] = el.value; },
  codefoto: async el => { const f = el.files[0]; el.value = ''; if (!f) return; $('#kamerainfo').textContent = 'Das Foto wird gelesen …'; try { const { ausFoto } = await import('./scanner.js'), c = await ausFoto(f); if (c) gescannt(c); else $('#kamerainfo').textContent = 'Auf dem Foto ist kein Barcode zu erkennen. Geh näher heran oder tippe die Nummer ein.'; } catch (e) { console.warn(e); $('#kamerainfo').textContent = 'Das Foto ließ sich nicht lesen. Tippe die Nummer ein.'; } },
};
/* ==================== Supplemente ==================== */
const supplJung = () => S.einst.person?.alter > 0 && S.einst.person.alter < 18, supplVon = id => S.suppl.l.find(e => e.id === id), supplMenge = e => SU.mengeText(e, supplJung());
const supplUhr = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const supplHeute = d => SU.amTag(S.suppl, d, supplUhr()), supplLage = () => iso() + supplHeute(iso()).map(e => `${e.id}${e.an}${e.offenSeit}`);
let supplBild = '';
// Steht ganz oben, solange eine Uhrzeit erreicht und noch nicht abgehakt ist, sonst weiter unten bei den anderen Tafeln
function supplTafel(h, oben = false) {
  const s = S.suppl, l = supplHeute(h), offen = l.filter(e => !e.an), spaet = l.filter(e => e.offenSeit), seit = spaet[0]?.offenSeit; if (oben !== !!seit) return '';
  if (!s.l.length) return s.weg ? '' : `<section class="tafel suppl aussuchen"><div class="zeile"><div><h2>Supplemente</h2><p class="leise">Such aus, was du nimmst.</p></div><button class="knopf zwei kl auto" data-a="suppl-auf">Auswählen</button></div><button class="still" data-a="suppl-weg">Brauche ich nicht</button></section>`;
  supplBild = supplLage(); const next = l.length ? null : SU.naechster(s, h);
  const kopf = `<button class="supplkopf" data-a="suppl-auf" aria-label="Supplemente ansehen und einstellen${seit ? `, seit ${seit} offen` : ''}"><i>${sym('pille', 's')}</i><span class="wer"><h2>Supplemente</h2>${seit ? `<b>seit ${seit} offen</b>` : ''}</span>${sym('weiter', 's')}</button>`;
  if (!l.length) return `<section class="tafel suppl">${kopf}<p class="leise">Heute ist nichts dran.${next ? ` Weiter geht’s ${L.abstand(h, next) === 1 ? 'morgen' : `am ${L.TAGE[L.wtag(next)]}`}.` : ''}</p></section>`;
  return `<section class="tafel suppl ${seit ? 'spaet' : offen.length ? '' : 'fertig'}">${kopf}<ul>${l.map(e => `<li><button data-a="suppl-ab" data-id="${e.id}" data-d="${h}" aria-pressed="${e.an}" ${seit && !e.an && !e.offenSeit ? 'class="erst"' : ''}><span class="t"><b>${esc(e.n)}</b><small>${esc([supplMenge(e), e.offenSeit && e.offenSeit !== seit ? `seit ${e.offenSeit} offen` : e.zeit && `${e.zeit} Uhr`].filter(Boolean).join(', ') || (e.an ? 'genommen' : 'noch offen'))}</small></span><i class="sbox">${sym('haken')}</i></button></li>`).join('')}</ul>${offen.length ? '' : `<p class="ruhig">${sym('haken', 's')}Alles genommen für heute.</p>`}</section>`;
}
const supplZeile = e => [supplMenge(e), e.zeit ? `${e.zeit} Uhr` : 'ohne Uhrzeit', SU.tageText(e)].filter(Boolean).join(', ');
function supplWoche(e) {
  const h = iso(), v = SU.verlauf(S.suppl, e, h), was = t => t.an ? 'genommen' : !t.dran ? 'nicht dran' : t.d === h ? 'noch offen' : 'nicht genommen';
  return `<div class="swoche"><div role="img" aria-label="Letzte 7 Tage: ${v.woche.map(t => `${L.TAGE[L.wtag(t.d)]} ${was(t)}`).join(', ')}">${v.woche.map(t => `<span><i class="${t.an ? 'an' : !t.dran ? 'frei' : t.d === h ? 'jetzt' : ''}"></i>${L.KURZ[L.wtag(t.d)]}</span>`).join('')}</div><p>${v.von ? `<b>${v.an} von ${v.von}</b>letzte 30 Tage` : '<b>Neu</b>noch kein Verlauf'}</p></div>`;
}
const supplAlter = () => supplJung() ? '<div class="hinweis warn">Unter 18 bitte vorher mit deinen Eltern und einem Arzt klären.</div>' : S.einst.person?.alter ? '' : '<p class="leise klein">Unter 18 bitte vorher mit deinen Eltern und einem Arzt klären.</p>';
const supplEisen = e => SU.istEisen(e) ? '<div class="hinweis warn">Eisen nur nehmen, wenn ein Blutwert den Mangel zeigt.</div>' : '';
const supplQuellen = a => a.quellen.length ? `<details class="squellen" data-a="-"><summary>Quellen</summary><ul>${a.quellen.map(q => `<li><a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a></li>`).join('')}</ul></details>` : '';
// Über dem Richtwert gibt es nur einen Hinweis, eintragen geht immer. Unter 18 nennt er keine Menge.
function supplHinweis(e) {
  const a = SU.art(e.art), n = supplJung() && e.v ? 0 : SU.zuViel(e); if (!n) return '';
  if (supplJung()) return '<div class="hinweis warn">Das ist mehr, als Behörden Erwachsenen raten. Sprich bitte vorher mit deinen Eltern und einem Arzt.</div>';
  return `<div class="hinweis ${n > 1 ? 'warn' : ''}">${n > 1 && a.id !== 'eisen' ? `Das ist mehr als der Richtwert von ${SU.mengeText({ m: a.hoechst, e: a.einheit })}. Hat dein Arzt dir das so verordnet, passt es. Sonst frag bitte in der Apotheke nach.` : esc(a.mehr || `Der Richtwert der Behörden sind ${SU.mengeText({ m: a.hoechst, e: a.einheit })}.`)}</div>`;
}
// Ehrlich: Klingeln kann eine Web-App auf dem iPhone nicht, die Health-App schon
const SUPPLTON = `<details class="squellen ton"><summary>Erinnerung mit Ton</summary><p>Diese App kann auf dem iPhone nicht von selbst klingeln. Die Health-App von Apple kann es, auch für Kreatin oder Vitamine.</p><ol class="schritte"><li>Öffne Health und tippe auf „Durchsuchen“, „Medikamente“ und „Medikament hinzufügen“.</li><li>Stelle bei „Zeitplan festlegen“ deine Tage und die Uhrzeit ein.</li><li>Das iPhone meldet sich dann selbst. Zum Abhaken tippst du dort auf „Eingenommen“.</li></ol></details>`;
Object.assign(BL, {
  suppl() {
    const l = [...S.suppl.l].sort(SU.nachZeit), neu = '<button class="knopf zwei" data-a="blatt" data-w="supplwahl">';
    return { t: 'Supplemente', r: l.length ? `${supplJung() ? supplAlter() : ''}${l.map(e => `<section class="tafel seintrag"><button class="zeile" data-a="suppl-ein" data-id="${e.id}" aria-label="${esc(e.n)} einstellen"><span><b>${esc(e.n)}</b><small>${esc(supplZeile(e))}</small></span>${sym('regler')}</button>${supplWoche(e)}</section>`).join('')}${SUPPLTON}` : '<p class="leise">Du hast noch nichts ausgewählt.</p>',
      f: l.length ? `<div class="paar">${neu}Auswahl ändern</button><button class="knopf" data-a="zu">Fertig</button></div>` : `${neu}Auswählen</button>` };
  },
  supplwahl({ erst }) {
    const j = supplJung(), n = S.suppl.l.length, karte = (id, name, an, was, marke, rest) => `<li class="${an ? 'an' : ''}" data-a="suppl-wahl" data-id="${id}"><button data-a="suppl-wahl" data-id="${id}" aria-pressed="${an}"><span class="t"><b>${esc(name)}</b>${marke ? `<span class="marke">${marke}</span>` : ''}<small>${esc(was)}</small></span><i class="sbox">${sym('haken')}</i></button>${rest}</li>`;
    return { t: erst ? 'Nimmst du Supplemente?' : 'Supplemente auswählen', r: `<p style="margin-bottom:10px">Tippe an, was du schon nimmst. Pflicht ist nichts davon.</p>${supplAlter()}
      <ul class="sarten">${SU.ARTEN.map(a => karte(a.id, a.name, !!supplVon(a.id), SU.kurz(a, j), j && a.ab18 ? 'unter 18 nur mit Arzt' : { gut: 'gut belegt', mittel: 'teils belegt' }[a.beleg] || esc(a.beleg), `<p>${SU.ueblich(a, j) ? `<b>${esc(SU.ueblich(a, j))}</b> ` : ''}${esc(SU.text(a.vorsicht, j))}</p>${supplQuellen(a)}`)).join('')}${S.suppl.l.filter(e => !SU.art(e.art)).map(e => karte(e.id, e.n, true, 'Von dir angelegt', '', '')).join('')}</ul>
      <form class="block" data-f="suppl"><h2>Eigenes</h2><div class="seigen"><input data-i="suppl-neu" maxlength="40" placeholder="Name von der Packung" aria-label="Name des eigenen Supplements" autocomplete="off" enterkeyhint="done" value="${esc(V.supplName || '')}"><button class="knopf zwei">Dazu</button></div></form>`,
      f: `<button class="knopf ${n || !erst ? '' : 'zwei'}" data-a="suppl-fertig">${n ? 'Weiter' : erst ? 'Überspringen' : 'Fertig'}</button>` };
  },
  supplein({ id }) {
    const e = supplVon(id), a = e && SU.art(e.art), j = supplJung(); if (!e) return { t: 'Supplement', r: '<p class="leise">Diesen Eintrag gibt es nicht mehr.</p>' };
    return { t: e.n, r: `<div class="stapel">${j ? supplAlter() : ''}${supplEisen(e)}${a ? '' : feld('Name', 'suppl', e.n, 'data-k="n" maxlength="40" autocomplete="off"')}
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
  'suppl-weg': () => { supplSetzen({ ...S.suppl, weg: 1 }); zeichne(); toast('Ausgeblendet. In den Einstellungen findest du es wieder.', () => { const { weg, ...s } = S.suppl; supplSetzen(s); zeichne(); }); },
  // Die Liste gehört zu dem Tag, für den sie gezeichnet ist. Wer kurz nach Mitternacht tippt, hakt noch den alten Tag ab.
  'suppl-ab': ({ id, d }) => {
    const e = supplVon(id); if (!e) return; const um = () => { supplSetzen(SU.haken(S.suppl, id, d)); neuzeichnen(); }; um(); supplFokus(`[data-a=suppl-ab][data-id="${id}"][data-d="${d}"]`); if (V.blatt.length || !SU.hat(S.suppl, id, d)) return;
    toast(d !== iso() ? `${e.n} für ${L.relativ(d)} abgehakt` : supplHeute(d).every(x => x.an) ? `${e.n} genommen, alles erledigt` : `${e.n} genommen`, () => { if (SU.hat(S.suppl, id, d)) um(); });
  },
  'suppl-wahl': ({ id }) => {
    const e = supplVon(id); if (e) { (V.supplAlt ||= {})[id] = e; supplRaus(e); if (!SU.art(id)) toast(`${e.n} entfernt`, supplZurueck(e)); }
    else if (supplVoll()) return; else supplDazu(V.supplAlt?.[id] || SU.neu(id, supplJetzt(), S.plan.tage.map(t => t.wtag))); blatt(); supplFokus(`button[data-a=suppl-wahl][data-id="${id}"]`);
  },
  'suppl-fertig': () => { hinweisWeg('suppl'); V.blatt.pop(); if (S.suppl.l.length && V.blatt.at(-1)?.typ !== 'suppl') V.blatt.push({ typ: 'suppl' }); blatt(true); zeichne(); },
  'suppl-wt': ({ w }) => { const e = supplVon(V.blatt.at(-1).id), i = Number(w), alt = e.tage || [0, 1, 2, 3, 4, 5, 6], t = alt.includes(i) ? alt.filter(x => x !== i) : [...alt, i].sort(); if (!t.length) return toast('Ein Tag muss bleiben.'); e.tage = t.length < 7 ? t : null; supplSichern(); blatt(); supplFokus(`[data-a=suppl-wt][data-w="${i}"]`); },
  'suppl-raus': ({ id }) => { const e = supplVon(id); supplRaus(e); zu(); zeichne(); toast(`${e.n} entfernt`, supplZurueck(e)); },
});
Object.assign(I, {
  'suppl-neu': v => { V.supplName = v; },
  suppl: (v, { k }) => {
    const e = supplVon(V.blatt.at(-1).id); if (!e) return; if (k === 'm') { const z = zahl(v); e.m = z > 0 && z <= 1e5 ? z : null; delete e.v; } else if (k === 'n') { e.n = SU.sauber(v) || e.n; $('#blatt-titel').textContent = e.n; } else if (k === 'zeit') e.zeit = /^\d\d:\d\d/.test(v) ? v.slice(0, 5) : ''; else e.e = v;
    $('#supplhinweis').innerHTML = supplHinweis(e); clearTimeout(supplSpaeter); supplSpaeter = setTimeout(supplSichern, 300);
  },
});
document.addEventListener('submit', e => { if (e.target.dataset.f === 'suppl') { e.preventDefault(); supplEigenes(); } });
// Zurück in der App: Ist inzwischen eine Uhrzeit erreicht, rückt die Tafel nach oben. Im Hintergrund läuft dafür nichts.
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (supplSpaeter) supplSichern(); } else if (V.tab === 'heute' && !(V.training && S.aktiv) && S.suppl.l.length && supplBild !== supplLage()) zeichne(); });

// Doppeltes Antippen trägt nicht doppelt ein
let tipp = ['', 0];
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!V.blatt.length) { V.knopf = el; V.vor = null; } if (!el || el.disabled) return; const { a, n, id, w } = el.dataset, k = `${a}|${n}|${id}|${w}`; if (['eplan-essen', 'mahl-dazu', 'imp-ok', 'wiegestern'].includes(a) && tipp[0] === k && e.timeStamp - tipp[1] < 700) return; tipp = [k, e.timeStamp]; A[a]?.(el.dataset, el, e); });
document.addEventListener('input', e => { const i = e.target.dataset?.i; if (i in I) I[i](e.target.value, e.target.dataset, e.target); });
// Regler: Antippen und Ziehen an jeder Stelle, nicht nur am Knopf. k ist der halbe Knopf, u der kleinste Wert.
let regVor = null; const regler = e => { const f = e.target; if (f.type !== 'range' || !(e.type === 'pointerdown' || e.buttons)) return; if (e.type === 'pointerdown') regVor = f.value; const q = f.getBoundingClientRect(), k = f.className === 'kfaregler' ? 17 : 15, u = Number(f.min), v = u + Math.round(Math.max(0, Math.min(1, (e.clientX - q.left - k) / (q.width - 2 * k))) * (Number(f.max) - u)); if (v !== Number(f.value)) { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); } };
document.addEventListener('pointerdown', regler); document.addEventListener('pointermove', regler);
document.addEventListener('pointercancel', e => { const f = e.target; if (f.type === 'range' && regVor != null && f.value !== regVor) { f.value = regVor; f.dispatchEvent(new Event('input', { bubbles: true })); } regVor = null; }); // Der Finger wollte nur scrollen
document.addEventListener('change', e => { const i = e.target.dataset?.i; if (i in W) W[i](e.target); });
document.addEventListener('focusin', e => { if (e.target.dataset?.i === 'satz') e.target.select(); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'code') { const c = (V.blatt.at(-1).code || '').replace(/\D/g, ''); if (L.eanOk(c)) { kameraStopp(); gescannt(c.length === 12 ? `0${c}` : c); } else toast('Diese Nummer ist kein gültiger Barcode. Prüf die Ziffern.'); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'search') return e.target.blur(); if (V.blatt.at(-1)?.typ !== 'menge' || $('#frage').open || e.metaKey || e.ctrlKey) return; if (/^[0-9]$/.test(e.key)) A.ziffer({ w: e.key }); else if (e.key === ',' || e.key === '.') A.ziffer({ w: ',' }); else if (e.key === 'Backspace') A.ziffer({ w: 'x' }); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') A['menge-ok'](); });
$('#blatt').addEventListener('cancel', e => { e.preventDefault(); A.zu(); });
const zeiger = e => { const d = e.target.closest?.('[data-diagramm]'); if (d && (e.type !== 'pointermove' || e.buttons || e.pointerType === 'mouse')) B.ablesen(d, e.clientX); };
document.addEventListener('pointerdown', zeiger); document.addEventListener('pointermove', zeiger);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(spaeter); if (S.aktiv) sichere('aktiv'); clearTimeout(uhrTakt); } else { nachladen(); pauseZeigen(); wachbleiben(); if (tagJetzt !== iso()) { tagJetzt = iso(); V.tag = V.etag = tagJetzt; V.woche = L.montag(tagJetzt); V.monat = tagJetzt.slice(0, 7); V.pwt = L.wtag(tagJetzt); neuzeichnen(); } } });
// Hat ein anderes Fenster gespeichert, hier neu laden. Sonst überschreibt dieses die Einträge mit seinem alten Stand
let veraltet = false; const nachladen = async () => { if (!veraltet || document.hidden || V.blatt.length || V.not) return; veraltet = false; try { uebernimm(await DB.alles()); zeichne(); } catch (e) { console.error(e); } };
DB.beiAenderung(() => { veraltet = true; nachladen(); }); addEventListener('focus', nachladen);
let br = innerWidth; addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; if (V.tab === 'verlauf') zeichne(); } });

/* ==================== Urlaub, Krankheit, Pause ==================== */
const pausenSetzen = l => { S.pausen = l; sichere('pausen'); aktivNeu(); };
const auszeitStand = () => { const h = iso(), p = PS.am(S.pausen, h) || S.pausen.find(x => x.von > h); return p ? `${PS.ARTEN[p.art].name}, ${PS.zeitraum(p)}` : 'Trainings frei machen, Flammen behalten'; };
// Klein neben den Trainings der Woche. Steht bald etwas an, zeigt der Knopf das.
const auszeitKnopf = h => { const p = S.pausen.find(x => x.von > h && L.abstand(h, x.von) <= 14); return `<button class="pslink" data-a="auszeit" ${p ? `data-id="${p.id}"` : ''}>${p ? `${PS.ARTEN[p.art].name} ab ${L.tagMonat(p.von)}` : 'Urlaub oder krank?'}</button>`; };
function auszeitHeld(p, h, fertig) {
  const a = PS.ARTEN[p.art];
  return `<section class="held auszeit ${p.art}">${B.scheibeGross()}<span class="auszeitbild">${sym(a.sym)}</span><div class="heldtext"><h1>${a.gruss}</h1><p class="leise">${PS.dauerText(p, h)}</p></div><p class="leise">${fertig ? `${esc(fertig.name)} hast du heute trotzdem geschafft. ` : ''}Trainings sind so lange frei, deine Flammen bleiben.</p>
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

/* ==================== Start ==================== */
let tagJetzt = iso();
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installiert = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function installHinweis() {
  $('#leiste').hidden = true;
  $('#inhalt').innerHTML = `<div class="stapel" style="padding-top:6vh"><h1>Leg Training auf deinen Home-Bildschirm</h1><p class="leise">Erst danach eintragen. Safari und die App auf dem Home-Bildschirm haben getrennte Speicher.</p></div><ol class="schritte" style="margin-top:26px"><li>Tippe in Safari auf Teilen, das Quadrat mit dem Pfeil. Siehst du es nicht, tippe erst auf die drei Punkte.</li><li>Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“.</li><li>Öffne Training über das neue Symbol.</li></ol><button class="knopf leer" data-a="trotzdem">Nur im Browser ansehen</button>`;
}
// Lesefehler oder beschädigte Daten: vor allem nichts schreiben, sonst ersetzt ein leerer Stand die echten Einträge
function rettung() {
  V.not = true; alleZu(); $('#leiste').hidden = true;
  $('#inhalt').innerHTML = `<div class="stapel" style="padding-top:6vh"><h1>Deine Daten lassen sich nicht öffnen</h1><p>Sie liegen noch auf dem Handy. Schließ die App ganz und öffne sie neu. Klappt es dann immer noch nicht, speicher erst eine Sicherung und spiel danach eine ältere ein.</p><button class="knopf" data-a="neuladen">Noch einmal versuchen</button><button class="knopf zwei" data-a="sichern">Sicherung speichern</button><label class="knopf zwei">Sicherung einspielen<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label><button class="knopf leer" data-a="ansehen">Ohne Speichern ansehen</button><button class="knopf weg" data-a="alles-weg">Alle Daten löschen</button></div>`;
}
async function los() {
  try { uebernimm(await DB.alles()); zeichne(true); } catch (e) { console.error(e); return rettung(); }
  if (!S.einst.weg.start && !S.einst.weg.planer && !S.einst.ziel && !S.plan.wunsch && !S.aktiv && !alleW().length && !S.f.size && !S.kg.length) V.frisch = true; if (V.frisch) oeffne('planer'); essenLaden(); navigator.storage?.persist?.().catch(() => {});
}
if (ios && !installiert && !sessionStorage.getItem('browser')) installHinweis(); else los();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').then(r => {
  r?.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) neueVersion(); }); });
}).catch(e => console.warn(e));
function neueVersion() { const el = toastEl; toastZeigen(); clearTimeout(toastUhr); el.innerHTML = '<span>Eine neue Version ist da.</span><button data-a="neuladen">Neu laden</button>'; el.hidden = false; }
