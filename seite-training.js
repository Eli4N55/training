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
import { iso, fmt, zahl, $, $$, esc, neuId, sym, mehrzahl, S, V, A, BL, I, H } from './zustand.js';
import { orteDa, orteAn, ortJetzt, ortW, UM, U, sichere, aktivBald, toast, frage, kgJetzt, ortKnopf, jugend } from './daten.js';
import { escN, leisteOben, chip, ohneRir, satzText, baby, fbild } from './bausteine.js';
import {
  phaseAm,
  akku,
  reserveText,
  phasenMarke,
  staerke,
  vorschlagFuer,
  vorgabe,
  bereiche,
  mitBereich,
  satzZahl,
  neueUebung,
  ortPlan,
  ortUebung,
  aufwaermZeile,
  rekorde,
  vorabMit,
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
  feldWert,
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
import { ktKarte, ktZeigen } from './seite-krafttest.js';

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
// Neues Gewicht für Satz j: Die offenen Sätze danach gehen mit, die Wiederholungen werden passend umgerechnet. Zurück beim ersten Gewicht steht wieder der erste Vorschlag (v0).
function kgSetzen(e, j, kg) {
  const x = e.saetze[j],
    alt = x.kg ?? x.kv,
    u = U(e.id);
  delete x.kv;
  e.saetze.forEach((y, i) => {
    if (i < j || (i > j && y.ok)) return;
    const war = i > j ? y.kg : alt;
    if (i === j || war === alt || war == null) {
      y.kg = kg;
      if (!x.ok) y.kgh = 1 + e.saetze.findLastIndex(s => s.ok);
    }
    if (y.ok || y.kg !== kg || y.hand || (y.folgt && x.hand) || !e.basis) return;
    delete y.folgt;
    y.v0 ??= { kg: y.kg0 ?? war, w: y.plan ?? y.w };
    delete y.kg0;
    const r = y.rir ?? zielRir(e);
    y.w = kg === y.v0.kg ? y.v0.w : T.wdhBei(u, e.basis, kg, i, r, kgJetzt(), e);
    y.w = y.plan = T.hoechstens(
      u,
      e.saetze.findLast((s, h) => h < i && s.ok && s.w > 0 && s.kg != null),
      kg,
      y.w,
      r,
      kgJetzt()
    );
    const vor = e.saetze[i - 1];
    if (vor?.kg === kg && vor.w > 0 && y.w > vor.w && (y.rir ?? 0) === (vor.rir ?? 0)) y.w = y.plan = vor.w; // Mit neuem Gewicht nie von Satz zu Satz mehr
  });
}

// Selbst eingetragene Wiederholungen gelten auch für alle offenen Sätze danach mit demselben Gewicht, solange dazwischen kein geschaffter liegt. Sätze davor und geschaffte bleiben. Das gilt auch, wenn man weniger schafft als geplant (folgt). Erst ein anderes Gewicht in einem noch nicht selbst eingetragenen Satz rechnet sie neu.
function wdhWeiter(e, j) {
  const w = e.saetze[j].w;
  e.saetze.forEach((y, i) => {
    if (i === j) y.hand = true;
    else if (i > j && !y.ok && (y.kg ?? null) === (e.saetze[j].kg ?? null) && !e.saetze.slice(j + 1, i).some(s => s.ok)) {
      y.w = y.plan = w;
      y.folgt = 1;
      delete y.hand;
      delete y.wb;
      delete y.v0;
    }
  });
}

// Genauso die Reserve. Wer mit Abstand zum Limit trainieren soll (unter 18, schwanger, Stillzeit), bekommt nie weniger als das Ziel vorgegeben.
function rirWeiter(e, j) {
  const r = Math.max(e.saetze[j].rir, jugend() || baby() ? zielRir(e) : 0);
  e.saetze.forEach((y, i) => {
    if (i > j && !y.ok) y.rir = Math.min(4, r);
  });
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
  schritt: ({ n, j, k, r }) => {
    const e = S.aktiv.ueb[n],
      x = e.saetze[j],
      u = U(e.id),
      G = T.gewichte(u, S.gew[e.id]),
      rauf = Number(r) > 0;
    if (k === 'rir') {
      e.eig = 1;
      const v = satzRir(e, x);
      x.rir = Math.min(4, v == null ? zielRir(e) : Math.max(0, v + Number(r)));
      rirWeiter(e, Number(j));
      if (knapp(x, u)) toast(KNAPP);
    } else if (k === 'kg' && !G.ohne && (G.schritt > 0 || G.liste)) {
      const neu = x.kg == null ? (G.min ?? 0) : rauf ? G.mehr(x.kg) : G.wenig(x.kg);
      if (neu == null)
        return toast(rauf ? `${fmt(x.kg, 2)} kg ist das höchste Gewicht an diesem Gerät.` : 'Weniger geht an diesem Gerät nicht.');
      kgSetzen(e, Number(j), neu);
      e.eig = 1;
    } else {
      const s = k === 'w' ? (u.art === 'zeit' ? 5 : 1) : u.art === 'cardio' ? 0.5 : 2.5;
      x[k] = Math.max(k === 'w' ? 1 : 0, Math.round(((x[k] || 0) + s * Number(r)) * 100) / 100);
      if (k === 'w') wdhWeiter(e, Number(j));
      else e.eig = 1;
    }
    satzGeaendert(Number(n), Number(j));
    sag(
      k === 'rir'
        ? `${AB.reserveWort(x.rir)} in Reserve`
        : `${fmt(x[k], 2)} ${
            k === 'w'
              ? ({ zeit: ['Sekunde', 'Sekunden'], cardio: ['Minute', 'Minuten'] }[u.art] || ['Wiederholung', 'Wiederholungen'])[
                  x[k] === 1 ? 0 : 1
                ]
              : ARTEN[u.art].kg
          }`
    );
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
function scheibenNeu(n, j) {
  const e = S.aktiv.ueb[n],
    u = U(e.id),
    je = L.jeSeite(u, e.saetze[j].kg || 0, ARTEN[u.art].stange),
    p = $('.uebung.auf .plaettchen, .finfo .plaettchen');
  if (p) p.innerHTML = je > 0 ? B.scheibenBild(je) : '';
}

Object.assign(I, {
  satz: (v, { n, j, k }, el) => {
    const e = S.aktiv.ueb[n],
      x = e.saetze[j],
      z = zahl(v);
    if (v.trim() === '') {
      if (k === 'kg' && x.kg != null) x.kv = x.kg;
      x[k] = null;
    } else if (z >= 0 && z <= 3600) {
      if (k === 'kg') {
        kgSetzen(e, Number(j), z);
        e.eig = 1;
      } else {
        x.w = Math.round(z);
        wdhWeiter(e, Number(j));
      }
    }
    satzGeaendert(Number(n), Number(j), el);
  },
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

/* ==================== Sätze und Weiter ==================== */
// Aufgeklappt ist immer nur ein Satz: der angetippte, sonst der nächste offene. V.satz hängt an den Sätzen selbst, darum stimmt es auch nach dem Verschieben oder Wechseln.
const satzAuf = e => (V.satz?.l === e.saetze && V.satz.j < e.saetze.length ? V.satz.j : AB.satzDran(e));
const satzWorte = (u, e, x) => {
  const r = ohneRir(u) ? null : satzRir(e, x);
  return `<b>${AB.kurz(u, x)}${r == null ? '' : ','}</b>${r == null ? '' : ` <small class="ganz">${akku(r)}${AB.reserveWort(r)} in Reserve</small>`}`;
};
const satzZeilen = (u, e, x) =>
  AB.zeilen(u, ARTEN[u.art].kg, ohneKg(u, e), ohneRir(u)).map(z =>
    z.k === 'kg' && x.kg > 0 && u.art !== 'hilfe' && T.gewichte(u, S.gew[e.id]).voll(x.kg) ? { ...z, s: `${z.s}, höchstes Gewicht` } : z
  );
const gewPlus = (u, e) =>
  u.art === 'cardio'
    ? ''
    : `<button class="gewplus" data-a="blatt" data-w="gewger" data-id="${esc(e.id)}">${sym('plus', 's')}Gewicht fehlt? Hinzufügen</button>`;
function satzTeil(u, e, x, n, j) {
  const auf = satzAuf(e) === j,
    fest = fokusAn(),
    d = `data-n="${n}" data-j="${j}"`,
    nr = `Satz ${j + 1}`,
    taste = (z, r) =>
      `<button data-a="schritt" ${d} data-k="${z.k}" data-r="${r}" aria-label="${r > 0 ? 'Mehr' : 'Weniger'} ${z.l}, ${nr}">${sym(r > 0 ? 'plus' : 'minus')}</button>`;
  const zahlen = z =>
    z.k === 'rir'
      ? `<b>${AB.reserveWort(satzRir(e, x))}</b>`
      : `<input data-i="satz" ${d} data-k="${z.k}" inputmode="${z.k === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${feldWert(x[z.k])}" placeholder="–" aria-label="${z.l}${z.k === 'kg' ? ` in ${z.s}` : ''}, ${nr}">`;
  const scheiben = () =>
    u.art === 'seite' || ARTEN[u.art].stange
      ? `<div class="plaettchen">${B.scheibenBild(L.jeSeite(u, x.kg || 0, ARTEN[u.art].stange))}</div>`
      : '';
  return `<div class="satz${x.ok ? ' ja' : ''}${auf ? ' auf' : j === AB.satzDran(e) ? ' dran' : ''}" ${d}><div class="skopf"><button class="szeile" data-a="satz-auf" ${d} aria-expanded="${auf}">${
    auf ? `<b>${nr}</b>` : `<span class="nr"><i class="nurvor">Satz </i>${j + 1}</span><span class="sw">${satzWorte(u, e, x)}</span>`
  }</button>${
    auf && e.saetze.length > 1 ? `<button class="sweg" data-a="satz-weg" ${d} aria-label="${nr} löschen">Löschen</button>` : ''
  }<button class="ab" data-a="satz-ok" ${d} aria-pressed="${x.ok}" aria-label="${nr} geschafft">${sym('haken')}</button></div>
    ${
      auf
        ? satzZeilen(u, e, x)
            .map(
              z =>
                `<div class="swert">${
                  z.k === 'w' && fest && wdhGeht(e)
                    ? `<button class="swdh" data-a="wdh-auf" data-n="${n}" aria-label="Wiederholungsbereich ändern, jetzt ${e.von} bis ${e.bis}">${z.n}<small>Ziel ${e.von} bis ${e.bis}${sym('runter', 's')}</small></button>`
                    : `<span>${z.n}<small data-s="${z.k}">${z.s}</small></span>`
                }<div class="steller">${taste(z, -1)}${zahlen(z)}${taste(z, 1)}</div></div>${z.k === 'kg' && !fest ? scheiben() + gewPlus(u, e) : ''}`
            )
            .join('')
        : ''
    }</div>`;
}
// Zahlen im aufgeklappten Satz und Text in den anderen, ohne neu zu zeichnen. Was sich von selbst mitändert, leuchtet kurz auf.
function werteZeigen(n, tippt) {
  const e = S.aktiv.ueb[n],
    u = U(e.id);
  ktZeigen(e, n);
  $$('.fs').forEach((z, j) => {
    const t = $('span', z),
      neu = e.saetze[j] && fsText(u, e.saetze[j]);
    if (neu && t.textContent !== neu) t.textContent = neu;
  });
  $$(`.satz[data-n="${n}"]`).forEach(z => {
    const x = e.saetze[z.dataset.j],
      t = $('.sw', z),
      r = $('.steller > b', z),
      s = $('[data-s=kg]', z);
    if (!x) return;
    if (t) {
      const neu = satzWorte(u, e, x);
      if (t.innerHTML !== neu) {
        t.innerHTML = neu;
        t.classList.remove('frisch');
        void t.offsetWidth;
        t.classList.add('frisch');
      }
    }
    $$('input', z).forEach(f => {
      if (f !== tippt) f.value = feldWert(x[f.dataset.k]);
    });
    if (r) r.textContent = AB.reserveWort(satzRir(e, x));
    if (s) s.textContent = satzZeilen(u, e, x).find(y => y.k === 'kg').s;
  });
}
function satzGeaendert(n, j, tippt) {
  nachgeregelt(S.aktiv.ueb[n]);
  werteZeigen(n, tippt);
  scheibenNeu(n, j);
  aktivBald();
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
const fsText = (u, x) =>
  x.kg == null || ['zeit', 'cardio', 'zusatz'].includes(u.art)
    ? AB.kurz(u, { ...x, kg: u.art === 'zusatz' || u.art === 'zeit' ? 0 : x.kg })
    : `${fmt(x.kg, 2)} × ${x.w ?? '–'}`;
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
/* Wiederholungsbereich mitten im Training wechseln. Das Gewicht der offenen Sätze rechnet die App passend um, Geschafftes bleibt. */
const wdhGeht = e => live(S.aktiv) && jugend() !== 2 && mitBereich(e) && e.saetze.some(x => !x.ok);
function mitWdh(e, von, bis) {
  const u = U(e.id),
    a = S.aktiv,
    r = zielRir(e),
    ph = phaseAm(a.datum),
    p = { id: e.id, s: e.saetze.length, von, bis, p: e.p },
    fertig = e.saetze.filter(x => x.ok && x.w > 0 && x.kg != null),
    auf = e.saetze.find(x => !x.ok);
  // Woraus die App rechnet: was heute schon geschafft ist, sonst der Krafttest, sonst das letzte Mal oder das Startgewicht, sonst das Gewicht, das gerade dort steht
  const aus = l =>
    T.vorschlag({
      u,
      p,
      ref: { saetze: l, start: true, tage: 0, datum: a.datum },
      ph: { art: 'normal', rir: r, basis: r, min: ph.min, mind: ph.mind },
      g: S.gew[e.id],
      koerper: kgJetzt(),
    });
  let v = fertig.length
    ? aus(fertig.map(x => ({ kg: x.kg, w: x.w, rir: x.rir ?? r })))
    : e.kt?.ok != null && e.basis?.t?.length
      ? aus(e.basis.t.map(t => ({ kg: e.basis.kg, w: Math.max(1, Math.round(t - r)), rir: r })))
      : vorschlagFuer(p, a.tag, a.datum, a.id, a.form);
  if ((v.art === 'neu' || v.saetze[0]?.kg == null) && auf?.kg > 0)
    v = aus([{ kg: auf.kg, w: auf.wb ? Math.round((e.von + e.bis) / 2) : auf.w, rir: r }]);
  // Reicht die Kraft mit diesem Gewicht rechnerisch nicht bis in den Bereich, einen Schritt leichter. Aber nicht, wenn es dann viel zu leicht wäre.
  if (v.basis?.t?.length && v.art !== 'deload' && v.art !== 'einstieg') {
    const G = T.gewichte(u, S.gew[e.id]),
      w = (kg, i) => T.wdhBei(u, v.basis, kg, i, v.rir, kgJetzt(), p);
    for (let k = 0; k < 3; k++) {
      const kg = v.saetze[0].kg,
        l = G.leichter(kg);
      if (w(kg, 0) >= von || l == null || w(l, 0) > bis) break;
      v = { ...v, saetze: v.saetze.map((_, i) => ({ kg: l, w: Math.max(1, Math.min(bis, w(l, i))) })) };
    }
  }
  let i = 0;
  const saetze = e.saetze.map(x => {
      if (x.ok) return x;
      const y = v.saetze[Math.min(i++, v.saetze.length - 1)];
      const w = e.schon ? Math.min(bis, y.w) : y.w;
      return { kg: y.kg ?? (u.art === 'zusatz' ? 0 : null), w, plan: w, ...(y.wb ? { wb: y.wb } : {}), ok: false };
    }),
    n = saetze.find(x => !x.ok),
    kg = n?.kg;
  return {
    ...e,
    eig: 1,
    von,
    bis,
    saetze,
    basis: v.basis || e.basis,
    art: v.art === 'neu' ? 'neu' : 'halten',
    text:
      kg == null || v.art === 'neu'
        ? v.text
        : `${
            n.w < von || n.w > bis ? `Genau für ${von} bis ${bis} passt hier kein Gewicht. Mach` : `Für ${von} bis ${bis} Wiederholungen:`
          } ${n.w} mit ${fmt(kg, 2)} kg.`,
  };
}
BL.wdhwahl = ({ n }) => {
  const e = S.aktiv?.ueb[n];
  if (!e) return { t: '', r: '' };
  const u = U(e.id),
    w = (V.wdhw ||= { von: e.von, bis: e.bis }),
    l = bereiche(),
    da = l.some(x => x[0] === e.von && x[1] === e.bis) ? l : [[e.von, e.bis, 'Wie jetzt'], ...l],
    neu = w.von !== e.von || w.bis !== e.bis;
  const kg = (a, b) => {
    const x = (a === e.von && b === e.bis ? e : mitWdh(e, a, b)).saetze.find(y => !y.ok)?.kg;
    return x == null ? '' : `${fmt(x, 2)} kg`;
  };
  return {
    t: 'Wiederholungen',
    r: `<p class="leise">${ssName(e)}: Die App passt das Gewicht der offenen Sätze gleich mit an.</p>${da
      .map(
        ([a, b, t]) =>
          `<button class="wahl" data-a="wdh-w" data-n="${n}" data-w="${a}" data-k="${b}" aria-pressed="${w.von === a && w.bis === b}"><span><b>${a} bis ${b}</b><small>${t || 'Empfohlen für Muskeln'}</small></span><span class="wtermin">${kg(a, b)}</span></button>`
      )
      .join('')}`,
    f: `<div class="paar">${
      S.aktiv.tag && imPlanTag(e.id)
        ? `<button class="knopf zwei" data-a="wdh-ok" data-n="${n}" data-w="immer" ${neu ? '' : 'disabled'}>Immer so</button>`
        : ''
    }<button class="knopf" data-a="wdh-ok" data-n="${n}" data-w="heute" ${neu ? '' : 'disabled'}>Nur heute</button></div>`,
  };
};
const imPlanTag = id => S.plan.tage.find(t => t.id === S.aktiv?.tag)?.ueb.find(x => x.id === id);

Object.assign(A, {
  'wdh-auf': ({ n }) => {
    V.wdhw = null;
    oeffne('wdhwahl', { n: Number(n) });
  },
  'wdh-w': ({ w, k }) => {
    V.wdhw = { von: Number(w), bis: Number(k) };
    blatt();
  },
  'wdh-ok': ({ n, w }) => {
    const a = S.aktiv,
      e = a?.ueb[n],
      z = V.wdhw;
    if (!e || !z) return;
    const neu = mitWdh(e, z.von, z.bis),
      q = w === 'immer' && imPlanTag(e.id),
      t = q && S.plan.tage.find(x => x.id === a.tag),
      alt = q && { von: q.von, bis: q.bis };
    a.ueb[n] = neu;
    V.wdhw = V.satz = null;
    if (q) {
      vorabMit(t, () => Object.assign(q, z));
      sichere('plan');
    }
    sichere('aktiv');
    alleZu();
    zeichne();
    const kg = neu.saetze.find(x => !x.ok)?.kg;
    toast(`${q ? 'Ab jetzt' : 'Heute'} ${z.von} bis ${z.bis}${kg == null ? '' : `, mit ${fmt(kg, 2)} kg`}`, () => {
      const i = S.aktiv === a ? a.ueb.indexOf(neu) : -1;
      if (i >= 0) {
        const l = neu.saetze;
        a.ueb[i] = { ...e, saetze: l.some(x => x.ok && !e.saetze.includes(x)) ? l : e.saetze };
        V.satz = null;
        sichere('aktiv');
      }
      if (q) {
        vorabMit(t, () => Object.assign(q, alt));
        sichere('plan');
      }
      zeichne();
    });
  },
});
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
const satzSehen = () => !fokusAn() && $('.satz.auf')?.scrollIntoView({ block: 'nearest' });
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
// Wird neu gezeichnet, während jemand tippt, bleiben Feld, Zahl und Schreibmarke, wie sie sind
function satzTippt() {
  const f = document.activeElement;
  if (f?.dataset?.i !== 'satz') return;
  feldFertig();
  const { n, j, k } = f.dataset,
    w = f.value,
    a = f.selectionStart,
    b = f.selectionEnd,
    id = S.aktiv?.ueb[n]?.id;
  return () => {
    const g = S.aktiv?.ueb[n]?.id === id && $(`input[data-i=satz][data-n="${n}"][data-j="${j}"][data-k="${k}"]`);
    if (!g) return;
    g.focus({ preventScroll: true });
    g.value = w;
    g.setSelectionRange(a, b);
  };
}
// Ein geschaffter Satz bleibt nie ohne Zahl zurück: Wer das Feld leert und weggeht, hat wieder den alten Wert
let feldVor = null;
const feldFertig = () => {
  const f = feldVor;
  if (!f?.x.ok || f.w == null || (f.k === 'kg' ? f.x.kg != null : f.x.w > 0)) return false;
  f.x[f.k] = f.w;
  return true;
};
$('#inhalt').addEventListener('focusin', e => {
  const { i, n, j, k } = e.target.dataset,
    x = i === 'satz' && S.aktiv?.ueb[n]?.saetze[j];
  feldVor = x ? { x, k, w: x[k] } : null;
});
$('#inhalt').addEventListener('focusout', e => {
  const { n, j } = e.target.dataset,
    da = feldFertig();
  feldVor = null;
  if (da && e.target.isConnected && S.aktiv?.ueb[n]?.saetze[j]) satzGeaendert(Number(n), Number(j));
});
$('#inhalt').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset.i === 'satz') e.target.blur();
});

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
  'satz-dazu': ({ n }) => {
    S.aktiv.ueb[n].eig = 1;
    const l = S.aktiv.ueb[n].saetze,
      z = l.at(-1);
    l.push({
      kg: z?.kg ?? null,
      w: z?.w ?? 8,
      plan: z?.w ?? 8,
      ...(z?.folgt || z?.hand ? { folgt: 1 } : {}),
      kgh: 1 + l.findLastIndex(s => s.ok),
      ok: false,
    });
    if (z?.rir != null) rirWeiter(S.aktiv.ueb[n], l.length - 2);
    V.satz = null;
    sichere('aktiv');
    ruhig('.uebung.auf .saetze');
    $$('.uebung.auf .satz').at(-1)?.scrollIntoView({ block: 'nearest' });
  },
  'satz-weg': ({ n, j }) => {
    const e = S.aktiv.ueb[n],
      l = e.saetze,
      i = j == null ? l.length - 1 : Number(j);
    if (l.length < 2) return;
    const [x] = l.splice(i, 1);
    e.eig = 1;
    V.satz = null;
    sichere('aktiv');
    ruhig('.uebung.auf .saetze');
    toast(`Satz ${i + 1} gelöscht`, () => {
      if (!S.aktiv?.ueb.some(y => y.saetze === l)) return;
      l.splice(i, 0, x);
      V.satz = null;
      sichere('aktiv');
      ruhig('.uebung.auf .saetze');
    });
  },
  'ohne-start': ({ d }) => {
    const datum = d || iso();
    return starte(null, datum, undefined, { name: 'Ganzer Körper ohne Geräte', region: 'g', ueb: schnellListe(datum) });
  },
});

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { trainingAnsicht, wischBereit, ziehbar, fokusPasst, satzTippt });
