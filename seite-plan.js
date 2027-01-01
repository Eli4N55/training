// Plan: Kalender, Wochenplan und Zyklus
import * as L from './logik.js';
import { MUSKELN, REGIONEN, GRUPPEN, ARTEN } from './uebungen.js';
import * as B from './bild.js';
import * as SS from './supersatz.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as PS from './pause.js';
import * as JU from './jung.js';
import { iso, fmt, $, esc, neuId, sym, mehrzahl, S, V, BL, A, I, W } from './zustand.js';
import { UM, U, alleW, sichere, toast, frage, jugend } from './daten.js';
import {
  einstKnopf,
  segment,
  chip,
  feld,
  klappe,
  wasSs,
  ohneRir,
  uhrzeit,
  baby,
  fbild,
  farbNamen,
  stellZeile,
  jungUeb,
} from './bausteine.js';
import {
  wochenstand,
  naechstes,
  sachtPeak,
  folgeSicht,
  engName,
  phaseAm,
  akku,
  reserveText,
  vorschlagFuer,
  wbVon,
  vorgabe,
  soHeute,
  vorKey,
  mitBereich,
  bereichWahl,
  satzWahl,
  satzZahl,
  sollMerken,
  dauer,
  vorabVon,
  vorabAnders,
  planTag,
  aktivNeu,
  satzMit,
  dauerText,
  ssKlasse,
  ssMarke,
  ssPlanChip,
} from './vorschlag.js';
import { zeichne, blatt, oeffne, zu, planSpeichern } from './zeichnen.js';
import { jungBand } from './seite-jung.js';
import { geraete } from './seite-geraete.js';
import { listeZuLang, zeitHinweis, zeitImBlatt, ruheGrenze } from './seite-planer.js';

export const held = (art, id, text, unten) =>
  `<section class="held ${{ r: 'g' }[art] || art}">${id ? fbild(id, 'heldbild', '') : ''}<div class="heldtext">${text
    .replace(/(<h1>(?:[^<]* )?)([^\s<>]{1,12} [^\s<>]{1,2})(?=( [a-zäöü]+)?<\/h1>)/, '$1<span class="ganz">$2</span>')
    .replace(/\d+ (?:Übung|S[aä]tz)[a-zäöü]*/g, '<span class="ganz">$&</span>')}</div>${unten}</section>`; // „Unterkörper A“ und „21 Sätze“ brechen nicht mittendrin um

/* ---------- Hantel: Woche und Training wählen ---------- */
export function uebKurz(x, h) {
  const l = x.t.ueb,
    t = S.plan.tage.find(t => t.id === x.id),
    v = vorabVon(x.mo || L.montag(x.datum || h), t),
    neu = vorabAnders(v, t) || v?.ueb.some(p => p.hand);
  if (!l.length) return '';
  return `<button class="ukurz" data-a="uebhin" data-id="${esc(vorKey(x, h))}"><span class="ubilder">${l
    .slice(0, 3)
    .map(p => fbild(p.id))
    .join(
      ''
    )}</span><span class="t"><b>Übungen</b><small>${neu ? 'Für dieses Mal geändert' : 'Ansehen oder ändern'}</small></span>${sym('weiter', 's')}</button>`;
}
// Oben unter Plan, Training: das nächste Training, oder das, von dem man auf „Heute“ kommt. Zugeklappt ist es eine Zeile.
function uebPlan() {
  const h = iso(),
    [, mo, ...i] = (V.pueb || '').split('|');
  let x;
  if (V.pueb) {
    x = wochenstand(mo).find(t => t.id === i.join('|'));
    if (x) x = { ...x, mo };
  } else if (!S.aktiv && !PS.am(S.pausen, h)) x = naechstes(h);
  if (!x || x.w || !x.t.ueb.length) return '';
  if (x.datum < h) x = { ...x, lage: 'offen' };
  const n = L.abstand(h, x.datum),
    wann =
      x.lage === 'offen' ? 'Noch offen' : n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n > 6 ? L.langDatum(x.datum) : L.TAGE[L.wtag(x.datum)],
    auf = !!V.pueb && V.pauf !== false;
  return `<section class="upl${auf ? ' auf' : ''}"><button class="ukurz" data-a="uebauf" data-id="${esc(vorKey(x, h))}" aria-expanded="${auf}"><span class="ubilder">${x.t.ueb
    .slice(0, 3)
    .map(p => fbild(p.id))
    .join(
      ''
    )}</span><span class="t"><b>${esc(x.t.name)}</b><small>${wann}, ${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}</small></span>${sym('runter', 's')}</button>${auf ? uebVor(x, h) : ''}</section>`;
}
// Die Übungen eines Trainings: antippen klappt auf, wischen oder der Doppelpfeil ändert. Gilt nur für dieses eine Training.
function uebVor(x, h) {
  const mo = x.mo || L.montag(x.datum || h),
    k = `v|${mo}|${x.id}`,
    d = x.lage === 'offen' ? h : x.d || x.datum,
    l = x.t.ueb,
    rir = phaseAm(d).rir,
    neu = vorabVon(
      mo,
      S.plan.tage.find(t => t.id === x.id)
    ),
    frei = V.vfrei === k; // frei: Erst „Ändern“ schaltet Wechseln, Wischen und Zahlen frei, damit auf der Startseite nichts aus Versehen passiert
  return `<section class="vor${frei ? '' : ' vfest'}"><div class="zeile"><p class="leise klein">${
    frei ? 'Gilt nur für dieses eine Training.' : neu ? 'Für dieses Mal geändert.' : 'Antippen zeigt die Sätze.'
  }</p><button class="knopf ${frei ? '' : 'zwei'} kl" data-a="vfrei" data-id="${esc(k)}" aria-pressed="${frei}">${frei ? 'Fertig' : 'Ändern'}</button></div>${l.some(p => p.ss) ? wasSs('v') : ''}<div class="uebungen">${l
    .map((p, n) => {
      const u = U(p.id),
        v = vorschlagFuer(p, x.id, d),
        auf = V.voff === `${k}|${n}`,
        D = `data-id="${esc(k)}" data-n="${n}"`,
        anzahl = mehrzahl(v.saetze.length, 'Satz', 'Sätze'),
        kurz = vorgabe(u, v.saetze),
        A2 = ARTEN[u.art];
      return `<div class="uebung${auf ? ' offen' : ''} ${ssKlasse(l, n)}" ${frei ? `data-v="${esc(k)}"` : ''} data-n="${n}">${ssMarke(l, n)}<div class="vzeile"><button class="uzeile" data-a="vauf" ${D} aria-expanded="${auf}">${fbild(p.id)}<span class="t">${esc(u.name)}<br><small class="leise">${anzahl}<span class="vsum">${kurz === anzahl ? '' : `, ${kurz}`}</span>${
        ohneRir(u) ? '' : ` <span class="ganz">${akku(v.rir ?? rir)}${v.rir ?? rir}</span>`
      }</small></span>${sym('runter', 's')}</button>${
        frei
          ? `<button class="rund voll" data-a="plantausch" ${D} aria-label="${esc(u.name)} wechseln">${sym('tausch')}</button>${
              l.length > 1
                ? `<button class="rund voll" data-a="vweg" ${D} aria-label="${esc(u.name)} löschen">${sym('tonne')}</button>`
                : ''
            }`
          : ''
      }</div>${
        auf && !frei
          ? `<div class="tinhalt">${v.saetze
              .map(
                (s, j) =>
                  `<p><span>Satz ${j + 1}</span><b>${(y => (s.kg == null && !ohneRir(u) ? `${y.w} Wdh.` : satzMit(u, y)))(
                    wbVon(s) > s.w ? { ...s, w: `${s.w}–${s.wb}` } : s
                  )}</b>${ohneRir(u) ? '' : `<span class="ganz">${akku(v.rir ?? rir)}${v.rir ?? rir}</span>`}</p>`
              )
              .join('')}${
              ohneRir(u)
                ? ''
                : `<p class="leise klein">${
                    v.art === 'neu' && v.text ? esc(v.text) : `${akku(v.rir ?? rir)}${reserveText(v.rir ?? rir)}`
                  }</p>`
            }<div class="chips um"><button class="chip" data-a="geraet" data-id="${p.id}">Ausführung</button></div></div>`
          : auf
            ? `<div class="vinhalt">${mitBereich(p) ? `<p class="leise klein">Wiederholungen</p>${bereichWahl('vber', p, D)}` : ''}${
                u.art === 'cardio' ? '' : `<p class="leise klein">Sätze</p><div class="bwahl">${satzWahl('vber', p.s, D)}</div>`
              }${(q =>
                q && (q.s !== p.s || q.von !== p.von || q.bis !== p.bis)
                  ? `<button class="knopf zwei kl" data-a="vimmer" ${D}>Immer so im Plan</button>`
                  : '')(S.plan.tage.find(t => t.id === x.id)?.ueb.find(y => y.id === p.id))}
      <div class="vsatz vkopf"><span></span><span>${A2.kg}</span><span>${A2.wdh || 'Wdh.'}</span></div>${v.saetze
        .map(
          (s, j) =>
            `<div class="vsatz"><span>Satz ${j + 1}</span>${['kg', 'w']
              .map(
                f =>
                  `<input data-i="vsatz" ${D} data-j="${j}" data-k="${f}" inputmode="${f === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" placeholder="–" value="${s[f] == null ? '' : fmt(s[f], 2).replace(/\./g, '')}" aria-label="${f === 'kg' ? A2.kg : A2.wdh || 'Wiederholungen'}, Satz ${j + 1}">`
              )
              .join('')}</div>`
        )
        .join('')}
      ${
        ohneRir(u)
          ? ''
          : `<p class="leise klein">${v.art === 'neu' && v.text ? esc(v.text) : `${akku(v.rir ?? rir)}${reserveText(v.rir ?? rir)}`}</p>`
      }<div class="chips um"><button class="chip" data-a="vsatzzahl" ${D} data-r="1">Satz dazu</button>${
        v.saetze.length > 1 ? `<button class="chip" data-a="vsatzzahl" ${D} data-r="-1">Satz weg</button>` : ''
      }<button class="chip" data-a="geraet" data-id="${p.id}">Ausführung</button>${ssPlanChip({ id: esc(k), ueb: l }, n)}</div></div>`
            : ''
      }</div>`;
    })
    .join('')}</div>
    ${
      frei
        ? `<div class="paar"><button class="knopf zwei kl" data-a="plandazu" data-id="${esc(k)}">Übung dazu</button>${
            neu ? `<button class="knopf leer kl" data-a="vorab-weg" data-id="${esc(k)}">Wie im Plan</button>` : ''
          }</div><p class="leise klein">Nach links wischen wechselt, nach rechts macht einen Supersatz.</p>`
        : ''
    }${
      vorabAnders(
        neu,
        S.plan.tage.find(t => t.id === x.id)
      )
        ? `<div class="bleibt"><p><b>Gilt nur dieses Mal</b><small>Dein Plan ist noch wie vorher.</small></p><button class="knopf zwei kl" data-a="vorab-immer" data-id="${esc(k)}">Immer so</button></div>`
        : ''
    }</section>`;
}

/* ==================== Plan ==================== */
export function planAnsicht() {
  sollMerken();
  return `<div class="kopf"><h1>Plan</h1>${
    V.plan !== 'geraete' && S.plan.tage.length
      ? `<button class="knopf zwei kl auto" data-a="schieben">${sym('tausch', 's')}Verschieben</button>`
      : ''
  }${einstKnopf()}</div>${segment('planteil', V.plan, [
    ['kalender', 'Kalender'],
    ['wochenplan', 'Training'],
    ['geraete', 'Geräte'],
  ])}${{ kalender, wochenplan, geraete }[V.plan]()}`;
}
export const modusName = m => (m === 'aufbau' ? 'Aufbau (Kalorien)' : K.MODI[m]?.name || '');
const PHASENFARBE = {
  normal: 'var(--ru)',
  over: 'var(--orange2)',
  peak: 'var(--ac2)',
  deload: 'var(--leise)',
  einstieg: 'var(--leise)',
  pause: 'var(--leise)',
};
export const pausenName = b => (b.krank ? 'Krank' : PS.ARTEN[b.teile.at(-1).art].name);
// Was gilt in der Woche überwiegend?
export const wochenPhase = mo => {
  if (!S.pausen.length) return phaseAm(mo);
  const l = [0, 1, 2, 3, 4, 5, 6].map(i => phaseAm(L.plus(mo, i))),
    p = l.filter(x => x.art === 'pause');
  return p.length > 3 ? p[0] : l.find(x => x.art === 'einstieg') || l.find(x => x.art !== 'pause');
};
export function monatsGitter(monat, an, akt) {
  const [j, m] = monat.split('-').map(Number),
    erster = `${monat}-01`,
    h = iso(),
    ws = alleW().filter(w => w.ende && !w.start0);
  let d = L.montag(erster),
    peak = false;
  const letzter = iso(new Date(j, m, 0, 12)),
    z = [],
    farben = new Set();
  const jeTag = new Map();
  for (const w of ws) (jeTag.get(w.datum) || jeTag.set(w.datum, []).get(w.datum)).push(w);
  while (d <= letzter) {
    const st = wochenstand(d),
      { art: a, nr, fest, b } = wochenPhase(d);
    if (!b && !fest && ['over', 'peak', 'deload'].includes(a) && !baby()) peak = true;
    if (b || !fest)
      z.push(
        `<span class="wphase" style="--p:${PHASENFARBE[a]}">${
          a === 'pause' ? pausenName(b) : b ? T.PHASEN[a].kurz : `Woche ${nr}, ${T.PHASEN[a].kurz}`
        }</span>`
      );
    for (let i = 0; i < 7; i++) {
      const t = L.plus(d, i),
        pz = PS.am(S.pausen, t, h),
        g = [
          ...(jeTag.get(t) || []).map(w => [w.region, 1]),
          ...(t >= h ? st.filter(x => x.datum === t && !x.aus && !x.w).map(x => [x.t.region, 0]) : []),
        ];
      g.forEach(x => farben.add(x[0]));
      z.push(
        `<button data-a="${akt}" data-w="${t}" class="${t.slice(0, 7) !== monat ? 'fern' : ''} ${t === h ? 'heute' : ''} ${pz ? `frei ${pz.art}` : ''}" aria-pressed="${t === an}" aria-label="${L.langDatum(t)}${pz ? `, ${PS.ARTEN[pz.art].name}` : ''}${
          g.length ? `, ${g.some(x => x[1]) ? 'trainiert' : 'geplant'}` : ''
        }">${Number(t.slice(8))}<i>${g
          .slice(0, 3)
          .map(([r, f]) => `<b class="${f ? 'ja' : ''}" style="--c:${B.regionFarbe(r)}"></b>`)
          .join('')}</i></button>`
      );
    }
    d = L.plus(d, 7);
  }
  return { z, farben, peak };
}
export function kalender() {
  const [j, m] = V.monat.split('-').map(Number),
    { z, farben, peak } = monatsGitter(V.monat, V.tag, 'tag');
  return `<div class="zeile"><h2>${L.MONATE[m - 1]} ${j}</h2><button class="rund" data-a="monat" data-w="-1" aria-label="Voriger Monat">${sym('zurueck')}</button><button class="rund" data-a="monat" data-w="1" aria-label="Nächster Monat">${sym('weiter')}</button></div>
    <div class="monat">${L.KURZ.map(t => `<span>${t}</span>`).join('')}${z.join('')}</div>${
      farben.size
        ? `${farbNamen([...farben], { ...REGIONEN, g: 'Ganzer Körper' })}<p class="leise klein" style="margin:4px 2px 0">Ausgefüllt heißt trainiert, leer heißt geplant.${
            peak ? ' Beim Overreaching wird es schwerer, Peak ist die schwerste Woche, Deload die leichte zum Erholen.' : ''
          }</p>`
        : ''
    }${tagDetail(V.tag)}`;
}
export function tagDetail(t) {
  const h = iso(),
    mo = L.montag(t),
    fertig = alleW().filter(w => w.ende && !w.start0 && w.datum === t),
    geplant = wochenstand(mo).filter(x => x.datum === t && !x.w && !x.aus),
    pz = PS.am(S.pausen, t);
  return `<section class="block"><h2 class="tag">${L.langDatum(t)}</h2><ul class="liste">${
    pz
      ? `<li class="r"><i class="pbild ${pz.art}">${sym(PS.ARTEN[pz.art].sym, 's')}</i><span class="t">${PS.ARTEN[pz.art].name}<span>${PS.zeitraum(pz)}</span></span><button class="knopf zwei kl" data-a="auszeit" data-id="${pz.id}">Ändern</button></li>`
      : ''
  }${fertig
    .map(
      w =>
        `<li><button class="r" data-a="training" data-id="${w.id}"><i class="punkt" style="background:${B.regionFarbe(w.region)}"></i><span class="t">${esc(w.name)}<span>${mehrzahl(satzZahl(w), 'Satz', 'Sätze')}${w.nach || w.alt ? '' : `, ${dauer(w)}`}</span></span>${sym('weiter', 's')}</button></li>`
    )
    .join('')}
    ${geplant
      .map(
        x =>
          `<li class="r"><i class="punkt" style="box-shadow:inset 0 0 0 2px ${B.regionFarbe(x.t.region)}"></i><span class="t">${esc(x.t.name)}<span>${
            t < h
              ? 'nicht trainiert'
              : `geplant, ${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}${dauerText(
                  x.t.ueb.map(p => soHeute(p, vorschlagFuer(p, x.id, t))),
                  ', '
                )}`
          }</span></span>${
            L.plus(mo, 6) < h
              ? ''
              : `<button class="knopf zwei kl" data-a="${t === h ? 'starten' : 'verschieben'}" data-id="${x.id}" data-mo="${mo}">${t === h ? 'Starten' : 'Verschieben'}</button>`
          }</li>`
      )
      .join('')}
    ${!fertig.length && !geplant.length && !pz ? '<li class="r leise">Ruhetag</li>' : ''}</ul><div class="knopfreihe">${
      t <= h
        ? `<button class="knopf leer kl" data-a="wahltraining" data-w="${t}">${t === h ? 'Anderes Training starten' : 'Training nachtragen'}</button>`
        : ''
    }${pz ? '' : `<button class="knopf leer kl" data-a="auszeit" data-w="${t}">Urlaub oder krank?</button>`}</div></section>`;
}
// Wer das Beenden vergisst: Ist der letzte Satz länger als 45 Minuten her, endet das Training kurz danach
// Ein gerade beendetes Training kann drei Stunden lang weitergehen, mit Pausen und allem. Die Zeit dazwischen zählt nicht mit, darum rückt der Start nach.
// Das gespeicherte Training bleibt liegen, bis das weitergeführte es beim Beenden ersetzt.
export const kannWeiter = w => !!w && !w.nach && !w.alt && !w.start0 && w.ende > w.start && Date.now() - w.ende < 108e5;
export const alsLive = (a, ende) => {
  const jetzt = Date.now();
  a.start += Math.max(0, jetzt - ende);
  a.letzt = jetzt;
  a.wieder = ende;
  delete a.bearb;
  delete a.endeAlt;
  delete a.ende;
  delete a.pe;
  delete a.px;
  return a;
};
// Rückfrage, bevor etwas anderes an die Stelle des offenen Trainings tritt. Ein gespeichertes bleibt dabei, nur die Änderungen gehen verloren.
export const verwirft = (a, wenn) =>
  a.bearb || a.wieder
    ? [
        a.bearb ? 'Du bearbeitest gerade ein Training' : 'Es läuft gerade ein Training',
        `Deine Änderungen an ${a.name} gehen verloren, wenn du ${wenn}. Das gespeicherte Training bleibt.`,
      ]
    : ['Es läuft gerade ein Training', `${a.name} wird verworfen, wenn du ${wenn}.`];
export const alsAktiv = w => ({
  ...w,
  ueb: w.ueb.map(e => {
    const u = U(e.id),
      p = S.plan.tage.find(t => t.id === w.tag)?.ueb.find(x => x.id === e.id);
    return { s: e.saetze.length, von: p?.von ?? u.von, bis: p?.bis ?? u.bis, p: u.pause, rir: w.rir, ...e };
  }),
});
// Hat jemand das Beenden vergessen, gilt der letzte Satz. Die Grenze ist dieselbe wie bei der Uhr im Kopf
export const endeVon = a => (a.letzt > a.start && Date.now() - a.letzt > ruheGrenze(a) ? a.letzt + 6e4 : Date.now());
function zyklusBand() {
  const z = S.zyk,
    ph = phaseAm(iso());
  if (ph.b) return auszeitBand(ph);
  if (jugend() === 2) return jungBand();
  if (!z.an || !z.start)
    return `<section class="tafel" style="margin-bottom:16px"><h2>Wochenphasen</h2><p class="leise">${
      z.an
        ? 'Sag der App, in welcher Woche du gerade bist. Dann steuert sie Reserve, Gewicht und Deload.'
        : 'Die Wochenphasen sind aus. Jede Woche läuft gleich.'
    }</p><button class="knopf kl auto" style="margin-top:12px" data-a="blatt" data-w="zyklus">${z.an ? 'Festlegen' : 'Einschalten'}</button></section>`;
  return `<section class="tafel" style="margin-bottom:16px">${wochenKarte(
    ph,
    '<button class="knopf zwei kl auto" data-a="blatt" data-w="zyklus">Ändern</button>'
  )}</section>`;
}
// Wie eine Woche im Satz heißt, und ab wann sie das nächste Mal dran ist. Geplante Pausen schieben alles nach hinten
const WOCHENART = { normal: 'eine normale Woche', over: 'die Overreaching-Woche', peak: 'die Peak Week', deload: 'der Deload' };
function wochenAb() {
  const m = new Map(),
    n = folgeSicht().length;
  for (let k = 1; k < 40 && m.size < n; k++) {
    const d = L.plus(L.montag(iso()), 7 * k),
      p = phaseAm(d);
    if (!p.b && !m.has(p.nr)) m.set(p.nr, d);
  }
  return m;
}
function wocheDanach(ph) {
  const f = folgeSicht(),
    x = [...wochenAb()].filter(([nr]) => f[nr - 1] !== ph.art).sort((a, b) => (a[1] < b[1] ? -1 : 1))[0];
  return x ? ` Ab ${L.tagMonat(x[1])} kommt ${WOCHENART[f[x[0] - 1]]}.` : '';
}
const wochenKarte = (ph, knopf = '') =>
  `<div class="zeile"><h2>Du bist in Woche ${ph.nr}</h2>${knopf}</div><p><b class="wann">${T.PHASEN[ph.art].name}:</b> ${reserveText(ph.rir)}.</p>${zyklusReihe(ph)}<p class="leise klein">${
    baby() && ph.art === 'normal'
      ? 'Ans Limit gehst du in dieser Zeit nicht. Es bleiben immer mindestens 3 Wiederholungen in Reserve.'
      : jugend() && ph.art === 'peak'
        ? 'Die schwerste Woche. Eine Wiederholung bleibt trotzdem übrig, damit die Technik sauber bleibt.'
        : ph.art === 'peak' && ph.rir
          ? `Fast alles geben: ${ph.rir === 1 ? 'nur noch eine Wiederholung' : `${ph.rir} Wiederholungen`} in Reserve, und jede sauber.`
          : T.PHASEN[ph.art].info
  }${wocheDanach(ph)}</p>`;
// Unter jeder Woche steht, wie viel dort in Reserve bleibt. So sieht man auf einen Blick, wann es schwerer wird.
const zyklusReihe = ph => {
  const z = zykSicht(),
    l = folgeSicht().map((a, i) => [a, T.reserve(z, i)]);
  return `<div class="zyklus" role="img" aria-label="Woche ${ph.nr} von ${ph.von}. In Reserve je Woche: ${l.map(x => x[1]).join(', ')}">${l
    .map(([a, n], i) => `<i class="${a}${i === ph.nr - 1 ? ' jetzt' : ''}">${a === 'normal' ? i + 1 : engName(a)}<small>${n}</small></i>`)
    .join('')}</div><p class="leise klein" style="margin:-4px 0 10px">Kleine Zahl: so viele Wiederholungen bleiben in Reserve.</p>`;
};
// Nach dem Umstieg auf den neuen Zyklus einmal nachfragen, ob die Woche stimmt
export const zyklusFrage = ph =>
  !S.zyk.frage || !S.zyk.an || S.aktiv || ph.b
    ? ''
    : `<section class="tafel" style="margin-bottom:12px"><h2>In welcher Woche bist du?</h2><p>Der Zyklus läuft so: ${
        S.zyk.auf === 4 ? 'drei normale Wochen' : mehrzahl(S.zyk.auf - 1, 'normale Woche', 'normale Wochen')
      }, dann Overreaching, Peak Week und Deload. In der Peak Week ${jugend() ? 'wird es am schwersten' : 'gibst du alles'}, im Deload trainierst du leicht und erholst dich.</p><p style="margin-top:8px">Bisher rechnet die App mit Woche ${ph.nr}. Tippe auf deine Woche, auch wenn das schon stimmt.</p><div class="wochenwahl">${folgeSicht()
        .map(
          (a, i) =>
            `<button data-a="zyk-woche" data-w="${i}" aria-pressed="${i === ph.nr - 1}"><b>${i + 1}</b><span>${engName(a)}</span></button>`
        )
        .join('')}</div></section>`;
export function wochenplan() {
  const v = L.volumenPlan(S.plan, UM),
    n = Object.values(S.plan.tage).reduce((a, t) => a + t.ueb.reduce((b, p) => b + p.s, 0), 0);
  return `${uebPlan()}${zyklusBand()}<h2 class="planh">Dein Plan</h2><ul class="liste">${[...S.plan.tage]
    .sort((a, b) => a.wtag - b.wtag)
    .map(
      t =>
        `<li><button class="r" data-a="blatt" data-w="tagplan" data-id="${t.id}"><i class="punkt" style="background:${B.regionFarbe(t.region)}"></i><span class="t">${esc(t.name)}<span><b class="wann">${L.TAGE[t.wtag]}${t.alt != null ? ` oder ${L.TAGE[t.alt]}` : ''}</b>, <span class="ganz">${mehrzahl(t.ueb.length, 'Übung', 'Übungen')}</span>${listeZuLang(t) ? '' : dauerText(t.ueb, ', ')}</span></span>${sym('weiter', 's')}</button>${zeitHinweis(t)}</li>`
    )
    .join('')}</ul>
    <div class="stapel" style="margin-top:14px"><button class="knopf zwei" data-a="tagneu">Trainingstag hinzufügen</button><button class="knopf zwei" data-a="blatt" data-w="planer">Plan nach Wunsch erstellen</button>${
      jugend() === 2 ? '' : `<button class="knopf zwei" data-a="blatt" data-w="bereich">Wiederholungen und Sätze</button>`
    }<button class="knopf zwei" data-a="blatt" data-w="zeit">Zeit pro Training${S.einst.zeit ? `: ${S.einst.zeit} Minuten` : ''}</button><button class="knopf zwei" data-a="auszeit">Urlaub, Krankheit oder Pause</button></div>
    <section class="block"><h2>Geplante Sätze pro Woche</h2><p class="leise" style="margin-bottom:10px">${n} Sätze insgesamt. Nebenmuskeln zählen halb.</p>${klappe(
      'planm',
      'Jeden Muskel einzeln',
      muskelListe(v, v, true)
    )}</section>`;
}

export function muskelListe(ist, soll, nurPlan) {
  const max = Math.max(1, ...Object.keys(MUSKELN).map(m => Math.max(ist[m] || 0, soll[m] || 0)));
  return Object.entries(REGIONEN)
    .map(([r, t]) => {
      const l = Object.entries(MUSKELN).filter(([m, x]) => x[1] === r && (ist[m] || 0 || soll[m] || 0));
      if (!l.length) return '';
      return `<h3 style="margin:18px 0 8px">${t}</h3>${l
        .map(
          ([m, [n]]) =>
            `<div class="muskel ${ist[m] ? '' : 'leer'}"><div class="kopfz"><span>${n}</span><span class="z">${
              nurPlan ? mehrzahl(soll[m], 'Satz', 'Sätze') : `${fmt(ist[m] || 0, 1)}${soll[m] ? ` von ${fmt(soll[m], 1)}` : ''}`
            }</span></div><div class="spur"><u style="width:${((soll[m] || 0) / max) * 100}%"></u><i style="width:${((ist[m] || 0) / max) * 100}%;background:${B.regionFarbe(r)}"></i></div></div>`
        )
        .join('')}`;
    })
    .join('');
}

Object.assign(BL, {
  zyklus() {
    const z = zykSicht(),
      ph = phaseAm(iso());
    if (jugend() === 2) return { t: 'Wochenphasen', r: jungBand() };
    const hier = z.an && z.start && !ph.b,
      ab = z.an && z.start ? wochenAb() : null;
    return {
      t: 'Wochenphasen',
      r: `${
        hier ? `<section class="tafel" style="margin-bottom:18px">${wochenKarte(ph)}</section>` : ''
      }<p class="leise">Dein Training läuft in Runden: ${
        baby()
          ? `${z.auf + 1} Wochen Training, in denen du nie ans Limit gehst, dann eine leichte Woche zum Erholen`
          : `${mehrzahl(z.auf - 1, 'normale Woche', 'normale Wochen')} mit ${z.rir.von} in Reserve, eine Woche Overreaching mit ${z.rir.bis}, eine Peak Week mit ${z.rir.peak} und eine Woche Deload zum Erholen`
      }. Gewicht und Wiederholungen passen sich von selbst an.</p><p class="leise" style="margin-top:8px">„${baby() ? 3 : 2} in Reserve“ heißt: Hör mit dem Satz auf, wenn du noch ${baby() ? 'drei' : 'zwei'} Wiederholungen schaffen würdest.</p><label class="schalter" style="margin-top:8px"><span>Wochenphasen nutzen</span><input type="checkbox" data-i="zyk-an" ${z.an ? 'checked' : ''}></label>
      ${
        z.an
          ? `<section class="block"><h2>${z.start ? 'Alle Wochen' : 'In welcher Woche bist du?'}</h2><p class="leise">${
              z.start
                ? 'Stimmt deine Woche nicht? Tippe auf die richtige. Die App fragt vorher nach.'
                : 'Fängst du gerade erst an, nimm Woche 1.'
            }</p>${
              ph.b && z.start
                ? `<div class="hinweis">${
                    ph.art === 'pause'
                      ? `${pausenName(ph.b)}: Der Zyklus steht still und geht danach mit Woche ${ph.nr} weiter.`
                      : `Wiedereinstieg bis ${L.tagMonat(ph.b.einBis)}, danach kommt Woche ${ph.nr}. Tippst du hier eine Woche an, endet er.`
                  }</div>`
                : ''
            }${folgeSicht()
              .map(
                (a, i) =>
                  `<button class="wahl" data-a="zyk-woche" data-w="${i}" aria-pressed="${!!hier && ph.nr - 1 === i}"><span><b>Woche ${i + 1}: ${T.PHASEN[a].name}</b><small>${reserveText(T.reserve(z, i))}${a === 'deload' ? ', weniger Sätze, leichter' : ''}</small></span>${
                    hier && ph.nr - 1 === i
                      ? '<span class="wtermin">jetzt</span>'
                      : ab?.has(i + 1)
                        ? `<span class="wtermin">ab ${L.tagMonat(ab.get(i + 1))}</span>`
                        : ''
                  }</button>`
              )
              .join('')}</section>
      <section class="block">${klappe(
        'zyka',
        '<b>Anpassen</b>',
        `${stellZeile(baby() ? 'Wochen Training' : 'Normale Wochen', 'zyk-auf', '', baby() ? z.auf + 1 : z.auf - 1)}${
          baby()
            ? `<p class="leise klein" style="margin-top:8px">${K.babyText(S.einst.person).training}</p>`
            : [
                ['von', 'Reserve in normalen Wochen'],
                ['bis', 'Reserve beim Overreaching'],
                ['peak', 'Reserve in der Peak Week'],
                ['deload', 'Reserve im Deload'],
              ]
                .map(([k, t]) => stellZeile(t, 'zyk-rir', k, z.rir[k]))
                .join('')
        }${
          sachtPeak() && !baby()
            ? `<p class="leise klein" style="margin-top:8px">${
                S.einst.person?.alter >= 60 ? 'Ab 60' : 'Im ersten halben Jahr'
              } bleibt in der Peak Week eine Wiederholung in Reserve. Für Muskeln und Kraft muss niemand trainieren, bis gar nichts mehr geht.</p>`
            : ''
        }`
      )}${klappe(
        'zykw',
        '<b>Warum so?</b>',
        `<div class="stapel"><p>Kraftsportler machen im Schnitt alle fünf bis sechs Wochen eine leichte Woche, damit sich die Müdigkeit nicht aufstaut.</p><p>Ganz ans Limit zu gehen bringt im Schnitt nicht sicher mehr Muskeln oder Kraft, als kurz davor aufzuhören. Darum trainierst du die meisten Wochen mit etwas Luft, und schwer wird es erst kurz vor der leichten Woche.</p>${
          z.rir.peak
            ? ''
            : '<p>Dass die Woche mit 0 in Reserve mehr bringt, ist nicht belegt. Wenn sie dir zu hart ist, stell sie unter Anpassen auf 1.</p>'
        }<p>Mehr Muskeln durch den Deload selbst sind nicht belegt. Er ist zum Erholen da. Ganz pausieren kostet etwas Kraft, darum trainierst du leicht weiter.</p><p class="leise klein">Quellen: Rogerson und andere 2024, American College of Sports Medicine 2026, Coleman und andere 2024.</p></div>`
      )}</section>`
          : ''
      }`,
    };
  },
  tagplan({ id }) {
    const t = S.plan.tage.find(x => x.id === id);
    if (!t) return { t: 'Trainingstag', r: '' };
    return {
      t: t.name,
      r: `<div class="stapel">${feld('Name', 'tagname', t.name, `data-id="${id}" maxlength="40"`)}
      <div class="feld"><span>Wochentag</span><div class="wt">${L.KURZ.map(
        (k, i) =>
          `<button data-a="tagwt" data-id="${id}" data-w="${i}" aria-pressed="${t.wtag === i}" aria-label="${L.TAGE[i]}">${k}</button>`
      ).join('')}</div></div>
      <div class="feld"><span>Ausweichtag</span><div class="wt">${L.KURZ.map(
        (k, i) =>
          `<button data-a="tagalt" data-id="${id}" data-w="${i}" aria-pressed="${t.alt === i}" aria-label="Ausweichtag ${L.TAGE[i]}">${k}</button>`
      ).join('')}</div></div>
      <div class="feld"><span>Bereich</span><div class="chips um">${[
        ['o', 'Oberkörper'],
        ['u', 'Unterkörper'],
        ['g', 'Ganzer Körper'],
      ]
        .map(([k, n]) => chip('tagregion', k, n, t.region === k, `data-id="${id}"`))
        .join('')}</div></div></div>
      <section class="block"><div class="zeile dauer"><h2>Übungen</h2>${
        t.ueb.length ? `<span class="marke">${dauerText(t.ueb)}</span>` : ''
      }</div>${zeitImBlatt(t)}${t.ueb.some(p => p.ss) ? wasSs('t') : ''}<ul class="liste">${t.ueb
        .map((p, i) => {
          const u = U(p.id),
            auf = V.planoffen === i,
            E = ARTEN[u.art].wdh || 'Wdh.';
          return `<li class="${ssKlasse(t.ueb, i)}"><button class="r" data-a="planoffen" data-n="${i}" aria-expanded="${auf}">${fbild(p.id)}<span class="t">${ssMarke(t.ueb, i)}${esc(u.name)}<span>${GRUPPEN[u.gruppe]}, ${mehrzahl(p.s, 'Satz', 'Sätze')} mit ${p.von} bis ${p.bis} ${E}${p.p ? `<br>${uhrzeit(p.p)} Min. Pause` : ''}</span></span>${sym(auf ? 'hoch' : 'runter', 's')}</button>
        ${
          auf
            ? `<div class="stapel" style="padding-bottom:16px">${[
                ['s', 'Sätze', 1],
                ['von', `Von ${E}`, 1],
                ['bis', `Bis ${E}`, 1],
                ['p', 'Pause in Minuten', 15],
              ]
                .map(
                  ([k, n, s]) =>
                    `<div class="zeile"><span>${n}</span><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${-s}" aria-label="${n} weniger">${sym('minus', 's')}</button><b class="z" style="width:44px;text-align:center;font-size:21px">${k === 'p' ? uhrzeit(p.p) : p[k]}</b><button class="rund voll" data-a="planwert" data-id="${id}" data-n="${i}" data-k="${k}" data-r="${s}" aria-label="${n} mehr">${sym('plus', 's')}</button></div>`
                )
                .join('')}
          <div class="chips um" style="margin-top:14px"><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="-1" ${i ? '' : 'disabled style="opacity:.4"'}>Nach oben</button><button class="chip" data-a="planzug" data-id="${id}" data-n="${i}" data-r="1" ${i < t.ueb.length - 1 ? '' : 'disabled style="opacity:.4"'}>Nach unten</button><button class="chip" data-a="geraet" data-id="${p.id}">Ausführung</button><button class="chip" data-a="plantausch" data-id="${id}" data-n="${i}">Tauschen</button><button class="chip" data-a="planweg" data-id="${id}" data-n="${i}">Löschen</button>${ssPlanChip(t, i)}</div></div>`
            : ''
        }</li>`;
        })
        .join('')}</ul>
      <button class="knopf zwei" style="margin-top:14px" data-a="plandazu" data-id="${id}">Übung hinzufügen</button><button class="knopf weg" style="margin-top:10px" data-a="tagweg" data-id="${id}">Trainingstag löschen</button></section>`,
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  planteil: ({ w }) => {
    V.plan = w;
    zeichne();
  },
  monat: ({ w }) => {
    const [j, m] = V.monat.split('-').map(Number);
    V.monat = iso(new Date(j, m - 1 + Number(w), 1, 12)).slice(0, 7);
    zeichne();
  },
  tag: ({ w }) => {
    V.tag = w;
    if (w.slice(0, 7) !== V.monat) V.monat = w.slice(0, 7);
    zeichne();
  },
  woche: ({ w }) => {
    V.woche = L.plus(V.woche, Number(w));
    zeichne();
  },
  /* Wochenphasen */
  // Vor dem Wechsel in eine andere Woche fragt die App nach. Sonst steckt man nach einem falschen Tipp plötzlich in der Peak Week
  'zyk-woche': async ({ w }) => {
    const i = Number(w),
      alt = S.zyk,
      ph = phaseAm(iso()),
      a = folgeSicht()[i],
      im = V.blatt.length > 0,
      gleich = !ph.b && ph.nr - 1 === i,
      n = T.reserve(zykSicht(), i);
    if (alt.start && gleich && im) return toast(`Du bist schon in Woche ${i + 1}.`);
    if (
      alt.start &&
      !gleich &&
      !(await frage(
        `Zu Woche ${i + 1} wechseln?`,
        `Das ist ${WOCHENART[a]}: ${n ? `${n} in Reserve` : 'keine Wiederholung in Reserve'}${a === 'deload' ? ' und weniger Sätze' : ''}. ${
          ph.art === 'pause'
            ? 'Deine Pause bleibt eingetragen.'
            : ph.b
              ? 'Dein Wiedereinstieg endet damit.'
              : `Gerade bist du in Woche ${ph.nr} (${T.PHASEN[ph.art].name}).`
        }`,
        'Wechseln'
      ))
    )
      return;
    S.zyk = T.zyklusAb(S.zyk, iso(), i);
    zykSpeichern();
    if (alt.start && (alt.frage || !gleich))
      toast(`Diese Woche ist Woche ${i + 1}: ${T.PHASEN[phaseAm(iso()).art].name}`, () => {
        S.zyk = alt;
        zykSpeichern();
      });
  },
  'zyk-auf': ({ r }) => {
    const z = S.zyk,
      ph = phaseAm(iso()),
      n = Math.min(8, Math.max(2, z.auf + Number(r))),
      i = T.folge(z)[ph.nr - 1] === 'normal' ? Math.min(ph.nr - 1, n - 2) : ph.nr - 1 + n - z.auf;
    S.zyk = z.start ? T.zyklusAb({ ...z, auf: n }, ph.art === 'einstieg' ? ph.b.bis : iso(), i) : { ...z, auf: n };
    zykSpeichern();
  },
  'zyk-rir': ({ k, r }) => {
    const x = zykSicht().rir,
      n = Math.min(6, Math.max(JU.RESERVE[jugend()], x[k] + Number(r)));
    if (k === 'peak') S.zyk.peakHand = true;
    S.zyk.rir = { ...S.zyk.rir, [k]: n, ...(k === 'von' && n < x.bis ? { bis: n } : k === 'bis' && n > x.von ? { von: n } : {}) };
    zykSpeichern();
  },
  tagneu: () => {
    if (jugend() === 2 && S.plan.tage.length >= JU.TAGE) return toast('Unter 16 reichen drei Trainingstage.');
    const frei = [0, 1, 2, 3, 4, 5, 6].find(i => !S.plan.tage.some(t => t.wtag === i)) ?? 0,
      t = { id: neuId(), name: 'Neues Training', region: 'g', wtag: frei, seit: iso(), ueb: [] };
    S.plan.tage.push(t);
    sichere('plan');
    V.planoffen = null;
    oeffne('tagplan', { id: t.id });
    zeichne();
  },
  tagwt: ({ id, w }) => {
    const t = planTag(id);
    t.wtag = Number(w);
    if (t.alt === t.wtag) delete t.alt;
    planSpeichern();
  },
  tagalt: ({ id, w }) => {
    const t = planTag(id),
      n = Number(w);
    if (t.alt === n || n === t.wtag) delete t.alt;
    else t.alt = n;
    planSpeichern();
  },
  tagregion: ({ id, w }) => {
    planTag(id).region = w;
    planSpeichern();
  },
  tagweg: async ({ id }) => {
    const alt = S.plan;
    if (!(await frage('Trainingstag löschen?', 'Deine bisherigen Trainings bleiben im Verlauf.', 'Löschen'))) return;
    S.plan = { ...S.plan, tage: S.plan.tage.filter(t => t.id !== id) };
    sichere('plan');
    zu();
    zeichne();
    toast('Trainingstag gelöscht', () => {
      S.plan = alt;
      sichere('plan');
      zeichne();
    });
  },
  planoffen: ({ n }) => {
    V.planoffen = V.planoffen === Number(n) ? null : Number(n);
    blatt();
  },
  planwert: ({ id, n, k, r }) => {
    const p = planTag(id).ueb[n],
      g = { s: [1, 10], von: [1, 600], bis: [1, 600], p: [0, 600] }[k];
    p[k] = Math.min(g[1], Math.max(g[0], p[k] + Number(r)));
    if (k === 'von' && p.bis < p.von) p.bis = p.von;
    if (k === 'bis' && p.von > p.bis) p.von = p.bis;
    Object.assign(p, jungUeb(p));
    planSpeichern();
  },
  planzug: ({ id, n, r }) => {
    V.planoffen = SS.zug(planTag(id).ueb, Number(n), Number(r));
    planSpeichern();
  },
  planweg: async ({ id, n }) => {
    const t = planTag(id),
      q = t.ueb[n];
    if (!(await frage(`${U(q.id).name} löschen?`, 'Die Übung ist dann nicht mehr in deinem Plan.', 'Löschen')) || planTag(id).ueb[n] !== q)
      return;
    const [p] = t.ueb.splice(n, 1);
    V.planoffen = null;
    planSpeichern();
    toast(`${U(p.id).name} entfernt`, () => {
      t.ueb.splice(n, 0, p);
      planSpeichern();
    });
  },
  plandazu: ({ id }) => oeffne('waehle', { zweck: 'plan', tag: id }),
  plantausch: ({ id, n }) => {
    const u = U(planTag(id).ueb[n].id);
    oeffne('waehle', { zweck: 'plantausch', tag: id, n: Number(n), titel: `${u.name} tauschen`, m: u.prim[0], ausser: u.id });
  },
});
const zykSicht = () =>
  baby()
    ? { ...S.zyk, rir: Object.fromEntries(Object.entries(S.zyk.rir).map(([k, v]) => [k, Math.max(3, v)])) }
    : sachtPeak()
      ? { ...S.zyk, rir: { ...S.zyk.rir, peak: Math.max(1, S.zyk.rir.peak) } }
      : S.zyk;
function zykSpeichern() {
  sichere('zyk');
  aktivNeu();
  blatt();
  zeichne();
}

Object.assign(I, {
  tagname: (v, { id }) => {
    planTag(id).name = v.slice(0, 40) || 'Training';
    sichere('plan');
    zeichne();
    $('#blatt-titel').textContent = planTag(id).name;
  },
});

Object.assign(W, {
  'zyk-an': el => {
    S.zyk.an = el.checked;
    zykSpeichern();
  },
  auto: el => {
    S.einst.auto = el.checked;
    sichere('einst');
  },
});

/* ==================== Urlaub, Krankheit, Pause ==================== */
export const auszeitStand = () => {
  const h = iso(),
    p = PS.am(S.pausen, h) || S.pausen.find(x => x.von > h);
  return p ? `${PS.ARTEN[p.art].name}, ${PS.zeitraum(p)}` : 'Trainings frei machen, Flammen behalten';
};
// Klein neben den Trainings der Woche. Steht bald etwas an, zeigt der Knopf das.
export const auszeitKnopf = h => {
  const p = S.pausen.find(x => x.von > h && L.abstand(h, x.von) <= 14);
  return `<button class="knopf zwei kl" data-a="auszeit" ${p ? `data-id="${p.id}"` : ''}>${
    p ? `${PS.ARTEN[p.art].name} ab ${L.tagMonat(p.von)}` : 'Urlaub oder krank?'
  }</button>`;
};
export const danach = ph =>
  !(S.zyk.an && S.zyk.start)
    ? 'Danach trainierst du wieder wie immer.'
    : ph.nr === 1
      ? 'Danach startet dein Zyklus neu mit Woche 1.'
      : `Danach geht es mit Woche ${ph.nr} weiter.`;
function auszeitBand(ph) {
  const p = ph.art === 'pause' && PS.am(S.pausen, iso()),
    an = S.zyk.an && S.zyk.start;
  return `<section class="tafel" style="margin-bottom:16px"><div class="zeile"><h2>${p ? PS.ARTEN[p.art].name : 'Wiedereinstieg'}</h2>${
    p
      ? `<button class="knopf zwei kl auto" data-a="auszeit" data-id="${p.id}">Ändern</button>`
      : `<span class="marke">bis ${L.tagMonat(ph.b.einBis)}</span>`
  }</div><p>${
    p
      ? `${PS.dauerText(p)} Trainings sind so lange frei${an ? ', der Zyklus steht still' : ''}.`
      : `${PS.warum(ph.b)} ${PS.wieLeicht(ph, ph.rir)}`
  }</p>${an ? zyklusReihe(ph) : ''}<p class="leise klein" style="margin-top:8px">${danach(ph)}</p></section>`;
}
