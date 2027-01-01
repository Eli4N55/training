// Eine Übung im laufenden Training, allein oder in der Liste, auch als Supersatz
import * as L from './logik.js';
import { GRUPPEN, ARTEN } from './uebungen.js';
import * as B from './bild.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import * as T from './steigerung.js';
import * as JU from './jung.js';
import { $, esc, neuId, sym, mehrzahl, S, V, H } from './zustand.js';
import { ortW, U, sichere, toast, jugend } from './daten.js';
import { leisteOben, chip, ohneRir, satzText, fbild } from './bausteine.js';
import { akku, staerke, vorgabe, satzZahl, neueUebung, aufwaermZeile, ssName, ssTag, live } from './vorschlag.js';
import { zeichne, alleZu } from './zeichnen.js';
import { ohneKg, mitKgKnopf, stufenKnopf } from './seite-geraete.js';
import { laufText, gesamtText } from './seite-planer.js';
import { uhrZeile } from './pausenuhr.js';
import { ktKarte } from './seite-krafttest.js';
import { satzAuf, gewPlus, satzTeil, fsText } from './seite-satz.js';
import { wischTipp } from './wischleisten.js';

/* ==================== Eine Übung in der Liste ==================== */
function uebungZu(e, i) {
  const u = U(e.id),
    n = e.saetze.filter(s => s.ok).length,
    f = n && n === e.saetze.length;
  return `<div class="uebung${V.waehl === e && live(S.aktiv) ? ' gewaehlt' : ''}"><button class="uzeile" data-a="oeffnen" data-n="${i}" aria-expanded="${V.waehl === e && live(S.aktiv)}">${fbild(e.id)}<span class="t">${esc(u.name)}<br><small class="leise">${
    n
      ? e.saetze
          .filter(s => s.ok)
          .map(s => satzText(u, s))
          .join(', ')
      : `${mehrzahl(e.saetze.length, 'Satz', 'Sätze')}${e.saetze[0]?.kg == null ? '' : `, ${vorgabe(u, e.saetze)}`}${
          ohneRir(u) || e.rir == null || S.aktiv.bearb ? '' : ` <span class="ganz">${akku(e.rir)}${e.rir}</span>`
        }`
  }</small></span>${
    f ? sym('haken', 'fertig') : n ? `<span class="z leise">${n}/${e.saetze.length}</span>` : ''
  }${sym('runter', 's')}</button>${
    V.waehl === e && live(S.aktiv)
      ? `<div class="ulos"><button class="knopf" data-a="ueb-los" data-n="${i}">${f ? 'Ansehen' : n ? 'Hier weitermachen' : 'Jetzt starten'}</button><button class="rund voll" data-a="ueb-raus" data-n="${i}" aria-label="${esc(u.name)} löschen">${sym('tonne')}</button></div>`
      : ''
  }</div>`;
}
const RATSYM = {
  mehr: 'auf',
  variante: 'auf',
  leichter: 'ab',
  stufe: 'auf',
  limit: 'stapel',
  wdh: 'auf',
  weniger: 'ab',
  deload: 'ab',
  einstieg: 'ab',
  halten: 'gleich',
  neu: 'ziel',
};
function uebungOffen(e, i) {
  const u = U(e.id),
    A = ARTEN[u.art],
    l = T.bezug(ortW(e.id), e.id, S.aktiv.tag, S.aktiv.datum, S.aktiv.id, staerke(u)),
    zuletzt = l && !l.start && L.letztes(ortW(e.id), e.id, S.aktiv.id)?.datum === l.datum,
    s = e.saetze[AB.satzDran(e)] || e.saetze.at(-1);
  return `<div class="uebung auf"><div class="zeile"><div><button data-a="oeffnen" data-n="${i}" aria-expanded="true"><h2>${esc(u.name)}</h2><p class="leise klein">${GRUPPEN[u.gruppe]}${
    u.art === 'cardio' ? '' : `, Ziel ${e.von} bis ${e.bis} ${A.wdh || 'Wdh.'}`
  }</p></button><p class="leise klein">${
    l
      ? `${l.start ? 'Startwert' : `${zuletzt ? 'Letztes Mal' : 'Zum Vergleich'} ${L.relativ(l.datum)}`}: <b class="wann">${l.saetze
          .map(x => `<span class="ganz">${satzText(u, x)}</span>`)
          .join(', ')}</b>`
      : esc(u.hinweis)
  }</p></div><button class="filmknopf" data-a="geraet" data-id="${e.id}" aria-label="Ausführung von ${esc(u.name)} ansehen">${fbild(e.id)}<i>${sym('spielen')}</i></button><button class="rund" data-a="ueb-menue" data-n="${i}" aria-label="Mehr zu ${esc(u.name)}">${sym('punkte')}</button>${wechselKnopf(i)}</div>
    ${S.unotiz[e.id] ? `<p class="klein" style="margin-top:6px"><span class="marke">Einstellung</span> ${esc(S.unotiz[e.id])}</p>` : ''}
    ${ktKarte(e, i)}${
      e.text
        ? `<div class="rat ${e.art === 'limit' ? 'voll' : ''}">${sym(RATSYM[e.art] || 'ziel', 's')}<span>${esc(e.text)}</span></div>`
        : ''
    }${stufenKnopf(e, i)}
    ${aufwaermZeile(e, i, u, s)}
    <div class="saetze">${e.saetze.map((x, j) => satzTeil(u, e, x, i, j) + uhrZeile(u, e, i, j)).join('')}</div>
    <div class="sfuss"><button data-a="satz-dazu" data-n="${i}">${sym('plus', 's')}Satz hinzufügen</button>${mitKgKnopf(u, e, i)}</div></div>`;
}

// Gleicher Tipp für „Gerät besetzt“, Doppelpfeil und Tauschen im Plan. Was die alte Übung wirklich ersetzt, rechnet ersatz.js aus.
const wechselKnopf = i =>
  `<button class="rund voll doppelpfeil" data-a="ueb-tausch" data-n="${i}" aria-label="Übung wechseln">${sym('tausch')}</button>`; // steht unter den drei Punkten, so behält der Name seinen Platz

/* ==================== Supersatz und Wischen ==================== */
export const ssMenue = (e, n) =>
  SS.partner(S.aktiv.ueb, n) >= 0
    ? `<button class="knopf zwei" data-a="ss-weg" data-n="${n}">${sym('trennen', 's')}Supersatz auflösen</button>`
    : SS.geht(e, U(e.id))
      ? `<button class="knopf zwei" data-a="ss-auf" data-n="${n}">${sym('paar', 's')}Supersatz mit …</button>`
      : '';
// Geschaffte Übungen vor der offenen sind eine Zeile, ein Supersatz bleibt dabei zusammen
export function uebungsListe(l, tipp = '') {
  // tipp: Hinweis zum Wischen. Er steht unter der offenen Übung, so sind beim Loslegen gleich alle Sätze zu sehen
  const eine = (e, i) => (i === V.offen ? uebungOffen(e, i) : uebungZu(e, i) + ssRest(l, i)),
    g = S.aktiv.bearb ? [] : AB.fertige(l, V.offen);
  const teil = i => {
    const e = l[i],
      p = SS.partner(l, i);
    return p < 0
      ? eine(e, i)
      : p < i
        ? ''
        : `<section class="ssatz" role="group" aria-label="Supersatz aus ${ssName(e)} und ${ssName(l[p])}">${ssKopf(l, i)}${eine(e, i)}${eine(l[p], p)}</section>`;
  };
  const p = SS.partner(l, V.offen),
    auf = !l[V.offen] ? -1 : p < 0 ? V.offen : Math.min(p, V.offen);
  return (
    (auf < 0 ? tipp : '') +
    (g.length
      ? `<div class="fertige"><button class="klappe" data-a="fertig-auf" aria-expanded="${!!V.fauf}">${sym('haken', 's')}<span class="t">${mehrzahl(g.length, 'Übung', 'Übungen')} fertig</span>${sym('runter', 's')}</button>${V.fauf ? g.map(teil).join('') : ''}</div>`
      : '') +
    uhrRest(l) +
    l.map((e, i) => (g.includes(i) ? '' : teil(i)) + (i === auf ? tipp : '')).join('')
  );
}
function ssKopf(l, i) {
  const r = SS.runde(l, i),
    t = ssTag();
  return `<div class="sskopf"><p><b>${sym('paar', 's')}Supersatz</b><small>${
    r.fertig ? 'Geschafft' : `Runde ${r.jetzt} von ${r.von}${r.ohne ? ', gleich weiter' : ''}`
  }</small></p>${t ? chip('ss-immer', '', 'Immer so', SS.stelle(t.ueb, l[i].ss) >= 0, `data-n="${i}"`) : ''}</div>`;
}
// Unter der zugeklappten Übung im Supersatz: vor dem ersten Satz das Aufwärmen, nach der Uhr die Frage nach dem Abzug
function ssRest(l, i) {
  const e = l[i],
    p = SS.partner(l, i),
    u = U(e.id),
    j = e.saetze.findLastIndex(x => x.ok);
  if (p < 0 || V.offen !== p) return '';
  if (![e, l[p]].some(y => y.saetze.some(x => x.ok))) return aufwaermZeile(e, i, u, e.saetze[0]);
  return j < 0 ? '' : uhrZeile(u, e, i, j);
}
// Erst der ganze Supersatz, dann auf jeden Fall der nächste Satz. Auf kleinen Handys passt nicht immer beides.
export function ssZeigen(sprung) {
  const z = $('.ssatz .uebung.auf');
  if (!z) return;
  if (sprung) {
    z.classList.add('kommt');
    V.sprung = performance.now();
  }
  z.closest('.ssatz').scrollIntoView({ block: 'nearest' });
  ($('.satz.auf', z) || z).scrollIntoView({ block: 'nearest' });
}
export function ssSetzen(n, j, neu) {
  const l = S.aktiv.ueb,
    a = l[n],
    b = l[j],
    i = SS.verbinde(l, n, j, neuId());
  if (a.sr || b.sr) V.timer = null;
  V.offen = SS.dran(l, i);
  sichere('aktiv');
  alleZu();
  zeichne();
  ssZeigen();
  toast('Supersatz steht', () => {
    const l = S.aktiv?.ueb || [],
      k = l.indexOf(b);
    if (k < 0 || !l.includes(a)) return;
    SS.loese(l, k);
    if (!neu) {
      l.splice(k, 1);
      l.splice(j, 0, b);
    } else if (!b.saetze.some(x => x.ok)) l.splice(k, 1);
    V.offen = l.indexOf(a);
    sichere('aktiv');
    zeichne();
  });
}
// Aus der ganzen Liste. Steht die Übung heute ohnehin noch an, wird sie genommen, sonst kommt sie dazu.
export function ssDazu(n, id) {
  if (U(id).art === 'cardio') return toast('Mit Cardio geht kein Supersatz.');
  const l = S.aktiv.ueb,
    j = SS.vorschlaege(l, n, U).find(x => x.e.id === id)?.j;
  if (j != null) return ssSetzen(n, j);
  l.splice(n + 1, 0, neueUebung(id));
  ssSetzen(n, n + 1, true);
}

// Nach dem letzten Satz mit der Uhr ist schon die nächste Übung offen. Die Frage nach dem Abzug steht dann darüber.
function uhrRest(l) {
  const x = V.gestoppt?.x,
    i = x ? l.findIndex(e => e.saetze.includes(x)) : -1;
  if (i < 0 || i === V.offen || (V.offen >= 0 && SS.partner(l, i) === V.offen)) return '';
  const e = l[i],
    h = uhrZeile(U(e.id), e, i, e.saetze.indexOf(x));
  return h && `<div class="uhrrest"><p><b>${ssName(e)}:</b> ${x.w} Sekunden eingetragen</p>${h}</div>`;
}

/* ---------- Eine Übung, ein fester Platz ---------- */
export function fokusAnsicht(a, i) {
  const l = a.ueb,
    e = l[i],
    u = U(e.id),
    A0 = ARTEN[u.art],
    p = SS.partner(l, i);
  if (satzAuf(e) < 0) V.satz = { l: e.saetze, j: e.saetze.length - 1 };
  const j = satzAuf(e),
    x = e.saetze[j],
    v = T.bezug(ortW(e.id), e.id, a.tag, a.datum, a.id, staerke(u)),
    zuletzt = v && !v.start && L.letztes(ortW(e.id), e.id, a.id)?.datum === v.datum,
    g = l.reduce((k, y) => k + y.saetze.length, 0);
  const teil = y => (y.saetze.filter(s => s.ok).length / y.saetze.length) * 100,
    stange = u.art === 'seite' || A0.stange;
  return `<div class="ftop"><div><b>${esc(a.name)}</b><small>${satzZahl(a)} von ${g} Sätzen</small></div><p class="gzeit"><b id="gesamt" role="timer" aria-label="Gesamtzeit">${gesamtText()}</b><small id="lauf">${laufText()}</small></p><button data-a="ueb-zu" aria-label="Alle Übungen zeigen">Liste${sym('runter', 's')}</button></div>
    <div class="fuebs">${l
      .map(
        (y, n) =>
          `<button data-a="ueb-los" data-n="${n}" ${n === i ? 'aria-current="step"' : ''} aria-label="Übung ${n + 1} von ${l.length}: ${esc(U(y.id).name)}${AB.offen(y) ? '' : ', fertig'}"><i><i style="width:${teil(y)}%"></i></i></button>`
      )
      .join('')}</div>
    <div class="fokus"><div class="uebung fkopf"><div class="zeile"><div><button data-a="oeffnen" data-n="${i}" aria-expanded="true"><h2>${esc(u.name)}</h2></button><p class="leise klein fziel">${GRUPPEN[u.gruppe]}${
      u.art === 'cardio' ? '' : `, Ziel ${e.von} bis ${e.bis} ${A0.wdh || 'Wdh.'}`
    }</p><p class="leise klein fvor">${
      v
        ? `${v.start ? 'Startwert' : zuletzt ? 'Letztes Mal' : `Zum Vergleich ${L.relativ(v.datum)}`}: <b class="wann">${v.saetze
            .map(s => `<span class="ganz">${satzText(u, s)}</span>`)
            .join(', ')}</b>`
        : esc(u.hinweis)
    }</p></div><button class="filmknopf" data-a="geraet" data-id="${e.id}" aria-label="Ausführung von ${esc(u.name)} ansehen">${fbild(e.id)}<i>${sym('spielen')}</i></button><div class="fmehr"><button class="rund" data-a="ueb-menue" data-n="${i}" aria-label="Mehr zu ${esc(u.name)}">${sym('punkte')}</button><button class="rund voll" data-a="ueb-tausch" data-n="${i}" aria-label="Übung wechseln">${sym('tausch')}</button></div></div></div>
    <div class="finfo">${p < 0 ? '' : ssKopf(l, i)}${uhrRest(l)}${p < 0 ? '' : ssRest(l, p)}${e.saetze.map((y, k) => uhrZeile(u, e, i, k)).join('')}
      ${ktKarte(e, i)}${
        e.text
          ? `<div class="rat ${e.art === 'limit' ? 'voll' : ''}">${sym(RATSYM[e.art] || 'ziel', 's')}<span>${esc(e.text)}</span></div>`
          : ''
      }${
        S.unotiz[e.id] ? `<p class="klein"><span class="marke">Einstellung</span> ${esc(S.unotiz[e.id])}</p>` : ''
      }${stufenKnopf(e, i)}${aufwaermZeile(e, i, u, e.saetze[Math.max(0, AB.satzDran(e))])}${
        jugend() === 2 ? `<p class="leise klein">${JU.RUHIG.dabei}</p>` : ''
      }${wischTipp(a)}${stange ? `<div class="plaettchen">${B.scheibenBild(L.jeSeite(u, x.kg || 0, A0.stange))}</div>` : ''}</div></div>
    <div class="fsatz"><div class="fsl" role="group" aria-label="Sätze">${e.saetze
      .map(
        (y, k) =>
          `<button class="fs${y.ok ? ' ja' : ''}" data-a="satz-auf" data-n="${i}" data-j="${k}" aria-pressed="${k === j}" aria-label="Satz ${k + 1}${y.ok ? ', geschafft' : ''}"><b>${y.ok ? sym('haken', 's') : ''}${k + 1}</b><span>${fsText(u, y)}</span></button>`
      )
      .join('')}</div>
      ${satzTeil(u, e, x, i, j)}<div class="sfuss"><button data-a="satz-dazu" data-n="${i}">${sym('plus', 's')}Satz</button>${
        mitKgKnopf(u, e, i) || (ohneKg(u, e) ? '' : gewPlus(u, e).replace(' Hinzufügen', ''))
      }</div></div>`;
}
export const besetztTipp = a => {
  const e = live(a) && V.offen < 0 && a.ueb.find(y => y.id === V.zu);
  return e && AB.offen(e) && a.ueb.some(y => y !== e && AB.offen(y))
    ? `<p class="besetzt"><b>${ssName(e)} geht gerade nicht?</b> Tippe eine andere Übung an. Danach kommt ${ssName(e)} wieder dran.</p>`
    : '';
};
// Nur wenn die Hinweise nicht ganz hinpassen, lassen sie sich schieben. Sonst zieht jeder Finger nach unten die Übung weg.
export function fokusPasst() {
  const f = $('.finfo'),
    h = $('#inhalt');
  h.classList.remove('eng');
  h.scrollTop = 0;
  if (!f) return;
  f.classList.remove('voll');
  const zuviel = f.scrollHeight - f.clientHeight > 2;
  f.classList.toggle('voll', zuviel);
  h.classList.toggle('eng', h.scrollHeight > h.clientHeight + 2 || (zuviel && f.clientHeight < 40)); // winziger Bildschirm: Dann schiebt man doch die ganze Seite
}

/* ---------- Nichts springt ---------- */
// Der Kopf der offenen Übung steht oben, beim Supersatz der ganze Block. Auf kleinen Handys geht es so weit, dass auch der Satz ganz zu sehen ist.
export function uebOben(sanft) {
  const u = $('.uebung.auf'),
    z = $('.uhrrest') || u?.closest('.ssatz') || u,
    s = $('.satz.auf')?.getBoundingClientRect();
  if (!z) return;
  const top = Math.max(
    z.getBoundingClientRect().top - parseFloat(getComputedStyle(z).scrollMarginTop),
    s ? s.bottom + 8 - leisteOben() : -1e6
  );
  scrollBy({ top, behavior: sanft && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
}
export const uebNeu = n => {
  V.offen = n;
  V.satz = V.zu = V.waehl = null;
  V.fauf = false;
  zeichne();
  uebOben();
  $('.uebung.auf, .fokus')?.classList.add('kommt');
  V.sprung = performance.now();
};
// Loslegen oder weiter trainieren: bei der offenen Übung, nach einem Neustart bei der angefangenen oder der nächsten. Passt auf kleinen Handys nicht alles hin, steht gleich die Übung oben.
export function weiterMachen() {
  const a = S.aktiv,
    l = a.ueb,
    e = l[V.offen];
  if (!a.bearb && !(V.offen < 0 && l.some(e => e.id === V.zu)))
    V.offen = e && AB.offen(e) ? SS.dran(l, V.offen) : Math.max(0, AB.weiterBei(l));
  zeichne(true);
  const z = $('.satz.auf')?.getBoundingClientRect();
  if (z && (satzZahl(a) || z.bottom > leisteOben())) uebOben();
}

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { fokusPasst });
