import * as L from './logik.js';
import * as DB from './speicher.js';
import * as G from './geraet.js';
import * as B from './bild.js';
import { runterwischen } from './wischen.js';
import { iso, $, $$, sym, S, V, TABS, A, I, W, BL, H } from './zustand.js';
import {
  alleW,
  sichere,
  spaeter,
  uebernimm,
  eintraegeNeu,
  zuruecknehmen,
  rueckgaengigWeg,
  toastWeg,
  toastNeu,
  toast,
  jugend,
} from './daten.js';
import { inselSeite, figurBilder } from './bausteine.js';
import { fokusAn } from './vorschlag.js';
import { essenLaden } from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, alleZu, neuzeichnen, hinweisWeg, rettung } from './zeichnen.js';
import './seite-koerper.js';
import './seite-jung.js';
import './seite-kalorien.js';
import { gescannt, kameraStopp } from './lebensmittel.js';
import { essen } from './seite-essen.js';
import { supplLage, supplBild, supplSpaeter, supplSichern, supplEigenes } from './seite-suppl.js';
import { coach } from './seite-coach.js';
import { rezWeg } from './seite-rezepte.js';
import './einfuegen.js';
import './seite-geraete.js';
import { laufUhr } from './seite-planer.js';
import { uhrTakt, pauseMerken, pauseZeigen, wachbleiben, uhrEl, uhrSek, uhrHell, uhrZeigen, uhrTipp, uhrWeg } from './pausenuhr.js';
import { planAnsicht } from './seite-plan.js';
import { vorabSpaet } from './hantel.js';
import './seite-auszeit.js';
import { rbMelden, verlaufAnsicht } from './seite-verlauf.js';
import './seite-krafttest.js';
import './seite-satz.js';
import { gleite, wischStart } from './wischleisten.js';
import { fokusPasst } from './seite-uebung.js';
import './seite-training.js';
import './seite-abschluss.js';
import './seite-wechsel.js';
import { heute, restNeu } from './seite-heute.js';
import { freundeSeite, ausLink, linkZeigen } from './seite-freunde.js';
import { melden } from './abgleich.js';
import './seite-einstellungen.js';

const VERSION = '3.4.1';
V.version = VERSION;

/* ==================== Handy quer, Uhr und andere Ereignisse ==================== */
inselSeite();
addEventListener('resize', inselSeite);
screen.orientation?.addEventListener?.('change', inselSeite);

addEventListener('pagehide', () => {
  if (vorabSpaet) sichere('plan');
});

// Die ganze Fläche stoppt, auch wenn der Finger beim Tippen verrutscht. Es zählt der Moment, in dem er aufkommt.
uhrEl.addEventListener('pointerdown', e => {
  if (V.uhr) V.uhr.druck = e.target.closest('.uflaeche') ? Date.now() : 0;
});
uhrEl.addEventListener('pointerup', e => {
  if (V.uhr?.druck) uhrTipp(V.uhr.druck, e);
});
uhrEl.addEventListener('cancel', e => {
  e.preventDefault();
  uhrWeg(e);
});
document.addEventListener('visibilitychange', () => {
  if (!V.uhr) return;
  if (document.hidden) clearTimeout(uhrSek);
  else {
    uhrHell(true);
    uhrZeigen();
  }
});

document.addEventListener('touchstart', () => {}, { passive: true }); // Erst damit zeigt Safari auf dem iPhone gedrückte Knöpfe (:active)

/* ==================== Die sechs Bereiche ==================== */
Object.assign(TABS, {
  heute: ['Heute', 'hantel', heute],
  plan: ['Plan', 'kalender', planAnsicht],
  essen: ['Essen', 'besteck', essen],
  verlauf: ['Verlauf', 'verlauf', verlaufAnsicht],
  freunde: ['Freunde', 'freunde', freundeSeite],
  coach: ['Coach', 'blase', coach],
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  undo: () => {
    zuruecknehmen?.();
    toastWeg();
  },
  zu: () => {
    const { typ } = V.blatt.at(-1) || {};
    if (typ === 'planer' && V.frisch) return A['plan-spaeter']();
    if (typ === 'uebneu') V.uneu = null;
    if (typ === 'rezept') rezWeg();
    zu();
    zeichne();
  },
  tab: ({ w }) => {
    if (w === 'essen' && V.tab !== 'essen') {
      V.etag = iso();
      V.em = null;
      V.estufe = 'w';
    }
    if (w === V.tab) {
      if (w === 'heute' && (V.wahl || V.hm)) {
        V.wahl = V.hm = V.htag = null;
        zeichne();
      }
      scrollTo(0, 0);
      return;
    }
    V.tab = w;
    V.vfrei = V.voff = V.pueb = null;
    V.supplda = '';
    V.auf = {};
    zeichne(true);
    if (w === 'freunde') linkZeigen();
  },
  blatt: ({ w, id }) => {
    if (w === 'bereich') V.ber = null;
    if (w === 'wiegen') V.kgneu = null;
    if (w === 'ziel') {
      V.pers = null;
      V.zielneu = V.zielwahl = null;
    }
    if (w === 'uebneu') V.uneu = null;
    if (w === 'aktiv') V.akt = null;
    if (w === 'mzzeiten') V.mzt = null;
    if (w === 'planer') V.pl = null;
    if (w === 'startwerte') V.start = {};
    if (w === 'tagplan') V.planoffen = null;
    oeffne(w, { id });
  },
  klappe: ({ k, kurz }, el) => {
    const auf = el.getAttribute('aria-expanded') !== 'true';
    el.setAttribute('aria-expanded', auf);
    (document.getElementById(el.getAttribute('aria-controls')) || el.nextElementSibling).hidden = !auf;
    if (kurz) V.auf[k] = auf;
    else {
      S.einst.auf = { ...(typeof S.einst.auf === 'object' ? S.einst.auf : {}), [k]: auf ? 1 : 0 };
      sichere('einst');
    }
    if (auf) figurBilder();
  },
  neuladen: () => location.reload(),
  ansehen: () => {
    DB.nurLesen();
    V.nur = true;
    V.not = false;
    uebernimm(new Map());
    zeichne(true);
    essenLaden();
    toast('Nur zum Ansehen: Was du jetzt einträgst, wird nicht gespeichert.');
  },
  trotzdem: () => {
    sessionStorage.setItem('browser', '1');
    los();
  },
});

/* ==================== Supplemente ==================== */
document.addEventListener('submit', e => {
  if (e.target.dataset.f === 'suppl') {
    e.preventDefault();
    supplEigenes();
  }
});
// Zurück in der App: Ist inzwischen eine Uhrzeit erreicht, rückt die Tafel nach oben. Im Hintergrund läuft dafür nichts.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (supplSpaeter) supplSichern();
  } else if (V.tab === 'heute' && !(V.training && S.aktiv) && S.suppl.l.length && supplBild !== supplLage()) zeichne();
});

/* ==================== Antippen, Eingaben und Tastatur ==================== */
// Wer doppelt tippt, trifft beim zweiten Mal oft, was gerade erst dort erschienen ist: unter „Fertig“ die Leiste, unter dem Kreuz die Einstellungen, neben einer Rückfrage den Rand.
// Der zweite Tipp mit dem Finger an derselben Stelle zählt nicht, wenn dort jetzt etwas anderes liegt oder ein Blatt auf- oder zugegangen ist (V.bild). Zweimal Plus oder zwei Ziffern gehen weiter.
let finger = false,
  erster = { t: -1e4 };
const kennung = el => JSON.stringify(el?.closest('[data-a]')?.dataset || 0);
const daneben = e =>
  finger &&
  erster.finger &&
  (e.type !== 'click' || e.detail > 0) &&
  e.timeStamp - erster.t < 350 &&
  Math.hypot(e.clientX - erster.x, e.clientY - erster.y) < 30 &&
  (V.bild !== erster.bild || kennung(document.elementFromPoint(erster.x, erster.y)) !== erster.k);
document.addEventListener(
  'pointerdown',
  e => {
    finger = e.pointerType === 'touch';
  },
  true
);
document.addEventListener(
  'pointerdown',
  e => {
    if (e.target.closest?.('[data-a=scannen]')) import('./scanner.js').then(m => m.vorbereiten()).catch(() => {});
  },
  { capture: true, passive: true }
);
['mousedown', 'click'].forEach(k =>
  document.addEventListener(
    k,
    e => {
      if (daneben(e)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      } else if (k === 'click')
        erster = { finger: finger && e.detail > 0, t: e.timeStamp, x: e.clientX, y: e.clientY, bild: V.bild, k: kennung(e.target) };
    },
    true
  )
);
// Doppeltes Antippen trägt nicht doppelt ein und speichert nur einmal. Mit dem Finger löscht es auch nicht gleich noch das, was nachrückt, und klappt oder hakt nichts sofort wieder um.
const EINMAL = [
  'mport-ok',
  'rez-ok',
  'rest-dazu',
  'eplan-essen',
  'mahl-dazu',
  'imp-ok',
  'wiegestern',
  'menge-ok',
  'speichern-training',
  'pl-ok',
  'nachholen',
  'starten',
];
let tipp = ['', 0, ''];
const nochmal = (el, a, k, ms, finger) =>
  EINMAL.includes(a)
    ? tipp[0] === k && ms < 700
    : finger && (/-weg$/.test(a) ? tipp[2] === a && ms < 450 : tipp[0] === k && ms < 350 && el.matches('[aria-pressed], [aria-expanded]'));
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!V.blatt.length) {
    V.knopf = el;
    V.vor = null;
  }
  if (!el || el.disabled) return;
  const { a } = el.dataset,
    k = kennung(el);
  if (nochmal(el, a, k, e.timeStamp - tipp[1], finger && e.detail > 0)) return;
  tipp = [k, e.timeStamp, a];
  A[a]?.(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const i = e.target.dataset?.i;
  if (i in I) I[i](e.target.value, e.target.dataset, e.target);
});
// Regler: Antippen und Ziehen an jeder Stelle, nicht nur am Knopf. k ist der halbe Knopf, u der kleinste Wert.
let regVor = null;
const regler = e => {
  const f = e.target;
  if (f.type !== 'range' || !(e.type === 'pointerdown' || e.buttons) || daneben(e)) return;
  if (e.type === 'pointerdown') regVor = f.value;
  const q = f.getBoundingClientRect(),
    k = f.className === 'kfaregler' ? 17 : 15,
    u = Number(f.min),
    v = u + Math.round(Math.max(0, Math.min(1, (e.clientX - q.left - k) / (q.width - 2 * k))) * (Number(f.max) - u));
  if (v !== Number(f.value)) {
    f.value = v;
    f.dispatchEvent(new Event('input', { bubbles: true }));
  }
};
document.addEventListener('pointerdown', regler);
document.addEventListener('pointermove', regler);
document.addEventListener('pointercancel', e => {
  const f = e.target;
  if (f.type === 'range' && regVor != null && f.value !== regVor) {
    f.value = regVor;
    f.dispatchEvent(new Event('input', { bubbles: true }));
  }
  regVor = null;
}); // Der Finger wollte nur scrollen

document.addEventListener('change', e => {
  const i = e.target.dataset?.i;
  if (i in W) W[i](e.target);
});
document.addEventListener('focusin', e => {
  if (e.target.dataset?.i === 'satz') e.target.select();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.dataset.f === 'code') {
    const c = (V.blatt.at(-1).code || '').replace(/\D/g, '');
    if (L.eanOk(c)) {
      kameraStopp();
      gescannt(c.length === 12 ? `0${c}` : c);
    } else toast('Diese Nummer ist kein gültiger Barcode. Prüf die Ziffern.');
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.type === 'search') return e.target.blur();
  if (V.blatt.at(-1)?.typ !== 'menge' || $('#frage').open || e.metaKey || e.ctrlKey) return;
  if (/^[0-9]$/.test(e.key)) A.ziffer({ w: e.key });
  else if (e.key === ',' || e.key === '.') A.ziffer({ w: ',' });
  else if (e.key === 'Backspace') A.ziffer({ w: 'x' });
  else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') A['menge-ok']();
});
$('#blatt').addEventListener('cancel', e => {
  e.preventDefault();
  A.zu();
});
const zeiger = e => {
  const d = e.target.closest?.('[data-diagramm]');
  if (d && (e.type !== 'pointermove' || e.buttons || e.pointerType === 'mouse')) B.ablesen(d, e.clientX);
};
document.addEventListener('pointerdown', zeiger);
document.addEventListener('pointermove', zeiger);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearTimeout(spaeter);
    if (S.aktiv) {
      pauseMerken();
      sichere('aktiv');
    }
    clearTimeout(uhrTakt);
  } else {
    nachladen();
    pauseZeigen();
    wachbleiben();
    tagWechsel(true);
    mitternacht();
  }
});
// Ein neuer Tag hat begonnen. Wer zurückkommt (alles), sieht überall heute. Bleibt die App über Mitternacht offen, wandert nur mit, was auf heute stand.
function tagWechsel(alles) {
  const alt = tagJetzt;
  if (alt === iso()) return;
  tagJetzt = iso();
  const neu = (k, f) => {
    if (alles || V[k] === f(alt)) V[k] = f(tagJetzt);
  };
  neu('tag', d => d);
  neu('etag', d => d);
  neu('woche', L.montag);
  neu('monat', d => d.slice(0, 7));
  neu('pwt', L.wtag);
  if (V.menge && !V.menge.id && V.menge.d === alt) V.menge.d = tagJetzt;
  zeichne();
  if (V.blatt.length) blatt(['fcode', 'fdazu', 'scanner'].includes(V.blatt.at(-1).typ)); // Karte und Kamera starten nur mit true neu
}
let nachts;
function mitternacht() {
  clearTimeout(nachts);
  if (document.hidden) return;
  nachts = setTimeout(
    () => {
      if (!document.activeElement?.matches('input, textarea')) tagWechsel(); // Wer gerade tippt, wird nicht gestört. Dann wechselt der Tag beim nächsten Tipp.
      mitternacht();
    },
    new Date().setHours(24, 0, 1, 0) - Date.now()
  );
}
document.addEventListener('click', () => tagWechsel(), true);
// Hat ein anderes Fenster gespeichert, hier neu laden. Sonst überschreibt dieses die Einträge mit seinem alten Stand
let veraltet = false;
const nachladen = async () => {
  if (!veraltet || document.hidden || V.not) return;
  try {
    const m = await DB.alles();
    if (V.blatt.length && eintraegeNeu(m)) return; // veraltet bleibt stehen, nach dem Schließen kommt der Rest
    veraltet = false;
    uebernimm(m);
    if (V.blatt.length) alleZu();
    zeichne();
  } catch (e) {
    console.error(e);
  }
};
DB.beiAenderung(() => {
  veraltet = true;
  nachladen();
});
addEventListener('focus', nachladen);
let br = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== br) {
    br = innerWidth;
    if (V.tab === 'verlauf') zeichne();
  }
});

document.addEventListener('visibilitychange', laufUhr);

/* ==================== Supersatz und Wischen ==================== */
document.addEventListener('click', gleite);
wischStart();
// Nach dem Sprung zur anderen Übung liegt unter dem Finger etwas anderes. Ein doppelter Tipp darf dort nichts auslösen.
document.addEventListener(
  'click',
  e => {
    if (V.sprung && e.timeStamp - V.sprung < 350 && e.target.closest('#inhalt')) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true
);

addEventListener('resize', () => fokusPasst());
runterwischen($('#inhalt'), {
  an: () => fokusAn() && !V.blatt.length && !$('#inhalt').classList.contains('eng'),
  nicht: 'input',
  rolle: '.finfo.voll',
  weg: () => A['ueb-zu'](),
});

/* ==================== Start ==================== */
let tagJetzt = iso();
function installHinweis() {
  $('#leiste').hidden = true;
  $('#inhalt').innerHTML =
    `<div class="stapel" style="padding-top:6vh"><h1>Leg Training auf deinen Home-Bildschirm</h1><p class="leise">Erst danach eintragen. Der Browser und die App auf dem Home-Bildschirm haben getrennte Speicher.</p></div>${installSchritte()}${ausLink() ? '<p class="hinweis" style="margin-top:16px">Du hast den Code eines Freundes geöffnet. Öffne danach die App und tippe auf Freunde, Hinzufügen, Nachricht einfügen.</p>' : ''}<button class="knopf leer" data-a="trotzdem">Nur im Browser ansehen</button>`;
}

/* ---------- Je nach Handy: Installieren und Zurück-Taste, siehe geraet.js ---------- */
const installSchritte = () => `<ol class="schritte" style="margin-top:26px">${G.SCHRITTE.map(x => `<li>${x}</li>`).join('')}</ol>`,
  ortName = G.IOS ? 'Home-Bildschirm' : 'Startbildschirm';
// Nur im Browser: auf Android einmal oben auf der Startseite, sonst in den Einstellungen. In der App vom Startbildschirm kommt beides nie.
if (!G.INSTALLIERT) {
  const start = TABS.heute[2],
    einst = BL.einstellungen;
  TABS.heute[2] = () =>
    (G.ANDROID && !S.einst.weg.inst && !(V.training && S.aktiv)
      ? `<section class="inst"><img src="icon-192.png" alt="" width="44" height="44"><p><b>Training als App</b><span class="leise">Öffnet sich wie jede andere, auch ohne Internet</span></p><button class="rund" data-a="weglassen" data-w="inst" aria-label="Hinweis schließen">${sym('kreuz', 's')}</button><button class="knopf kl" data-a="inst">Installieren</button></section>`
      : '') + start();
  BL.einstellungen = () => {
    const b = einst();
    return G.ANDROID || G.IOS || G.angeboten()
      ? {
          ...b,
          r: `<button class="tafel zeile" style="margin-bottom:16px" data-a="inst"><span><b>Training als App</b><br><span class="leise klein">Auf den ${ortName} legen</span></span>${sym('weiter', 's')}</button>${b.r}`,
        }
      : b;
  };
}
BL.inst = () => ({
  t: 'Training als App',
  r: `<p>Leg Training auf deinen ${ortName}. Dann öffnet es sich wie jede andere App, auch ohne Internet.</p>${installSchritte()}<p class="leise">${
    G.IOS
      ? 'Mach vorher eine Sicherung und spiel sie danach dort ein. Der Browser und die App haben getrennte Speicher.'
      : 'Deine Einträge bleiben dabei erhalten.'
  }</p>`,
  f: '<button class="knopf zwei" data-a="zu">Schließen</button>',
});
A.inst = () => (G.angeboten() ? G.installieren() : oeffne('inst'));
G.beiInstalliert(() => {
  hinweisWeg('inst');
  navigator.storage?.persist?.().catch(() => {});
  if (V.blatt.at(-1)?.typ === 'inst') zu();
  neuzeichnen();
  toast('Training liegt jetzt auf deinem Startbildschirm');
});
// So viele Schritte sind es mit „Zurück“ bis zur Startseite: Rückfrage, Uhr, jedes Blatt, jeder Schritt beim Einrichten, das Training oder ein anderer Bereich
const rueckfrage = $('#frage'),
  plWeit = () => (V.blatt.at(-1)?.typ === 'planer' ? Math.max(0, $$('#blatt .plschritte .an').length - 1) : 0);
const tiefe = () =>
  (rueckfrage.open ? 1 : 0) + (V.uhr ? 1 : 0) + V.blatt.length + plWeit() + ((V.training && S.aktiv) || V.tab !== 'heute' ? 1 : 0);
function schrittZurueck() {
  const d = rueckfrage.open ? rueckfrage : V.uhr ? uhrEl : null;
  if (d) return d.dispatchEvent(new Event('cancel', { cancelable: true }));
  if (plWeit()) A['pl-schritt']({ r: '-1' });
  else if (V.blatt.length) A.zu();
  else if (V.training && S.aktiv) A.pausieren();
  else {
    V.tab = 'heute';
    zeichne(true);
  }
}
G.zurueckTaste({ tiefe, schritt: schrittZurueck, flaechen: [$('#inhalt'), $('#blatt'), rueckfrage, uhrEl] });
G.tastatur();
// Hat der Browser das Blatt selbst geschlossen (zweimal Escape oder Zurück ohne Tipp dazwischen), kommt das Blatt darunter wieder
$('#blatt').addEventListener('close', () => {
  if (V.blatt.length && !$('#blatt').open) blatt(true);
});
async function los() {
  try {
    uebernimm(await DB.alles());
    zeichne(true);
  } catch (e) {
    console.error(e);
    return rettung();
  }
  if (
    !S.einst.weg.start &&
    !S.einst.weg.planer &&
    !S.einst.ziel &&
    !S.plan.wunsch &&
    !S.aktiv &&
    !alleW().length &&
    !S.f.size &&
    !S.kg.length
  )
    V.frisch = true;
  if (V.frisch) oeffne('planer');
  else if (!S.einst.bereich && !S.einst.weg.bereich && S.plan.tage.length && !S.aktiv && jugend() !== 2) {
    S.einst.weg.bereich = 1;
    sichere('einst');
    oeffne('bereich');
  }
  essenLaden().then(restNeu);
  linkZeigen();
  melden();
  if (!V.blatt.length) setTimeout(rbMelden, 700);
  navigator.storage?.persist?.().catch(() => {});
  try {
    if (sessionStorage.getItem('geladen')) {
      sessionStorage.removeItem('geladen');
      toast(`Du hast jetzt Version ${VERSION}.`);
    }
  } catch {
    /* ohne Bestätigung */
  }
}
mitternacht();
// Ein Link von einem Freund, siehe seite-freunde.js
ausLink();
addEventListener('hashchange', () => {
  if (ausLink()) linkZeigen();
});
if (G.IOS && !G.INSTALLIERT && !sessionStorage.getItem('browser')) installHinweis();
else los();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Übernimmt eine neue Fassung, während die App offen ist, kommt der Hinweis. Beim allerersten Öffnen war vorher keine da.
  const sw = navigator.serviceWorker;
  if (sw.controller) sw.addEventListener('controllerchange', neueVersion);
  sw.register('sw.js').catch(e => console.warn(e));
}
function neueVersion() {
  V.neuDa = true;
  rueckgaengigWeg();
  toastNeu('<span>Eine neue Version ist da.</span><button data-a="neuladen">Neu laden</button>', 'neu');
}

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { nachladen });
