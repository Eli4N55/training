// Speichern und Laden, Standorte, Übungen finden, Meldungen und Rückfragen
import * as L from './logik.js';
import { UEBUNGEN, GRUPPEN, NAMENSHILFE } from './uebungen.js';
import { START_PLAN } from './vorlagen.js';
import * as DB from './speicher.js';
import * as SU from './suppl.js';
import { wegwischen } from './wischen.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as ET from './etappen.js';
import * as D from './dauer.js';
import * as PS from './pause.js';
import * as JU from './jung.js';
import * as O from './standort.js';
import * as MA from './mahlzeit.js';
import * as FR from './freunde.js';
import { iso, $, esc, sym, lichtAn, LEER, S, V } from './zustand.js';

/* ==================== Speicher ==================== */
// Mehrere Standorte: S.gew, S.unotiz und S.uaus zeigen immer den Standort, um den es gerade geht. Die vom Stamm liegen in STAMM, die anderen in S.orte.
export const STAMM = { gew: S.gew, unotiz: S.unotiz, uaus: S.uaus },
  orteDa = () => S.einst.orte?.l.length > 1,
  orteAn = () => orteDa() && S.einst.orte.an;
export const ortJetzt = () => {
    const o = S.einst.orte;
    return !orteDa() ? null : (V.ortX ?? (S.aktiv ? O.vonW(S.aktiv, o) : o.an ? o.jetzt : O.stamm(o)));
  },
  ortHeisst = (id = ortJetzt()) => O.name(S.einst.orte, id);
const fremd = () => {
  const x = ortJetzt();
  return x && x !== O.stamm(S.einst.orte) ? (S.orte[x] ||= O.raum()) : null;
};
for (const k of Object.keys(STAMM))
  Object.defineProperty(S, k, {
    enumerable: true,
    configurable: true,
    get: () => (fremd() || STAMM)[k],
    set: v => {
      (fremd() || STAMM)[k] = v;
    },
  });
export const mitOrt = (ort, f) => {
  const alt = V.ortX;
  V.ortX = ort;
  try {
    return f();
  } finally {
    V.ortX = alt;
  }
};
// Nur Trainings, mit denen diese Übung verglichen werden darf
export const ortW = (id, ort = ortJetzt()) => (orteDa() ? O.nur(alleW(), U(id), ort, S.einst.orte) : alleW());
export const ortRaum = (id = ortJetzt()) => (S.orte[id] ||= O.raum());
export let UM = new Map(),
  BLS = new Map();
let IDX = null;
export const blsSetzen = m => {
  BLS = m;
  IDX = null;
};
export const suchIndex = () => (IDX ||= L.index([...BLS.values()])); // wird erst bei der ersten Suche gebaut

export function uebungenNeu() {
  UM = new Map([...UEBUNGEN, ...S.ueig].map(u => [u.id, u]));
}
// Ein kopiertes Gerät merkt sich in „wie“, von welcher Übung es kommt. Figur und Ausführung sind dann die vom Original.
export const vorbild = id0 => {
  const id = O.teile(id0)[0],
    w = UM.get(id)?.wie;
  return w && UEBUNGEN.some(u => u.id === w) ? w : id;
};
export const U = id =>
  UM.get(id) ||
  (String(id).includes('@') &&
    (([a, o]) => UM.has(a) && { ...UM.get(a), id, name: `${UM.get(a).name} (${ortHeisst(o)})` })(O.teile(id))) || {
    id,
    name: 'Unbekannte Übung',
    gruppe: 'ei',
    art: 'ges',
    prim: [],
    sek: [],
    schritt: 2.5,
    von: 8,
    bis: 12,
    pause: 120,
    hinweis: '',
  };
export const voll = u => `${u.name} (${GRUPPEN[u.gruppe]})`;
export const finde = n => (n ? L.uebungFinden(n, [...UM.values()], NAMENSHILFE, voll) : null);
export const alleW = () => [...S.w.values()];
export const da = () => [...UM.values()].filter(u => !S.uaus.includes(u.id));

// Ändert sich das Ziel, kommt es mit Datum in S.einst.ziele. Nur hier, egal ob es vom Check-in, von Hand, vom Alter oder über „Rückgängig“ kommt.
function zielMerken() {
  const e = S.einst,
    l = Array.isArray(e.ziele) ? e.ziele : K.zieleAlt(e, S.check);
  e.ziele = e.ziel ? K.zieleDazu(l, e.ziel, e.modus, iso()) : l;
}
export async function sichere(k, v = S[k]) {
  if (k === 'einst') zielMerken();
  if (k !== 'aktiv') mSpeicher = null;
  if (k in STAMM && fremd()) {
    k = 'orte';
    v = S.orte;
  }
  try {
    await DB.schreibe(k, v);
    return true;
  } catch (e) {
    console.error(e);
    warnung('Speichern hat nicht geklappt. Ist der Handyspeicher voll? Mach gleich eine Sicherung in den Einstellungen.');
    return false;
  }
}
export const sichereW = w => {
  S.w.set(w.id, w);
  return sichere(`w:${w.id}`, w);
};
export const sichereF = d => {
  const t = S.f.get(d);
  if (t?.length) return sichere(`f:${d}`, t);
  S.f.delete(d);
  return loesche(`f:${d}`);
};
export const loesche = k =>
  DB.loesche(k).catch(e => {
    console.error(e);
    warnung('Löschen hat nicht geklappt. Schließ die App ganz und versuch es noch einmal.');
  });
export let spaeter;
export const aktivBald = () => {
  clearTimeout(spaeter);
  spaeter = setTimeout(() => sichere('aktiv'), 350);
};

export function uebernimm(m) {
  V.ortX = null;
  Object.assign(S, { einst: {}, aktiv: null });
  Object.assign(S, LEER(), { w: new Map(), f: new Map() });
  for (const [k, v] of m) {
    if (k.startsWith('w:')) S.w.set(v.id, v);
    else if (k.startsWith('f:')) S.f.set(k.slice(2), v);
    else if (k === 'einst') S.einst = { ...S.einst, ...v, weg: { ...(v.weg || {}) } };
    else if (k in STAMM) STAMM[k] = v;
    else if (k in S) S[k] = v;
  }
  S.suppl = SU.pruefe(S.suppl);
  S.pausen = PS.pruefe(S.pausen);
  S.einst.orte = O.pruefe(S.einst.orte);
  S.orte = Object.fromEntries(Object.entries(S.orte || {}).map(([k, v]) => [k, O.raum(v)]));
  S.einst.zeit = D.zeitOk(S.einst.zeit);
  S.einst.ss = S.einst.ss === true;
  S.freunde = FR.vomHandy(S.freunde);
  S.etappe = ET.pruefe(S.etappe);
  S.mahl = MA.mahlPruefe(S.mahl);
  S.einst.mzab = MA.zeitenPruefe(S.einst.mzab);
  uebungenNeu();
  // Bis Version 2.2 hatte der Zyklus eine eigene Woche Overreaching
  {
    const alt = !(S.zyk?.v >= 3);
    S.zyk = T.zyklusNeu(S.zyk);
    if (alt && m.size) sichere('zyk');
  }
  // Aus Version 1: neues Farbschema und Ziel als Modus
  if (!(S.einst.v >= 2)) {
    if (S.einst.farbe === 'kreide') S.einst.farbe = 'bunt';
    S.einst.modus ||= { mehr: 'aufbau', halten: 'halten', weniger: 'abnehmen' }[S.einst.person?.ziel] || 'reko';
    S.einst.v = 2;
    if (m.size) sichere('einst');
  }
  S.einst.ziele = Array.isArray(S.einst.ziele) ? K.zielePruefe(S.einst.ziele) : K.zieleAlt(S.einst, S.check);
  // Auch aus einer Sicherung: unter 18 kein Abnehmen, kein Ziel unter dem Minimum
  {
    const e = S.einst,
      z = e.ziel,
      p = e.person && { ...e.person, kg: kgJetzt() },
      g = L.umsatzTeile(p || {})?.grund,
      n = g && Math.ceil((L.istBaby(p) ? K.mindestens(p) : Math.min(g, K.mindestens(p))) / 10) * 10;
    if ((p?.alter < 18 || L.istBaby(p)) && e.modus === 'abnehmen') e.modus = 'halten';
    if (z?.kcal < n) e.ziel = { ...z, kcal: n, k: z.k + Math.round((n - z.kcal) / 4) };
  }
  // Bis Version 2.0 gab es statt der Schritte drei grobe Stufen
  if (S.einst.person?.alltag) {
    const { alltag, ...p } = S.einst.person;
    S.einst.person = { ...(alltag === 'gemischt' ? { schritte: 9500 } : alltag === 'schwer' ? { hart: true } : {}), ...p };
  }
  V.frisch = !m.size;
  if (!S.plan) {
    S.plan = {
      seit: iso(),
      tage: START_PLAN.tage.map(t => ({
        ...t,
        ueb: t.ueb.map(([id, s]) => {
          const u = U(id);
          return { id, s, von: u.von, bis: u.bis, p: u.pause };
        }),
      })),
    };
    sichere('plan');
  }
  // Bis Version 2.1.0 waren die Satzpausen kürzer
  if (!(S.einst.v >= 3)) {
    S.plan = pausenNeu(S.plan);
    S.einst.v = 3;
    if (m.size) {
      sichere('plan');
      sichere('einst');
    }
  }
  if (!(S.einst.v >= 4)) {
    if (S.einst.farbe === 'bunt') S.einst.farbe = 'blau';
    S.einst.v = 4;
    if (m.size) sichere('einst');
  }
  if (!(S.einst.v >= 5)) {
    S.einst.farbe = { gelb: 'orange', bunt: 'blau' }[S.einst.farbe] || S.einst.farbe;
    S.einst.v = 5;
    if (m.size) sichere('einst');
  } // Seit 3.2.0 gibt es acht Farben, jede in Abstufungen
  S.gut = JU.pruefe(S.gut);
  S.halb = K.halbPruefe(S.halb, iso());
  alterAnwenden(!!m.size);
  document.documentElement.dataset.farbe = S.einst.farbe;
  lichtAn(S.einst.licht || 'dunkel');
}
// Ein anderes Fenster hat gespeichert, hier ist aber noch ein Blatt offen: Essen, Trainings und Messwerte kommen sofort dazu, sonst überschreibt das Blatt sie. Der Rest folgt, wenn es zu ist.
// Ergebnis false: Das laufende Training hat sich geändert, dann passt das offene Blatt nicht mehr.
export function eintraegeNeu(m) {
  const teil = p => [...m].filter(([k]) => k.startsWith(p)),
    a = m.get('aktiv') || null,
    anders = a?.id !== S.aktiv?.id || (a?.letzt || 0) > (S.aktiv?.letzt || 0);
  if (anders && V.training && S.aktiv) return false;
  if (anders) S.aktiv = a;
  S.w = new Map(teil('w:').map(([, v]) => [v.id, v]));
  S.f = new Map(teil('f:').map(([k, v]) => [k.slice(2), v]));
  for (const k of ['kg', 'kfa', 'akt']) if (m.has(k)) S[k] = m.get(k);
  mSpeicher = null;
  return true;
}
// Hebt nur Pausen an, die noch auf dem früheren Vorgabewert stehen. Von Hand geänderte bleiben.
export const pausenNeu = plan => ({
  ...plan,
  tage: plan.tage.map(t => ({ ...t, ueb: t.ueb.map(x => (x.p > 0 && x.p === U(x.id).pauseAlt ? { ...x, p: U(x.id).pause } : x)) })),
});

/* ==================== Meldungen und Rückfragen ==================== */
let toastUhr,
  toastSeit = 0,
  tippSeit = 0;
export let zuruecknehmen = null;
const toastEl = $('#toast');
export const rueckgaengigWeg = () => {
  zuruecknehmen = null;
};
export const toastZeigen = () => {
  const o = $('#blatt').open ? $('#blatt') : document.body;
  if (toastEl.parentNode !== o || toastEl !== o.lastElementChild) o.append(toastEl);
  toastEl.style.setProperty('--fuss', `${$('#blatt > footer')?.offsetHeight || 0}px`);
};
export const toastWeg = () => {
  clearTimeout(toastUhr);
  zuruecknehmen = null;
  toastEl.hidden = true;
};
export function toastNeu(html, art = '') {
  const el = toastEl;
  clearTimeout(toastUhr);
  el.className = art;
  el.style.transform = el.style.opacity = '';
  el.innerHTML = html;
  el.hidden = false;
  toastSeit = performance.now();
  toastZeigen();
}
// Hat das Speichern nicht geklappt, darf „eingetragen“ gleich danach die Warnung nicht verdecken
let gewarnt = -1e4;
function warnung(t) {
  gewarnt = -1e4;
  toast(t);
  gewarnt = performance.now();
}
export function toast(t, undo) {
  if (performance.now() - gewarnt < 1500) return;
  zuruecknehmen = undo || null;
  toastNeu(`<span>${esc(t)}</span>${undo ? '<button data-a="undo">Rückgängig</button>' : ''}`);
  toastUhr = setTimeout(toastWeg, undo ? 6000 : 3500);
}
// Wer weitergeht, braucht die Meldung von eben nicht mehr. Sonst liegt sie im nächsten Blatt genau auf dem Knopf, den man dort sucht.
// Eine, die derselbe Tipp gerade erst ausgelöst hat, bleibt. Der Hinweis auf eine neue Version auch, der wartet nur, bis das Blatt wieder zu ist.
export const toastAlt = () => {
  if (!toastEl.hidden && toastSeit < tippSeit && !toastEl.classList.contains('neu')) toastWeg();
};
['pointerdown', 'click', 'keydown'].forEach(k =>
  document.addEventListener(
    k,
    () => {
      tippSeit = performance.now();
    },
    true
  )
);
wegwischen(toastEl, () => {
  clearTimeout(toastUhr);
  zuruecknehmen = null;
  toastUhr = setTimeout(toastWeg, 220);
});
export function frage(titel, text, ja, art = '', zwei = '') {
  // Antwort: true, false oder 'zwei' für den zweiten Weg
  if (/lösch|verwerf|ersetz/i.test(ja)) art += ' rot';
  return new Promise(ok => {
    const d = $('#frage');
    d.innerHTML = `<h2 id="frage-titel">${esc(titel)}</h2><p>${esc(text)}</p>${
      zwei
        ? `<div class="stapel"><button class="knopf ${art}" data-ja>${esc(ja)}</button><button class="knopf zwei" data-zwei>${esc(zwei)}</button><button class="knopf leer" data-nein>Abbrechen</button></div>`
        : `<div class="paar"><button class="knopf zwei" data-nein>Abbrechen</button><button class="knopf ${art}" data-ja>${esc(ja)}</button></div>`
    }`;
    const zu = v => {
      d.onclick = d.oncancel = null;
      if (d.open) d.close();
      V.bild++;
      ok(v);
    };
    d.onclick = e => {
      if (e.target.closest('[data-ja]')) zu(true);
      else if (e.target.closest('[data-zwei]')) zu('zwei');
      else if (e.target.closest('[data-nein]') || e.target === d) zu(false);
    };
    d.oncancel = e => {
      e.preventDefault();
      zu(false);
    };
    d.showModal();
    V.bild++;
  });
}

export const kgJetzt = () => L.glatt(S.kg).at(-1)?.m ?? S.einst.person?.kg;

export let mSpeicher = null;
export const momentumMerken = x => {
  mSpeicher = x;
};

/* ---------- Mehrere Standorte ---------- */
export const bisherige = () =>
  alleW()
    .filter(w => w.ende && !w.start0)
    .sort((a, b) => (a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : (b.start || 0) - (a.start || 0)));
export const ortVerteilung = () =>
  S.einst.orte.l
    .map(x => [ortHeisst(x.id), bisherige().filter(w => O.vonW(w, S.einst.orte) === x.id).length])
    .filter(([, n]) => n)
    .map(([t, n]) => `${esc(t)}: ${n}`)
    .join(', ');
export const ortFertig = () => {
  mSpeicher = null;
  return Promise.all([sichere('einst'), sichere('orte')]);
};
export const ortKnopf = (id, x = '') =>
  `<button class="chip ortchip" data-a="ort-auf" ${x}>${esc(ortHeisst(id))}${sym('runter', 's')}</button>`;

// Ohne eigene Angabe zählen die Trainingstage aus dem Plan
export const geuebt = () => (S.plan.wunsch ? S.plan.wunsch.stufe === 'geuebt' : alleW().filter(w => w.ende && !w.start0).length >= 50);
export const persVoll = p => p && { ...p, sport: p.sport ?? S.plan.tage.length, geuebt: geuebt() };

/* ==================== Kinder und Jugendliche ==================== */
// Die Regeln und Gründe stehen in jung.js. 0 erwachsen oder unbekannt, 1 mit 16 und 17, 2 unter 16
export const jugend = () => JU.stufe(S.einst.person?.alter),
  ohneKcal = p => JU.ohneKcal(p ? { ...S.einst, person: p } : S.einst),
  planAlter = () => V.pl?.ich?.alter ?? S.einst.person?.alter;
// Unter 18 nie ein Defizit, egal woher das Ziel kommt: aus einer Sicherung, aus der Zeit vor der Altersangabe oder nach einem falschen Alter. Dann hebt die App es an.
export function jungGenug(e) {
  const p = e.person,
    z = e.ziel;
  if (!z || !JU.stufe(p?.alter)) return e;
  const kg = Math.min(kgJetzt() || Infinity, p.kg || Infinity),
    n = K.mindestens(persVoll({ ...p, kg: kg < Infinity ? kg : undefined }));
  return z.kcal >= n ? e : { ...e, ziel: { ...z, kcal: n, k: (z.k || 0) + Math.round((n - (z.kcal || 0)) / 4) } };
}
// Stellt Plan, Wochenphasen und Kalorienziel auf das Alter ein und beim Älterwerden wieder zurück. Bei Erwachsenen ändert sich nichts.
export function alterAnwenden(merken = true) {
  const a = S.einst.person?.alter,
    neu = { einst: jungGenug(JU.einst(S.einst, iso())), zyk: JU.zyklus(S.zyk, a), plan: jugend() === 2 ? JU.plan(S.plan, U) : S.plan };
  for (const k in neu)
    if (JSON.stringify(neu[k]) !== JSON.stringify(S[k])) {
      S[k] = neu[k];
      if (merken) sichere(k);
    }
}
