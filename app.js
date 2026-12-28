import * as L from './logik.js';
import { UEBUNGEN, MUSKELN, REGIONEN, GRUPPEN, ARTEN, NAMENSHILFE } from './uebungen.js';
import { START_PLAN, HAEUFIG, MAHLZEITEN, STUECK } from './vorlagen.js';
import * as DB from './speicher.js';
import * as B from './bild.js';
import * as C from './coach.js';
import { koerperBild, FARBSTUFEN } from './koerper.js';

const VERSION = '1.0.0';
const { iso, fmt, zahl } = L;
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const neuId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sym = B.symbol, mehrzahl = (n, e, m) => `${fmt(n, 1)} ${n === 1 ? e : m}`;

/* ==================== Zustand und Speicher ==================== */
const LEER = () => ({
  einst: { farbe: 'kreide', ton: true, wach: false, ziel: null, person: null, sicherung: null, weg: {} },
  plan: null, versch: {}, kg: [], eigen: [], off: {}, mahl: [], eplan: null, ueig: [], unotiz: {}, uaus: [], aktiv: null, merk: {},
});
const S = { ...LEER(), w: new Map(), f: new Map() };
const V = { tab: 'heute', plan: 'kalender', monat: iso().slice(0, 7), tag: iso(), essen: 'tagebuch', etag: iso(), pwt: L.wtag(iso()), verlauf: 'volumen', spanne: '3m', woche: L.montag(iso()), offen: 0, training: false, blatt: [], timer: null, gsuche: '', ggruppe: '' };
let UM = new Map(), BLS = new Map(), IDX = [];

function uebungenNeu() { UM = new Map([...UEBUNGEN, ...S.ueig].map(u => [u.id, u])); }
const U = id => UM.get(id) || { id, name: 'Unbekannte Übung', gruppe: 'ei', art: 'ges', prim: [], sek: [], schritt: 2.5, von: 8, bis: 12, pause: 90, hinweis: '' };
const voll = u => `${u.name} (${GRUPPEN[u.gruppe]})`;
const finde = n => n ? L.uebungFinden(n, [...UM.values()], NAMENSHILFE, voll) : null;
const alleW = () => [...S.w.values()];
const da = () => [...UM.values()].filter(u => !S.uaus.includes(u.id));

async function sichere(k, v = S[k]) {
  try { await DB.schreibe(k, v); } catch (e) { console.error(e); toast('Speichern hat nicht geklappt. Mach gleich eine Sicherung in den Einstellungen.'); }
}
const sichereW = w => { S.w.set(w.id, w); return sichere(`w:${w.id}`, w); };
const sichereF = d => { const t = S.f.get(d); if (t?.length) return sichere(`f:${d}`, t); S.f.delete(d); return DB.loesche(`f:${d}`).catch(() => {}); };
let spaeter; const aktivBald = () => { clearTimeout(spaeter); spaeter = setTimeout(() => sichere('aktiv'), 350); };

function uebernimm(m) {
  Object.assign(S, LEER(), { w: new Map(), f: new Map() });
  for (const [k, v] of m) {
    if (k.startsWith('w:')) S.w.set(v.id, v); else if (k.startsWith('f:')) S.f.set(k.slice(2), v);
    else if (k === 'einst') S.einst = { ...S.einst, ...v, weg: { ...(v.weg || {}) } }; else if (k in S) S[k] = v;
  }
  uebungenNeu();
  if (!S.plan) { S.plan = { tage: START_PLAN.tage.map(t => ({ ...t, ueb: t.ueb.map(([id, s]) => { const u = U(id); return { id, s, von: u.von, bis: u.bis, p: u.pause }; }) })) }; sichere('plan'); }
  document.documentElement.dataset.farbe = S.einst.farbe;
}

/* ==================== Meldungen und Rückfragen ==================== */
let toastUhr, zuruecknehmen = null; const toastEl = $('#toast');
const toastZeigen = () => { const o = $('#blatt').open ? $('#blatt') : document.body; if (toastEl.parentNode !== o || toastEl !== o.lastElementChild) o.append(toastEl); };
function toast(t, undo) {
  const el = toastEl; zuruecknehmen = undo || null;
  el.innerHTML = `<span>${esc(t)}</span>${undo ? '<button data-a="undo">Rückgängig</button>' : ''}`; el.hidden = false;
  toastZeigen();
  clearTimeout(toastUhr); toastUhr = setTimeout(() => { el.hidden = true; zuruecknehmen = null; }, undo ? 6000 : 3500);
}
function frage(titel, text, ja, art = '') {
  return new Promise(ok => {
    const d = $('#frage');
    d.innerHTML = `<h2>${esc(titel)}</h2><p>${esc(text)}</p><div class="paar"><button class="knopf zwei" data-nein>Abbrechen</button><button class="knopf ${art}" data-ja>${esc(ja)}</button></div>`;
    const zu = v => { d.onclick = d.oncancel = null; if (d.open) d.close(); ok(v); };
    d.onclick = e => { if (e.target.closest('[data-ja]')) zu(true); else if (e.target.closest('[data-nein]') || e.target === d) zu(false); };
    d.oncancel = e => { e.preventDefault(); zu(false); };
    d.showModal();
  });
}

/* ==================== Bausteine ==================== */
const punkt = t => t.endsWith('.') ? t : `${t}.`;
const breite = () => Math.min(innerWidth, 560) - 32;
const segment = (a, w, l) => `<div class="segment">${l.map(([k, t]) => `<button data-a="${a}" data-w="${k}" aria-pressed="${k === w}">${t}</button>`).join('')}</div>`;
const chip = (a, w, t, an, x = '') => `<button class="chip" data-a="${a}" data-w="${esc(w)}" aria-pressed="${!!an}" ${x}>${t}</button>`;
const feld = (t, i, w, x = '') => `<label class="feld"><span>${t}</span><input data-i="${i}" value="${esc(w ?? '')}" ${x}></label>`;
const zahlfeld = (t, i, w, x = '') => feld(t, i, w == null ? '' : fmt(w, 2).replace(/\./g, ''), `inputmode="decimal" autocomplete="off" ${x}`);
const muskelText = u => u.prim.map(m => MUSKELN[m][0]).join(', ');
const satzText = (u, s) => u.art === 'cardio' ? `${s.w} Min.${s.kg ? `, ${fmt(s.kg, 2)} km` : ''}` : u.art === 'zeit' ? `${s.w} s${s.kg ? ` mit ${fmt(s.kg, 2)} kg` : ''}` : u.art === 'zusatz' && !s.kg ? `${s.w} Wdh.` : `${fmt(s.kg || 0, 2)} × ${s.w}`;
const uebZeile = (u, a, x = '') => `<li><button class="r" data-a="${a}" data-id="${u.id}"><span class="t">${esc(u.name)}<span>${GRUPPEN[u.gruppe]}${u.prim.length ? `, ${muskelText(u)}` : ''}</span></span>${x || sym('weiter', 's')}</button></li>`;
const balken = (t, w, z, f) => `<div><div class="kopfz"><span>${t}</span><span class="z">${fmt(w)}${z ? ` von ${fmt(z)}` : ''} g</span></div><div class="spur"><i style="width:${z ? Math.min(100, w / z * 100) : 0}%;background:${f}"></i></div></div>`;
const MZ = { frueh: 'Frühstück', mittag: 'Mittagessen', abend: 'Abendessen', snack: 'Snacks' };
const mzJetzt = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 10.5 ? 'frueh' : h < 15 ? 'mittag' : h < 17.5 ? 'snack' : 'abend'; };

/* ==================== Heute ==================== */
function wochenstand(mo) {
  const ws = alleW();
  return L.termine(S.plan, S.versch, mo).map(t => ({ ...t, w: L.erledigt(ws, t.id, mo) }));
}
function naechstes(ab) {
  for (let i = 0, mo = L.montag(ab); i < 3; i++, mo = L.plus(mo, 7)) { const t = wochenstand(mo).find(x => !x.aus && !x.w && x.datum >= ab); if (t) return t; }
  return null;
}
function heute() {
  const h = iso(), st = wochenstand(L.montag(h)), dran = st.find(t => t.datum === h && !t.aus && !t.w), fertig = alleW().find(w => w.ende && !w.start0 && w.datum === h);
  const offen = st.filter(t => t.datum < h && !t.aus && !t.w), n = st.filter(t => t.w).length, next = naechstes(dran ? L.plus(h, 1) : h);
  let k;
  if (S.aktiv) k = `<h1>${esc(S.aktiv.name)} läuft</h1><p class="leise">${aktivStand()}</p><button class="knopf" data-a="fortsetzen">Weiter trainieren</button>`;
  else if (dran) {
    const l = L.sortiert(alleW()).filter(w => w.tag === dran.id && !w.start0).at(-1), sz = dran.t.ueb.reduce((a, p) => a + p.s, 0);
    k = `<h1>${esc(dran.t.name)}</h1><p class="leise">${mehrzahl(dran.t.ueb.length, 'Übung', 'Übungen')}, ${sz} Sätze.${l ? ` Zuletzt ${punkt(L.relativ(l.datum))}` : ''}</p>
      <button class="knopf" data-a="starten" data-id="${dran.id}">Training starten</button>
      ${dran.t.alt != null && dran.t.alt !== L.wtag(h) ? `<button class="knopf zwei" data-a="legen" data-id="${dran.id}" data-w="${dran.t.alt}">Auf ${L.TAGE[dran.t.alt]} legen</button>` : `<button class="knopf zwei" data-a="verschieben" data-id="${dran.id}" data-mo="${L.montag(h)}">Verschieben</button>`}
      <ul class="uebersicht">${dran.t.ueb.map(p => { const u = U(p.id), x = L.letztes(alleW(), p.id); return `<li><span>${esc(u.name)}</span><span class="z">${x ? satzText(u, x.saetze.reduce((a, s) => (s.kg || 0) > (a.kg || 0) ? s : a)) : `${p.s} Sätze`}</span></li>`; }).join('')}</ul>`;
  } else k = `<h1>${fertig ? 'Training geschafft' : 'Heute ist Ruhetag'}</h1><p class="leise">${fertig ? `${esc(fertig.name)}, ${satzZahl(fertig)} Sätze. ` : ''}${next ? `Als Nächstes: ${esc(next.t.name)} ${next.datum === h ? 'heute' : L.abstand(h, next.datum) === 1 ? 'morgen' : `am ${L.TAGE[L.wtag(next.datum)]}`}.` : 'Diese Woche ist nichts mehr geplant.'}</p><button class="knopf zwei" data-a="wahltraining">${fertig ? 'Noch ein Training starten' : 'Trotzdem trainieren'}</button>`;
  return `<div class="kopf"><p class="leise">${L.langDatum(h)}</p><button class="rund" data-a="blatt" data-w="einstellungen" aria-label="Einstellungen">${sym('regler')}</button></div>
    ${B.wochenhantel(st.map(t => ({ kurz: L.KURZ[L.wtag(t.w ? t.w.datum : t.datum)], region: t.t.region, fertig: !!t.w, heute: t.datum === h && !t.w, aus: t.aus })))}
    <p class="leise" style="margin-bottom:18px">${n} von ${st.length} Trainings diese Woche geschafft</p>
    <section class="stapel">${k}</section>
    ${offen.length && !S.aktiv ? `<div class="hinweis block">${esc(offen[0].t.name)} vom ${L.TAGE[L.wtag(offen[0].datum)]} ist noch offen.<div class="paar"><button class="knopf zwei kl" data-a="nachholen" data-id="${offen[0].id}">Heute nachholen</button><button class="knopf leer kl" data-a="auslassen" data-id="${offen[0].id}" data-mo="${L.montag(h)}">Auslassen</button></div></div>` : ''}
    ${einrichten()}${essenKurz(h)}${gewichtKurz(h)}${sicherungHinweis()}`;
}
const satzZahl = w => w.ueb.reduce((a, e) => a + e.saetze.filter(s => s.ok).length, 0);
function aktivStand() { const a = S.aktiv, g = a.ueb.reduce((x, e) => x + e.saetze.length, 0); return `${satzZahl(a)} von ${g} Sätzen erledigt`; }
function einrichten() {
  const w = S.einst.weg, l = [
    !S.einst.ziel && !w.ziel && ['ziel', 'Kalorienziel ausrechnen', 'Größe, Gewicht und Ziel eintragen'],
    !w.alt && !alleW().some(x => x.alt || x.start0) && ['alt', 'Bisherige Daten übernehmen', 'Aus Screenshots oder als Startgewichte'],
    !w.geraete && ['geraete', 'Geräte prüfen', 'Ausblenden, was es in deinem Studio nicht gibt'],
  ].filter(Boolean);
  return l.length ? `<section class="block"><h2>Noch einrichten</h2><ul class="liste">${l.map(([k, t, u]) => `<li class="r"><button class="t" data-a="einrichten" data-w="${k}">${t}<span>${u}</span></button><button class="rund" data-a="weglassen" data-w="${k}" aria-label="${t} ausblenden">${sym('kreuz', 's')}</button></li>`).join('')}</ul></section>` : '';
}
function sicherungHinweis() {
  if (alleW().filter(w => !w.start0).length < 4 || (S.einst.sicherung && L.abstand(S.einst.sicherung, iso()) < 30)) return '';
  return `<div class="hinweis warn block">Deine Daten liegen nur auf diesem Handy. ${S.einst.sicherung ? 'Die letzte Sicherung ist über 30 Tage alt.' : 'Es gibt noch keine Sicherung.'}<button class="knopf zwei kl" data-a="sichern">Jetzt sichern</button></div>`;
}
const tagesSumme = d => L.addiere((S.f.get(d) || []).map(e => L.naehr(e.p, e.g)));
function essenKurz(h) {
  const s = tagesSumme(h), z = S.einst.ziel;
  return `<section class="block"><h2>Essen heute</h2>${kalorien(s, z)}<div class="paar" style="margin-top:14px"><button class="knopf zwei kl" data-a="scannen">${sym('scan', 's')}Scannen</button><button class="knopf zwei kl" data-a="suchen">${sym('lupe', 's')}Suchen</button></div></section>`;
}
function kalorien(s, z) {
  const r = z ? z.kcal - s.kcal : 0;
  return `<p class="gross" style="margin-bottom:14px">${z ? fmt(Math.abs(r)) : fmt(s.kcal)} <small>kcal ${z ? (r >= 0 ? `übrig von ${fmt(z.kcal)}` : `über dem Ziel von ${fmt(z.kcal)}`) : 'gegessen'}</small></p>
    <div class="balken">${balken('Eiweiß', s.e, z?.e, 'var(--blau)')}${balken('Kohlenhydrate', s.k, z?.k, 'var(--gelb)')}${balken('Fett', s.f, z?.f, 'var(--rot)')}</div>`;
}
function gewichtKurz(h) {
  const g = L.glatt(S.kg).at(-1);
  return `<section class="block zeile"><div><h2>Körpergewicht</h2><p class="leise">${g ? `<span class="z">${fmt(g.kg, 1)} kg</span> ${L.relativ(g.d, h)}` : 'Noch nichts eingetragen'}</p></div><button class="knopf zwei kl" data-a="blatt" data-w="wiegen">Eintragen</button></section>`;
}

/* ==================== Plan ==================== */
function planAnsicht() {
  return `<div class="kopf"><h1>Plan</h1></div>${segment('planteil', V.plan, [['kalender', 'Kalender'], ['wochenplan', 'Training'], ['geraete', 'Geräte']])}${{ kalender, wochenplan, geraete }[V.plan]()}`;
}
function kalender() {
  const [j, m] = V.monat.split('-').map(Number), erster = `${V.monat}-01`, h = iso(), ws = alleW().filter(w => w.ende && !w.start0);
  let d = L.montag(erster); const letzter = iso(new Date(j, m, 0, 12)), z = [];
  const jeTag = new Map(); for (const w of ws) (jeTag.get(w.datum) || jeTag.set(w.datum, []).get(w.datum)).push(w);
  while (d <= letzter) {
    const st = wochenstand(d);
    for (let i = 0; i < 7; i++) {
      const t = L.plus(d, i), g = [...(jeTag.get(t) || []).map(w => [w.region, 1]), ...(t >= h ? st.filter(x => x.datum === t && !x.aus && !x.w).map(x => [x.t.region, 0]) : [])];
      z.push(`<button data-a="tag" data-w="${t}" class="${t.slice(0, 7) !== V.monat ? 'fern' : ''} ${t === h ? 'heute' : ''}" aria-pressed="${t === V.tag}" aria-label="${L.langDatum(t)}${g.length ? `, ${g.some(x => x[1]) ? 'trainiert' : 'geplant'}` : ''}">${Number(t.slice(8))}<i>${g.slice(0, 3).map(([r, f]) => `<b class="${f ? 'ja' : ''}" style="--c:${B.regionFarbe(r)}"></b>`).join('')}</i></button>`);
    }
    d = L.plus(d, 7);
  }
  return `<div class="zeile"><h2>${L.MONATE[m - 1]} ${j}</h2><button class="rund" data-a="monat" data-w="-1" aria-label="Voriger Monat">${sym('zurueck')}</button><button class="rund" data-a="monat" data-w="1" aria-label="Nächster Monat">${sym('weiter')}</button></div>
    <div class="monat">${L.KURZ.map(t => `<span>${t}</span>`).join('')}${z.join('')}</div>${tagDetail(V.tag)}`;
}
function tagDetail(t) {
  const h = iso(), mo = L.montag(t), fertig = alleW().filter(w => w.ende && !w.start0 && w.datum === t), geplant = wochenstand(mo).filter(x => x.datum === t && !x.w && !x.aus);
  return `<section class="block"><h2>${L.langDatum(t)}</h2><ul class="liste">${fertig.map(w => `<li><button class="r" data-a="training" data-id="${w.id}"><i class="punkt" style="background:${B.regionFarbe(w.region)}"></i><span class="t">${esc(w.name)}<span>${satzZahl(w)} Sätze${w.nach || w.alt ? '' : `, ${dauer(w)}`}</span></span>${sym('weiter', 's')}</button></li>`).join('')}
    ${geplant.map(x => `<li class="r"><i class="punkt" style="box-shadow:inset 0 0 0 2px ${B.regionFarbe(x.t.region)}"></i><span class="t">${esc(x.t.name)}<span>${t < h ? 'nicht trainiert' : `geplant, ${x.t.ueb.length} Übungen`}</span></span><button class="knopf zwei kl" data-a="${t === h ? 'starten' : 'verschieben'}" data-id="${x.id}" data-mo="${mo}">${t === h ? 'Starten' : 'Verschieben'}</button></li>`).join('')}
    ${!fertig.length && !geplant.length ? '<li class="r leise">Ruhetag</li>' : ''}</ul>${t <= h ? `<button class="knopf leer kl" style="margin-top:12px" data-a="wahltraining" data-w="${t}">${t === h ? 'Anderes Training starten' : 'Training nachtragen'}</button>` : ''}</section>`;
}
const dauer = w => { const m = Math.max(1, Math.round((w.ende - w.start) / 6e4)); return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std. ${m % 60} Min.`; };
function wochenplan() {
  const v = L.volumenPlan(S.plan, UM), n = Object.values(S.plan.tage).reduce((a, t) => a + t.ueb.reduce((b, p) => b + p.s, 0), 0);
  return `<ul class="liste">${[...S.plan.tage].sort((a, b) => a.wtag - b.wtag).map(t => `<li><button class="r" data-a="blatt" data-w="tagplan" data-id="${t.id}"><i class="punkt" style="background:${B.regionFarbe(t.region)}"></i><span class="t">${esc(t.name)}<span>${L.TAGE[t.wtag]}${t.alt != null ? ` oder ${L.TAGE[t.alt]}` : ''}, ${mehrzahl(t.ueb.length, 'Übung', 'Übungen')}</span></span>${sym('weiter', 's')}</button></li>`).join('')}</ul>
    <button class="knopf zwei" style="margin-top:14px" data-a="tagneu">Trainingstag hinzufügen</button>
    <section class="block"><h2>Geplante Sätze pro Woche</h2><p class="leise" style="margin-bottom:10px">${n} Sätze insgesamt. Nebenmuskeln zählen halb.</p>${muskelListe(v, v, true)}</section>`;
}
function geraete() {
  return `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="gsuche" value="${esc(V.gsuche)}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('ggruppe', V.ggruppe)}</div><div id="gliste">${geraeteListe()}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>`;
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
  const u = U(id); p ||= { id, s: u.art === 'cardio' ? 1 : 3, von: u.von, bis: u.bis, p: u.pause };
  const l = L.letztes(alleW(), id, S.aktiv?.id), v = L.vorschlag(u, p, l), null0 = ['zusatz', 'zeit', 'cardio'].includes(u.art);
  return { id, s: p.s, von: p.von, bis: p.bis, p: p.p, mehr: v.mehr, saetze: v.saetze.map(x => ({ kg: x.kg ?? (null0 ? 0 : null), w: x.w, ok: false })) };
}
async function starte(tagId, datum = iso()) {
  if (S.aktiv && !await frage('Es läuft schon ein Training', `${S.aktiv.name} wird verworfen, wenn du ein neues startest.`, 'Neu starten')) return;
  const t = S.plan.tage.find(x => x.id === tagId);
  S.aktiv = { id: neuId(), tag: t?.id || null, name: t?.name || 'Freies Training', region: t?.region || 'g', datum, start: Date.now(), nach: datum !== iso(), ueb: [] };
  S.aktiv.ueb = (t?.ueb || []).map(p => neueUebung(p.id, p));
  V.training = true; V.offen = 0; V.timer = null; V.blatt = []; blatt(); await sichere('aktiv'); zeichne(true); wachbleiben();
}
function trainingAnsicht() {
  const a = S.aktiv;
  return `<div class="kopf"><div><h1>${esc(a.name)}</h1><p class="leise" id="stand">${a.nach || a.bearb ? `${L.langDatum(a.datum)}. ` : ''}${aktivStand()}</p></div><button class="rund voll" data-a="pausieren" aria-label="Zur Übersicht">${sym('runter')}</button></div>
    <div style="margin-top:12px">${a.ueb.map((e, i) => i === V.offen ? uebungOffen(e, i) : uebungZu(e, i)).join('')}</div>
    <div class="stapel" style="margin-top:16px"><button class="knopf zwei" data-a="ueb-dazu">Übung hinzufügen</button><button class="knopf" data-a="beenden">Training beenden</button><button class="knopf weg" data-a="verwerfen">${a.bearb ? 'Änderungen verwerfen' : 'Training verwerfen'}</button></div>`;
}
function uebungZu(e, i) {
  const u = U(e.id), n = e.saetze.filter(s => s.ok).length, f = n && n === e.saetze.length;
  return `<div class="uebung"><button class="uzeile" data-a="oeffnen" data-n="${i}" aria-expanded="false"><span class="t">${esc(u.name)}<br><small class="leise">${n ? e.saetze.filter(s => s.ok).map(s => satzText(u, s)).join(', ') : `${GRUPPEN[u.gruppe]}, ${e.saetze.length} Sätze`}</small></span>${f ? sym('haken', 'fertig') : n ? `<span class="z leise">${n}/${e.saetze.length}</span>` : ''}${sym('runter', 's')}</button></div>`;
}
function uebungOffen(e, i) {
  const u = U(e.id), A = ARTEN[u.art], l = L.letztes(alleW(), e.id, S.aktiv.id), naechster = e.saetze.findIndex(s => !s.ok), s = e.saetze[naechster < 0 ? e.saetze.length - 1 : naechster], je = s ? L.jeSeite(u, s.kg || 0, A.stange) : null;
  const wdh = A.wdh || 'Wdh.', cardio = u.art === 'cardio';
  return `<div class="uebung auf"><div class="zeile"><button data-a="oeffnen" data-n="${i}" aria-expanded="true"><h2>${esc(u.name)}</h2><p class="leise klein">${GRUPPEN[u.gruppe]}${cardio ? '' : `, Ziel ${e.von} bis ${e.bis} ${wdh}`}</p></button><button class="rund" data-a="ueb-menue" data-n="${i}" aria-label="Mehr zu ${esc(u.name)}">${sym('punkte')}</button></div>
    ${S.unotiz[e.id] ? `<p class="klein" style="margin-top:6px"><span class="marke">Einstellung</span> ${esc(S.unotiz[e.id])}</p>` : ''}
    <p class="leise klein" style="margin-top:6px">${l ? `${l.start ? 'Startwert' : `Letztes Mal ${L.relativ(l.datum)}`}: ${l.saetze.map(x => satzText(u, x)).join(', ')}` : esc(u.hinweis)}</p>
    ${e.mehr ? `<p class="klein" style="margin-top:4px">${u.art === 'hilfe' ? 'Letztes Mal alles geschafft: heute mit weniger Hilfe.' : `Letztes Mal alles geschafft: heute ${fmt(u.schritt, 2)} kg mehr.`}</p>` : ''}
    <div class="spalten" aria-hidden="true"><span></span><span>${A.kg}</span><span>${wdh}</span><span></span></div>
    ${e.saetze.map((x, j) => satzZeile(u, x, i, j, A, wdh)).join('')}
    ${je > 0 ? `<div class="plaettchen">${B.scheibenBild(je)}</div>` : ''}
    <div class="zeile" style="margin-top:12px"><button class="knopf zwei kl" data-a="satz-dazu" data-n="${i}">Satz hinzufügen</button><button class="knopf leer kl" data-a="satz-weg" data-n="${i}" ${e.saetze.length < 2 ? 'disabled' : ''}>Satz entfernen</button></div></div>`;
}
const satzZeile = (u, x, i, j, A, wdh) => `<div class="satz ${x.ok ? 'ja' : ''}"><span class="nr">${j + 1}</span>
  <div class="steller"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="kg" data-r="-1" aria-label="Weniger ${A.kg}">${sym('minus', 's')}</button><input data-i="satz" data-n="${i}" data-j="${j}" data-k="kg" inputmode="decimal" autocomplete="off" value="${x.kg == null ? '' : fmt(x.kg, 2).replace(/\./g, '')}" placeholder="–" aria-label="Satz ${j + 1}, ${A.kg}"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="kg" data-r="1" aria-label="Mehr ${A.kg}">${sym('plus', 's')}</button></div>
  <div class="steller"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="w" data-r="-1" aria-label="Weniger ${wdh}">${sym('minus', 's')}</button><input data-i="satz" data-n="${i}" data-j="${j}" data-k="w" inputmode="numeric" autocomplete="off" value="${x.w ?? ''}" aria-label="Satz ${j + 1}, ${wdh}"><button data-a="schritt" data-n="${i}" data-j="${j}" data-k="w" data-r="1" aria-label="Mehr ${wdh}">${sym('plus', 's')}</button></div>
  <button class="ab" data-a="satz-ok" data-n="${i}" data-j="${j}" aria-pressed="${x.ok}" aria-label="Satz ${j + 1} geschafft">${sym('haken')}</button></div>`;

/* Pausenuhr: rechnet mit der Uhrzeit, läuft also auch nach dem Sperren richtig weiter */
let uhrTakt, ton;
function pauseStart(s) {
  if (!s || S.aktiv.nach || S.aktiv.bearb) return;
  V.timer = { ende: Date.now() + s * 1000 }; if (S.einst.ton) { try { ton ||= new (window.AudioContext || window.webkitAudioContext)(); ton.resume(); } catch { ton = null; } }
  pauseZeigen();
}
function pauseZeigen() {
  const el = $('#pause'); clearTimeout(uhrTakt);
  if (!V.timer || !V.training) { el.hidden = true; return; }
  const r = Math.ceil((V.timer.ende - Date.now()) / 1000);
  if (r <= -15) { V.timer = null; el.hidden = true; return; }
  if (r <= 0 && !V.timer.um) { V.timer.um = true; if (r > -3) piep(); }
  el.hidden = false; el.className = r <= 0 ? 'um' : '';
  el.innerHTML = `<div><span class="gross" role="timer">${r > 0 ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` : 'Weiter geht’s'}</span>${r > 0 ? '<button class="knopf leer kl" data-a="pause-mehr">+30 s</button>' : ''}<button class="knopf kl" data-a="pause-weg">${r > 0 ? 'Fertig' : 'Schließen'}</button></div>`;
  if (!document.hidden) uhrTakt = setTimeout(pauseZeigen, 500);
}
function piep() {
  if (!ton || !S.einst.ton) return;
  [0, 0.22].forEach(t => { const o = ton.createOscillator(), g = ton.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.2, ton.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ton.currentTime + t + 0.18); o.connect(g).connect(ton.destination); o.start(ton.currentTime + t); o.stop(ton.currentTime + t + 0.2); });
}
let sperre = null;
async function wachbleiben() { try { if (S.einst.wach && V.training && S.aktiv && !document.hidden) sperre ||= await navigator.wakeLock?.request('screen'); else { await sperre?.release(); sperre = null; } } catch { sperre = null; } }

function rekorde(w) {
  const l = [];
  for (const e of w.ueb) {
    const u = U(e.id); if (['cardio'].includes(u.art)) continue;
    const vor = L.verlauf(alleW().filter(x => x.id !== w.id && x.datum <= w.datum), u, S.kg), jetzt = L.verlauf([{ ...w, ende: w.ende || 1 }], u, S.kg)[0];
    if (vor.length && jetzt && jetzt.e === vor[0].e && jetzt.v > Math.max(...vor.map(x => x.v)) + 0.01) l.push(`${u.name}: ${satzText(u, jetzt.satz)}`);
  }
  return l;
}

/* ==================== Essen ==================== */
function essen() {
  return `<div class="kopf"><h1>Essen</h1></div>${segment('essenteil', V.essen, [['tagebuch', 'Tagebuch'], ['plan', 'Essensplan']])}${V.essen === 'plan' ? essensplanAnsicht() : tagebuch()}`;
}
function tagebuch() {
  const d = V.etag, h = iso(), l = S.f.get(d) || [], g = S.f.get(L.plus(d, -1)) || [];
  return `<div class="zeile" style="margin-bottom:12px"><h2>${d === h ? 'Heute' : d === L.plus(h, -1) ? 'Gestern' : L.langDatum(d)}</h2><button class="rund" data-a="etag" data-w="-1" aria-label="Voriger Tag">${sym('zurueck')}</button><button class="rund" data-a="etag" data-w="1" aria-label="Nächster Tag">${sym('weiter')}</button></div>
    ${kalorien(tagesSumme(d), S.einst.ziel)}${S.einst.ziel ? '' : '<button class="knopf leer kl" style="margin-top:12px" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button>'}
    <div class="paar" style="margin-top:18px"><button class="knopf" data-a="scannen">${sym('scan')}Scannen</button><button class="knopf zwei" data-a="suchen">${sym('lupe')}Suchen</button></div>
    ${Object.entries(MZ).map(([k, t]) => {
      const e = l.filter(x => x.mz === k), s = L.addiere(e.map(x => L.naehr(x.p, x.g))), ge = g.filter(x => x.mz === k);
      return `<section class="mahlzeit"><div class="zeile"><h3>${t}</h3>${e.length ? `<span class="z leise">${fmt(s.kcal)} kcal</span>` : ''}<button class="rund" data-a="${e.length ? 'mzmenue' : 'suchen'}" data-w="${k}" aria-label="${e.length ? `Mehr zu ${t}` : `Zu ${t} hinzufügen`}">${sym(e.length ? 'punkte' : 'plus')}</button></div>
        ${e.length ? `<ul class="liste">${e.map(x => `<li><button class="r" data-a="eintrag" data-id="${x.id}"><span class="t">${esc(x.n)}<span>${fmt(x.g)} ${x.eh || 'g'}${x.marke ? `, ${esc(x.marke)}` : ''}</span></span><span class="w">${fmt(x.p.kcal * x.g / 100)}<small>${fmt((x.p.e || 0) * x.g / 100)} g Eiweiß</small></span></button></li>`).join('')}</ul>` : ge.length ? `<button class="leise" style="min-height:40px;text-decoration:underline;text-underline-offset:3px" data-a="wiegestern" data-w="${k}">Wie gestern: ${esc(ge.map(x => x.n).join(', ').slice(0, 60))}</button>` : ''}</section>`;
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
  return `<div class="kopf"><h1>Verlauf</h1></div>${segment('verlaufteil', V.verlauf, [['volumen', 'Volumen'], ['kraft', 'Kraft'], ['gewicht', 'Gewicht'], ['essen', 'Essen']])}${{ volumen: vVolumen, kraft: vKraft, gewicht: vGewicht, essen: vEssen }[V.verlauf]()}`;
}
function muskelListe(ist, soll, nurPlan) {
  const max = Math.max(1, ...Object.keys(MUSKELN).map(m => Math.max(ist[m] || 0, soll[m] || 0)));
  return Object.entries(REGIONEN).map(([r, t]) => {
    const l = Object.entries(MUSKELN).filter(([m, x]) => x[1] === r && ((ist[m] || 0) || (soll[m] || 0))); if (!l.length) return '';
    return `<h3 style="margin:18px 0 8px">${t}</h3>${l.map(([m, [n]]) => `<div class="muskel ${ist[m] ? '' : 'leer'}"><div class="kopfz"><span>${n}</span><span class="z">${nurPlan ? mehrzahl(soll[m], 'Satz', 'Sätze') : `${fmt(ist[m] || 0, 1)}${soll[m] ? ` von ${fmt(soll[m], 1)}` : ''}`}</span></div><div class="spur"><u style="width:${(soll[m] || 0) / max * 100}%"></u><i style="width:${(ist[m] || 0) / max * 100}%;background:${B.regionFarbe(r)}"></i></div></div>`).join('')}`;
  }).join('');
}
function vVolumen() {
  const mo = V.woche, so = L.plus(mo, 6), ist = L.volumen(alleW(), mo, so, UM), soll = L.volumenPlan(S.plan, UM), jetzt = mo === L.montag(iso());
  const ws = alleW().filter(w => w.ende && !w.start0 && w.datum >= mo && w.datum <= so), sz = ws.reduce((a, w) => a + satzZahl(w), 0), ps = S.plan.tage.reduce((a, t) => a + t.ueb.reduce((b, p) => b + p.s, 0), 0), to = ws.reduce((a, w) => a + L.tonnage(w, UM), 0);
  return `<div class="zeile"><h2>${jetzt ? 'Diese Woche' : `${L.tagMonat(mo)} bis ${L.tagMonat(so)}`}</h2><button class="rund" data-a="woche" data-w="-7" aria-label="Vorige Woche">${sym('zurueck')}</button><button class="rund" data-a="woche" data-w="7" aria-label="Nächste Woche" ${jetzt ? 'disabled style="opacity:.3"' : ''}>${sym('weiter')}</button></div>
    <p style="margin:6px 0 14px"><span class="gross">${sz}</span> <span class="leise">von ${ps} geplanten Sätzen${to ? `, ${fmt(to / 1000, 1)} Tonnen bewegt` : ''}</span></p>
    <div class="koerper">${koerperBild(ist, soll)}</div><div class="stufenlegende klein leise">wenig ${FARBSTUFEN.map(f => `<i style="background:${f}"></i>`).join('')} Plan geschafft</div>
    ${muskelListe(ist, soll)}<p class="leise klein" style="margin-top:12px">Grau ist der Plan, Farbe ist geschafft. Nebenmuskeln zählen halb.</p>`;
}
const SPANNEN = { '4w': ['4 Wochen', 28], '3m': ['3 Monate', 91], '1j': ['1 Jahr', 365], alle: ['Alles', 99999] };
const spannenChips = () => `<div class="chips um" style="margin-bottom:16px">${Object.entries(SPANNEN).map(([k, [t]]) => chip('spanne', k, t, V.spanne === k)).join('')}</div>`;
function kraftListe() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]);
  return [...UM.values()].map(u => { const p = L.verlauf(alleW(), u, S.kg).filter(x => x.d >= ab); return { u, p, a: L.aenderung(p) }; }).filter(x => x.p.length).sort((x, y) => (y.a ?? -1e9) - (x.a ?? -1e9));
}
const regionVon = u => MUSKELN[u.prim[0]]?.[1] || 'g', prozent = a => a == null ? '' : `${a >= 0.5 ? '+' : ''}${fmt(a, Math.abs(a) < 10 ? 1 : 0)} %`;
function vKraft() {
  const l = kraftListe(), mit = l.filter(x => x.a != null && !['cardio'].includes(x.u.art)), m = mit.length ? mit.reduce((a, x) => a + x.a, 0) / mit.length : null;
  return `${spannenChips()}${l.length ? `${m == null ? '<p class="leise">Ab dem zweiten Training mit einer Übung siehst du hier, wie stark du geworden bist.</p>' : `<p><span class="gross">${prozent(m)}</span> <span class="leise">im Schnitt über ${mehrzahl(mit.length, 'Übung', 'Übungen')}</span></p>`}
    <ul class="liste" style="margin-top:16px">${l.map(({ u, p, a }) => `<li><button class="r" data-a="kraft" data-id="${u.id}"><span class="t">${esc(u.name)}<span>${GRUPPEN[u.gruppe]}, zuletzt ${satzText(u, p.at(-1).satz)}</span></span>${B.mini(p, B.regionFarbe(regionVon(u)))}<span class="w" style="min-width:58px">${prozent(a) || '–'}</span></button></li>`).join('')}</ul>
    <p class="leise klein" style="margin-top:12px">Verglichen wird das geschätzte Maximalgewicht aus dem besten Satz.</p>` : '<p>In diesem Zeitraum gibt es noch keine Trainings. Nach dem ersten Eintrag beginnt hier deine Kurve.</p>'}`;
}
function vGewicht() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]), g = L.glatt(S.kg).filter(x => x.d >= ab), p = g.map(x => ({ d: x.d, v: x.kg, m: x.m, t: 'Mittel aus 7 Tagen' }));
  const diff = p.length > 1 ? p.at(-1).m - p[0].m : null;
  return `${spannenChips()}${p.length ? `<p><span class="gross">${fmt(p.at(-1).m, 1)}</span> <span class="leise">kg im Mittel${diff == null ? '' : `, ${diff >= 0 ? '+' : ''}${fmt(diff, 1)} kg`}</span></p>${B.linie('kg', p, { b: breite(), farbe: 'var(--blau)' })}` : '<p>Noch kein Gewicht eingetragen. Am besten morgens nach dem Aufstehen wiegen.</p>'}
    <button class="knopf ${p.length ? 'zwei' : ''}" style="margin:14px 0" data-a="blatt" data-w="wiegen">Gewicht eintragen</button>
    <ul class="liste">${[...g].reverse().slice(0, 30).map(x => `<li class="r"><span class="t">${L.langDatum(x.d)}</span><span class="w">${fmt(x.kg, 1)} kg</span><button class="rund" data-a="kg-weg" data-w="${x.d}" aria-label="Eintrag vom ${L.tagMonat(x.d)} löschen">${sym('kreuz', 's')}</button></li>`).join('')}</ul>`;
}
function vEssen() {
  const h = iso(), t = Array.from({ length: 14 }, (_, i) => { const d = L.plus(h, i - 13); return { d, ...tagesSumme(d) }; }), z = S.einst.ziel, da = t.filter(x => x.kcal > 0), voll = da.filter(x => x.d !== h), mit = voll.length ? voll : da, m = k => mit.reduce((a, x) => a + x[k], 0) / (mit.length || 1);
  if (!mit.length) return '<p>In den letzten 14 Tagen ist nichts eingetragen.</p>';
  return `<h2>Letzte 14 Tage</h2><p style="margin-top:8px"><span class="gross">${fmt(m('kcal'))}</span> <span class="leise">kcal pro Tag im Schnitt aus ${mehrzahl(mit.length, 'Tag', 'Tagen')}${voll.length && da.length > voll.length ? ', ohne heute' : ''}</span></p>${B.saeulen('kcal', t.map(x => ({ d: x.d, v: x.kcal })), { b: breite(), ziel: z?.kcal })}
    <div class="balken" style="margin-top:18px">${balken('Eiweiß im Schnitt', m('e'), z?.e, 'var(--blau)')}${balken('Kohlenhydrate im Schnitt', m('k'), z?.k, 'var(--gelb)')}${balken('Fett im Schnitt', m('f'), z?.f, 'var(--rot)')}</div>`;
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
    ziel: z ? `${z.kcal} kcal, ${z.e} g Eiweiß, ${z.k} g Kohlenhydrate, ${z.f} g Fett` : '2500 kcal, 140 g Eiweiß',
    volumen: Object.entries(v).map(([m, n]) => `${MUSKELN[m][0]} ${fmt(n, 1)}`).join(', '),
    essen: e.length ? `im Schnitt ${fmt(e.reduce((a, x) => a + x.kcal, 0) / e.length)} kcal und ${fmt(e.reduce((a, x) => a + x.e, 0) / e.length)} g Eiweiß pro Tag${z ? `, Ziel ${z.kcal} kcal und ${z.e} g` : ''}` : '',
    gewicht: g.length ? `${fmt(g.at(-1).m, 1)} kg${g.length > 1 ? `, seit ${g[0].d} ${fmt(g.at(-1).m - g[0].m, 1)} kg` : ''}` : '',
  });
}

/* ==================== Blätter (Unterseiten) ==================== */
const liste = l => `<ul class="liste">${l.join('')}</ul>`, zeileKnopf = (a, t, u = '', x = '') => `<li><button class="r" data-a="${a}" ${x}><span class="t">${t}${u ? `<span>${u}</span>` : ''}</span>${sym('weiter', 's')}</button></li>`;
const BL = {
  einstellungen() {
    const e = S.einst, F = { kreide: '#f2efe6', blau: '#4a86f0', gelb: '#dcaa24', rot: '#d6423a', gruen: '#35b56f' }, N = { kreide: 'Weiß', blau: 'Blau', gelb: 'Gelb', rot: 'Rot', gruen: 'Grün' };
    return { t: 'Einstellungen', r: `${liste([zeileKnopf('blatt', 'Kalorienziel', e.ziel ? `${fmt(e.ziel.kcal)} kcal, ${e.ziel.e} g Eiweiß` : 'Noch nicht festgelegt', 'data-w="ziel"'), zeileKnopf('blatt', 'Bisherige Daten übernehmen', 'Screenshots, Tabelle oder Startgewichte', 'data-w="alt"')])}
      <section class="block"><h2>Farbe</h2><div class="farben">${Object.entries(F).map(([k, c]) => `<button data-a="farbe" data-w="${k}" style="--c:${c}" aria-pressed="${e.farbe === k}" aria-label="${N[k]}"></button>`).join('')}</div></section>
      <section class="block"><h2>Beim Training</h2><label class="schalter"><span>Ton am Ende der Pause<br><small class="leise">Nur bei offener App</small></span><input type="checkbox" data-i="ton" ${e.ton ? 'checked' : ''}></label><label class="schalter"><span>Bildschirm anlassen<br><small class="leise">Braucht mehr Akku</small></span><input type="checkbox" data-i="wach" ${e.wach ? 'checked' : ''}></label></section>
      <section class="block"><h2>Sicherung</h2><p class="leise" style="margin-bottom:12px">Alle Einträge liegen nur auf diesem Gerät. ${e.sicherung ? `Letzte Sicherung ${punkt(L.relativ(e.sicherung))}` : 'Es gibt noch keine Sicherung.'}</p><div class="stapel"><button class="knopf" data-a="sichern">Sicherung speichern</button><label class="knopf zwei">Sicherung einspielen<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label></div></section>
      <section class="block">${liste([zeileKnopf('blatt', 'Datenquellen und Lizenzen', '', 'data-w="quellen"')])}<button class="knopf weg" style="margin-top:14px" data-a="alles-weg">Alle Daten löschen</button><p class="leise klein" style="text-align:center;margin-top:10px">Version ${VERSION}</p></section>` };
  },
  quellen: () => ({ t: 'Datenquellen', r: `<div class="stapel"><p><b>Lebensmittelliste:</b> Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, DOI 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.</p><p><b>Barcodes und Marken:</b> Open Food Facts, Lizenz ODbL 1.0. Freiwillige pflegen die Daten ein, deshalb können Werte falsch sein. Beim Scannen und bei der Online-Suche geht nur die Nummer oder das Suchwort an Open Food Facts.</p><p><b>Kalorienziel:</b> Mifflin-St Jeor für Erwachsene, Schofield für 10 bis 17 Jahre.</p><p><b>Barcode-Leser:</b> zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). <b>Schrift:</b> Saira (SIL OFL 1.1).</p><p>Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste von McFit.</p></div>` }),
  ziel() {
    const p = V.pers ||= { g: 'm', ziel: 'mehr', alltag: 'sitzend', kg: L.glatt(S.kg).at(-1)?.kg, ...(S.einst.person || {}) }, z = L.ziele(p), a = V.zielneu;
    return { t: 'Kalorienziel', r: `<div class="stapel"><div class="segment">${[['m', 'Mann'], ['w', 'Frau']].map(([k, t]) => `<button data-a="pers" data-k="g" data-w="${k}" aria-pressed="${p.g === k}">${t}</button>`).join('')}</div>
      <div class="paar">${zahlfeld('Alter', 'pers', p.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'pers', p.cm, 'data-k="cm"')}</div>${zahlfeld('Körpergewicht in kg', 'pers', p.kg, 'data-k="kg"')}
      <div class="feld"><span>Dein Alltag, vier Trainings sind eingerechnet</span><div class="chips um">${Object.entries(L.ALLTAG).map(([k, [t]]) => chip('pers', k, t, p.alltag === k, 'data-k="alltag"')).join('')}</div></div>
      <div class="feld"><span>Dein Ziel</span><div class="chips um">${[['mehr', 'Muskeln aufbauen'], ['halten', 'Gewicht halten'], ['weniger', 'Fett abbauen']].map(([k, t]) => chip('pers', k, t, p.ziel === k, 'data-k="ziel"')).join('')}</div></div></div>
      <div id="zielwerte" class="block">${zielwerte(z, a)}</div>`, f: '<button class="knopf" data-a="ziel-ok">Ziel übernehmen</button>' };
  },
  wiegen: () => ({ t: 'Körpergewicht', r: `<div class="stapel">${zahlfeld('Gewicht in kg', 'kgneu', V.kgneu?.kg ?? null, `placeholder="${S.kg.length ? fmt(L.glatt(S.kg).at(-1).kg, 1) : 'z. B. 80,5'}"`)}<label class="feld"><span>Datum</span><input type="date" data-i="kgdatum" value="${V.kgneu?.d || iso()}" max="${iso()}"></label></div>`, f: '<button class="knopf" data-a="kg-ok">Eintragen</button>' }),
  tagplan({ id }) {
    const t = S.plan.tage.find(x => x.id === id); if (!t) return { t: 'Trainingstag', r: '' };
    return { t: t.name, r: `<div class="stapel">${feld('Name', 'tagname', t.name, `data-id="${id}" maxlength="40"`)}
      <div class="feld"><span>Wochentag</span><div class="wt">${L.KURZ.map((k, i) => `<button data-a="tagwt" data-id="${id}" data-w="${i}" aria-pressed="${t.wtag === i}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div></div>
      <div class="feld"><span>Ausweichtag</span><div class="wt">${L.KURZ.map((k, i) => `<button data-a="tagalt" data-id="${id}" data-w="${i}" aria-pressed="${t.alt === i}" aria-label="${L.TAGE[i]}">${k}</button>`).join('')}</div></div>
      <div class="feld"><span>Bereich</span><div class="chips um">${[['o', 'Oberkörper'], ['u', 'Unterkörper'], ['g', 'Ganzer Körper']].map(([k, n]) => chip('tagregion', k, n, t.region === k, `data-id="${id}"`)).join('')}</div></div></div>
      <section class="block"><h2>Übungen</h2><ul class="liste">${t.ueb.map((p, i) => { const u = U(p.id), auf = V.planoffen === i, E = ARTEN[u.art].wdh || 'Wdh.';
        return `<li><button class="r" data-a="planoffen" data-n="${i}" aria-expanded="${auf}"><span class="t">${esc(u.name)}<span>${GRUPPEN[u.gruppe]}, ${mehrzahl(p.s, 'Satz', 'Sätze')} mit ${p.von} bis ${p.bis} ${E}</span></span>${sym(auf ? 'hoch' : 'runter', 's')}</button>
        ${auf ? `<div class="stapel" style="padding-bottom:16px">${[['s', 'Sätze', 1], ['von', `Von ${E}`, 1], ['bis', `Bis ${E}`, 1], ['p', 'Pause in Sekunden', 15]].map(([k, n, s]) => `<div class="zeile"><span>${n}</span><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${-s}" aria-label="${n} weniger">${sym('minus', 's')}</button><b class="z" style="width:44px;text-align:center;font-size:21px">${p[k]}</b><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${s}" aria-label="${n} mehr">${sym('plus', 's')}</button></div>`).join('')}
          <div class="chips um" style="margin-top:14px"><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="-1" ${i ? '' : 'disabled style="opacity:.4"'}>Nach oben</button><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="1" ${i < t.ueb.length - 1 ? '' : 'disabled style="opacity:.4"'}>Nach unten</button><button class="chip" data-a="plantausch" data-id="${id}" data-n="${i}">Tauschen</button><button class="chip" data-a="planweg" data-id="${id}" data-n="${i}">Entfernen</button></div></div>` : ''}</li>`; }).join('')}</ul>
      <button class="knopf zwei" style="margin-top:14px" data-a="plandazu" data-id="${id}">Übung hinzufügen</button><button class="knopf weg" style="margin-top:10px" data-a="tagweg" data-id="${id}">Trainingstag löschen</button></section>` };
  },
  waehle(p) {
    return { t: p.titel || 'Übung wählen', r: `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="wsuche" value="${esc(p.q || '')}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips('wgruppe', p.g || '')}${p.m ? `<div class="chips um">${chip('wmuskel', '', `Nur ${MUSKELN[p.m][0]}`, true)}</div>` : ''}</div><div id="wliste" style="margin-top:8px">${waehleListe(p)}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>` };
  },
  geraet({ id }) {
    const u = U(id), l = L.letztes(alleW(), id), eigen = S.ueig.some(x => x.id === id), aus = S.uaus.includes(id);
    return { t: u.name, r: `<p class="leise">${GRUPPEN[u.gruppe]}. ${ARTEN[u.art].text}.</p><p style="margin-top:12px">${esc(u.hinweis)}</p>
      ${u.prim.length ? `<p style="margin-top:12px">${muskelText(u)}${u.sek.length ? `<span class="leise">, dazu ${u.sek.map(m => MUSKELN[m][0]).join(', ')}</span>` : ''}</p>` : ''}
      <section class="block">${feld('Deine Einstellung am Gerät', 'unotiz', S.unotiz[id], `data-id="${id}" maxlength="80" placeholder="z. B. Sitz 4, Lehne 2"`)}</section>
      <section class="block"><h2>Verlauf</h2>${l ? `<p class="leise">Zuletzt ${L.relativ(l.datum)}: ${l.saetze.map(s => satzText(u, s)).join(', ')}</p><button class="knopf zwei kl" style="margin-top:10px" data-a="kraft" data-id="${id}">Kurve ansehen</button>` : '<p class="leise">Noch nicht trainiert.</p>'}</section>
      <div class="stapel block">${eigen ? `<button class="knopf zwei" data-a="blatt" data-w="uebneu" data-id="${id}">Bearbeiten</button>` : ''}<button class="knopf leer" data-a="ausblenden" data-id="${id}">${aus ? 'Wieder einblenden' : 'Gibt es in meinem Studio nicht'}</button></div>` };
  },
  uebneu({ id }) {
    const u = V.uneu ||= id ? { ...U(id) } : { name: '', art: 'ges', prim: [], sek: [], von: 8, bis: 12, pause: 90, schritt: 2.5, hinweis: '' };
    return { t: id ? 'Gerät bearbeiten' : 'Eigenes Gerät', r: `<div class="stapel">${feld('Name', 'uneu', u.name, 'data-k="name" maxlength="60" placeholder="So, wie es am Gerät steht"')}
      <div class="feld"><span>So wird das Gewicht notiert</span><div class="chips um">${Object.entries(ARTEN).map(([k, a]) => chip('uneu', k, a.text, u.art === k, 'data-k="art"')).join('')}</div></div>
      <div class="feld"><span>Hauptmuskeln</span><div class="chips um">${Object.entries(MUSKELN).map(([k, [n]]) => chip('umuskel', k, n, u.prim.includes(k))).join('')}</div></div>
      ${feld('Notiz zur Ausführung', 'uneu', u.hinweis, 'data-k="hinweis" maxlength="140"')}</div>`, f: '<button class="knopf" data-a="ueb-sichern">Gerät speichern</button>' };
  },
  training({ id }) {
    const w = S.w.get(id); if (!w) return { t: 'Training', r: '' };
    const to = L.tonnage(w, UM), rk = rekorde(w);
    return { t: w.name, r: `<p class="leise">${punkt(`${L.langDatum(w.datum)}${w.nach || w.alt ? '' : `, ${dauer(w)}`}`)} ${satzZahl(w)} Sätze${to ? `, ${fmt(to / 1000, 1)} Tonnen` : ''}.</p>${rk.length ? `<div class="hinweis" style="margin-top:14px"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''}
      <ul class="liste block">${w.ueb.filter(e => e.saetze.some(s => s.ok)).map(e => { const u = U(e.id); return `<li class="r"><span class="t">${esc(u.name)}<span>${e.saetze.filter(s => s.ok).map(s => satzText(u, s)).join(', ')}</span></span></li>`; }).join('')}</ul>
      <div class="stapel block"><button class="knopf zwei" data-a="bearbeiten" data-id="${id}">Bearbeiten</button><button class="knopf weg" data-a="training-weg" data-id="${id}">Training löschen</button></div>` };
  },
  wahltraining({ datum }) {
    return { t: datum === iso() ? 'Training wählen' : `Nachtragen für ${L.tagMonat(datum)}`, r: liste([...S.plan.tage.map(t => zeileKnopf('starten', esc(t.name), mehrzahl(t.ueb.length, 'Übung', 'Übungen'), `data-id="${t.id}" data-d="${datum}"`)), zeileKnopf('starten', 'Freies Training', 'Übungen nach und nach hinzufügen', `data-id="" data-d="${datum}"`)]) };
  },
  verschieben({ id, mo }) {
    const t = S.plan.tage.find(x => x.id === id), jetzt = L.termine(S.plan, S.versch, mo).find(x => x.id === id);
    return { t: `${t.name} verschieben`, r: `<p class="leise" style="margin-bottom:14px">Gilt nur für diese Woche. Dauerhaft änderst du den Tag unter Plan, Training.</p>${liste(L.TAGE.map((n, i) => { const d = L.plus(mo, i), a = wochenstand(mo).filter(x => x.datum === d && !x.aus && x.id !== id).map(x => x.t.name); return `<li><button class="r" data-a="legen" data-id="${id}" data-w="${i}" data-mo="${mo}" ${d < iso() ? 'disabled style="opacity:.4"' : ''}><span class="t">${n}, ${L.tagMonat(d)}${a.length ? `<span>${esc(a.join(', '))}</span>` : ''}</span>${jetzt.datum === d && !jetzt.aus ? sym('haken', 's') : ''}</button></li>`; }))}<button class="knopf leer" style="margin-top:16px" data-a="auslassen" data-id="${id}" data-mo="${mo}">Diese Woche auslassen</button>` };
  },
  uebmenue({ n }) {
    const e = S.aktiv.ueb[n], u = U(e.id);
    return { t: u.name, r: `<p>${esc(u.hinweis)}</p><section class="block">${feld('Deine Einstellung am Gerät', 'unotiz', S.unotiz[e.id], `data-id="${e.id}" maxlength="80" placeholder="z. B. Sitz 4, Lehne 2"`)}</section><div class="stapel block"><button class="knopf zwei" data-a="ueb-tausch" data-n="${n}">Gegen anderes Gerät tauschen</button><div class="paar"><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="-1" ${n > 0 ? '' : 'disabled'}>Nach oben</button><button class="knopf zwei" data-a="ueb-zug" data-n="${n}" data-r="1" ${n < S.aktiv.ueb.length - 1 ? '' : 'disabled'}>Nach unten</button></div><button class="knopf weg" data-a="ueb-raus" data-n="${n}">Übung für heute entfernen</button></div>` };
  },
  fertig() {
    const w = S.aktiv, n = satzZahl(w), g = w.ueb.reduce((a, e) => a + e.saetze.length, 0), rk = rekorde(w), to = L.tonnage(w, UM);
    return { t: 'Training beenden', r: `<p><span class="gross">${n}</span> <span class="leise">von ${g} Sätzen${to ? `, ${fmt(to / 1000, 1)} Tonnen bewegt` : ''}${w.nach || w.bearb ? '' : `, ${dauer({ start: w.start, ende: Date.now() })}`}</span></p>${n < g ? '<p class="leise" style="margin-top:12px">Offene Sätze werden nicht gespeichert.</p>' : ''}${rk.length ? `<div class="hinweis block"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''}`, f: `<div class="stapel"><button class="knopf" data-a="speichern-training" ${n ? '' : 'disabled'}>Training speichern</button><button class="knopf zwei" data-a="zu">Weiter trainieren</button></div>` };
  },
  kraft({ id }) {
    const u = U(id), ab = L.plus(iso(), -SPANNEN[V.spanne][1]), p = L.verlauf(alleW(), u, S.kg).filter(x => x.d >= ab), a = L.aenderung(p), e = p.at(-1)?.e || 'kg';
    return { t: u.name, r: `${spannenChips()}${p.length ? `<p><span class="gross">${fmt(p.at(-1).v, 1)}</span> <span class="leise">${e === 'kg' ? 'kg geschätztes Maximum' : e}${a == null ? '' : `, ${prozent(a)}`}</span></p>${p.length > 1 ? B.linie('kraft', p.map(x => ({ d: x.d, v: x.v, t: satzText(u, x.satz) })), { b: breite(), farbe: B.regionFarbe(regionVon(u)), einheit: e }) : '<p class="leise" style="margin-top:12px">Ab dem zweiten Eintrag siehst du hier eine Kurve.</p>'}
      <ul class="liste block">${[...p].reverse().slice(0, 60).map(x => `<li class="r"><span class="t">${L.langDatum(x.d)}${x.start ? '<span>Startwert</span>' : `<span>${x.saetze.map(s => satzText(u, s)).join(', ')}</span>`}</span><span class="w">${fmt(x.v, 1)}<small>${e}</small></span></li>`).join('')}</ul>` : '<p>In diesem Zeitraum gibt es keine Einträge.</p>'}` };
  },
  suche(p) {
    return { t: `Zu ${MZ[p.mz]} hinzufügen`, r: `<label class="suche">${sym('lupe')}<input type="search" data-i="esuche" value="${esc(p.q || '')}" placeholder="Lebensmittel suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Lebensmittel suchen"></label><div class="paar" style="margin:12px 0"><button class="knopf zwei kl" data-a="scannen" data-w="${p.mz}">${sym('scan', 's')}Barcode</button><button class="knopf zwei kl" data-a="eigenes">${sym('plus', 's')}Selbst anlegen</button></div><div id="treffer">${trefferListe(p)}</div>`, nach: () => { if (!BLS.size) essenLaden().then(() => { if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p); }); } };
  },
  scanner(p) {
    return { t: 'Barcode scannen', r: `<div class="kamera"><video playsinline muted aria-label="Kamerabild"></video></div><p id="kamerainfo" class="leise" style="margin:12px 0" aria-live="polite">Halte den Barcode etwa eine Handlänge vor die Kamera.</p><div class="paar"><button class="knopf zwei kl" data-a="licht" id="licht" hidden>${sym('licht', 's')}Licht</button><label class="knopf zwei kl">Foto nehmen<input type="file" accept="image/*" capture="environment" data-i="codefoto" hidden></label></div><form data-f="code" class="zeile" style="margin-top:14px;align-items:end">${feld('Oder Nummer eintippen', 'code', p.code, 'inputmode="numeric" autocomplete="off" maxlength="14"')}<button class="knopf zwei kl" style="min-height:50px">Suchen</button></form>`, nach: kameraStart };
  },
  menge() {
    const m = V.menge, x = m.x, eh = x.einheit || 'g', l = S.merk[schluessel(x)], o = [...new Map([[l?.g, 'zuletzt'], [x.pg, x.pn || '1 Portion'], [x.ganz, 'ganze Packung'], [100, ''], [200, '']].filter(([g]) => g > 0)).entries()].slice(0, 5);
    return { t: x.n, r: `<p class="leise klein">${esc([x.marke || (x.c && BLS.get(x.c)?.n !== x.n ? BLS.get(x.c)?.n : ''), `${fmt(x.p.kcal)} kcal je 100 ${eh}`].filter(Boolean).join(', '))}</p>${L.stimmig(x.p) ? '' : `<div class="hinweis warn" style="margin-top:10px">Kalorien und Nährwerte passen hier nicht zusammen. Vergleiche sie mit der Packung.<button class="knopf zwei kl" data-a="korrigieren">Werte ändern</button></div>`}
      <div class="anzeige ${m.neu ? 'neu' : ''}" style="margin:12px 0 12px" aria-live="polite"><span class="gross" id="mg">${m.g || '0'}</span><span class="z leise" style="font-size:24px">${eh}</span></div><div class="vier" id="mw">${mengenWerte()}</div>
      <div class="chips" style="margin-top:14px">${o.map(([g, t]) => `<button class="chip" data-a="gramm" data-w="${g}">${fmt(g)} ${eh}${t ? `<small>${esc(t)}</small>` : ''}</button>`).join('')}</div>
      <div class="tastatur" style="margin:8px 0 12px">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0'].map(z => `<button data-a="ziffer" data-w="${z}">${z}</button>`).join('')}<button data-a="ziffer" data-w="x" aria-label="Löschen">${sym('loeschen')}</button></div>
      <div class="chips um">${Object.entries(MZ).map(([k, t]) => chip('mmz', k, t, m.mz === k)).join('')}</div>${m.id ? '<button class="knopf weg" style="margin-top:12px" data-a="eintrag-weg">Eintrag löschen</button>' : x.code || x.eigen ? '<button class="leise" style="min-height:44px;margin-top:8px;text-decoration:underline" data-a="korrigieren">Nährwerte ändern</button>' : ''}`, f: `<button class="knopf" data-a="menge-ok">${m.id ? 'Änderung speichern' : 'Eintragen'}</button>` };
  },
  lebensmittel() {
    const x = V.ess; const f = (k, t) => zahlfeld(t, 'ess', x.p[k], `data-k="${k}"`);
    return { t: x.id ? 'Lebensmittel ändern' : 'Lebensmittel anlegen', r: `${x.info ? `<div class="hinweis" style="margin-bottom:14px">${esc(x.info)}</div>` : ''}<div class="stapel">${feld('Name', 'ess', x.n, 'data-k="n" maxlength="80"')}${feld('Marke', 'ess', x.marke, 'data-k="marke" maxlength="60"')}<div class="segment">${['g', 'ml'].map(e => `<button data-a="ess-eh" data-w="${e}" aria-pressed="${(x.einheit || 'g') === e}">Angaben je 100 ${e}</button>`).join('')}</div><div class="paar">${f('kcal', 'Kalorien (kcal)')}${f('e', 'Eiweiß in g')}</div><div class="paar">${f('k', 'Kohlenhydrate in g')}${f('f', 'Fett in g')}</div>${zahlfeld('Eine Portion in Gramm, falls bekannt', 'ess', x.pg, 'data-k="pg"')}${x.code ? `<p class="leise klein">Barcode ${esc(x.code)}. Beim nächsten Scan kennt die App das Produkt.</p>` : ''}</div>`, f: '<button class="knopf" data-a="ess-ok">Speichern und weiter</button>' };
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
function zielwerte(z, a) {
  const w = a || (z && { kcal: z.kcal, e: z.e, k: z.k, f: z.f }) || S.einst.ziel;
  return `${z ? `<p class="leise" style="margin-bottom:12px">Dein Verbrauch liegt geschätzt bei ${fmt(z.umsatz)} kcal am Tag.${z.angepasst ? ' Unter 18 rechnet die App kein Kaloriendefizit. Wenn du abnehmen willst, besprich das mit einer Ärztin oder einem Arzt.' : ''}</p>` : '<p class="leise" style="margin-bottom:12px">Trag Alter, Größe und Gewicht ein, dann rechnet die App dein Ziel aus.</p>'}
    <h2 style="margin-bottom:10px">Ziel pro Tag</h2><div class="paar">${zahlfeld('Kalorien', 'zielneu', w?.kcal, 'data-k="kcal"')}${zahlfeld('Eiweiß in g', 'zielneu', w?.e, 'data-k="e"')}</div><div class="paar" style="margin-top:10px">${zahlfeld('Kohlenhydrate in g', 'zielneu', w?.k, 'data-k="k"')}${zahlfeld('Fett in g', 'zielneu', w?.f, 'data-k="f"')}</div><p class="leise klein" style="margin-top:10px">Die Rechnung ist ein Startwert. Vergleiche nach zwei Wochen mit deiner Gewichtskurve und passe an.</p>`;
}
function waehleListe(p) { const l = filtere(da(), p.q || '', p.g, p.m).filter(u => u.id !== p.ausser); return `<ul class="liste">${l.map(u => uebZeile(u, 'gewaehlt', sym('plus', 's'))).join('') || '<li class="r leise">Nichts gefunden</li>'}</ul>`; }
const mengenWerte = () => { const m = V.menge, g = zahl(m.g) || 0, n = L.naehr(m.x.p, g); return [['kcal', n.kcal, 0], ['Eiweiß', n.e, 1], ['Kohlenh.', n.k, 1], ['Fett', n.f, 1]].map(([t, v, d]) => `<div>${fmt(v, v < 10 ? d : 0)}<small>${t}</small></div>`).join(''); };
function trefferListe(p) {
  const L1 = V.listen = { zuletzt: [], haeufig: [], treffer: [], online: p.online || [] }, k = (t, l) => l.length ? `<h3 style="margin:18px 0 6px">${t}</h3><ul class="liste">${l.join('')}</ul>` : '';
  if (!BLS.size) return '<p class="leise">Lebensmittelliste wird geladen …</p>';
  if (!p.q?.trim()) {
    L1.zuletzt = zuletzt().slice(0, 15); L1.haeufig = HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p }));
    return k('Meine Mahlzeiten', S.mahl.map(m => `<li class="r"><button class="t" data-a="mahl-dazu" data-id="${m.id}">${esc(m.n)}<span>${esc(m.t.map(x => x.n).join(', ').slice(0, 70))}</span></button><span class="w">${fmt(L.addiere(m.t.map(x => L.naehr(x.p, x.g))).kcal)}<small>kcal</small></span><button class="rund" data-a="mahl-weg" data-id="${m.id}" aria-label="${esc(m.n)} löschen">${sym('kreuz', 's')}</button></li>`)) + k('Zuletzt', L1.zuletzt.map((x, i) => essenZeile(x, i, 'zuletzt'))) + k('Häufig', L1.haeufig.map((x, i) => essenZeile(x, i, 'haeufig')));
  }
  const eig = [...S.eigen.map(x => ({ ...x, bonus: 3.5 })), ...Object.values(S.off).filter(x => x.voll).map(x => ({ ...x, id: x.code, bonus: 2.5 })), ...HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 }))];
  L1.treffer = L.suche([...L.index(eig), ...IDX], p.q, 40);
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
const tellerSumme = s => [['kcal', s.kcal], ['Eiweiß', s.e], ['Kohlenh.', s.k], ['Fett', s.f]].map(([t, v]) => `<div>${fmt(v)}<small>${t}</small></div>`).join('');

/* ==================== Zeichnen ==================== */
const TABS = { heute: ['Heute', 'hantel', heute], plan: ['Plan', 'kalender', planAnsicht], essen: ['Essen', 'besteck', essen], verlauf: ['Verlauf', 'verlauf', verlaufAnsicht], coach: ['Coach', 'blase', coach] };
let vorher = '';
function zeichne(nachOben) {
  const lauf = V.training && S.aktiv, k = lauf ? 'training' : V.tab, y = scrollY;
  $('#inhalt').innerHTML = lauf ? trainingAnsicht() : TABS[V.tab][2]();
  $('#leiste').hidden = !!lauf;
  if (!lauf) $('#leiste').innerHTML = `<div>${Object.entries(TABS).map(([n, [t, s]]) => `<button data-a="tab" data-w="${n}" ${n === V.tab ? 'aria-current="page"' : ''}>${sym(s)}${t}</button>`).join('')}</div>`;
  scrollTo(0, nachOben || k !== vorher ? 0 : y); vorher = k; pauseZeigen();
}
function blatt(neu) {
  const el = $('#blatt'), p = V.blatt.at(-1);
  if (!p || p.typ !== 'scanner' || neu) kameraStopp();
  if (!p) { if (el.open) { el.close(); document.body.classList.remove('zu'); toastZeigen(); } return; }
  const b = BL[p.typ](p), y = neu ? 0 : $('.rumpf', el)?.scrollTop || 0;
  el.innerHTML = `<header><h2 id="blatt-titel" tabindex="-1">${esc(b.t)}</h2><button class="rund" data-a="zu" aria-label="${V.blatt.length > 1 ? 'Zurück' : 'Schließen'}">${sym(V.blatt.length > 1 ? 'zurueck' : 'kreuz')}</button></header><div class="rumpf">${b.r}</div><footer>${b.f || ''}</footer>`;
  if (!el.open) { el.showModal(); document.body.classList.add('zu'); }
  toastZeigen();
  $('.rumpf', el).scrollTop = y; if (neu) $('#blatt-titel').focus({ preventScroll: true });
  if (neu) b.nach?.(p);
}
const oeffne = (typ, p = {}) => { V.blatt.push({ typ, ...p }); blatt(true); };
const zu = (n = 1) => { V.blatt.splice(-n); blatt(true); };
const alleZu = () => { V.blatt = []; blatt(); };
const neuzeichnen = () => { zeichne(); if (V.blatt.length) blatt(); };

/* ==================== Lebensmittel laden, Barcode, Online-Suche ==================== */
let laden;
function essenLaden() {
  return laden ||= fetch('lebensmittel.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(({ l }) => {
    const x = l.map(([c, n, kcal, e, k, f, b, z, s]) => ({ c, n, p: { kcal, e, k, f, b, z, s } }));
    BLS = new Map(x.map(y => [y.c, y])); IDX = L.index(x);
  }).catch(e => { laden = null; console.error(e); toast('Die Lebensmittelliste konnte nicht geladen werden.'); });
}
async function hole(url) {
  const a = new AbortController(), t = setTimeout(() => a.abort(), 12000);
  try { const r = await fetch(url, { signal: a.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.status === 404) return null; if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); } finally { clearTimeout(t); }
}
const OFF_FELDER = 'code,product_name,product_name_de,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,nutriments';
async function gescannt(code) {
  const mz = V.blatt.at(-1)?.mz || mzJetzt(), info = t => { const e = $('#kamerainfo'); if (e) e.textContent = t; };
  const eigen = S.eigen.find(x => x.code === code), alt = eigen || S.off[code];
  if (alt?.voll || eigen) return mengeAuf(alt, mz);
  info(`Barcode ${code} erkannt. Das Produkt wird gesucht …`);
  let p;
  try { const r = await hole(`https://world.openfoodfacts.org/api/v3/product/${code}.json?fields=${OFF_FELDER}`); p = r?.product && r.status !== 'failure' ? L.offProdukt(r.product, code) : null; } catch (e) {
    console.warn(e); if (V.blatt.at(-1)?.typ !== 'scanner') return;
    V.ess = { n: '', marke: '', code, p: {}, einheit: 'g', info: navigator.onLine ? 'Open Food Facts antwortet gerade nicht. Du kannst die Werte von der Packung eintragen.' : 'Kein Internet. Du kannst die Werte von der Packung eintragen.' }; V.essmz = mz; V.blatt.pop(); return oeffne('lebensmittel');
  }
  if (!['scanner', 'suche'].includes(V.blatt.at(-1)?.typ)) return;
  if (p?.voll) { merkeOff(p); return mengeAuf(p, mz); }
  V.ess = { n: p?.n || '', marke: p?.marke || '', code, p: { ...(p?.p || {}) }, einheit: p?.einheit || 'g', pg: p?.pg, info: p?.n ? 'Für dieses Produkt fehlen Nährwerte. Ergänze sie von der Packung.' : 'Dieses Produkt ist noch nicht in der Datenbank. Trag die Werte einmal von der Packung ein.' };
  V.essmz = mz; V.blatt.pop(); oeffne('lebensmittel');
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
  const m = S.merk[schluessel(x)];
  V.menge = { x, g: String(start || m?.g || x.pg || 100).replace('.', ','), neu: true, mz: mz || mzJetzt(), d: V.etag > iso() ? iso() : V.etag };
  while (V.blatt.length && V.blatt.at(-1).typ !== 'suche') V.blatt.pop();
  oeffne('menge');
}
function eintragen(d, mz, l) {
  const t = S.f.get(d) || []; for (const x of l) t.push({ id: neuId(), t: Date.now(), mz, ...x });
  S.f.set(d, t); return sichereF(d);
}
const alsEintrag = (x, g) => ({ n: x.n, marke: x.marke || '', q: quelle(x), ref: x.c || x.code || x.id || '', eh: x.einheit || 'g', g, pg: x.pg || null, p: { kcal: x.p.kcal || 0, e: x.p.e || 0, k: x.p.k || 0, f: x.p.f || 0 } });
const essenTag = () => V.tab === 'essen' ? V.etag : iso();
// Zutat aus der Lebensmittelliste suchen, aber nur nehmen, wenn die Kalorien dazu passen
function tabellenWert(z) {
  const k = L.suche([...L.index(HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 }))), ...IDX], z.n, 6);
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
    if (typ === 'teller') { const d = L.leseZutaten(o.zutaten).map(z => { const b = tabellenWert(z); return { ...z, bls: b, tab: !!b }; }).filter(z => z.p || z.bls); if (!d.length) return nein('Im Datenblock stehen keine Zutaten.'); V.imp = { typ, d, mz: mzJetzt() }; }
    else { const d = L.leseEssensplan(o); if (!d) return nein('Im Datenblock steht kein Essensplan.'); d.forEach(t => t.forEach(m => { m.t = m.t.map(z => { const b = tabellenWert(z); return { n: z.n, g: z.g, p: b?.p || z.p }; }).filter(z => z.p); })); V.imp = { typ, d }; }
  } else return nein('Diesen Datenblock kennt die App nicht.');
  p.text = text; p.fehler = ''; oeffne('vorschau');
}
function eigeneUebung(name, art = 'ges') {
  const u = { id: `ei-${neuId()}`, name, gruppe: 'ei', art, prim: [], sek: [], schritt: 2.5, von: 8, bis: 12, pause: 90, hinweis: '' };
  S.ueig.push(u); uebungenNeu(); return u.id;
}
async function uebernehmen() {
  const { typ, d, karte = {}, mz } = V.imp;
  if (typ === 'trainingsplan') {
    const alt = S.plan, neu = {}, id = p => p.id || (neu[p.name] ||= eigeneUebung(p.name));
    S.plan = { tage: d.tage.map(t => { const ueb = t.ueb.map(p => ({ id: id(p), s: p.s, von: p.von, bis: p.bis, p: p.p })), r = { o: 0, u: 0 }; ueb.forEach(p => { const g = regionVon(U(p.id)); if (g in r) r[g] += p.s; }); return { id: neuId(), name: t.name, region: r.o > r.u * 2 ? 'o' : r.u > r.o * 2 ? 'u' : 'g', wtag: t.wtag, ueb }; }) };
    await Promise.all([sichere('plan'), sichere('ueig')]); alleZu(); V.tab = 'plan'; V.plan = 'wochenplan'; zeichne(true); toast('Neuer Plan übernommen', () => { S.plan = alt; sichere('plan'); zeichne(); }); return;
  }
  if (typ === 'essensplan') { S.eplan = { art: 'claude', tage: d }; await sichere('eplan'); alleZu(); V.tab = 'essen'; V.essen = 'plan'; zeichne(true); toast('Essensplan übernommen'); return; }
  if (typ === 'teller') { const t = essenTag(); await eintragen(t, mz, d.filter(z => z.g > 0).map(z => ({ n: z.n, marke: '', q: z.tab ? 'bls' : 'claude', ref: z.tab ? z.bls.c : '', eh: 'g', g: z.g, p: (({ kcal, e, k, f }) => ({ kcal: kcal || 0, e: e || 0, k: k || 0, f: f || 0 }))(z.tab ? z.bls.p : z.p) }))); alleZu(); V.tab = 'essen'; V.essen = 'tagebuch'; V.etag = t; zeichne(true); toast('Teller eingetragen'); return; }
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
const gewichtSetzen = (d, kg) => { S.kg = [...S.kg.filter(x => x.d !== d), { d, kg }].sort((a, b) => a.d < b.d ? -1 : 1); };

/* ==================== Sicherung ==================== */
async function sichern() {
  const paare = [...await DB.alles()], name = `training-sicherung-${iso()}.json`, text = JSON.stringify({ app: 'training', version: 1, datum: iso(), daten: Object.fromEntries(paare) });
  const datei = new File([text], name, { type: 'application/json' }); let ok = false;
  try {
    if (navigator.canShare?.({ files: [datei] })) { await navigator.share({ files: [datei] }); ok = true; }
  } catch (e) { if (e.name === 'AbortError') return; }
  if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  S.einst.sicherung = iso(); await sichere('einst'); neuzeichnen(); toast('Sicherung erstellt');
}
async function einspielen(datei) {
  let o; try { o = JSON.parse(await datei.text()); } catch { return toast('Diese Datei ist keine Sicherung.'); }
  const k = o?.daten; if (o?.app !== 'training' || !k || typeof k !== 'object' || !k.plan?.tage) return toast('Diese Datei ist keine Sicherung aus dieser App.');
  if (!await frage('Sicherung einspielen?', `Der Stand vom ${L.tagMonat(o.datum)}${o.datum.slice(0, 4)} ersetzt alles, was jetzt in der App steht.`, 'Einspielen')) return;
  try { await DB.ersetzeAlles(Object.entries(k)); uebernimm(await DB.alles()); } catch (e) { console.error(e); return toast('Einspielen hat nicht geklappt. Deine bisherigen Daten sind noch da.'); }
  alleZu(); V.tab = 'heute'; zeichne(true); toast('Sicherung eingespielt');
}

/* ==================== Aktionen ==================== */
const hinweisWeg = k => { S.einst.weg[k] = 1; sichere('einst'); };
const planTag = id => S.plan.tage.find(t => t.id === id), planSpeichern = () => { sichere('plan'); blatt(); zeichne(); };
const verschiebe = (mo, id, v) => { const t = planTag(id); if (v === L.plus(mo, t.wtag)) delete S.versch[`${mo}|${id}`]; else S.versch[`${mo}|${id}`] = v; const alt = L.plus(iso(), -60); for (const k of Object.keys(S.versch)) if (k.slice(0, 10) < alt) delete S.versch[k]; return sichere('versch'); };
const A = {
  undo: () => { zuruecknehmen?.(); toastEl.hidden = true; }, zu: () => { if (V.blatt.at(-1)?.typ === 'uebneu') V.uneu = null; zu(); zeichne(); },
  tab: ({ w }) => { if (w === 'essen' && V.tab !== 'essen') V.etag = iso(); if (w === V.tab) { scrollTo(0, 0); return; } V.tab = w; zeichne(true); },
  blatt: ({ w, id }) => { if (w === 'wiegen') V.kgneu = null; if (w === 'ziel') { V.pers = null; V.zielneu = null; } if (w === 'uebneu') V.uneu = null; if (w === 'startwerte') V.start = {}; if (w === 'tagplan') V.planoffen = null; oeffne(w, { id }); },
  planteil: ({ w }) => { V.plan = w; zeichne(); }, essenteil: ({ w }) => { V.essen = w; zeichne(); }, verlaufteil: ({ w }) => { V.verlauf = w; zeichne(); },
  monat: ({ w }) => { const [j, m] = V.monat.split('-').map(Number); V.monat = iso(new Date(j, m - 1 + Number(w), 1, 12)).slice(0, 7); zeichne(); },
  tag: ({ w }) => { V.tag = w; if (w.slice(0, 7) !== V.monat) V.monat = w.slice(0, 7); zeichne(); }, woche: ({ w }) => { V.woche = L.plus(V.woche, Number(w)); zeichne(); }, spanne: ({ w }) => { V.spanne = w; neuzeichnen(); },
  etag: ({ w }) => { V.etag = L.plus(V.etag, Number(w)); zeichne(); }, pwt: ({ w }) => { V.pwt = Number(w); zeichne(); }, ggruppe: ({ w }) => { V.ggruppe = w; zeichne(); },
  einrichten: ({ w }) => { if (w === 'geraete') { hinweisWeg('geraete'); V.tab = 'plan'; V.plan = 'geraete'; zeichne(true); } else A.blatt({ w }); }, weglassen: ({ w }) => { hinweisWeg(w); zeichne(); },
  farbe: ({ w }) => { S.einst.farbe = w; document.documentElement.dataset.farbe = w; sichere('einst'); blatt(); }, sichern, 'alles-weg': async () => {
    if (!await frage('Alle Daten löschen?', 'Trainings, Essen, Gewicht und Plan werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen')) return;
    await DB.ersetzeAlles([]); uebernimm(new Map()); alleZu(); V.tab = 'heute'; zeichne(true); toast('Alles gelöscht');
  },
  /* Kalorienziel und Gewicht */
  pers: ({ k, w }) => { V.pers[k] = w; V.zielneu = null; blatt(); },
  'ziel-ok': () => {
    const z = V.zielneu || L.ziele(V.pers) || S.einst.ziel, w = z && ['kcal', 'e', 'k', 'f'].map(k => z[k]);
    if (!w || w.some(x => !(x >= 0)) || !(z.kcal >= 800 && z.kcal <= 8000)) return toast('Trag Kalorien und Nährstoffe als Zahlen ein.');
    S.einst.ziel = { kcal: Math.round(z.kcal), e: Math.round(z.e), k: Math.round(z.k), f: Math.round(z.f) }; S.einst.person = { ...V.pers }; const kg = V.pers.kg; if (kg > 25 && !S.kg.length) { gewichtSetzen(iso(), kg); sichere('kg'); }
    if (S.eplan?.art === 'vorlage') S.eplan = null, sichere('eplan'); sichere('einst'); zu(); zeichne(); toast('Ziel gespeichert');
  },
  'kg-ok': () => { const kg = V.kgneu?.kg, d = V.kgneu?.d || iso(); if (!(kg >= 25 && kg <= 300)) return toast('Trag dein Gewicht in Kilogramm ein.'); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > iso()) return toast('Wähl ein Datum bis heute.'); gewichtSetzen(d, kg); sichere('kg'); zu(); zeichne(); toast(`${fmt(kg, 1)} kg eingetragen`); },
  'kg-weg': ({ w }) => { const alt = S.kg; S.kg = S.kg.filter(x => x.d !== w); sichere('kg'); zeichne(); toast('Eintrag gelöscht', () => { S.kg = alt; sichere('kg'); zeichne(); }); },
  /* Termine */
  wahltraining: ({ w }) => oeffne('wahltraining', { datum: w || iso() }), verschieben: ({ id, mo }) => oeffne('verschieben', { id, mo }),
  legen: async ({ id, w, mo }) => { mo ||= L.montag(iso()); await verschiebe(mo, id, L.plus(mo, Number(w))); alleZu(); zeichne(); toast(`${planTag(id).name} liegt jetzt auf ${L.TAGE[w]}`); },
  auslassen: async ({ id, mo }) => { S.versch[`${mo}|${id}`] = 'aus'; sichere('versch'); alleZu(); zeichne(); toast(`${planTag(id).name} fällt diese Woche aus`, () => { delete S.versch[`${mo}|${id}`]; sichere('versch'); zeichne(); }); },
  nachholen: async ({ id }) => { await verschiebe(L.montag(iso()), id, iso()); starte(id); },
  /* Plan bearbeiten */
  tagneu: () => { const frei = [0, 1, 2, 3, 4, 5, 6].find(i => !S.plan.tage.some(t => t.wtag === i)) ?? 0, t = { id: neuId(), name: 'Neues Training', region: 'g', wtag: frei, ueb: [] }; S.plan.tage.push(t); sichere('plan'); V.planoffen = null; oeffne('tagplan', { id: t.id }); zeichne(); },
  tagwt: ({ id, w }) => { const t = planTag(id); t.wtag = Number(w); if (t.alt === t.wtag) delete t.alt; planSpeichern(); }, tagalt: ({ id, w }) => { const t = planTag(id), n = Number(w); if (t.alt === n || n === t.wtag) delete t.alt; else t.alt = n; planSpeichern(); }, tagregion: ({ id, w }) => { planTag(id).region = w; planSpeichern(); },
  tagweg: async ({ id }) => { const alt = S.plan; if (!await frage('Trainingstag löschen?', 'Deine bisherigen Trainings bleiben im Verlauf.', 'Löschen')) return; S.plan = { tage: S.plan.tage.filter(t => t.id !== id) }; sichere('plan'); zu(); zeichne(); toast('Trainingstag gelöscht', () => { S.plan = alt; sichere('plan'); zeichne(); }); },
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
  starten: ({ id, d }) => starte(id, d || iso()), fortsetzen: () => { V.training = true; zeichne(true); wachbleiben(); }, pausieren: () => { V.training = false; V.tab = 'heute'; zeichne(true); wachbleiben(); },
  oeffnen: ({ n }) => { V.offen = V.offen === Number(n) ? -1 : Number(n); zeichne(); },
  schritt: ({ n, j, k, r }, el) => {
    const e = S.aktiv.ueb[n], x = e.saetze[j], u = U(e.id), s = k === 'w' ? (u.art === 'zeit' ? 5 : 1) : u.art === 'cardio' ? 0.5 : u.schritt || 2.5;
    x[k] = Math.max(0, Math.round(((x[k] || 0) + s * Number(r)) * 100) / 100); const f = el.parentNode.querySelector('input'); f.value = fmt(x[k], 2).replace(/\./g, ''); if (k === 'kg') scheibenNeu(n, j); aktivBald();
  },
  'satz-ok': ({ n, j }) => {
    const e = S.aktiv.ueb[n], x = e.saetze[j], u = U(e.id);
    if (!x.ok) {
      if (x.kg == null) { const f = $(`input[data-n="${n}"][data-j="${j}"][data-k="kg"]`); f?.focus(); return toast('Trag erst das Gewicht ein.'); }
      if (!(x.w > 0)) return toast('Trag erst die Wiederholungen ein.');
      e.saetze.slice(Number(j) + 1).forEach(y => { if (!y.ok && y.kg == null) y.kg = x.kg; });
    }
    x.ok = !x.ok; const rest = e.saetze.some(y => !y.ok);
    if (x.ok) { if (!rest) { const w = S.aktiv.ueb.findIndex((y, i) => i > n && y.saetze.some(z => !z.ok)); if (w >= 0) V.offen = w; } if (S.aktiv.ueb.some(y => y.saetze.some(z => !z.ok))) pauseStart(e.p); else { V.timer = null; } }
    sichere('aktiv'); zeichne(); if (x.ok && !rest) $('.uebung.auf')?.scrollIntoView({ block: 'nearest' });
  },
  'satz-dazu': ({ n }) => { const l = S.aktiv.ueb[n].saetze, z = l.at(-1); l.push({ kg: z?.kg ?? null, w: z?.w ?? 8, ok: false }); sichere('aktiv'); zeichne(); },
  'satz-weg': ({ n }) => { const l = S.aktiv.ueb[n].saetze; if (l.length > 1) l.pop(); sichere('aktiv'); zeichne(); },
  'pause-mehr': () => { V.timer.ende = Math.max(Date.now(), V.timer.ende) + 30000; V.timer.um = false; pauseZeigen(); }, 'pause-weg': () => { V.timer = null; pauseZeigen(); },
  'ueb-menue': ({ n }) => oeffne('uebmenue', { n: Number(n) }), 'ueb-dazu': () => oeffne('waehle', { zweck: 'dazu' }),
  'ueb-tausch': ({ n }) => { const u = U(S.aktiv.ueb[n].id); oeffne('waehle', { zweck: 'tausch', n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id }); },
  'ueb-zug': ({ n, r }) => { const l = S.aktiv.ueb, i = Number(n), j = i + Number(r); [l[i], l[j]] = [l[j], l[i]]; V.offen = j; V.blatt.at(-1).n = j; sichere('aktiv'); neuzeichnen(); },
  'ueb-raus': ({ n }) => { const [e] = S.aktiv.ueb.splice(n, 1); V.offen = Math.min(V.offen, S.aktiv.ueb.length - 1); sichere('aktiv'); alleZu(); zeichne(); toast(`${U(e.id).name} entfernt`, () => { S.aktiv?.ueb.splice(n, 0, e); sichere('aktiv'); zeichne(); }); },
  beenden: () => oeffne('fertig'),
  'speichern-training': async () => {
    const a = S.aktiv, w = { ...a, ueb: a.ueb.map(e => ({ id: e.id, saetze: e.saetze.filter(s => s.ok).map(({ kg, w: r }) => ({ kg, w: r, ok: true })) })).filter(e => e.saetze.length), ende: a.bearb ? a.endeAlt : a.nach ? a.start + 1 : Date.now() }; delete w.bearb; delete w.endeAlt;
    await sichereW(w); S.aktiv = null; V.timer = null; V.training = false; await sichere('aktiv'); alleZu(); V.tab = 'heute'; zeichne(true); wachbleiben(); oeffne('training', { id: w.id });
  },
  verwerfen: async () => { const b = S.aktiv.bearb; if (satzZahl(S.aktiv) && !await frage(b ? 'Änderungen verwerfen?' : 'Training verwerfen?', b ? 'Das gespeicherte Training bleibt, wie es war.' : 'Die eingetragenen Sätze gehen verloren.', 'Verwerfen')) return; S.aktiv = null; V.timer = null; V.training = false; sichere('aktiv'); zeichne(true); wachbleiben(); },
  training: ({ id }) => oeffne('training', { id }),
  bearbeiten: async ({ id }) => { if (S.aktiv && !await frage('Es läuft gerade ein Training', `${S.aktiv.name} wird verworfen, wenn du ein altes bearbeitest.`, 'Bearbeiten')) return; const w = structuredClone(S.w.get(id)); S.aktiv = { ...w, bearb: true, endeAlt: w.ende, ende: undefined, ueb: w.ueb.map(e => { const u = U(e.id); return { s: e.saetze.length, von: u.von, bis: u.bis, p: u.pause, ...e }; }) }; V.training = true; V.offen = 0; sichere('aktiv'); alleZu(); zeichne(true); },
  'training-weg': ({ id }) => { const w = S.w.get(id); S.w.delete(id); DB.loesche(`w:${id}`); alleZu(); zeichne(); toast('Training gelöscht', () => { sichereW(w); zeichne(); }); },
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
  korrigieren: () => { const { x, mz } = V.menge; V.ess = { ...x, id: x.eigen ? x.id : undefined, p: { ...x.p }, info: x.code && !x.eigen ? 'Deine Werte gelten nur auf diesem Handy.' : '' }; V.essmz = mz; V.blatt.pop(); oeffne('lebensmittel'); },
  'ess-ok': () => {
    const x = V.ess, p = {}; x.n = (x.n || '').trim(); if (!x.n) return toast('Gib dem Lebensmittel einen Namen.');
    for (const k of ['kcal', 'e', 'k', 'f']) { const v = x.p[k]; if (!(v >= 0 && v <= (k === 'kcal' ? 930 : 100))) return toast(`Prüf die Angabe für ${{ kcal: 'Kalorien', e: 'Eiweiß', k: 'Kohlenhydrate', f: 'Fett' }[k]}. Gemeint sind Werte je 100 ${x.einheit}.`); p[k] = v; }
    const neu = { eigen: true, id: x.id || neuId(), n: x.n, marke: (x.marke || '').trim(), code: x.code || '', p, einheit: x.einheit || 'g', pg: x.pg > 0 ? x.pg : null, voll: true };
    S.eigen = [...S.eigen.filter(y => y.id !== neu.id && !(neu.code && y.code === neu.code)), neu]; sichere('eigen'); V.blatt.pop(); mengeAuf(neu, V.essmz);
  },
  gramm: ({ w }) => { V.menge.g = String(w).replace('.', ','); V.menge.neu = true; mengeNeu(); },
  ziffer: ({ w }) => { const m = V.menge; if (w === 'x') m.g = m.neu ? '' : m.g.slice(0, -1); else if (w === ',') m.g = m.neu ? '0,' : m.g.includes(',') ? m.g : `${m.g || '0'},`; else { const g = m.neu ? w : m.g === '0' ? w : m.g + w; if (/^\d{0,4}(,\d?)?$/.test(g)) m.g = g; } m.neu = false; mengeNeu(); },
  mmz: ({ w }) => { V.menge.mz = w; blatt(); },
  'menge-ok': async () => {
    const m = V.menge, g = zahl(m.g.replace(/,$/, '')); if (!(g > 0)) return toast('Trag das Gewicht in Gramm ein.');
    if (m.id) { const l = S.f.get(m.d), e = l.find(x => x.id === m.id); e.g = g; e.mz = m.mz; await sichereF(m.d); alleZu(); zeichne(); return toast('Eintrag geändert'); }
    await eintragen(m.d, m.mz, [alsEintrag(m.x, g)]); const { bonus, id: _, ...x } = m.x; S.merk[schluessel(m.x)] = { ...(m.x.eigen ? m.x : x), g, t: Date.now() }; const k = Object.entries(S.merk); if (k.length > 80) { k.sort((a, b) => a[1].t - b[1].t); delete S.merk[k[0][0]]; } sichere('merk');
    alleZu(); if (V.tab !== 'heute') V.tab = 'essen'; zeichne(); toast(`${m.x.n} eingetragen`);
  },
  eintrag: ({ id }) => { const e = S.f.get(V.etag).find(x => x.id === id); V.menge = { x: { n: e.n, marke: e.marke, p: e.p, einheit: e.eh, pg: e.pg, ...(e.q === 'bls' && e.ref ? { c: e.ref } : {}) }, g: fmt(e.g, 1).replace(/\./g, ''), neu: true, mz: e.mz, d: V.etag, id }; oeffne('menge'); },
  'eintrag-weg': async () => { const { d, id } = V.menge, l = S.f.get(d), i = l.findIndex(x => x.id === id), [e] = l.splice(i, 1); await sichereF(d); alleZu(); zeichne(); toast(`${e.n} gelöscht`, () => { const t = S.f.get(d) || []; t.splice(i, 0, e); S.f.set(d, t); sichereF(d); zeichne(); }); },
  mzmenue: ({ w }) => oeffne('mzmenue', { mz: w }), wiegestern: async ({ w }) => { const l = (S.f.get(L.plus(V.etag, -1)) || []).filter(x => x.mz === w).map(({ id, t, mz, ...x }) => x); await eintragen(V.etag, w, l); zeichne(); toast(`${MZ[w]} von gestern übernommen`); },
  'mz-merken': ({ w }) => { const n = ($('[data-i=mzname]').value || '').trim(), l = (S.f.get(V.etag) || []).filter(x => x.mz === w); if (!n) return toast('Gib der Mahlzeit einen Namen.'); S.mahl = [...S.mahl.filter(m => m.n !== n), { id: neuId(), n, t: l.map(({ id, t, mz, ...x }) => x) }]; sichere('mahl'); zu(); toast(`${n} gespeichert`); },
  'mz-leeren': async ({ w }) => { const d = V.etag, alt = S.f.get(d) || []; S.f.set(d, alt.filter(x => x.mz !== w)); await sichereF(d); alleZu(); zeichne(); toast(`${MZ[w]} geleert`, () => { S.f.set(d, alt); sichereF(d); zeichne(); }); },
  'mahl-dazu': async ({ id }) => { const m = S.mahl.find(x => x.id === id), mz = V.blatt.at(-1).mz; await eintragen(essenTag(), mz, m.t); alleZu(); zeichne(); toast(`${m.n} eingetragen`); }, 'mahl-weg': ({ id }) => { const alt = S.mahl; S.mahl = S.mahl.filter(x => x.id !== id); sichere('mahl'); blatt(); toast('Mahlzeit gelöscht', () => { S.mahl = alt; sichere('mahl'); blatt(); }); },
  'eplan-neu': async () => { await essenLaden(); if (!BLS.size) return; const start = ((S.eplan?.start ?? -1) + 1) % 60; S.eplan = { art: 'vorlage', start, tage: alsPlan(L.essensplan(S.einst.ziel, MAHLZEITEN, BLS, STUECK, start).tage) }; sichere('eplan'); zeichne(true); },
  'eplan-tausch': async ({ n }) => { await essenLaden(); if (!BLS.size) return; const t = S.eplan.tage[V.pwt], m = t[n], l = MAHLZEITEN[m.k || m.mz], v = l[(l.findIndex(x => x.n === m.n) + 1) % l.length], roh = t.map((y, i) => i === Number(n) ? { mz: y.mz, k: y.k, n: v.n, t: v.t.map(([c, g, r]) => ({ c, g0: g, g, r })) } : { mz: y.mz, k: y.k, n: y.n, t: y.t.map(z => ({ c: z.c, g0: z.g0, g: z.g, r: z.r })) }); S.eplan.tage[V.pwt] = alsPlan([L.skaliere(roh, S.einst.ziel, BLS, STUECK)])[0]; sichere('eplan'); zeichne(); },
  'eplan-essen': async ({ n }) => { const m = S.eplan.tage[V.pwt][n]; await eintragen(iso(), m.mz, m.t.map(x => ({ n: x.n, marke: '', q: x.c ? 'bls' : 'claude', ref: x.c || '', eh: 'g', g: x.g, p: { kcal: x.p.kcal || 0, e: x.p.e || 0, k: x.p.k || 0, f: x.p.f || 0 } }))); zeichne(); toast(`${m.n} für heute eingetragen`); },
  /* Coach */
  coach: ({ w }) => oeffne('coach', { art: w }), 'c-kopieren': async () => { const p = V.blatt.at(-1); try { await navigator.clipboard.writeText(coachText(p.art, p.wunsch, p.gesamt)); toast('Text kopiert. Jetzt in Claude einfügen.'); } catch { const r = document.createRange(); r.selectNodeContents($('#ctext')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Markiert. Tippe auf Kopieren.'); } },
  'c-teilen': async () => { const p = V.blatt.at(-1); try { await navigator.share({ text: coachText(p.art, p.wunsch, p.gesamt) }); } catch (e) { if (e.name !== 'AbortError') toast('Teilen geht hier nicht. Nimm „Text kopieren“.'); } },
  ablage: async () => { try { const t = await navigator.clipboard.readText(); V.blatt.at(-1).text = t; pruefe(t); } catch { toast('Halte den Finger ins Textfeld und tippe auf Einfügen.'); } }, pruefen: () => pruefe($('[data-i=antwort]').value),
  tellertab: ({ w, t }) => { V.imp.d[w].tab = !!t; blatt(); }, impmz: ({ w }) => { V.imp.mz = w; blatt(); }, 'imp-ok': uebernehmen, neuladen: () => location.reload(), trotzdem: () => { sessionStorage.setItem('browser', '1'); los(); },
};
function scheibenNeu(n, j) { const e = S.aktiv.ueb[n], u = U(e.id), je = L.jeSeite(u, e.saetze[j].kg || 0, ARTEN[u.art].stange), p = $('.uebung.auf .plaettchen'); if (p) p.innerHTML = je > 0 ? B.scheibenBild(je) : ''; }
function mengeNeu() { $('#mg').textContent = V.menge.g || '0'; $('#mw').innerHTML = mengenWerte(); $('.anzeige').classList.toggle('neu', V.menge.neu); }

let sucheUhr;
const I = {
  gsuche: v => { V.gsuche = v; $('#gliste').innerHTML = geraeteListe(); }, wsuche: v => { const p = V.blatt.at(-1); p.q = v; $('#wliste').innerHTML = waehleListe(p); },
  esuche: v => { const p = V.blatt.at(-1); p.q = v; p.online = []; p.onlineInfo = ''; clearTimeout(sucheUhr); sucheUhr = setTimeout(() => { if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p); }, 130); },
  satz: (v, { n, j, k }) => { const x = S.aktiv.ueb[n].saetze[j], z = zahl(v); if (v.trim() === '') x[k] = null; else if (z >= 0 && z <= 3600) x[k] = k === 'w' ? Math.round(z) : z; if (k === 'kg') scheibenNeu(n, j); aktivBald(); },
  pers: (v, { k }) => { const z = zahl(v); V.pers[k] = z > 0 ? z : undefined; V.zielneu = null; $('#zielwerte').innerHTML = zielwerte(L.ziele(V.pers)); },
  zielneu: (v, { k }) => { const z = L.ziele(V.pers) || S.einst.ziel || {}; V.zielneu = { ...{ kcal: z.kcal, e: z.e, k: z.k, f: z.f }, ...(V.zielneu || {}), [k]: zahl(v) }; },
  kgneu: v => { V.kgneu = { ...V.kgneu, kg: zahl(v) }; }, kgdatum: v => { V.kgneu = { ...V.kgneu, d: v }; }, tagname: (v, { id }) => { planTag(id).name = v.slice(0, 40) || 'Training'; sichere('plan'); zeichne(); $('#blatt-titel').textContent = planTag(id).name; },
  unotiz: (v, { id }) => { if (v.trim()) S.unotiz[id] = v; else delete S.unotiz[id]; clearTimeout(sucheUhr); sucheUhr = setTimeout(() => sichere('unotiz'), 400); }, uneu: (v, { k }) => { V.uneu[k] = v; }, ess: (v, { k }) => { if (k === 'n' || k === 'marke') V.ess[k] = v; else if (k === 'pg') V.ess.pg = zahl(v); else V.ess.p[k] = zahl(v); },
  start: (v, { id, k }) => { (V.start[id] ||= {})[k] = zahl(v); }, cwunsch: v => { const p = V.blatt.at(-1); p.wunsch = v; $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt); }, cgesamt: v => { const p = V.blatt.at(-1), z = zahl(v); p.gesamt = z > 0 ? z : ''; $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt); },
  code: v => { V.blatt.at(-1).code = v; }, tellerg: (v, { n }) => { const z = zahl(v), d = V.imp.d; d[n].g = z >= 0 ? z : 0; $('#tellersumme').innerHTML = tellerSumme(L.addiere(d.map(y => L.naehr(y.tab && y.bls ? y.bls.p : y.p, y.g)))); },
  antwort: v => { V.blatt.at(-1).text = v; },
};
const W = {
  ton: el => { S.einst.ton = el.checked; sichere('einst'); }, wach: el => { S.einst.wach = el.checked; sichere('einst'); wachbleiben(); }, einspielen: el => { const f = el.files[0]; el.value = ''; if (f) einspielen(f); }, zuordnen: el => { V.imp.karte[V.imp.d.neu[el.dataset.n]] = el.value; },
  codefoto: async el => { const f = el.files[0]; el.value = ''; if (!f) return; $('#kamerainfo').textContent = 'Das Foto wird gelesen …'; try { const { ausFoto } = await import('./scanner.js'), c = await ausFoto(f); if (c) gescannt(c); else $('#kamerainfo').textContent = 'Auf dem Foto ist kein Barcode zu erkennen. Geh näher heran oder tippe die Nummer ein.'; } catch (e) { console.warn(e); $('#kamerainfo').textContent = 'Das Foto ließ sich nicht lesen. Tippe die Nummer ein.'; } },
};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && !el.disabled) A[el.dataset.a]?.(el.dataset, el, e); });
document.addEventListener('input', e => { const i = e.target.dataset?.i; if (i in I) I[i](e.target.value, e.target.dataset, e.target); });
document.addEventListener('change', e => { const i = e.target.dataset?.i; if (i in W) W[i](e.target); });
document.addEventListener('focusin', e => { if (e.target.dataset?.i === 'satz') e.target.select(); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'code') { const c = (V.blatt.at(-1).code || '').replace(/\D/g, ''); if (L.eanOk(c)) { kameraStopp(); gescannt(c.length === 12 ? `0${c}` : c); } else toast('Diese Nummer ist kein gültiger Barcode. Prüf die Ziffern.'); } });
document.addEventListener('keydown', e => { if (V.blatt.at(-1)?.typ !== 'menge' || $('#frage').open || e.metaKey || e.ctrlKey) return; if (/^[0-9]$/.test(e.key)) A.ziffer({ w: e.key }); else if (e.key === ',' || e.key === '.') A.ziffer({ w: ',' }); else if (e.key === 'Backspace') A.ziffer({ w: 'x' }); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') A['menge-ok'](); });
$('#blatt').addEventListener('cancel', e => { e.preventDefault(); A.zu(); });
const zeiger = e => { const d = e.target.closest?.('[data-diagramm]'); if (d && (e.type !== 'pointermove' || e.buttons || e.pointerType === 'mouse')) B.ablesen(d, e.clientX); };
document.addEventListener('pointerdown', zeiger); document.addEventListener('pointermove', zeiger);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(spaeter); if (S.aktiv) sichere('aktiv'); clearTimeout(uhrTakt); } else { pauseZeigen(); wachbleiben(); if (tagJetzt !== iso()) { tagJetzt = iso(); V.tag = V.etag = tagJetzt; V.woche = L.montag(tagJetzt); V.monat = tagJetzt.slice(0, 7); V.pwt = L.wtag(tagJetzt); neuzeichnen(); } } });
let br = innerWidth; addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; if (V.tab === 'verlauf') zeichne(); } });

/* ==================== Start ==================== */
let tagJetzt = iso();
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installiert = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function installHinweis() {
  $('#leiste').hidden = true;
  $('#inhalt').innerHTML = `<div class="stapel" style="padding-top:6vh"><h1>Leg Training auf deinen Home-Bildschirm</h1><p class="leise">Erst danach eintragen. Safari und die App auf dem Home-Bildschirm haben getrennte Speicher.</p></div><ol class="schritte" style="margin-top:26px"><li>Tippe in Safari auf Teilen, das Quadrat mit dem Pfeil. Siehst du es nicht, tippe erst auf die drei Punkte.</li><li>Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“.</li><li>Öffne Training über das neue Symbol.</li></ol><button class="knopf leer" data-a="trotzdem">Nur im Browser ansehen</button>`;
}
async function los() {
  try { uebernimm(await DB.alles()); } catch (e) { console.error(e); uebernimm(new Map()); toast('Der Speicher ist hier gesperrt. Im privaten Modus geht nach dem Schließen alles verloren.'); }
  zeichne(true); essenLaden(); navigator.storage?.persist?.().catch(() => {});
}
if (ios && !installiert && !sessionStorage.getItem('browser')) installHinweis(); else los();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').then(r => {
  r?.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) neueVersion(); }); });
}).catch(e => console.warn(e));
function neueVersion() { const el = toastEl; toastZeigen(); clearTimeout(toastUhr); el.innerHTML = '<span>Eine neue Version ist da.</span><button data-a="neuladen">Neu laden</button>'; el.hidden = false; }
