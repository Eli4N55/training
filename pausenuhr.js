// Satzpause, Uhr für Übungen auf Zeit, Töne und die feste Leiste unten im Training
import * as G from './geraet.js';
import * as AB from './ablauf.js';
import * as SZ from './stoppuhr.js';
import { $, $$, esc, S, V, A, W, H } from './zustand.js';
import { U, sichere, toast } from './daten.js';
import { uhrzeit } from './bausteine.js';
import { zeichne } from './zeichnen.js';

/* ==================== Satzpause und Uhr ==================== */
/* Pausenuhr: rechnet mit der Uhrzeit, läuft also auch nach dem Sperren richtig weiter */
export let uhrTakt;
let ton, tonUhr;
// Ein offener Ton-Kontext weckt das Gerät ständig, auch wenn nichts zu hören ist. Darum läuft er nur kurz beim Antippen (Freigabe auf dem iPhone) und beim Piepen.
const tonAn = (ms, f) => {
  clearTimeout(tonUhr);
  ton
    .resume()
    .then(() => {
      f?.();
      clearTimeout(tonUhr);
      tonUhr = setTimeout(() => ton?.suspend().catch(() => {}), ms);
    })
    .catch(() => {});
};
export const pauseStart = (s, x) => {
  if (s && !S.aktiv.nach && !S.aktiv.bearb) pauseAb(Date.now() + s * 1000, x);
};
// Lädt das iPhone die App in der Pause neu, läuft sie danach richtig weiter. Darum stehen beim laufenden Training ihr Ende (pe) und der Satz davor (px: Übung, Satz).
export const pauseMerken = () => {
  const a = S.aktiv,
    z = V.timer;
  if (!a || (!z && !V.training)) return; // Nach dem Neuladen und vor „Weiter“ läuft die gemerkte Pause noch
  delete a.px;
  if (z && !z.um) {
    a.pe = z.ende;
    const n = a.ueb.findIndex(e => e.saetze.includes(z.x));
    if (n >= 0) a.px = [n, a.ueb[n].saetze.indexOf(z.x)];
  } else delete a.pe;
};
// x: der Satz davor. Ist er wieder offen, endet die Pause
export function pauseAb(ende, x) {
  V.timer = { ende, x, lang: ende - Date.now() };
  if (S.einst.ton) {
    try {
      ton ||= new (window.AudioContext || window.webkitAudioContext)();
      tonAn(300);
    } catch {
      ton = null;
    }
  }
  pauseZeigen();
}
export function pauseZeigen() {
  const el = $('#pause');
  clearTimeout(uhrTakt);
  if (!V.training || !S.aktiv) {
    el.hidden = true;
    return;
  }
  if (!S.aktiv.ueb.some(AB.offen)) V.timer = null;
  const z = V.timer;
  if (z && z.ende - Date.now() > z.lang) z.ende = Date.now() + z.lang; // Die Uhr vom Handy wurde zurückgestellt
  const rest = z ? z.ende - Date.now() : 0,
    r = Math.ceil(rest / 1000);
  if (z && r <= 0 && !z.um) {
    z.um = true;
    z.weg = Date.now() + 15000;
    z.spaet = r > -3 ? 0 : -r;
    if (r > -3) {
      piep();
      sag(`Pause vorbei. ${dranText()}`);
    }
  }
  if (z?.um && (Date.now() >= z.weg || r < -900)) V.timer = null;
  leisteZeigen(el, V.timer ? (z.um ? 'um' : 'laeuft') : '', r);
  // Nur aufwachen, wenn sich die Anzeige ändert: zur nächsten Sekunde, am Ende einmal zum Ausblenden. Ohne Pause läuft hier nichts.
  if (V.timer && !document.hidden) uhrTakt = setTimeout(pauseZeigen, z.um ? z.weg - Date.now() : rest - (r - 1) * 1000);
}
function piep(l) {
  // Ohne Angabe ist es das Ende der Pause: Dann vibriert das Handy auch, wenn es das kann
  if (!S.einst.ton) return;
  if (!l) G.vibriere();
  if (!ton) return;
  tonAn(1200, () =>
    (l || [0, 0.22, 0.44]).forEach(t => {
      const o = ton.createOscillator(),
        g = ton.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.35, ton.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ton.currentTime + t + 0.18);
      o.connect(g).connect(ton.destination);
      o.start(ton.currentTime + t);
      o.stop(ton.currentTime + t + 0.2);
    })
  );
}
let sperre = null;
export async function wachbleiben() {
  if (sperre?.released) sperre = null;
  try {
    if (S.einst.wach && V.training && S.aktiv && !document.hidden) sperre ||= await navigator.wakeLock?.request('screen');
    else {
      await sperre?.release();
      sperre = null;
    }
  } catch {
    sperre = null;
  }
}

/* Uhr für Übungen in Sekunden (Plank, Seitstütz). Sie lebt nur im Speicher: Nach dem Neuladen ist sie weg und der Satz noch offen. */
export const uhrEl = $('#uhr');
export let uhrSek;
let uhrLicht = null,
  uhrStumm = 0;
// Der Satz, zu dem die Uhr gehört. Gibt es ihn nicht mehr oder ist er schon abgehakt, endet die Uhr, ohne etwas einzutragen.
const uhrSatz = u => {
  const a = V.training && S.aktiv,
    e = a && a.id === u.aid && a.ueb[u.n],
    x = e && e.id === u.id && e.saetze[u.j];
  return x && !x.ok ? x : null;
};
// Was die Uhr für diesen Satz gemessen hat, solange niemand die Zahl von Hand geändert hat
const uhrWert = x => {
  const g = V.gestoppt;
  return g?.x === x && SZ.ABZUG.some(k => x.w === SZ.abgezogen(g.w, k)) ? g : null;
};
// Unter dem gerade gestoppten Satz steht die Frage, ob der Tipp zu spät kam. Gestartet wird die Uhr unten in der Leiste.
export function uhrZeile(u, e, i, j) {
  if (u.art !== 'zeit' || S.aktiv.nach || S.aktiv.bearb) return '';
  const x = e.saetze[j],
    g = x.ok && uhrWert(x);
  if (!g) return '';
  return `<div class="reserve uhrhilfe"><p>${
    g.s.length > 1 ? `Seite 1: ${g.s[0]} s, Seite 2: ${g.s[1]} s. ${g.s[0] === g.s[1] ? '' : 'Die kürzere zählt.'}<br>` : ''
  }Zu spät gestoppt? Dann zieh etwas ab.</p><div>${SZ.ABZUG.map(
    k =>
      `<button data-a="uhr-abzug" data-n="${i}" data-j="${j}" data-w="${k}" aria-pressed="${x.w === SZ.abgezogen(g.w, k)}" aria-label="${k ? `${k} Sekunden abziehen` : `Passt, ${g.w} Sekunden`}">${k ? `−${k} s` : 'Passt'}</button>`
  ).join('')}</div></div>`;
}
// Eigene Sperre für den Bildschirm, auch wenn „Bildschirm anlassen“ aus ist: Beim Halten kann man nicht tippen. Sie endet mit der Uhr.
export const uhrHell = an => {
  uhrLicht?.then(l => l?.release()).catch(() => {});
  uhrLicht = an ? Promise.resolve(navigator.wakeLock?.request('screen')).catch(() => null) : null;
};
// Der Tipp, der stoppt, und ein zittriger zweiter danach sollen auf der Seite darunter nichts auslösen, auch keine Tastatur. Beim ersten Tipp nach 0,6 Sekunden hängt sich das selbst wieder ab.
const uhrStill = e => {
  uhrStumm = e.timeStamp + 600;
  ['touchend', 'click'].forEach(k => document.addEventListener(k, uhrSchluckt, { capture: true, passive: false }));
};
function uhrSchluckt(e) {
  if (e.timeStamp >= uhrStumm) return ['touchend', 'click'].forEach(k => document.removeEventListener(k, uhrSchluckt, true));
  if (e.cancelable) e.preventDefault();
  if (e.type === 'click') e.stopPropagation();
}
function uhrAn(u) {
  V.timer = null;
  pauseMerken();
  pauseZeigen();
  V.uhr = u;
  uhrHell(true);
  uhrZeigen();
}
function uhrAus() {
  clearTimeout(uhrSek);
  V.uhr = null;
  uhrHell(false);
  if (uhrEl.open) uhrEl.close();
}
function uhrStart({ n, j }) {
  const a = S.aktiv,
    e = a?.ueb[n],
    x = e?.saetze[j];
  if (!x || x.ok || V.uhr) return;
  if (S.einst.ton) {
    try {
      ton ||= new (window.AudioContext || window.webkitAudioContext)();
      tonAn(300);
    } catch {
      ton = null;
    }
  }
  const u = SZ.neu(uhrWert(x)?.ziel || x.w || e.von, SZ.seiten(U(e.id)), Date.now());
  V.gestoppt = null; // noch einmal gemessen: Das Ziel bleibt das alte
  uhrAn({ ...u, soll: u.ziel, aid: a.id, n: Number(n), j: Number(j), id: e.id });
}
export function uhrZeigen() {
  clearTimeout(uhrSek);
  const u = V.uhr;
  if (!u) return;
  const z = SZ.stand(u, Date.now()),
    x = uhrSatz(u),
    lauf = z.art === 'lauf',
    art = z.da ? 'da' : z.art,
    zwei = u.seiten > 1;
  if (!x || z.art === 'aus') {
    uhrAus();
    if (x) toast('Die Uhr lief zu lange und ist jetzt aus. Trag die Sekunden selbst ein.');
    return;
  }
  if (V.timer) {
    V.timer = null;
    pauseMerken();
    pauseZeigen();
  }
  if (!uhrEl.open) {
    uhrEl.innerHTML = `<button class="uflaeche" data-a="uhr-tipp"></button><header><h2 id="uhr-titel" tabindex="-1"><span>${esc(U(u.id).name)}</span><small>Satz ${u.j + 1} von ${S.aktiv.ueb[u.n].saetze.length}${zwei ? ', beide Seiten' : ''}</small></h2><button class="knopf leer kl" data-a="uhr-weg">Abbrechen</button></header>
      <div class="uring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="46" pathLength="100" transform="rotate(-90 50 50)"/></svg><div><span class="uzahl" role="timer"></span><span class="uziel"></span></div></div><p class="uruf" role="status"></p><p class="ustopp" aria-hidden="true"><b></b>Tippe irgendwo</p>`;
    u.bild = '';
    uhrEl.showModal();
    $('#uhr-titel').focus({ preventScroll: true });
  }
  // Nur beim Wechsel der Phase ändern sich Farbe, Text und Ton. Vorgelesen wird auch nur dann, nicht jede Sekunde.
  if (u.bild !== art + z.seite) {
    const f = $('.uflaeche', uhrEl),
      was = zwei && z.seite < 2 ? 'Seite wechseln' : 'Stopp',
      gerade = art === 'da' ? z.zahl - u.ziel < 3 : z.zahl < 3;
    u.bild = art + z.seite;
    uhrEl.dataset.art = art;
    $('.uruf', uhrEl).textContent = {
      vor: 'Geh in Position',
      wechsel: 'Seite wechseln',
      da: 'Ziel geschafft',
      lauf: zwei ? `Seite ${z.seite} halten` : 'Durchhalten',
    }[art];
    $('.uziel', uhrEl).textContent = lauf ? (u.ziel ? `Ziel ${u.ziel} s` : '') : z.seite > 1 ? 'bis Seite 2' : 'bis zum Start';
    $('.ustopp b', uhrEl).textContent = was;
    f.setAttribute('aria-label', was);
    f.disabled = !lauf;
    if (lauf) f.focus({ preventScroll: true });
    if (lauf && gerade) piep(art === 'da' ? [0, 0.25] : [0]);
  }
  $('.uzahl', uhrEl).textContent = z.zahl;
  $$('circle', uhrEl)[1].setAttribute('stroke-dasharray', z.teil < 1 ? `${z.teil * 100} 100` : 'none');
  if (!document.hidden) uhrSek = setTimeout(uhrZeigen, z.in + 15);
}
export function uhrTipp(wann, e) {
  const u = V.uhr;
  if (!u) return;
  const x = uhrSatz(u),
    t = x && SZ.tipp(u, wann);
  if (x && !t) return;
  if (t && t.fertig == null) {
    V.uhr = t;
    return uhrZeigen();
  }
  uhrStill(e);
  uhrAus();
  if (!x) return;
  x.w = t.fertig;
  x.hand = true;
  x.kg ??= 0;
  V.gestoppt = { x, w: t.fertig, s: t.s, ziel: u.soll };
  A['satz-ok']({ n: u.n, j: u.j });
  ($(`[data-a=satz-ok][data-n="${u.n}"][data-j="${u.j}"]`) || $('#pause .vor'))?.focus({ preventScroll: true });
}
// Aus Versehen abgebrochen: Sie rechnet mit der Uhrzeit und läuft nach „Rückgängig“ weiter, als wäre nichts gewesen
export function uhrWeg(e) {
  const u = V.uhr;
  if (!u) return;
  uhrStill(e);
  uhrAus();
  toast('Uhr aus, nichts eingetragen', () => {
    if (!V.uhr && uhrSatz(u)) uhrAn(u);
  });
}
function uhrAbzug({ n, j, w }) {
  const g = V.gestoppt,
    x = S.aktiv.ueb[n]?.saetze[j];
  if (!x || g?.x !== x) return;
  x.w = SZ.abgezogen(g.w, Number(w));
  sichere('aktiv');
  zeichne();
  $(`[data-a=uhr-abzug][data-w="${w}"]`)?.focus({ preventScroll: true });
}

/* ==================== Aktionen ==================== */
Object.assign(A, {
  pausieren: () => {
    V.training = false;
    V.tab = 'heute';
    zeichne(true);
    wachbleiben();
  },
  'pause-mehr': () => {
    if (!V.timer) return;
    V.timer.ende = Math.max(Date.now(), V.timer.ende) + 30000;
    V.timer.lang = V.timer.ende - Date.now();
    V.timer.um = false;
    pauseMerken();
    sichere('aktiv');
    pauseZeigen();
  },
  'uhr-start': uhrStart,
  'uhr-tipp': (d, el, e) => uhrTipp(Date.now(), e),
  'uhr-weg': (d, el, e) => uhrWeg(e),
  'uhr-abzug': uhrAbzug,
});

Object.assign(W, {
  ton: el => {
    S.einst.ton = el.checked;
    sichere('einst');
  },
  wach: el => {
    S.einst.wach = el.checked;
    sichere('einst');
    wachbleiben();
  },
});

/* ---------- Die feste Leiste unten ---------- */
// Für VoiceOver: kurz sagen, was jetzt dran ist
const ansage = document.body.appendChild(Object.assign(document.createElement('p'), { className: 'nurvor' }));
ansage.setAttribute('role', 'status');
export const sag = t => {
  ansage.textContent = ansage.textContent === t ? `${t}\u00a0` : t;
};
export const dranText = () => {
  const l = S.aktiv?.ueb || [],
    s = AB.stand(
      l,
      V.offen,
      l.findIndex(e => e.id === V.zu)
    ),
    e = l[s.n],
    u = e && U(e.id);
  return s.art === 'satz'
    ? `${u.name}, Satz ${s.j + 1} von ${s.von}, ${AB.kurz(u, e.saetze[s.j])}`
    : s.art === 'ueb'
      ? `Weiter mit ${u.name}`
      : s.art === 'fertig'
        ? 'Alles geschafft'
        : '';
};
// Was auf dem großen Knopf steht (t groß, k klein) und was er tut (a). Im Supersatz steht dort, was danach kommt.
function leisteStand() {
  const a = S.aktiv,
    l = a.ueb,
    s = AB.stand(
      l,
      V.offen,
      l.findIndex(e => e.id === V.zu)
    ),
    e = l[s.n],
    u = e && U(e.id),
    still = a.nach || a.bearb;
  if (s.art === 'leer') return { a: 'ueb-dazu', t: 'Übung hinzufügen' };
  if (s.art === 'ueb') return { a: 'weiter', n: s.n, t: `Weiter: ${u.name}` };
  if (s.art === 'fertig')
    return a.bearb ? { a: 'beenden', t: 'Änderungen speichern' } : { a: 'beenden', t: 'Training beenden', k: 'Alles geschafft' };
  const satz = `Satz ${s.j + 1} von ${s.von}`,
    dann = s.dann >= 0 ? U(l[s.dann].id).name : '',
    pause = s.dann === -1 && !still && l.reduce((x, y) => x + y.saetze.filter(z => !z.ok).length, 0) > 1;
  if (u.art === 'zeit' && !still) return { a: 'uhr-start', n: s.n, j: s.j, t: 'Uhr starten', k: `${satz}${dann ? `, dann ${dann}` : ''}` };
  return {
    a: 'weiter',
    n: s.n,
    j: s.j,
    t: dann ? `Weiter: ${dann}` : pause ? 'Weiter: Pause' : 'Weiter',
    k: s.von > 1 ? `${satz} geschafft` : 'Geschafft',
  };
}
// Die Knöpfe werden nur einmal gebaut und danach beschriftet. So geht kein Tipp verloren, und der Daumen trifft immer dieselbe Stelle.
let leisteSinn = '',
  leisteSeit = 0;
function leisteZeigen(el, art, r) {
  if (!el.firstChild)
    el.innerHTML =
      '<div><p><span class="gross" role="timer"></span><small></small></p><button class="knopf leer" data-a="pause-mehr" aria-label="30 Sekunden länger Pause">+30 s</button><button class="knopf vor"><b></b><small></small></button></div>';
  const k = $('.vor', el),
    s = art === 'laeuft' ? { a: 'pause-weg', t: 'Weiter', k: 'gedrückt halten', h: 'Pause überspringen, gedrückt halten' } : leisteStand(),
    sinn = [s.a, s.n, s.j, s.t, s.k].join('|'),
    erst = el.hidden;
  if (art !== 'laeuft') haltAus(true);
  el.className = art;
  el.hidden = false;
  $('.gross', el).textContent = art === 'um' ? 'Pause vorbei' : art ? uhrzeit(r) : '';
  const klein = $('p > small', el),
    dazu = art === 'laeuft' ? 'Pause' : art === 'um' && V.timer.spaet ? `seit ${uhrzeit(V.timer.spaet)}` : '';
  if (klein.textContent !== dazu) klein.textContent = dazu; // nur bei Änderung, sonst arbeitet das Handy jede Sekunde doppelt
  if (sinn === leisteSinn && !erst) return;
  leisteSinn = sinn;
  leisteSeit = s.a === 'beenden' && (erst || S.aktiv.bearb) ? -1e4 : performance.now();
  k.dataset.a = s.a;
  for (const x of ['n', 'j'])
    if (s[x] == null) delete k.dataset[x];
    else k.dataset[x] = s[x];
  $('b', k).textContent = s.t;
  $('small', k).textContent = s.k || '';
  if (s.h) k.setAttribute('aria-label', s.h);
  else k.removeAttribute('aria-label');
}
// Der Knopf tut gerade erst etwas anderes, oder ein Blatt darüber ging eben zu: Ein doppelter Tipp, oder einer genau beim Ende der Pause, hakt nicht aus Versehen einen Satz ab
$('#pause').addEventListener(
  'click',
  e => {
    if (e.timeStamp - leisteSeit < 500) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true
);
// Die Pause überspringt nur, wer den Knopf gedrückt hält, bis der graue Balken voll ist. Mit der Tastatur reicht Enter.
const HALTEN = 800;
let halt = null,
  haltSchluck = false; // haltSchluck: Der Finger liegt noch auf dem Knopf, der inzwischen etwas anderes tut. Loslassen löst dann nichts aus

function haltAus(schluck) {
  if (!halt) return;
  clearTimeout(halt.uhr);
  halt.k.classList.remove('haelt');
  halt = null;
  haltSchluck ||= !!schluck;
}
$('#pause').addEventListener('pointerdown', e => {
  haltAus();
  haltSchluck = false;
  const k = e.target.closest('.vor');
  if (k?.dataset.a !== 'pause-weg' || !e.isPrimary || e.button) return;
  k.classList.add('haelt');
  halt = {
    k,
    id: e.pointerId,
    uhr: setTimeout(() => {
      haltAus(true);
      A['pause-weg']();
    }, HALTEN),
  };
});
document.addEventListener('pointermove', e => {
  if (e.pointerId !== halt?.id) return;
  const r = halt.k.getBoundingClientRect();
  if (e.clientX < r.left - 24 || e.clientX > r.right + 24 || e.clientY < r.top - 24 || e.clientY > r.bottom + 24) haltAus();
});
for (const n of ['pointerup', 'pointercancel'])
  document.addEventListener(n, e => {
    if (e.pointerId === halt?.id) haltAus();
  });
$('#pause').addEventListener('contextmenu', e => e.preventDefault());
$('#pause').addEventListener(
  'click',
  e => {
    if (haltSchluck && e.detail) {
      haltSchluck = false;
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true
);
function leisteRuht() {
  if (!S.aktiv?.bearb) leisteSeit = performance.now();
}

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { pauseZeigen, leisteRuht });
