// Verlauf: Momentum, Kraft, Gewicht, Essen, Cardio und der Rückblick
import * as L from './logik.js';
import { REGIONEN, GRUPPEN } from './uebungen.js';
import * as B from './bild.js';
import * as AB from './ablauf.js';
import * as T from './steigerung.js';
import * as M from './momentum.js';
import * as K from './kalorien.js';
import * as AK from './aktiv.js';
import * as EZ from './ersatz.js';
import * as PS from './pause.js';
import * as KB from './koerper.js';
import * as O from './standort.js';
import * as RB from './rueckblick.js';
import { iso, fmt, $, $$, esc, sym, mehrzahl, tonnen, S, V, A, BL, I } from './zustand.js';
import { UM, U, alleW, da, sichere, toast, frage, kgJetzt, jugend, ohneKcal } from './daten.js';
import {
  breite,
  einstKnopf,
  segment,
  chip,
  klappe,
  was,
  satzText,
  baby,
  fbild,
  figurBilder,
  figurArt,
  farbNamen,
  regionVon,
  prozent,
} from './bausteine.js';
import { wochenstand, phaseAm, leichteWoche, satzZahl, modusAm, filtere, rekorde, satzMit, ersatzPlan } from './vorschlag.js';
import { mKontext, momentumJetzt, empfehlung, tagesSumme, aktAm, grundZiel } from './tageswerte.js';
import { zeichne, blatt, oeffne, alleZu, neuzeichnen } from './zeichnen.js';
import { kfaKnopf, etappenTafel } from './seite-koerper.js';
import { vEssen } from './seite-kalorien.js';
import { wochenPhase, muskelListe } from './seite-plan.js';

/* ---------- Momentum ---------- */
const MWORT = { gruen: 'Läuft richtig gut', gelb: 'Guter Weg, da geht mehr', rot: 'Hier fehlt noch einiges' };
const AMPELWORT = { gruen: 'stark', gelb: 'geht noch mehr', rot: 'zu wenig', grau: 'noch keine Daten' };
export function momentumKurz() {
  const m = momentumJetzt();
  if (m.volumen.wert == null && m.progression.wert == null) return '';
  const l = [
      ['Volumen', m.volumen.wert],
      ['Progression', m.progression.wert],
      ['Gewicht', m.gewicht.wert],
    ].filter(x => x[1] != null),
    auf = !!V.auf.moz;
  return `<section class="tafel momo"><button class="moz" data-a="klappe" data-k="moz" data-kurz="1" aria-expanded="${auf}" aria-controls="kl-moz">${B.ring(
    m.wert,
    { g: 58, s: 7, f: B.AMPEL[M.ampel(m.wert)], mitte: m.wert }
  )}<span class="t"><b>Momentum</b><small>${
    m.wert == null ? 'Wie gut es läuft' : `${m.wert} von 100. ${MWORT[M.ampel(m.wert)]}.`
  }</small></span>${sym('runter', 's')}</button>${was(
    'mo',
    'Momentum',
    'Momentum zeigt von 0 bis 100, wie gut Trainingsmenge, Kraft und Gewicht gerade zu deinem Plan passen.'
  )}
    <div id="kl-moz" ${auf ? '' : 'hidden'}>${l
      .map(([n, w]) => `<p class="mzeile"><span>${n}</span><i style="--w:${w}%;--f:${B.AMPEL[M.ampel(w)]}"></i><b>${w}</b></p>`)
      .join('')}<button class="knopf zwei" data-a="momentum">Im Verlauf ansehen</button></div></section>`;
}

export function vCardio() {
  const h = iso(),
    wo = Array.from({ length: 8 }, (_, i) => {
      const mo = L.plus(L.montag(h), -7 * i);
      return { mo, l: Array.from({ length: 7 }, (_, j) => aktAm(L.plus(mo, j))).flat() };
    }),
    w = wo[0].l,
    m = AK.whoMinuten(w),
    jung = S.einst.person?.alter < 18,
    alt = wo.flatMap(x => x.l).sort((a, b) => (a.d < b.d ? 1 : -1)),
    max = Math.max(150, ...wo.map(x => AK.whoMinuten(x.l)));
  return `<section class="tafel"><div class="mitring">${B.ring(jung ? 0 : (m / 150) * 100, {
    g: 84,
    s: 9,
    f: 'var(--gruen2)',
    mitte: `${fmt(m)}<small>Min.</small>`,
  })}<div class="t"><b class="raum">Diese Woche</b><p class="leise klein">${
    jung
      ? 'Unter 18 empfiehlt die WHO im Schnitt eine Stunde Bewegung am Tag, Schule und Wege zählen mit.'
      : `${m >= 150 ? 'Geschafft: ' : ''}Die WHO empfiehlt 150 Minuten Ausdauer pro Woche. Anstrengende Minuten zählen doppelt.`
  }</p></div></div></section>
    <button class="knopf" style="margin:14px 0" data-a="blatt" data-w="aktiv">Aktivität eintragen</button>
    ${
      alt.length
        ? `<section class="block"><h2>Letzte acht Wochen</h2>${[...wo]
            .reverse()
            .map(x => {
              const v = AK.whoMinuten(x.l);
              return `<div class="cwoche kurz"><span>${L.tagMonat(x.mo)}</span><div class="spur"><i style="width:${(v / max) * 100}%;background:var(--gruen2)"></i></div><span class="z">${fmt(v)} Min.</span></div>`;
            })
            .join('')}</section>
    <section class="block"><h2>Einträge</h2><ul class="liste">${alt
      .slice(0, 30)
      .map(
        a =>
          `<li class="r"><span class="t">${esc(AK.ARTEN[a.art][0])}<span><b class="wann">${L.langDatum(a.d)}</b>, ${fmt(a.min)} Min.${a.auto ? ', aus dem Training' : ''}</span></span>${
            ohneKcal() ? '' : `<span class="w">${fmt(a.kcal)}<small>kcal</small></span>`
          }${
            a.auto
              ? ''
              : `<button class="rund" data-a="akt-weg" data-id="${a.id}" aria-label="${esc(AK.ARTEN[a.art][0])} löschen">${sym('kreuz', 's')}</button>`
          }</li>`
      )
      .join('')}</ul></section>`
        : '<p class="leise">Hier landet alles neben dem Krafttraining. Cardiogeräte aus deinem Trainingsplan zählen von selbst mit.</p>'
    }`;
}

/* ---------- Rückblick nach jeder Runde ---------- */
const rbRunde = (weit = 3) =>
  !S.zyk.an || !S.zyk.start || jugend() === 2
    ? null
    : (r => (r && alleW().filter(w => w.ende && !w.start0 && w.datum >= r.von && w.datum <= r.bis).length > 5 ? r : null))(
        RB.runde(
          wochenPhase,
          iso(),
          mo => {
            const l = wochenstand(mo).filter(t => t.t && !t.frei);
            return l.length > 0 && l.every(t => t.w || t.aus);
          },
          weit
        )
      );
const rbNeu = () => {
  const r = rbRunde();
  return r && S.einst.rueck?.id !== r.id && L.abstand(r.bis, iso()) <= RB.WARTET ? r : null;
};
const rbKurz = r =>
  r.wochen.map(x => {
    const st = wochenstand(x.mo).filter(t => t.t && !t.frei);
    return { ...x, ist: st.filter(t => t.w).length, soll: st.length };
  });
function rbDaten(r) {
  const alle = alleW().filter(w => w.ende && !w.start0),
    erster = alle.reduce((a, w) => (w.datum < a ? w.datum : a), '9999'),
    ws = alle.filter(w => w.datum >= r.von && w.datum <= r.bis),
    g = O.getrennt(alleW(), UM, S.einst.orte),
    P = S.einst.ziel,
    jung = jugend() || baby();
  const wochen = r.wochen.map(x => {
      const st = wochenstand(x.mo).filter(t => t.t && !t.frei && (t.w || t.datum >= erster));
      return { ...x, ist: st.filter(t => t.w).length, soll: st.length, ids: st.map(t => t.w?.id) };
    }),
    im = new Set(wochen.flatMap(x => x.ids));
  const kraft = RB.kraft({ ws: g.ws, map: g.map, kg: S.kg, wochen: r.wochen });
  for (const x of kraft.l) {
    x.name = esc(x.u.name);
    const mit = L.stark(x.u, x.von, x.bis)
      ? s => `${satzMit(x.u, s)}${s.rir == null ? '' : ` (${AB.reserveWort(s.rir)} in Reserve)`}`
      : s => satzMit(x.u, s);
    x.vonT = mit(x.von);
    x.bisT = mit(x.bis);
  }
  const heut = iso(),
    ende = r.bis < heut ? r.bis : heut,
    tage = Array.from({ length: L.abstand(r.von, r.bis < heut ? r.bis : heut) + 1 }, (_, i) => {
      const d = L.plus(r.von, i);
      return (S.f.get(d) || []).length && P?.e ? tagesSumme(d).e / (grundZiel(d).e || P.e) : null;
    }),
    da = tage.filter(x => x != null).length;
  const gl = L.glatt(S.kg).filter(x => x.d >= r.von && x.d <= r.bis),
    essen =
      !ohneKcal() && P?.e && da > 6
        ? {
            tage,
            da,
            eiweiss: tage.filter(x => x >= 0.9).length,
            ziel: grundZiel(ende).e,
            wechsel: tage.some((x, i) => x != null && grundZiel(L.plus(r.von, i)).e !== grundZiel(ende).e),
            kg: !jung && gl.length > 5 && L.abstand(gl[0].d, gl.at(-1).d) > 20 ? [gl[0].m, gl.at(-1).m] : null,
          }
        : null;
  return {
    ...r,
    wochen,
    ist: wochen.reduce((a, x) => a + x.ist, 0),
    soll: wochen.reduce((a, x) => a + x.soll, 0),
    extra: ws.filter(w => !im.has(w.id)).length,
    kraft,
    arbeit: RB.arbeit({ ws, map: UM }),
    best: ws.reduce((a, w) => a + rekorde(w).length, 0),
    essen,
    modus: modusAm(ende),
  };
}
// Für stehende Übungen ein ähnliches Gerät, das es gibt und das an dem Tag noch nicht dran ist
function rbTausch(id) {
  const t = S.plan.tage.filter(t => t.ueb.some(p => p.id === id)),
    heute = [...new Set(t.flatMap(x => x.ueb.map(p => p.id)))];
  return EZ.ersatz(U(id), da(), { heute, neuling: S.plan.wunsch?.stufe !== 'geuebt', ort: EZ.ortVon(S.plan, U) }).l[0]?.u;
}
function rbWeiter(p) {
  const d = p.d,
    ziel = !jugend() && !baby() && S.einst.ziel && S.einst.modus,
    e = ziel ? empfehlung() : null,
    n = T.folge(S.zyk).length;
  p.modus ??= S.einst.modus;
  p.steht ??= RB.stehen(d.kraft, S.plan, d.modus)
    .map(x => {
      const q = S.plan.tage.flatMap(t => t.ueb).find(y => y.id === x.id);
      return { id: x.id, neu: rbTausch(x.id)?.id, mehr: q.s < 4, w: '' };
    })
    .filter(x => x.neu || x.mehr);
  return {
    f: 'weiter',
    t: 'Nächste Runde',
    r: `${
      ziel
        ? `<h3 class="rbtitel">Was ist dein Ziel für die nächsten ${n} Wochen?</h3>${Object.entries(K.MODI)
            .map(
              ([k, m]) =>
                `<button class="wahl" data-a="rb-ziel" data-w="${k}" aria-pressed="${p.modus === k}"><span><b>${m.name}</b><small>${k === S.einst.modus ? 'Wie bisher' : m.kurz}</small></span>${e?.modus === k ? '<i class="empf">Empfohlen</i>' : ''}</button>`
            )
            .join('')}`
        : `<h3 class="rbtitel">Bereit für die nächste Runde?</h3>`
    }
    ${
      p.steht.length
        ? `<h3 class="rbzwischen">${p.steht.length === 1 ? 'Diese Übung kam' : 'Diese Übungen kamen'} nicht voran</h3>${p.steht
            .map(
              (x, i) =>
                `<div class="rbsteht"><p>${esc(U(x.id).name)}</p><div class="chips um">${[
                  ['', 'So lassen'],
                  ...(x.mehr ? [['mehr', 'Ein Satz mehr']] : []),
                  ...(x.neu
                    ? [['neu', `Tauschen: ${U(x.neu).name}${U(x.neu).name === U(x.id).name ? ` (${GRUPPEN[U(x.neu).gruppe]})` : ''}`]]
                    : []),
                ]
                  .map(
                    ([w, t]) =>
                      `<button class="chip" data-a="rb-ueb" data-n="${i}" data-w="${w}" aria-pressed="${x.w === w}">${esc(t)}</button>`
                  )
                  .join('')}</div></div>`
            )
            .join('')}`
        : `<p class="rbtext klein">${
            d.kraft.l.length ? 'Keine Übung steht still. Dein Plan bleibt, wie er ist.' : 'Dein Plan bleibt, wie er ist.'
          }</p>`
    }`,
    k:
      p.modus !== S.einst.modus && ziel
        ? `Weiter mit ${K.MODI[p.modus].name}`
        : p.steht.some(x => x.w)
          ? 'Plan anpassen und starten'
          : 'Nächste Runde starten',
  };
}
const rbBlatt = p => {
  p.d ??= rbDaten(p.runde);
  p.s ??= 0;
  const l = RB.seiten(p.d),
    k = l[p.s],
    x = k === 'weiter' ? rbWeiter(p) : RB.seite(k, p.d);
  return {
    t: x.t,
    r: `<div class="rb" data-f="${x.f}" data-s="${k}">${RB.weg(p.s, l.length)}${x.r}</div>`,
    f: `<div class="rbfuss">${
      p.s ? `<button class="rund voll" data-a="rb-seite" data-r="-1" aria-label="Vorige Seite">${sym('zurueck')}</button>` : ''
    }<button class="knopf" data-a="${k === 'weiter' ? 'rb-fertig' : 'rb-seite'}" data-r="1">${k === 'weiter' ? x.k : p.s ? 'Weiter' : 'Ansehen'}</button></div>`,
  };
};
export const rbKarte = () => {
  const r = !S.aktiv && rbNeu();
  if (!r) return '';
  const d = rbKurz(r);
  return `<button class="rbkarte" data-a="rb-auf">${RB.stange(d, { klein: true })}<span><b>Dein ${r.wochen.length}-Wochen-Rückblick ist da</b><small>${mehrzahl(
    d.reduce((a, x) => a + x.ist, 0),
    'Training',
    'Trainings'
  )}, deine Kraft und dein nächstes Ziel</small></span>${sym('weiter', 's')}</button>`;
};
const rbZeile = () => {
  const r = rbRunde(20);
  return r
    ? `<button class="rbkarte" data-a="rb-auf">${RB.stange(rbKurz(r), { klein: true })}<span><b>Letzter Rückblick</b><small>${L.tagMonat(r.von)} bis ${L.tagMonat(r.bis)}</small></span>${sym('weiter', 's')}</button>`
    : '';
};
// Kommt einmal von selbst, danach bleibt die Karte auf der Startseite, bis der Rückblick angesehen wurde
export async function rbMelden() {
  const r = !S.aktiv && !V.blatt.length && !$('#frage').open && rbNeu();
  if (!r || S.einst.rueckda === r.id) return;
  S.einst.rueckda = r.id;
  sichere('einst');
  const q = frage(
    `${r.wochen.length} Wochen sind geschafft`,
    'Dein Rückblick ist fertig: was du durchgezogen hast, wie sich deine Kraft entwickelt hat und wie es weitergeht.',
    'Ansehen'
  );
  $('#frage-titel').insertAdjacentHTML('beforebegin', RB.stange(rbKurz(r), { klein: true }));
  $('#frage [data-nein]').textContent = 'Später';
  if (await q) A['rb-auf']();
}

/* ==================== Verlauf ==================== */
export function verlaufAnsicht() {
  const j = jugend() === 2;
  if (j && V.verlauf === 'gewicht') V.verlauf = 'momentum';
  return `<div class="kopf"><h1>Verlauf</h1>${einstKnopf()}</div>${segment(
    'verlaufteil',
    V.verlauf,
    [
      ['momentum', 'Momentum'],
      ['kraft', 'Kraft'],
      ['gewicht', 'Gewicht'],
      ['essen', 'Essen'],
      ['cardio', 'Cardio'],
    ].filter(([k]) => !j || k !== 'gewicht')
  )}${{ momentum: vMomentum, kraft: vKraft, gewicht: vGewicht, essen: vEssen, cardio: vCardio }[V.verlauf]()}`;
}
const grund = x =>
  `<div class="grund" style="--f:${B.AMPEL[M.ampel(x.wert)]}"><i></i><b>${esc(x.titel)}</b><span class="z">${x.zahl || ''}</span><p>${esc(x.text)}</p></div>`;
const teilKopf = (t, w) =>
  `<div class="zeile"><h2>${t}</h2><span class="gross" style="font-size:32px;color:${B.AMPEL[M.ampel(w)]}">${w ?? '–'}</span></div>`;
// Wo passt in den nächsten Tagen ein Satz mehr für diese Gruppe?
function satzTipp(k) {
  if (jugend() === 2 || leichteWoche(iso())) return '';
  const h = iso(),
    teile = M.GRUPPEN6[k][1];
  for (let i = 0; i < 2; i++)
    for (const t of wochenstand(L.plus(L.montag(h), i * 7)))
      if (!t.aus && !t.w && t.datum >= h) {
        const p = t.t.ueb.find(p => U(p.id).prim.some(m => teile.includes(m)));
        if (p) return ` Häng ${t.datum === h ? 'heute' : `am ${L.TAGE[L.wtag(t.datum)]}`} bei ${U(p.id).name} einen Satz an.`;
      }
  return '';
}
export function vMomentum() {
  const h = iso(),
    mo = V.woche,
    so = L.plus(mo, 6),
    jetzt = mo === L.montag(h),
    m = jetzt ? momentumJetzt() : M.momentum(mKontext(so)),
    g = M.erklaere(m, { modus: modusAm(jetzt ? h : so), ruhig: leichteWoche(jetzt ? h : mo) }),
    teil = t => g.filter(x => x.teil === t),
    art = phaseAm(jetzt ? h : mo).art;
  // Alles auf dieser Seite gilt für dieselben sieben Tage
  const {
      von,
      bis,
      muskeln: { ist, soll },
    } = m.volumen,
    vg = teil('volumen'),
    voll = vg.filter(x => x.wert >= 80),
    ws = alleW().filter(w => w.ende && !w.start0 && w.datum >= von && w.datum <= bis),
    to = ws.reduce((a, w) => a + L.tonnage(w, UM), 0),
    roh = M.momentumReihe(mKontext(jetzt ? h : so), 8),
    reihe = roh.slice(
      Math.min(
        4,
        Math.max(
          0,
          roh.findIndex(x => x.v != null)
        )
      )
    );
  return `${rbZeile()}<div class="zeile" style="margin-bottom:12px"><h2>${
    jetzt ? 'Letzte 7 Tage' : `${L.tagMonat(mo)} bis ${L.tagMonat(so)}`
  }</h2><button class="rund" data-a="woche" data-w="-7" aria-label="Vorige Woche">${sym('zurueck')}</button><button class="rund" data-a="woche" data-w="7" aria-label="Nächste Woche" ${jetzt ? 'disabled style="opacity:.3"' : ''}>${sym('weiter')}</button></div>
    ${
      m.wert == null
        ? `<section class="tafel"><p>${
            alleW().some(w => w.ende && !w.start0) ? 'Nach deinem nächsten Training' : 'Nach deinem ersten Training'
          } zeigt dir die App hier, wie gut ${
            m.gewicht.aus ? 'Volumen und Kraft' : 'Volumen, Kraft und Gewicht'
          } zusammenpassen.</p></section>`
        : `<section class="tafel"><div class="energie">${B.ring(m.wert, {
            g: 124,
            s: 13,
            f: B.AMPEL[M.ampel(m.wert)],
            mitte: `<b style="font-size:38px">${m.wert}</b><small>von 100</small>`,
          })}<div><h2>${MWORT[M.ampel(m.wert)]}</h2><p class="leise klein" style="margin-top:6px">Momentum zeigt, wie gut es läuft. ${
            m.gewicht.aus
              ? 'Volumen und Progression zählen gleich viel.'
              : 'Volumen und Progression zählen je 40&nbsp;%, das Gewicht 20&nbsp;%.'
          }</p></div></div></section>`
    }
    <section class="tafel">${teilKopf('Volumen', m.volumen.wert)}<p class="leise klein">Sätze der letzten 7 Tage im Vergleich zu deinem Plan${
      art === 'deload' ? ' im Deload' : art === 'einstieg' ? ' im Wiedereinstieg' : ''
    }. Nebenmuskeln zählen halb.${
      PS.freieTage(S.pausen, L.plus(jetzt ? h : so, -6), jetzt ? h : so) ? ' Freie Tage zählen nicht mit.' : ''
    }</p>${B.netz(m.volumen.gruppen.map(x => ({ ...x, ampel: M.ampel(x.wert) })))}
      ${vg
        .filter(x => !voll.includes(x))
        .map(x => grund({ ...x, text: x.text + (jetzt && x.wert != null && !m.volumen.fehlt.length ? satzTipp(x.k) : '') }))
        .join('')}${
        voll.length
          ? klappe(
              'mgut',
              `<i class="punkt" style="background:var(--gruen2)"></i>${
                voll.length === 6
                  ? 'Alle Muskelgruppen haben genug'
                  : voll.length > 1
                    ? `${voll.length} Muskelgruppen haben genug`
                    : `${esc(voll[0].titel)}: genug`
              }`,
              voll.map(grund).join('')
            )
          : ''
      }</section>
    <section class="tafel">${teilKopf('Progression', m.progression.wert)}<p class="leise klein">${
      modusAm(jetzt ? h : so) === 'abnehmen' ? 'Ob du deine Kraft beim Abnehmen hältst' : 'Ob du stärker wirst'
    }, gerechnet aus den letzten sechs Wochen.</p>${teil('progression').map(grund).join('')}<button class="knopf zwei kl auto" style="margin-top:10px" data-a="verlaufteil" data-w="kraft">Alle Kurven</button></section>
    ${
      m.gewicht.aus
        ? ''
        : `<section class="tafel">${teilKopf('Körpergewicht', m.gewicht.wert)}${teil('gewicht').map(grund).join('')}<button class="knopf zwei kl auto" style="margin-top:10px" data-a="verlaufteil" data-w="gewicht">Zum Gewicht</button></section>`
    }
    ${
      reihe.filter(x => x.v != null).length > 1
        ? `<section class="tafel"><h2>Momentum im Verlauf</h2><div class="reihe" role="img" aria-label="Momentum der letzten acht Wochen">${reihe
            .map(
              x =>
                `<span style="--f:${B.AMPEL[M.ampel(x.v)]}"><b>${x.v ?? ''}</b><i style="height:${(x.v ?? 0) * 0.52}px"></i>${L.tagMonat(x.d)}</span>`
            )
            .join('')}</div></section>`
        : ''
    }
    <section class="block"><h2>Muskeln im Detail</h2><p class="leise" style="margin-bottom:12px">${jetzt ? 'Letzte 7 Tage' : 'In dieser Woche'}: ${mehrzahl(
      ws.reduce((a, w) => a + satzZahl(w), 0),
      'Satz',
      'Sätze'
    )}${tonnen(to, ' bewegt')}.</p><div class="koerper">${KB.koerperBild(ist, soll, figurArt())}</div><div class="farbhilfe">${Object.entries(
      REGIONEN
    )
      .map(([r, t]) => `<div><i style="background:${KB.FARBSTUFEN[r]}"></i>${t}</div>`)
      .join(
        ''
      )}</div><p class="leise klein" style="margin-bottom:14px">Je heller ein Muskel leuchtet, desto mehr vom Plan ist geschafft. Dunkel heißt wenig.</p>
    ${klappe(
      'muskeln',
      'Jeden Muskel einzeln',
      `<p class="leise klein">Die Zahlen sind Sätze. Grau ist dein Plan, farbig hast du geschafft. Nebenmuskeln zählen halb.</p>${muskelListe(ist, soll)}`
    )}</section>`;
}
const SPANNEN = { '4w': ['4 Wochen', 28], '3m': ['3 Monate', 91], '1j': ['1 Jahr', 365], alle: ['Alles', 99999] };
const spannenChips = () =>
  `<div class="chips um" style="margin-bottom:16px">${Object.entries(SPANNEN)
    .map(([k, [t]]) => chip('spanne', k, t, V.spanne === k))
    .join('')}</div>`;
function kraftListe() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]);
  const g = O.getrennt(alleW(), UM, S.einst.orte);
  return [...g.map.values()]
    .map(u => {
      const p = L.verlauf(g.ws, u, S.kg).filter(x => x.d >= ab && !x.leicht);
      return { u, p, a: L.aenderung(p) };
    })
    .filter(x => x.p.length)
    .sort((x, y) => (y.a ?? -1e9) - (x.a ?? -1e9));
}
// Plus ist grün, Minus rot. Die Farbe der Region sagt nichts über gut oder schlecht.
const prozentFarbig = a => `<span class="${a >= 0.5 ? 'plus' : a <= -0.5 ? 'minus' : ''}">${prozent(a) || '–'}</span>`;
// Ab so vielen Übungen gibt es ein Suchfeld. Beim Tippen wird nur die Liste neu gezeichnet, so bleibt die Tastatur offen.
const KRAFTSUCHE = 8;
function kraftZeilen(l) {
  const gut =
      l.length > KRAFTSUCHE && V.ksuche?.trim()
        ? new Set(
            filtere(
              l.map(x => x.u),
              V.ksuche
            )
          )
        : null,
    z = gut ? l.filter(x => gut.has(x.u)) : l;
  return `<ul class="liste">${
    z
      .map(
        ({ u, p, a }) =>
          `<li><button class="r" data-a="kraft" data-id="${u.id}">${fbild(u.id)}<span class="t">${esc(u.name)}<span>Bester Satz <span class="ganz">${satzText(u, p.at(-1).satz)}</span></span></span>${B.mini(p, B.regionFarbe(regionVon(u)))}<span class="w" style="min-width:58px">${prozentFarbig(a)}</span></button></li>`
      )
      .join('') || '<li class="r leise">Nichts gefunden</li>'
  }</ul>`;
}
export function vKraft() {
  const l = kraftListe(),
    mit = l.filter(x => x.a != null && !['cardio'].includes(x.u.art)),
    m = mit.length ? mit.reduce((a, x) => a + x.a, 0) / mit.length : null;
  return `${spannenChips()}${
    l.length
      ? `${
          m == null
            ? '<p class="leise">Ab dem zweiten Training mit einer Übung siehst du hier, wie stark du geworden bist.</p>'
            : `<p><span class="gross">${prozentFarbig(m)}</span> <span class="leise">im Schnitt über ${mehrzahl(mit.length, 'Übung', 'Übungen')}</span></p>`
        }${farbNamen(l.map(x => regionVon(x.u)))}
    ${
      l.length > KRAFTSUCHE
        ? `<label class="suche" style="margin-top:16px">${sym('lupe')}<input type="search" data-i="ksuche" value="${esc(V.ksuche || '')}" placeholder="Übung oder Muskel suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Übung oder Muskel suchen"></label>`
        : ''
    }<div id="kliste" style="margin-top:${l.length > KRAFTSUCHE ? 8 : 16}px">${kraftZeilen(l)}</div>
    <p class="leise klein" style="margin-top:12px">Verglichen wird das geschätzte Maximalgewicht aus dem besten Satz, mit deiner Reserve eingerechnet. Ohne Geräte zählen die Wiederholungen. Deload und Wiedereinstieg zählen nicht. Warst du müde oder hattest Muskelkater, zählt das Training nur, wenn du mindestens so stark warst wie davor.</p>`
      : `<section class="tafel"><p>${
          alleW().some(w => w.ende && !w.start0 && w.datum >= L.plus(iso(), -SPANNEN[V.spanne][1]))
            ? 'In diesem Zeitraum gibt es nur leichte Trainings. Deload, Wiedereinstieg und Trainings, bei denen du müde warst oder Muskelkater hattest, zählen für die Kurve nicht.'
            : 'In diesem Zeitraum gibt es noch keine Trainings. Nach dem ersten Eintrag beginnt hier deine Kurve.'
        }</p></section>`
  }`;
}
export function vGewicht() {
  const ab = L.plus(iso(), -SPANNEN[V.spanne][1]),
    g = L.glatt(S.kg).filter(x => x.d >= ab),
    p = g.map(x => ({ d: x.d, v: x.kg, m: x.m, t: 'Mittel aus 7 Tagen' }));
  const diff = p.length > 1 ? p.at(-1).m - p[0].m : null;
  return `${spannenChips()}${
    p.length
      ? `<p><span class="gross">${fmt(p.at(-1).m, 1)}</span> <span class="leise">kg im Mittel${
          diff == null ? '' : `, ${diff >= 0 ? '+' : ''}${fmt(diff, 1)} kg`
        }</span></p>${
          p.length > 1 ? '<p class="leise klein">Punkte sind deine Einträge, die Linie ist das Mittel aus 7 Tagen.</p>' : ''
        }${B.linie('kg', p, { b: breite(), farbe: 'var(--gruen)' })}`
      : '<section class="tafel"><p>Noch kein Gewicht eingetragen. Am besten morgens nach dem Aufstehen wiegen.</p></section>'
  }
    <button class="knopf ${p.length ? 'zwei' : ''}" style="margin:14px 0" data-a="blatt" data-w="wiegen">Gewicht eintragen</button>${etappenTafel()}${zielTafel()}
    <ul class="liste">${[...g]
      .reverse()
      .slice(0, 30)
      .map(
        x =>
          `<li class="r"><span class="t"><b class="wann">${L.langDatum(x.d)}</b></span><span class="w">${fmt(x.kg, 1)} kg</span><button class="rund" data-a="kg-weg" data-w="${x.d}" aria-label="Eintrag vom ${L.tagMonat(x.d)} löschen">${sym('kreuz', 's')}</button></li>`
      )
      .join('')}</ul>`;
}
function zielTafel() {
  const p = S.einst.person || {},
    kg = kgJetzt();
  if (!kg) return '';
  if (baby())
    return '<section class="tafel" style="margin:4px 0 18px"><h2>Zielgewicht</h2><p class="leise">In Schwangerschaft und Stillzeit gibt dir die App keins vor. Dein Gewicht darf sich jetzt ändern.</p></section>';
  if (!(p.alter > 0 && p.cm > 0))
    return `<section class="tafel" style="margin:4px 0 18px"><h2>Zielgewicht</h2><p class="leise">Mit Alter und Größe sagt dir die App, welches Gewicht zu dir passt und wann sich ein neues Ziel lohnt.</p><button class="knopf kl auto" style="margin-top:12px" data-a="blatt" data-w="ziel">Eintragen</button></section>`;
  const z = K.zielgewicht(p),
    e = empfehlung(),
    kf = S.kfa.at(-1),
    a = z && Math.min(z.normVon - 2, kg - 2),
    b = z && Math.max(z.normBis + 2, kg + 2),
    x = v => `${(((v - a) / (b - a)) * 100).toFixed(1)}%`;
  return `<section class="tafel" style="margin:4px 0 18px"><div class="zeile"><h2>${z ? 'Zielgewicht' : 'Dein Ziel'}</h2><span class="marke">${K.MODI[S.einst.modus].name}</span></div>${
    z
      ? `<div class="skala"><i style="left:${x(z.von)};width:${(((z.bis - z.von) / (b - a)) * 100).toFixed(1)}%"></i><b style="left:${x(kg)}">${fmt(kg, 1)} kg</b><span style="left:${x(z.von)}">${z.von}</span><span style="left:${x(z.bis)}">${z.bis}</span></div><p class="leise klein">Farbig ist der Bereich, der mit Krafttraining gut zu ${fmt(p.cm)} cm passt${
          kf ? `. Körperfett zuletzt ${fmt(kf.v, 1)} % ${L.relativ(kf.d).replace(/\.$/, '')}` : ''
        }.</p>`
      : ''
  }<p style="margin-top:10px">${esc(e.text)}</p>${
    e.weiter ? `<p class="leise klein" style="margin-top:6px">Danach: <b>${e.weiter[0]}</b>, ${e.weiter[1]}.</p>` : ''
  }<div class="knopfreihe">${
    e.modus !== S.einst.modus
      ? `<button class="knopf kl auto" data-a="modus" data-w="${e.modus}">Zu ${K.MODI[e.modus].name} wechseln</button>`
      : ''
  }${kfaKnopf('')}</div></section>`;
}

Object.assign(BL, {
  rueck: p => rbBlatt(p),
  kraft({ id }) {
    const u = U(id),
      ab = L.plus(iso(), -SPANNEN[V.spanne][1]),
      alle = (g => L.verlauf(g.ws, u, S.kg))(O.getrennt(alleW(), UM, S.einst.orte)).filter(x => x.d >= ab),
      p = alle.filter(x => !x.leicht),
      a = L.aenderung(p),
      e = p.at(-1)?.e || 'kg';
    return {
      t: u.name,
      r: `${spannenChips()}${
        p.length
          ? `<p><span class="gross">${fmt(p.at(-1).v, 1)}</span> <span class="leise">${
              e === 'kg' ? 'kg geschätztes Maximum' : u.ohne && e === 'Wdh.' ? 'Wiederholungen bis zum Limit, geschätzt' : e
            }${
              a == null
                ? ''
                : `, ${u.ohne && e === 'Wdh.' ? (d => `${d > 0 ? '+' : ''}${fmt(d, 1)}`)(p.at(-1).v - p[0].v) : prozentFarbig(a)}`
            }</span></p>${
              e === 'kg'
                ? '<p class="leise klein">So viel würdest du wohl genau einmal schaffen. Gerechnet aus deinem besten Satz.' +
                  (L.MITKOERPER.includes(u.art) ? ' Dein Körpergewicht ist mitgerechnet.' : '') +
                  '</p>'
                : ''
            }${
              p.length > 1
                ? B.linie(
                    'kraft',
                    p.map(x => ({ d: x.d, v: x.v, t: satzText(u, x.satz) })),
                    { b: breite(), farbe: B.regionFarbe(regionVon(u)), einheit: e }
                  )
                : '<p class="leise" style="margin-top:12px">Ab dem zweiten Eintrag siehst du hier eine Kurve.</p>'
            }
      <ul class="liste block">${[...alle]
        .reverse()
        .slice(0, 60)
        .map(
          x =>
            `<li class="r"><span class="t"><b class="wann">${L.langDatum(x.d)}</b>${
              x.leicht
                ? ` <span class="marke" style="display:inline">${x.ein ? 'Wiedereinstieg' : x.schon ? 'Geschont' : 'Deload'}</span>`
                : ''
            }${
              x.start ? '<span>Startwert</span>' : `<span>${x.saetze.map(s => satzText(u, s)).join(', ')}</span>`
            }</span><span class="w">${fmt(x.v, 1)}<small>${e}</small></span></li>`
        )
        .join('')}</ul>`
          : `<p>${
              alle.length
                ? 'In diesem Zeitraum gibt es nur leichte Trainings. Deload, Wiedereinstieg und Trainings, bei denen du müde warst oder Muskelkater hattest, zählen für die Kurve nicht.'
                : u.art === 'hilfe' && !S.kg.length
                  ? 'Dafür braucht die App dein Körpergewicht.'
                  : 'In diesem Zeitraum gibt es keine Einträge.'
            }</p>`
      }`,
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  momentum: () => {
    V.tab = 'verlauf';
    V.verlauf = 'momentum';
    V.woche = L.montag(iso());
    zeichne(true);
  },
  verlaufteil: ({ w }) => {
    V.verlauf = w;
    zeichne(true);
  },
  spanne: ({ w }) => {
    V.spanne = w;
    neuzeichnen();
  },
  'rb-auf': () => {
    const r = rbRunde(20);
    if (r) oeffne('rueck', { runde: r });
  },
  'rb-seite': ({ r }) => {
    const p = V.blatt.at(-1);
    p.s = Math.max(0, p.s + Number(r));
    blatt(true);
  },
  'rb-ziel': ({ w }) => {
    V.blatt.at(-1).modus = w;
    blatt();
  },
  'rb-ueb': ({ n, w }) => {
    V.blatt.at(-1).steht[n].w = w;
    blatt();
  },
  'rb-fertig': () => {
    const p = V.blatt.at(-1),
      alt = structuredClone(S.plan),
      l = p.steht.filter(x => x.w),
      m = p.modus;
    for (const x of l)
      for (const t of S.plan.tage)
        for (const [i, q] of t.ueb.entries())
          if (q.id === x.id) {
            if (x.w === 'mehr') q.s = Math.min(5, q.s + 1);
            else if (!t.ueb.some(y => y.id === x.neu)) t.ueb[i] = ersatzPlan(x.neu, q);
          }
    S.einst.rueck = { id: p.runde.id };
    sichere('einst');
    if (l.length) sichere('plan');
    alleZu();
    zeichne(true);
    if (m && m !== S.einst.modus && S.einst.ziel) return A.modus({ w: m }); // Das neue Ziel wird im gewohnten Blatt gerechnet und erst dort übernommen
    toast(
      l.length ? 'Plan angepasst. Viel Erfolg!' : 'Auf in die nächste Runde!',
      l.length
        ? () => {
            S.plan = alt;
            sichere('plan');
            zeichne();
          }
        : undefined
    );
  },
  mu: ({ w: k }) => {
    const w = S.w.get(V.blatt.at(-1)?.id),
      t = w && KB.trainiert(w, UM),
      x = t && [...t.haupt, ...t.hilft].find(x => x.k === k);
    if (!x) return;
    $$('.abschluss [data-a=mu]').forEach(e => e.classList.toggle('an', e.dataset.w === k));
    $('.mutipp').innerHTML =
      `<b>${KB.inWorten([x])}</b> ${esc(x.ueb.map(([n, z]) => `${n} ${z}`).join(', '))}${x.haupt ? '' : '. Hilft nur mit, zählt halb'}`;
  },
  kraft: ({ id }) => oeffne('kraft', { id }),
});

Object.assign(I, {
  ksuche: v => {
    V.ksuche = v;
    $('#kliste').innerHTML = kraftZeilen(kraftListe());
    figurBilder();
  },
});
