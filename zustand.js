// Gemeinsamer Zustand: S wird gespeichert, V gilt nur für die Anzeige. Dazu kleine Helfer, die alle Seiten brauchen.
// A (Knöpfe), BL (Blätter), I (Eingaben), W (Auswahl) und TABS sind hier leer. Jede Seite trägt ihre Einträge selbst ein.
// H sind Haken: Funktionen aus späteren Dateien, die zeichnen.js aufruft. So importiert sich nichts im Kreis.
import * as L from './logik.js';
import * as B from './bild.js';
import * as SU from './suppl.js';
import * as T from './steigerung.js';
import * as FR from './freunde.js';

// Sammelobjekte, gefüllt von den einzelnen Seiten
export const A = {},
  BL = {},
  I = {},
  W = {},
  TABS = {},
  H = {};

export const { iso, fmt, zahl } = L;
export const $ = (s, w = document) => w.querySelector(s),
  $$ = (s, w = document) => [...w.querySelectorAll(s)];
export const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const neuId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const sym = B.symbol,
  mehrzahl = (n, e, m) => `${fmt(n, 1)} ${n === 1 ? e : m}`;
export const tonnen = (kg, x = '') => {
  const t = fmt(kg / 1000, 1);
  return kg >= 50 ? `, <span class="ganz">${t} ${t === '1' ? 'Tonne' : 'Tonnen'}</span>${x}` : '';
};

/* ==================== Zustand und Speicher ==================== */
// Dunkel, hell oder wie das iPhone. Die Wahl liegt auch im localStorage, damit es beim Öffnen nicht erst schwarz aufblitzt.
const hellSys = matchMedia('(prefers-color-scheme: light)');
export function lichtAn(w) {
  const hell = w === 'hell' || (w === 'auto' && hellSys.matches),
    d = document.documentElement.dataset;
  if (hell) d.licht = 'hell';
  else delete d.licht;
  $('meta[name=theme-color]').content = hell ? '#f2f2f7' : '#000000';
  try {
    localStorage.setItem('licht', w);
  } catch {
    /* dann eben ohne */
  }
}
try {
  lichtAn(localStorage.getItem('licht') || 'dunkel');
} catch {
  /* dunkel */
}
hellSys.addEventListener('change', () => lichtAn(S.einst.licht || 'dunkel'));
export const LEER = () => ({
  einst: {
    farbe: 'blau',
    ton: true,
    wach: false,
    ziel: null,
    modus: null,
    auto: true,
    person: null,
    sicherung: null,
    weg: {},
    zeit: 0,
    ss: false,
  }, // zeit: Minuten je Training, 0 heißt egal
  freunde: FR.leer(), // eigenes Profil und Stände der Freunde, siehe freunde.js
  etappe: null, // Wunschgewicht mit Etappen, siehe etappen.js
  plan: null,
  versch: {},
  kg: [],
  eigen: [],
  off: {},
  mahl: [],
  eplan: null,
  ueig: [],
  unotiz: {},
  uaus: [],
  aktiv: null,
  merk: {},
  suppl: SU.leer(),
  pausen: [],
  gut: {},
  halb: {}, // halb: Antworten auf „Hast du alles eingetragen?“, siehe kalorien.js
  akt: [],
  soll: [],
  zyk: { ...T.ZYKLUS0 },
  orte: {},
  gew: {},
  kfa: [],
  check: null,
  verb: null,
});
export const S = { ...LEER(), w: new Map(), f: new Map() };
export const V = {
  tab: 'heute',
  plan: 'kalender',
  monat: iso().slice(0, 7),
  tag: iso(),
  essen: 'tagebuch',
  etag: iso(),
  pwt: L.wtag(iso()),
  verlauf: 'momentum',
  spanne: '3m',
  woche: L.montag(iso()),
  offen: null,
  training: false,
  blatt: [],
  timer: null,
  gsuche: '',
  ggruppe: 'plan',
  auf: {},
  bild: 0,
};
