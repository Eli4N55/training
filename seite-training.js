// Laufendes Training: Übersicht, starten, abhaken und weitergehen
import * as L from './logik.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import * as BF from './befinden.js';
import * as JU from './jung.js';
import * as O from './standort.js';
import { iso, fmt, $, esc, neuId, sym, S, V, A, BL, H } from './zustand.js';
import { orteDa, orteAn, ortJetzt, UM, U, sichere, toast, frage, ortKnopf, jugend } from './daten.js';
import { escN, ohneRir, satzText, fbild } from './bausteine.js';
import {
  phaseAm,
  akku,
  reserveText,
  phasenMarke,
  satzZahl,
  ortPlan,
  ortUebung,
  rekorde,
  startTag,
  aktivNeu,
  satzMit,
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
import { mitOrtFrage, zeichne, blatt, oeffne, zu, ruhig } from './zeichnen.js';
import { naechsteVorgabe } from './seite-kalorien.js';
import { schnellListe } from './seite-geraete.js';
import { laufText, gesamtText } from './seite-planer.js';
import { pauseStart, pauseMerken, pauseAb, pauseZeigen, wachbleiben, sag, dranText } from './pausenuhr.js';
import { kannWeiter, verwirft } from './seite-plan.js';
import { werteReihe, werteVomTraining } from './hantel.js';
import { satzAuf, satzSehen } from './seite-satz.js';
import { wischTipp } from './wischleisten.js';
import { uebungsListe, ssZeigen, fokusAnsicht, besetztTipp, uebOben, uebNeu, weiterMachen } from './seite-uebung.js';

async function starte(tagId, datum = iso(), form, kurz) {
  if (S.aktiv && !(await frage(...verwirft(S.aktiv, 'ein neues startest'), 'Neu starten'))) return;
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
    if (!V.timer && rest > 0 && rest < 9e5) {
      const [n, j] = S.aktiv.px || [],
        x = S.aktiv.ueb[n]?.saetze[j];
      pauseAb(pe, x?.ok ? x : undefined);
    }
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
        pauseStart(p ? p.pause : e.p, x);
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
Object.assign(H, { trainingAnsicht });
