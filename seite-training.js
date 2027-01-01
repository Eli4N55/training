// Laufendes Training: Sätze, Supersatz und Wischen
import * as L from './logik.js';
import { GRUPPEN, ARTEN } from './uebungen.js';
import * as B from './bild.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import { wischen, ziehen, uebergang } from './wischen.js';
import * as T from './steigerung.js';
import * as BF from './befinden.js';
import * as JU from './jung.js';
import * as O from './standort.js';
import { iso, fmt, $, $$, esc, neuId, sym, mehrzahl, S, V, A, BL, H } from './zustand.js';
import { orteDa, orteAn, ortJetzt, ortW, UM, U, sichere, toast, frage, ortKnopf, jugend } from './daten.js';
import { escN, leisteOben, chip, ohneRir, satzText, fbild } from './bausteine.js';
import {
  phaseAm,
  akku,
  reserveText,
  phasenMarke,
  staerke,
  vorgabe,
  satzZahl,
  neueUebung,
  ortPlan,
  ortUebung,
  aufwaermZeile,
  rekorde,
  startTag,
  planTag,
  aktivNeu,
  satzMit,
  ssName,
  ssTag,
  ssKlasse,
  ssMarke,
  zielRir,
  satzRir,
  knapp,
  KNAPP,
  nachgeregelt,
  live,
  fokusAn,
} from './vorschlag.js';
import { aktivStand, flammeNeu } from './tageswerte.js';
import { mitOrtFrage, zeichne, blatt, oeffne, zu, alleZu, hinweisWeg, ruhig } from './zeichnen.js';
import { naechsteVorgabe } from './seite-kalorien.js';
import { ohneKg, mitKgKnopf, stufenKnopf, schnellListe } from './seite-geraete.js';
import { laufText, gesamtText } from './seite-planer.js';
import { pauseStart, pauseMerken, pauseAb, pauseZeigen, wachbleiben, uhrZeile, sag, dranText } from './pausenuhr.js';
import { kannWeiter } from './seite-plan.js';
import { werteReihe, werteVomTraining } from './hantel.js';
import { ktKarte } from './seite-krafttest.js';
import { satzAuf, gewPlus, satzTeil, fsText, satzSehen } from './seite-satz.js';

/* ==================== Training läuft ==================== */
async function starte(tagId, datum = iso(), form, kurz) {
  if (
    S.aktiv &&
    !(await frage('Es läuft schon ein Training', `${S.aktiv.name} wird verworfen, wenn du ein neues startest.`, 'Neu starten'))
  )
    return;
  const t = kurz || startTag(tagId, datum);
  S.aktiv = {
    id: neuId(),
    tag: t?.id || null,
    name: t?.name || 'Freies Training',
    region: t?.region || 'g',
    datum,
    start: Date.now(),
    nach: datum !== iso(),
    phase: phaseAm(datum).art,
    rir: phaseAm(datum).rir,
    ...(orteDa() ? { ort: orteAn() ? S.einst.orte.jetzt : O.stamm(S.einst.orte) } : {}),
    ...(form ? { form } : {}),
    ueb: [],
  };
  S.aktiv.ueb = ortPlan(t?.ueb || []).map(ortUebung);
  V.vfrei = V.voff = null;
  V.training = true;
  V.offen = 0;
  V.timer = V.satz = V.zu = V.gestoppt = null;
  V.fauf = false;
  V.blatt = [];
  blatt();
  await sichere('aktiv');
  weiterMachen();
  wachbleiben();
}
export function trainingAnsicht() {
  if (fokusAn()) return fokusAnsicht(S.aktiv, V.offen);
  const a = S.aktiv,
    g = a.ueb.reduce((x, e) => x + e.saetze.length, 0);
  return `<div class="kopf"><div><h1>${escN(a.name)}</h1><p class="leise" id="stand">${
    a.nach || a.bearb ? `<b class="wann">${L.langDatum(a.datum)}.</b> ` : ''
  }${aktivStand()}</p><p class="leise gzeile"><b id="gesamt" role="timer" aria-label="Gesamtzeit">${gesamtText()}</b><span id="lauf">${laufText()}</span></p></div>${
    a.bearb
      ? ''
      : `<button class="rund voll loeschen" data-a="verwerfen" aria-label="${a.wieder ? 'Änderungen verwerfen' : 'Training löschen'}">${sym('tonne')}</button>`
  }<button class="rund voll" data-a="pausieren" aria-label="Zur Übersicht">${sym('runter')}</button></div>
    <div class="fort" aria-hidden="true"><i style="width:${g ? (satzZahl(a) / g) * 100 : 0}%"></i></div>
    <div class="phasen">${orteAn() ? ortKnopf(ortJetzt(), 'data-w="laeuft"') : ''}${
      a.phase && !a.bearb
        ? `<button class="phasenzeile" data-a="blatt" data-w="zyklus">${
            S.zyk.an && S.zyk.start && a.phase !== 'pause' ? phasenMarke(a.phase) : ''
          }<span>${akku(a.rir)}${reserveText(a.rir)}</span>${sym('weiter', 's')}</button>`
        : ''
    }${
      a.form && !a.bearb
        ? `<button class="phasenzeile form" data-a="form-auf" aria-label="Befinden: ${esc(BF.kurz(a.form))}">${sym('figur', 's')}<span>${esc(BF.kurz(a.form).replace(', kein Muskelkater', ''))}</span>${sym('weiter', 's')}</button>`
        : ''
    }</div>
    ${
      jugend() === 2 && !a.nach && !a.bearb ? `<p class="leise klein jungsatz">${JU.RUHIG.zuerst} ${JU.RUHIG.dabei}</p>` : ''
    }<div class="uebungen">${besetztTipp(a)}${uebungsListe(a.ueb, live(a) ? '' : wischTipp(a))}</div>
    <div class="stapel" style="margin-top:16px"><button class="knopf zwei" data-a="ueb-dazu">Übung hinzufügen</button>${
      a.ueb.length && !a.ueb.some(AB.offen)
        ? ''
        : `<button class="knopf leer" data-a="beenden">${a.bearb ? 'Änderungen speichern' : 'Training beenden'}</button>`
    }</div>`; // ist alles geschafft, steht es groß unten in der Leiste
}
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

Object.assign(BL, {
  training({ id }) {
    const w = S.w.get(id);
    if (!w) return { t: 'Training', r: '' };
    const to = L.tonnage(w, UM),
      rk = rekorde(w);
    return {
      t: w.name,
      r: `${flammeNeu()}<p class="tag">${L.langDatum(w.datum)}</p>${werteReihe(werteVomTraining(w))}${
        orteAn() ? `<p style="margin-top:12px">${ortKnopf(O.vonW(w, S.einst.orte), `data-id="${esc(id)}"`)}</p>` : ''
      }${w.phase && w.phase !== 'pause' ? `<p style="margin-top:12px">${phasenMarke(w.phase)}</p>` : ''}${
        w.form ? `<p class="leise" style="margin-top:10px">Vorher: ${esc(BF.kurz(w.form))}</p>` : ''
      }
      ${
        rk.length ? `<div class="hinweis" style="margin-top:14px"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''
      }<ul class="liste block">${w.ueb
        .filter(e => e.saetze.some(s => s.ok))
        .map((e, i, l) => {
          const u = U(e.id),
            n = naechsteVorgabe(w, e.id);
          return `<li class="${ssKlasse(l, i)}"><button class="r" data-a="tauf" aria-expanded="false">${fbild(e.id)}<span class="t">${ssMarke(l, i)}${esc(u.name)}<span>${e.saetze
            .filter(s => s.ok)
            .map(s => satzText(u, s))
            .join(', ')}${
            ohneRir(u)
              ? ''
              : (z =>
                  z.length
                    ? ` <span class="ganz">${akku(z.reduce((x, y) => x + y, 0) / z.length)}${AB.reserveWort(
                        Math.round(z.reduce((x, y) => x + y, 0) / z.length)
                      )}</span>`
                    : '')(
                  e.saetze
                    .filter(s => s.ok)
                    .map(s => satzRir(e, s))
                    .filter(x => x != null)
                )
          }</span>${
            n ? `<span>Nächstes Mal: <b style="color:var(--text)">${n}</b></span>` : ''
          }</span>${sym('runter', 's')}</button><div class="tinhalt" hidden>${e.saetze
            .filter(s => s.ok)
            .map(
              (s, j) =>
                `<p><span>Satz ${j + 1}</span><b>${satzMit(u, s)}</b><span class="ganz">${
                  ohneRir(u) ? '' : `${akku(satzRir(e, s))}${AB.reserveWort(satzRir(e, s))} in Reserve`
                }</span></p>`
            )
            .join(
              ''
            )}<div class="chips um"><button class="chip" data-a="bearbeiten" data-id="${id}" data-n="${w.ueb.indexOf(e)}">Ändern oder wechseln</button><button class="chip" data-a="geraet" data-id="${e.id}">Ausführung</button></div></div></li>`;
        })
        .join('')}</ul>${
        w.ohne?.length
          ? `<p class="leise klein" style="margin-top:12px">Ohne Werte aus der alten App: ${w.ohne.map(x => esc(U(x.id).name)).join(', ')}.</p>`
          : ''
      }
      <div class="stapel block">${
        V.blatt.at(-1)?.typ === 'training' ? `<button class="knopf zwei" data-a="bild-teilen" data-id="${id}">Als Bild teilen</button>` : ''
      }${
        kannWeiter(w) && !S.aktiv ? `<button class="knopf" data-a="training-weiter" data-id="${id}">Weiter trainieren</button>` : ''
      }<button class="knopf zwei" data-a="bearbeiten" data-id="${id}">Bearbeiten</button><button class="knopf weg" data-a="training-weg" data-id="${id}">Training löschen</button></div>`,
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  tauf: (_, el) => {
    const auf = el.getAttribute('aria-expanded') !== 'true';
    el.setAttribute('aria-expanded', auf);
    el.nextElementSibling.hidden = !auf;
  },
  /* Training */
  // Vor dem Training erst fragen, wie es geht. Nachgetragene Trainings und reine Cardiotage brauchen das nicht.
  starten: ({ id, d, mo }) =>
    mitOrtFrage(
      () => {
        V.startMo = mo || null;
        const t = startTag(id);
        if (S.einst.abfrage === false || (d && d !== iso()) || !t || !BF.muskeln(t.ueb, U).length) return starte(id, d || iso());
        V.form = { b: 2, k: {} };
        oeffne('form', { id });
      },
      { d }
    ),
  'form-auf': () => {
    V.form = structuredClone(S.aktiv.form);
    oeffne('form', { laeuft: true });
  },
  'form-b': ({ w }) => {
    V.form.b = Number(w);
    blatt();
  },
  'form-mehr': () => {
    V.blatt.at(-1).alle = true;
    blatt();
  },
  'form-ok': async () => {
    const p = V.blatt.at(-1),
      f = { b: V.form.b, k: Object.fromEntries(Object.entries(V.form.k).filter(([, x]) => x > 0)) };
    if (!p.laeuft) {
      await starte(p.id, iso(), f);
      if (V.blatt.at(-1)?.typ === 'form') zu();
      return;
    }
    S.aktiv.form = f;
    aktivNeu();
    zu();
    zeichne();
    toast('Dein Training ist angepasst');
  },
  fortsetzen: () => {
    V.training = true;
    weiterMachen();
    const pe = S.aktiv.pe,
      rest = pe - Date.now();
    if (!V.timer && rest > 0 && rest < 9e5) pauseAb(pe);
    wachbleiben();
  },
  'pause-weg': (d, el, ev) => {
    if (ev?.detail) return;
    V.timer = null;
    pauseMerken();
    sichere('aktiv');
    if (V.satz?.l[V.satz.j]?.ok) {
      V.satz = null;
      ruhig('.uebung.auf .saetze');
      satzSehen();
    }
    pauseZeigen();
    sag(dranText());
  }, // wer in der Pause einen geschafften Satz verbessert hat, sieht nach „Weiter“ wieder den nächsten
});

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
function uebungsListe(l, tipp = '') {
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
function ssZeigen(sprung) {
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
// Einmal sagen, dass man wischen kann. Der Hinweis bleibt in dem Training stehen, in dem er zuerst da war, und kommt danach nie wieder.
const wischTipp = a =>
  a.bearb || a.nach || a.ueb.length < 2 || (S.einst.weg.wisch && S.einst.weg.wisch !== a.id)
    ? ''
    : `<div class="wtipp">${sym(live(a) ? 'runter' : 'wisch')}<p>${
        live(a)
          ? '<b>Gerät besetzt?</b> Wisch nach unten und nimm eine andere Übung.'
          : '<b>Übungen kannst du wischen.</b> Nach rechts für einen Supersatz, nach links zum Wechseln.'
      }</p><button class="rund" data-a="wisch-ok" aria-label="Hinweis schließen">${sym('kreuz', 's')}</button></div>`;
// Leiste oben: runter zeigt mehr (Monat, Jahr), hoch wieder weniger, zur Seite blättert. Es drückt nur die Knöpfe, die dort stehen.
let gleitUm = null; // Übergang für den Tipp, der gerade läuft

const ziehbar = el => {
  el.addEventListener('click', e => {
    const k = e.target.closest('[data-a]'),
      a = k?.dataset.a;
    gleitUm = ['hwoche', 'hmonat', 'ewoche', 'emonat'].includes(a)
      ? uebergang(el, Number(k.dataset.w))
      : ['hstufe', 'estufe', 'ejmonat'].includes(a) && k.getAttribute('aria-pressed') !== 'true'
        ? uebergang(el, 0)
        : null;
  });
  ziehen(
    el,
    r => {
      const s = [...el.querySelectorAll('.stufen button')],
        i = s.findIndex(b => b.getAttribute('aria-pressed') === 'true');
      const b =
        r === 'runter'
          ? s[i + 1]
          : r === 'hoch'
            ? s[i - 1]
            : $$('[data-a=hwoche], [data-a=hmonat], [data-a=ewoche], [data-a=emonat]', el).find(
                x => x.dataset.w === (r === 'links' ? '1' : '-1')
              );
      return b && !b.disabled ? b : null;
    },
    b => {
      b.click();
      V.sprung = performance.now();
    }
  );
};
export const gleite = () => {
  const g = gleitUm;
  gleitUm = null;
  g?.($('.ziehbar'));
};
let wischer;
export const wischStart = () => {
  wischer = wischen($('#inhalt'), {
    zeile: '.uebung',
    nicht: 'input, .steller, .reserve, .vinhalt, .vfest',
    gilt: '.satz, .reserve',
    los: () => {
      if (S.einst.weg.wisch !== 1) hinweisWeg('wisch');
    },
    knopf: (el, seite) => {
      if (el.dataset.v) {
        const { v: id, n } = el.dataset,
          l = planTag(id)?.ueb,
          e = l?.[n];
        if (!e) return null;
        const k = (a, s, t, farbe) => ({ a, n, id, farbe, html: `${sym(s)}<b>${t}</b><b>Loslassen</b>`, tu: () => A[a]({ id, n }) });
        return seite < 0
          ? k('plantausch', 'tausch', 'Wechseln')
          : SS.partner(l, Number(n)) >= 0
            ? k('ss-planweg', 'trennen', 'Auflösen')
            : SS.geht(e, U(e.id))
              ? k('ss-planauf', 'paar', 'Supersatz', 'akz')
              : null;
      }
      const n = $('[data-a=oeffnen]', el)?.dataset.n,
        l = S.aktiv?.ueb,
        e = l?.[n];
      if (!e) return null;
      const k = (a, s, t, farbe) => ({
        a,
        n,
        farbe,
        html: `${sym(s)}<b>${t}</b><b>Loslassen</b>`,
        tu: () => {
          V.knopf = $('[data-a=ueb-menue], [data-a=oeffnen]', el);
          A[a]({ n });
        },
      });
      return seite < 0
        ? k('ueb-tausch', 'tausch', 'Wechseln')
        : SS.partner(l, Number(n)) >= 0
          ? k('ss-weg', 'trennen', 'Auflösen')
          : SS.geht(e, U(e.id))
            ? k('ss-auf', 'paar', 'Supersatz', 'akz')
            : null;
    },
  });
};
const wischBereit = lauf => {
  wischer(lauf);
  if (lauf && !S.einst.weg.wisch && $('.wtipp')) {
    S.einst.weg.wisch = S.aktiv.id;
    sichere('einst');
  }
};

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
function fokusAnsicht(a, i) {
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
const besetztTipp = a => {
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
function uebOben(sanft) {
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

/* ---------- Die feste Leiste unten ---------- */
Object.assign(A, {
  // Weggewischt: Die Übung bleibt offen, die Pause läuft weiter. Darunter steht die Liste, dort sucht man sich eine andere aus.
  'ueb-zu': () => {
    if (!fokusAn()) return;
    V.zu = S.aktiv.ueb[V.offen].id;
    V.offen = -1;
    V.satz = V.waehl = null;
    zeichne(true);
    $('.uebungen')?.classList.add('kommt');
    V.sprung = performance.now();
    sag('Alle Übungen');
  },
  'ueb-los': ({ n }) => uebNeu(Number(n)),
  weiter: ({ n, j }) => (j == null ? uebNeu(Number(n)) : A['satz-ok']({ n, j })),
  oeffnen: ({ n }, el, ev) => {
    n = Number(n);
    if (live(S.aktiv)) {
      if (V.offen >= 0) return A['ueb-zu']();
      const e = S.aktiv.ueb[n];
      V.waehl = V.waehl === e ? null : e;
      ruhig(`[data-a=oeffnen][data-n="${n}"]`, ev);
      return $('.ulos')?.scrollIntoView({ block: 'nearest' });
    }
    const zu = V.offen === n;
    V.satz = null;
    V.zu = zu ? S.aktiv.ueb[n].id : null;
    V.offen = zu ? -1 : n;
    ruhig(`[data-a=oeffnen][data-n="${n}"]`, ev);
    if (!zu) uebOben(true);
  },
  'fertig-auf': (d, el, ev) => {
    V.fauf = !V.fauf;
    ruhig('[data-a=fertig-auf]', ev);
  },
  'satz-auf': ({ n, j }, el, ev) => {
    const e = S.aktiv.ueb[n];
    j = Number(j);
    if (fokusAn() && satzAuf(e) === j) return;
    V.satz = satzAuf(e) !== j ? { l: e.saetze, j } : j === AB.satzDran(e) ? { l: e.saetze, j: -1 } : null;
    ruhig(`.szeile[data-n="${n}"][data-j="${j}"]`, ev);
    satzSehen();
  },
  'satz-ok': ({ n, j }, el, ev) => {
    n = Number(n);
    j = Number(j);
    const a = S.aktiv,
      l = a.ueb,
      e = l[n],
      x = e.saetze[j],
      u = U(e.id),
      war = V.offen;
    let k = 0;
    if (ev && V.hakt?.x === x && ev.timeStamp - V.hakt.t < 400) return; // Ein doppelter Tipp nimmt den Haken nicht gleich wieder weg
    // Nach dem Abhaken rutscht der nächste Satz unter den Finger. Ein zweiter Tipp an derselben Stelle gilt darum kurz nicht für ihn.
    if (ev && V.hakt && ev.detail > 0 && ev.timeStamp - V.hakt.t < 700 && Math.hypot(ev.clientX - V.hakt.cx, ev.clientY - V.hakt.cy) < 28)
      return;
    if (!x.ok) {
      if (['zusatz', 'zeit', 'cardio'].includes(u.art)) x.kg ??= 0;
      const fehlt = x.kg == null ? 'kg' : x.w > 0 ? '' : 'w';
      if (fehlt) {
        if (V.offen !== n || satzAuf(e) !== j) {
          V.offen = n;
          V.satz = { l: e.saetze, j };
          zeichne();
        }
        satzSehen();
        $(`input[data-n="${n}"][data-j="${j}"][data-k=${fehlt}]`)?.focus();
        return toast(
          fehlt === 'kg'
            ? 'Trag erst das Gewicht ein.'
            : `Trag erst die ${{ zeit: 'Sekunden', cardio: 'Minuten' }[u.art] || 'Wiederholungen'} ein.`
        );
      }
      e.saetze.slice(j + 1).forEach(y => {
        if (!y.ok && y.kg == null) y.kg = x.kg;
      });
    }
    if (ev) V.hakt = { x, t: ev.timeStamp, cx: ev.clientX, cy: ev.clientY };
    x.ok = !x.ok;
    V.satz = null;
    if (V.gestoppt?.x !== x) V.gestoppt = null;
    if (x.ok) {
      a.letzt = Date.now();
      if (!ohneRir(u)) {
        x.rir ??= Math.min(4, zielRir(e));
        k = nachgeregelt(e);
      }
      // Supersatz: ohne Pause zur anderen Übung. Ist hier alles geschafft, geht gleich die nächste Übung auf, die Pause läuft dabei.
      const p = SS.geschafft(l, n),
        zu = p ? p.zu : n;
      V.timer = null;
      if (l.some(AB.offen)) {
        V.offen = AB.offen(l[zu]) ? zu : AB.naechste(l, n);
        pauseStart(p ? p.pause : e.p);
        if (V.timer) V.timer.x = x;
      }
    } else {
      SS.zurueck(l, n);
      if (V.timer?.x === x) V.timer = null;
    }
    pauseMerken();
    sichere('aktiv');
    if (V.offen === war) {
      ruhig('.uebung.auf .saetze');
      satzSehen();
    } else if (SS.partner(l, war) === V.offen) {
      zeichne();
      ssZeigen(true);
    } else uebNeu(V.offen);
    sag(
      x.ok
        ? `${AB.offen(e) ? `Satz ${j + 1}` : u.name} geschafft. ${V.timer ? 'Pause. ' : ''}${dranText()}`
        : `Satz ${j + 1} ist wieder offen.`
    );
    if (knapp(x, u)) toast(KNAPP);
    else if (k) {
      const y = e.saetze.find(z => !z.ok);
      toast(
        y?.kg0 != null
          ? `Das war zu schwer. Weiter mit ${fmt(y.kg, 2)} kg und ${y.w} Wiederholungen.`
          : `Die offenen Sätze sind auf ${y?.w} Wiederholungen angepasst`
      );
    }
  },
  'ohne-start': ({ d }) => {
    const datum = d || iso();
    return starte(null, datum, undefined, { name: 'Ganzer Körper ohne Geräte', region: 'g', ueb: schnellListe(datum) });
  },
});

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { trainingAnsicht, wischBereit, ziehbar, fokusPasst });
