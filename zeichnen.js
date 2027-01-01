// Baut die Seite und die Blätter auf, öffnet und schließt sie
import * as L from './logik.js';
import * as SS from './supersatz.js';
import * as O from './standort.js';
import { iso, $, $$, esc, sym, S, V, H, TABS, BL } from './zustand.js';
import { orteAn, ortHeisst, U, sichere, toastZeigen, toast, toastAlt, bisherige } from './daten.js';
import { figurBilder, filmStopp } from './bausteine.js';
import { wochenstand, ortPlan, ortUebung } from './vorschlag.js';

// Vor dem Training fragen, wo man ist. Wer noch nie gesagt hat, wo die alten Trainings waren, sagt erst das.
export function mitOrtFrage(weiter, p = {}) {
  if (!orteAn()) return weiter();
  V.ortWeiter = weiter;
  oeffne('ort', p);
  if (!S.einst.orte.gefragt && bisherige().length) oeffne('ortbisher');
}
export function ortWechsel(id) {
  const a = S.aktiv;
  if (!a || O.vonW(a, S.einst.orte) === id) return;
  a.ort = id;
  if (!a.bearb) {
    S.einst.orte.jetzt = id;
    const l = a.ueb.map(e =>
        e.saetze.some(s => s.ok)
          ? null
          : {
              id: e.fuer || e.id,
              s: e.s,
              von: e.von,
              bis: e.bis,
              p: e.p,
              ...(e.hand && !O.gebunden(U(e.fuer || e.id)) ? { hand: e.hand } : {}),
              ...SS.mit(e),
            }
      ),
      neu = ortPlan(l.filter(Boolean));
    a.ueb = a.ueb.map((e, i) => (l[i] ? ortUebung(neu.shift()) : e));
    V.satz = null;
    sichere('einst');
  }
  sichere('aktiv');
  zeichne(true);
  toast(`Du trainierst jetzt in ${ortHeisst(id)}`);
}

/* ==================== Zeichnen ==================== */
let vorher = '',
  woVorher = '',
  blattTiefe = 0;
// Leisten zum Schieben: Nach einem Tipp wird die Seite neu gebaut. Die Leiste bleibt trotzdem, wo sie war, und die gewählte Taste ist ganz zu sehen
const leisten = el => $$('.chips:not(.um)', el).map(e => [e.firstElementChild?.dataset.a, e.scrollLeft]);
function leistenZurueck(el, alt) {
  $$('.chips:not(.um)', el).forEach((e, i) => {
    if (e.scrollWidth <= e.clientWidth) return;
    if (alt[i]?.[0] === e.firstElementChild?.dataset.a) e.scrollLeft = alt[i][1];
    const k = $('[aria-pressed=true]', e);
    if (!k) return;
    const a = k.offsetLeft - e.offsetLeft,
      z = a + k.offsetWidth;
    if (a - 16 < e.scrollLeft) e.scrollLeft = a - 16;
    else if (z + 16 > e.scrollLeft + e.clientWidth) e.scrollLeft = z + 16 - e.clientWidth;
  });
}
export function zeichne(nachOben) {
  const lauf = V.training && S.aktiv,
    k = lauf ? 'training' : V.tab,
    y = scrollY;
  const ru = S.aktiv?.region || wochenstand(L.montag(iso())).find(t => t.datum === iso() && !t.aus && !t.w)?.t.region;
  document.documentElement.dataset.bereich = lauf || V.tab === 'heute' ? { r: 'g' }[ru] || ru || 'heute' : V.tab;
  const tippt = H.satzTippt(),
    lst = leisten($('#inhalt'));
  $('#inhalt').toggleAttribute('data-fokus', !!lauf && H.fokusAn());
  $('#inhalt').dataset.sicht = lauf ? 'training' : `${V.tab} ${V[V.tab] || ''}`.trim();
  $('#inhalt').innerHTML = lauf ? H.trainingAnsicht() : TABS[V.tab][2]();
  tippt?.();
  leistenZurueck($('#inhalt'), lst);
  $('#leiste').hidden = !!lauf;
  if (!lauf)
    $('#leiste').innerHTML = `<div>${Object.entries(TABS)
      .map(([n, [t, s]]) => `<button data-a="tab" data-w="${n}" ${n === V.tab ? 'aria-current="page"' : ''}>${sym(s)}${t}</button>`)
      .join('')}</div>`;
  scrollTo(0, nachOben || k !== vorher ? 0 : y);
  vorher = k;
  const wo = [k, V.essen, V.plan, V.verlauf, V.etag, V.pwt, V.tag, V.monat, V.woche, V.offen].join();
  if (wo !== woVorher) {
    woVorher = wo;
    toastAlt();
  }
  H.pauseZeigen();
  H.laufUhr();
  figurBilder();
  H.fokusPasst();
  H.wischBereit(!!lauf || !!$('.uebung[data-v]'));
  $$('.ziehbar').forEach(H.ziehbar);
  if (!lauf && V.tab === 'essen') H.scanVorab();
  // Alle Blätter zu: Der Fokus geht zurück auf den Knopf, der das erste geöffnet hat. Sonst springen Vorlesen und Tastatur an den Seitenanfang.
  if (V.vor && !V.blatt.length) {
    const v = Object.entries(V.vor);
    V.vor = null;
    if (!$('#inhalt').contains(document.activeElement))
      $$('#inhalt [data-a]')
        .find(e => v.every(([k, x]) => e.dataset[k] === x))
        ?.focus({ preventScroll: true });
  }
}
export function blatt(neu) {
  const el = $('#blatt'),
    p = V.blatt.at(-1);
  if (neu || (!p && el.open)) V.bild++;
  if (neu && p && V.blatt.length >= blattTiefe) toastAlt();
  blattTiefe = V.blatt.length; // Beim Schließen bleibt die Meldung, dann ist man wieder da, wo es war
  if (!p || !['scanner', 'fdazu'].includes(p.typ) || neu) H.kameraStopp();
  filmStopp();
  if (p?.typ !== 'kfa') H.menschWeg();
  if (!p) {
    if (el.open) {
      el.close();
      H.leisteRuht();
      document.body.classList.remove('zu');
      toastZeigen();
    }
    return;
  }
  const b = BL[p.typ](p),
    y = neu ? p.y || 0 : $('.rumpf', el)?.scrollTop || 0,
    lst = neu ? [] : leisten(el);
  delete p.y;
  el.innerHTML = `<header><h2 id="blatt-titel" tabindex="-1">${esc(b.t)}</h2><button class="rund" data-a="zu" aria-label="${V.blatt.length > 1 ? 'Zurück' : 'Schließen'}">${sym(V.blatt.length > 1 ? 'zurueck' : 'kreuz')}</button></header><div class="rumpf">${b.r}</div><footer>${b.f || ''}</footer>`;
  if (!el.open) {
    el.showModal();
    document.body.classList.add('zu');
  }
  toastZeigen();
  $('.rumpf', el).scrollTop = y;
  leistenZurueck(el, lst);
  if (neu) $('#blatt-titel').focus({ preventScroll: true });
  if (neu) b.nach?.(p);
  b.immer?.(p);
  figurBilder();
}
export const oeffne = (typ, p = {}) => {
  const o = V.blatt.at(-1);
  if (!o) V.vor = V.knopf?.closest('#inhalt') ? { ...V.knopf.dataset } : null;
  if (o) o.y ??= $('#blatt .rumpf')?.scrollTop;
  V.blatt.push({ typ, ...p });
  blatt(true);
};
export const zu = (n = 1) => {
  V.blatt.splice(-n);
  blatt(true);
  // Erst danach: Manche Aktion speichert noch oder öffnet gleich das nächste Blatt
  if (!V.blatt.length) setTimeout(nachBlatt);
};
// Was warten musste, solange ein Blatt offen war: der Stand aus einem anderen Fenster und der Link eines Freundes
function nachBlatt() {
  if (V.blatt.length) return;
  H.nachladen();
  H.linkZeigen();
}
export const alleZu = () => {
  V.blatt = [];
  blatt();
  nachBlatt();
};
export const neuzeichnen = () => {
  zeichne();
  if (V.blatt.length) blatt();
};
// Wochenleiste: Wer mit Tastatur oder Vorlesen unterwegs ist, bleibt nach dem Neuzeichnen auf seinem Knopf. Nach einem Tipp mit dem Finger ist nichts zu tun.
export const leisteNeu = (q, el, e) => {
  const f = el === document.activeElement || e?.detail === 0;
  zeichne();
  if (f) ($(q) || $('.wtage [aria-pressed=true]'))?.focus({ preventScroll: true });
};

export const hinweisWeg = k => {
  S.einst.weg[k] = 1;
  sichere('einst');
};
export const planSpeichern = () => {
  sichere('plan');
  blatt();
  zeichne();
};
export const ortZurueck = () => {
  V.blatt.pop();
  blatt(true);
  zeichne();
};

// Neu zeichnen, ohne dass q auf dem Bildschirm wandert
export function ruhig(q, ev) {
  const o = $(q),
    vor = o?.getBoundingClientRect().top,
    f = o && (o === document.activeElement || ev?.detail === 0);
  zeichne();
  const z = $(q);
  if (!z) return;
  if (vor != null) scrollBy(0, z.getBoundingClientRect().top - vor);
  if (f) z.focus({ preventScroll: true });
}

// Lesefehler oder beschädigte Daten: vor allem nichts schreiben, sonst ersetzt ein leerer Stand die echten Einträge
export function rettung() {
  V.not = true;
  alleZu();
  $('#leiste').hidden = true;
  $('#inhalt').innerHTML =
    `<div class="stapel" style="padding-top:6vh"><h1>Deine Daten lassen sich nicht öffnen</h1><p>Sie liegen noch auf dem Handy. Schließ die App ganz und öffne sie neu. Klappt es dann immer noch nicht, speichere erst eine Sicherung und spiel danach eine ältere ein.</p><button class="knopf" data-a="neuladen">Noch einmal versuchen</button><button class="knopf zwei" data-a="sichern">Sicherung speichern</button><label class="knopf zwei">Sicherung einspielen<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label><button class="knopf leer" data-a="ansehen">Ohne Speichern ansehen</button><button class="knopf weg" data-a="alles-weg">Alle Daten löschen</button></div>`;
}
