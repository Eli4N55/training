// Hantel auf der Startseite: Woche und Training wählen, verschieben, vorab ändern
import * as L from './logik.js';
import * as B from './bild.js';
import * as SS from './supersatz.js';
import { greifen } from './wischen.js';
import * as AK from './aktiv.js';
import * as PS from './pause.js';
import * as KB from './koerper.js';
import * as TB from './teilbild.js';
import { iso, fmt, zahl, $, $$, esc, sym, mehrzahl, S, V, A, I, W, BL } from './zustand.js';
import { UM, U, alleW, sichere, toast, frage } from './daten.js';
import { segment, ohneRir, satzText, WAHLTON, monatPlus, liste, zeileKnopf } from './bausteine.js';
import {
  wochenstand,
  phaseAm,
  akku,
  reserveText,
  phasenMarke,
  vorschlagFuer,
  vorgabe,
  soHeute,
  BEREICHE,
  stufen,
  satzZahl,
  dauer,
  rekorde,
  planStand,
  vorabVon,
  vorabMit,
  planTag,
  dauerText,
} from './vorschlag.js';
import { zeichne, blatt, oeffne, zu, alleZu } from './zeichnen.js';
import { ohneZuerst } from './seite-geraete.js';
import { held, uebKurz, monatsGitter, tagDetail } from './seite-plan.js';

/* ---------- Hantel: Woche und Training wählen ---------- */
// V.wahl = { mo, id, d, a }: gezeigte Woche und gewählte Scheibe. Gilt nur an dem Tag, an dem getippt wurde, und nur bis ein Training beginnt oder endet.
const wahlJetzt = h => (V.wahl?.d === h && V.wahl.a === (S.aktiv?.id || '') ? V.wahl : (V.wahl = null));
const LAGE = {
  fertig: 'geschafft',
  laeuft: 'läuft gerade',
  aus: 'ausgelassen',
  frei: 'frei',
  heute: 'heute dran',
  geplant: 'geplant',
  offen: 'noch offen',
  nicht: 'nicht gemacht',
};
export const gleich = (a, b) => !!a && !!b && a.id === b.id && a.datum === b.datum;
const ersterTag = (h, passt = () => true) => alleW().reduce((a, w) => (w.ende && !w.start0 && w.datum < a && passt(w) ? w.datum : a), h);
// Was in der Woche auf der Stange steckt: die Tage aus dem Plan und alles, was sonst noch trainiert wurde.
// Alte Wochen liefen vielleicht nach einem anderen Plan. Dort zählt nur, was wirklich trainiert wurde.
function scheibenVon(mo, h) {
  const diese = L.montag(h),
    so = L.plus(mo, 6),
    a = S.aktiv;
  let st = wochenstand(mo);
  if (mo < diese) {
    const ab = S.plan.seit || ersterTag(h, w => planTag(w.tag));
    st = AK.sollAm(S.soll, mo) === S.plan.tage.length ? st.filter(t => t.w || t.datum >= ab) : [];
  }
  const drin = new Set(st.map(t => t.w?.id)),
    extra = L.sortiert(alleW().filter(w => !w.start0 && w.datum >= mo && w.datum <= so && !drin.has(w.id))).map(w => ({ id: w.id, w }));
  return [...st, ...extra]
    .map(x => {
      const d = x.w?.datum || x.datum,
        lauf = a && (x.w ? x.w.id === a.id : x.id === a.tag && a.datum >= mo && a.datum <= so);
      return {
        ...x,
        d,
        mo,
        name: x.w?.name || x.t.name,
        region: x.w ? x.w.region : x.t.region,
        lage: lauf
          ? 'laeuft'
          : x.w
            ? 'fertig'
            : x.frei
              ? 'frei'
              : x.aus
                ? 'aus'
                : d === h
                  ? 'heute'
                  : d > h
                    ? 'geplant'
                    : mo < diese
                      ? 'nicht'
                      : 'offen',
      };
    })
    .sort((p, q) => (p.d < q.d ? -1 : p.d > q.d ? 1 : 0));
}
export const gewaehlt = h => {
  const v = wahlJetzt(h);
  return v?.id ? scheibenVon(v.mo, h).find(x => x.id === v.id) : null;
};
const wochenDatum = (mo, h) => {
  const a = L.vonIso(mo),
    b = L.vonIso(L.plus(mo, 6)),
    m = d => L.MONATE[d.getMonth()];
  return `${a.getDate()}.${a.getMonth() === b.getMonth() ? '' : ` ${m(a)}`} bis ${b.getDate()}. ${m(b)}${L.abstand(mo, h) > 300 ? ` ${b.getFullYear()}` : ''}`;
};
// Steht klein über der Hantel. Gezählt wird gegen den Plan: Was frei ist, fehlt nicht, und was dazukam, steht extra. Alte Wochen mit einem anderen Plan zählen gegen die Zahl von damals.
function wochenText(l, mo, h) {
  const alles = l.filter(x => x.t),
    p = alles.filter(x => !x.frei),
    frei = alles.length - p.length,
    extra = l.length - alles.length,
    soll = mo < L.montag(h) && !frei ? AK.sollAm(S.soll, mo) : 0,
    von = (n, m) => `${n} von ${m} ${m === 1 ? 'Training' : 'Trainings'}`;
  if (mo > h) {
    const n = p.filter(x => !x.aus).length;
    return n ? `${n} geplant` : frei ? 'frei' : 'nichts geplant';
  }
  if (p.length) return `${von(p.filter(x => x.w).length, p.length)}${extra ? `, ${extra} extra` : ''}`;
  return !extra ? (frei ? 'frei' : 'kein Training') : extra <= soll ? von(extra, soll) : mehrzahl(extra, 'Training', 'Trainings');
}
// Zum ersten Ändern werden die vorgeschlagenen Sätze übernommen, danach zählen die eigenen Zahlen
function handSaetze(id, n) {
  const t = planTag(id),
    p = t.ueb[n],
    mo = id.split('|')[1],
    x = wochenstand(mo).find(y => y.id === t.t.id),
    h = iso(),
    d = x && x.datum > h ? x.datum : h;
  p.hand ||= vorschlagFuer(p, t.t.id, d).saetze.map(s => ({ kg: s.kg ?? null, w: s.w }));
  return p;
}
// Löschen fragt immer nach: nur dieses Mal, oder auch im Plan. Gibt 'heute', 'plan' oder nichts zurück.
const imPlan = (id, t) => t && t.ueb.length > 1 && t.ueb.some(x => x.id === id);
export async function loeschFrage(id, t, dazu = '') {
  const w = await frage(
    `${U(id).name} löschen?`,
    `${dazu}${imPlan(id, t) ? 'Soll die Übung nur dieses Mal wegfallen oder für immer aus deinem Plan?' : 'Die Übung fällt nur dieses Mal weg.'}`,
    imPlan(id, t) ? 'Nur dieses Mal löschen' : 'Löschen',
    '',
    imPlan(id, t) ? 'Auch aus dem Plan löschen' : ''
  );
  return w === 'zwei' ? 'plan' : w ? 'heute' : '';
}
export const ausPlan = (t, id) =>
  vorabMit(t, () => {
    const i = t.ueb.findIndex(x => x.id === id);
    if (i >= 0) {
      SS.loese(t.ueb, i);
      t.ueb.splice(i, 1);
    }
  });

/* ---------- Wiederholungen und Sätze wählen ---------- */
export let vorabSpaet;
const vorabBald = () => {
  clearTimeout(vorabSpaet);
  vorabSpaet = setTimeout(() => {
    vorabSpaet = 0;
    sichere('plan');
  }, 120);
};
function monatOben(h) {
  const x = gewaehlt(h),
    m = V.hm,
    [j, k] = m.split('-').map(Number),
    an = x?.d || V.htag || h,
    g = monatsGitter(m, an, 'htag');
  return `<div class="ziehbar" data-zieh="h"><div class="zeile"><h2>${L.MONATE[k - 1]} ${j}</h2>${
    V.wahl || V.htag ? '<button class="knopf zwei kl" data-a="hheute">Heute</button>' : ''
  }<button class="rund" data-a="hmonat" data-w="-1" aria-label="Voriger Monat">${sym('zurueck')}</button><button class="rund" data-a="hmonat" data-w="1" aria-label="Nächster Monat">${sym('weiter')}</button></div>
    <div class="monat">${L.KURZ.map(t => `<span>${t}</span>`).join('')}${g.z.join('')}</div>${stufen('hstufe', 'm', [
      ['w', 'Woche'],
      ['m', 'Monat'],
    ])}</div>${V.htag ? tagDetail(V.htag) : ''}${(wahlJetzt(h) && !x && !S.aktiv) || V.htag ? '<h2 class="wheute tag">Für heute</h2>' : ''}`;
}
export function wocheOben(h) {
  if (V.hm) return monatOben(h);
  const v = wahlJetzt(h),
    diese = L.montag(h),
    mo = v?.mo || diese,
    l = scheibenVon(mo, h);
  const pfeil = (w, t, geht) =>
    `<button class="rund" data-a="hwoche" data-w="${w}" aria-label="${t}" aria-describedby="wstand" ${geht ? '' : 'disabled'}>${sym(w < 0 ? 'zurueck' : 'weiter')}</button>`;
  // Am Ruhetag ist die Hantel nur halb so hoch, dann steht das Wichtige weiter oben. Beim Blättern bleibt sie so, damit nichts springt.
  const ruhe =
    !S.aktiv && !alleW().some(w => w.ende && !w.start0 && w.datum === h) && !wochenstand(diese).some(t => t.datum === h && !t.aus && !t.w);
  return `<div class="ziehbar wochekarte" data-zieh="h"><div class="hkopf"><p id="wstand" tabindex="-1"><b>${
    mo === diese ? 'Diese Woche' : `${L.tagMonat(mo)} bis ${L.tagMonat(L.plus(mo, 6))}`
  }</b><small>${wochenText(l, mo, h)}</small></p>${
    v ? '<button class="knopf zwei kl" data-a="hheute">Heute</button>' : ''
  }${pfeil(-1, 'Woche zurück', mo > L.montag(ersterTag(h)))}${pfeil(1, 'Woche vor', mo < L.plus(diese, 364))}</div>
    ${B.wochenhantel(
      l.map(x => ({
        id: esc(x.id),
        kurz: L.KURZ[L.wtag(x.d)],
        region: x.region,
        lage: x.lage,
        an: x.id === v?.id,
        name: esc(`${mo === diese ? L.TAGE[L.wtag(x.d)] : L.langDatum(x.d)}, ${x.name}, ${LAGE[x.lage]}`),
      }))
    )}${stufen('hstufe', 'w', [
      ['w', 'Woche'],
      ['m', 'Monat'],
    ])}</div>${mo !== diese && !gewaehlt(h) && !S.aktiv ? '<h2 class="wheute tag">Für heute</h2>' : ''}`;
}
// Minuten, Sätze und Tonnen als Zahl und Wort. Unter 50 kg fehlt das Gewicht, nachgetragene Trainings haben keine Dauer.
// Es zeigt nur das Training, kein Körpergewicht und kein Essen. Die Figur ist für alle gleich.
export async function teilVorschau(p) {
  const w = S.w.get(p.id),
    nr = (V.teilNr = (V.teilNr || 0) + 1);
  if (!w) return;
  if (V.teil) URL.revokeObjectURL(V.teil.url);
  V.teil = null;
  $('[data-a=teil-los]').disabled = true;
  await document.fonts?.ready;
  const l = TB.zeichne({
    art: p.art,
    titel: w.name,
    tag: `${L.langDatum(w.datum)} ${w.datum.slice(0, 4)}`,
    dauer: w.nach || w.alt ? '' : dauer(w),
    farbe: S.einst.farbe === 'kreide' ? '#f2f2f7' : WAHLTON[S.einst.farbe] || WAHLTON.blau,
    koerper: KB.wege(),
    ...KB.fuerFreunde(KB.trainiert(w, UM)),
    werte: werteVomTraining(w),
    best: rekorde(w),
    ueb: w.ueb
      .filter(e => e.saetze.some(s => s.ok))
      .map(e => [
        U(e.id).name,
        alleSaetze(
          U(e.id),
          e.saetze.filter(s => s.ok)
        ),
      ]),
  });
  const b = l && (await new Promise(ok => l.toBlob(ok, 'image/png'))),
    z = $('.teilbild');
  if (nr !== V.teilNr || !z) return;
  if (!b) return toast('Das Bild ließ sich nicht zeichnen.');
  V.teil = { url: URL.createObjectURL(b), datei: new File([b], `training-${w.datum}.png`, { type: 'image/png' }) };
  z.src = V.teil.url;
  z.hidden = false;
  $('[data-a=teil-los]').disabled = false;
}
export const werteReihe = l => `<div class="ewerte">${l.map(([z, t]) => `<p><b>${z}</b><span>${t}</span></p>`).join('')}</div>`;
export const werteVomTraining = w => {
  const min = Math.max(1, Math.round((w.ende - w.start) / 6e4)),
    n = satzZahl(w),
    kg = L.tonnage(w, UM),
    t = fmt(kg / 1000, 1);
  return [
    !w.nach &&
      !w.alt &&
      (min < 60
        ? [fmt(min), min === 1 ? 'Minute' : 'Minuten']
        : [`${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`, 'Stunden']),
    [fmt(n), n === 1 ? 'Satz' : 'Sätze'],
    kg >= 50 && [t, t === '1' ? 'Tonne' : 'Tonnen'],
  ].filter(Boolean);
};
// Alle geschafften Sätze, so wie sie waren. Bei gleichem Gewicht steht es nur einmal, ein anderes kommt hinter einen Strich: „80 × 11 / 85 × 8, 8, 9“
const alleSaetze = (u, l) => {
  if (ohneRir(u)) return l.map(s => satzText(u, s)).join(', ');
  const g = [];
  for (const s of l) {
    const v = g.at(-1);
    if (v && v.kg === (s.kg || 0)) v.w.push(s.w);
    else g.push({ kg: s.kg || 0, w: [s.w] });
  }
  return g.map(x => (u.art === 'zusatz' && !x.kg ? `${x.w.join(', ')} Wdh.` : `${fmt(x.kg, 2)} × ${x.w.join(', ')}`)).join(' / ');
};
const besterSatz = (w, e) => {
  const u = U(e.id),
    s = L.verlauf([w], u, S.kg)[0]?.satz || L.staerkster(u, L.uebIn(w, e.id).saetze);
  return s ? satzText(u, s) : '';
};
// Die große Karte zur gewählten Scheibe. Für das laufende Training und das, was heute dran ist, gibt es sie schon.
export function tagKarte(x, h, dran) {
  if (!x || x.lage === 'laeuft' || (x.id === dran?.id && x.lage === 'heute' && !S.aktiv)) return '';
  const nb = t => t.replace(/(\d\.?) /g, '$1&nbsp;'),
    tag = `<b>${nb(L.langDatum(x.d))}</b>`,
    marke = (t, y = '') => `<span class="phase stand">${y}${t}</span>`,
    knopf = (a, t, z = '', mehr = '') =>
      `<button class="knopf ${z}" data-a="${a}" data-id="${esc(x.id)}" data-mo="${x.mo}" ${mehr}>${t}</button>`,
    start = (...k) => (S.aktiv ? '' : knopf(...k));
  const zeilen = l =>
    `<ul class="uebersicht">${l.map(([u, t]) => `<li><span>${esc(u.name)}</span><span class="z">${t}</span></li>`).join('')}</ul>`;
  if (x.w) {
    const w = x.w,
      to = L.tonnage(w, UM),
      l = w.ueb
        .filter((e, i, a) => a.findIndex(y => y.id === e.id) === i)
        .map(e => [U(e.id), besterSatz(w, e)])
        .filter(y => y[1]);
    return held(
      x.region,
      w.ueb[0]?.id,
      `${marke('geschafft', sym('haken', 's'))}<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${nb(
        `${w.nach || w.alt ? '' : `${dauer(w)}, `}${mehrzahl(satzZahl(w), 'Satz', 'Sätze')}.`
      )}${to ? `<br>${fmt(to)}&nbsp;kg bewegt.` : ''}</p>`,
      `<button class="knopf" data-a="training" data-id="${esc(w.id)}">Ansehen</button>${l.length ? `<h3>Beste Sätze</h3>${zeilen(l)}` : ''}`
    );
  }
  if (x.lage === 'frei') {
    const p = PS.am(S.pausen, x.d);
    return held(
      'ruhe',
      null,
      `<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>Frei, du ${x.d < h ? 'warst' : 'bist'} ${PS.ARTEN[p.art].war}.</p>`,
      `<button class="knopf zwei" data-a="auszeit" data-id="${p.id}">${PS.ARTEN[p.art].als} ändern</button>${
        x.d < h ? start('starten', 'Nachtragen', 'zwei', `data-d="${x.d}"`) : start('starten', 'Trotzdem trainieren', 'zwei')
      }`
    );
  }
  if (x.lage === 'nicht' || x.lage === 'aus')
    return held(
      'ruhe',
      null,
      `<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${x.lage === 'aus' ? 'Ausgelassen.' : 'Nicht gemacht.'}</p>`,
      x.mo < L.montag(h) ? start('starten', 'Nachtragen', 'zwei', `data-d="${x.d}"`) : knopf('verschieben', 'Wieder einplanen', 'zwei')
    );
  const offen = x.lage === 'offen',
    bald = x.mo > h,
    d = offen ? h : x.d,
    ph = phaseAm(d),
    v = x.t.ueb.map(p => [U(p.id), vorschlagFuer(p, x.id, d)]);
  return (
    held(
      x.region,
      x.t.ueb[0]?.id,
      `${
        (S.zyk.an && S.zyk.start) || ph.b ? phasenMarke(ph.art, ph.nr) : ''
      }${offen ? marke('noch offen') : ''}<h1>${esc(x.name)}</h1><p class="leise">${tag}.<br>${nb(
        `${mehrzahl(x.t.ueb.length, 'Übung', 'Übungen')}, ${mehrzahl(
          v.reduce((a, y) => a + y[1].saetze.length, 0),
          'Satz',
          'Sätze'
        )}`
      )}${
        dauerText(
          x.t.ueb.map((p, i) => soHeute(p, v[i][1])),
          ', '
        ) || '.'
      }<br>${akku(ph.rir)}${reserveText(ph.rir)}</p>`,
      `${
        offen
          ? start('nachholen', 'Heute nachholen') + knopf('auslassen', 'Auslassen', 'zwei')
          : start('starten', x.d === h ? 'Training starten' : 'Jetzt starten') + knopf('verschieben', 'Verschieben', 'zwei')
      }${bald && !S.aktiv ? '<p class="leise klein">Startest du es heute, zählt es für diese Woche.</p>' : ''}`
    ) + uebKurz(x, h)
  );
}
// Nach dem Zeichnen bleibt der Fokus, wo er war, damit Vorleser nicht an den Anfang springen
function waehle(mo, id, fokus) {
  V.wahl = id || mo !== L.montag(iso()) ? { mo, id, d: iso(), a: S.aktiv?.id || '' } : null;
  zeichne();
  const e = $$('.wochenhantel button, .wzeile > *').find(e => fokus(e) && !e.disabled);
  e?.focus({ preventScroll: true });
  if (e?.closest('.viele')) e.scrollIntoView({ block: 'nearest', inline: 'center' });
}

/* ==================== Blätter ==================== */
Object.assign(BL, {
  wahltraining({ datum }) {
    return {
      t: datum === iso() ? 'Training wählen' : `Nachtragen für ${L.tagMonat(datum)}`,
      r: liste([
        ...ohneZuerst(
          datum,
          S.plan.tage.map(t =>
            zeileKnopf(
              'starten',
              esc(t.name),
              `${mehrzahl(t.ueb.length, 'Übung', 'Übungen')}${dauerText(t.ueb, ', ')}`,
              `data-id="${t.id}" data-d="${datum}"`
            )
          )
        ),
        zeileKnopf('starten', 'Freies Training', 'Übungen nach und nach hinzufügen', `data-id="" data-d="${datum}"`),
      ]),
    };
  },
  // Die ganze Woche auf einen Blick. Gezogen wird mit dem Finger, wer lieber tippt: erst das Training, dann den Tag.
  schieben(p) {
    const h = iso(),
      diese = p.mo === L.montag(h),
      immer = p.art === 'immer',
      l = schiebListe(p),
      w = p.wahl && l.find(x => x.id === p.wahl);
    const karte = x =>
      `<${x.fest ? 'div' : 'button'} class="swk${x.fest ? ' fest' : ''}${x.id === p.wahl ? ' wahl' : ''}" ${
        x.fest ? '' : `data-a="sw-wahl" data-id="${esc(x.id)}" aria-pressed="${x.id === p.wahl}"`
      }><i class="punkt" style="background:${B.regionFarbe(x.t.region)}"></i><span><b>${esc(x.t.name)}</b><small>${
        x.fest ? 'geschafft' : x.aus ? 'fällt aus' : dauerText(x.t.ueb)
      }</small></span>${sym(x.fest ? 'haken' : 'griff', 's')}</${x.fest ? 'div' : 'button'}>`;
    return {
      t: 'Trainings verschieben',
      r: `${segment('sw-art', p.art, [
        ['woche', diese ? 'Nur diese Woche' : 'Nur eine Woche'],
        ['immer', 'Immer'],
      ])}<p class="leise klein" style="margin:12px 0 14px">${
        immer ? 'Gilt ab jetzt für jede Woche.' : `Gilt nur für ${L.tagMonat(p.mo)} bis ${L.tagMonat(L.plus(p.mo, 6))}`
      } ${w ? `Tippe auf den Tag für <b>${esc(w.t.name)}</b>.` : 'Halte ein Training kurz gedrückt und zieh es auf einen anderen Tag.'}</p>
      <ul class="swliste${w ? ' waehlt' : ''}">${L.KURZ.map((k, i) => {
        const d = L.plus(p.mo, i),
          zu = !immer && d < h,
          da = l.filter(x => x.tag === i),
          pz = !immer && PS.am(S.pausen, d);
        return `<li class="swtag${zu ? ' vorbei' : ''}" data-t="${i}"><span class="swname${!immer && d === h ? ' heute' : ''}">${k}${immer ? '' : `<small>${Number(d.slice(8))}.</small>`}</span><div>${da.map(karte).join('')}${
          w && w.tag !== i && !zu
            ? `<button class="swk frei" data-a="sw-tag" data-w="${i}">${sym('plus', 's')}<span>Auf ${L.TAGE[i]} legen</span></button>`
            : da.length
              ? ''
              : `<div class="swk frei">${sym('mond', 's')}<span>${pz ? PS.ARTEN[pz.art].name : 'Ruhetag'}</span></div>`
        }</div></li>`;
      }).join('')}</ul>`,
      f: '<div class="paar"><button class="knopf zwei" data-a="zu">Abbrechen</button><button class="knopf" data-a="sw-ok">Übernehmen</button></div>',
      immer: schiebAn,
    };
  },
  verschieben({ id, mo }) {
    const t = S.plan.tage.find(x => x.id === id),
      jetzt = L.termine(S.plan, S.versch, mo).find(x => x.id === id);
    return {
      t: `${t.name} verschieben`,
      r: `<p class="leise" style="margin-bottom:14px">Gilt nur für diese Woche. Dauerhaft änderst du den Tag unter Plan, Training.</p>${liste(
        L.TAGE.map((n, i) => {
          const d = L.plus(mo, i),
            pz = PS.am(S.pausen, d),
            a = [
              ...(pz ? [PS.ARTEN[pz.art].name] : []),
              ...wochenstand(mo)
                .filter(x => x.datum === d && !x.aus && x.id !== id)
                .map(x => x.t.name),
            ];
          return `<li><button class="r" data-a="legen" data-id="${id}" data-w="${i}" data-mo="${mo}" ${d < iso() ? 'disabled style="opacity:.4"' : ''}><span class="t"><b class="wann">${n}, ${L.tagMonat(d)}</b>${a.length ? `<span>${esc(a.join(', '))}</span>` : ''}</span>${jetzt.datum === d && !jetzt.aus ? sym('haken', 's') : ''}</button></li>`;
        })
      )}<button class="knopf leer" style="margin-top:16px" data-a="auslassen" data-id="${id}" data-mo="${mo}">Diese Woche auslassen</button>`,
    };
  },
});

/* ---------- Woche umstellen ---------- */
// lage merkt sich nur, was in diesem Blatt schon verschoben wurde. Erst „Übernehmen“ speichert. Geschaffte Trainings bleiben an ihrem Tag.
function schiebListe(p) {
  if (p.art === 'immer') return S.plan.tage.map(t => ({ id: t.id, t, von: t.wtag, tag: p.lage[t.id] ?? t.wtag }));
  return wochenstand(p.mo).map(x => {
    const von = L.wtag(x.w ? x.w.datum : x.datum);
    return { id: x.id, t: x.t, von, fest: !!x.w, aus: x.aus && !x.frei && p.lage[x.id] == null, tag: x.w ? von : (p.lage[x.id] ?? von) };
  });
}
const schiebGeht = (p, i) => p.art === 'immer' || L.plus(p.mo, i) >= iso();
function schiebLeg(id, i) {
  const p = V.blatt.at(-1);
  if (p?.typ !== 'schieben') return;
  const x = schiebListe(p).find(x => x.id === id);
  p.wahl = null;
  if (x && !x.fest && i !== x.tag && schiebGeht(p, i)) p.lage[id] = i;
  blatt();
}
function schiebAn(p) {
  const el = $('#blatt .swliste');
  if (!el) return;
  greifen(el, {
    karte: '.swk[data-id]',
    ziel: '.swtag',
    rolle: $('#blatt .rumpf'),
    darf: (k, z) => schiebGeht(p, Number(z.dataset.t)),
    leg: (k, z) => z && schiebLeg(k.dataset.id, Number(z.dataset.t)),
  });
}
const verschiebe = (mo, id, v) => {
  const t = planTag(id);
  if (v === L.plus(mo, t.wtag)) delete S.versch[`${mo}|${id}`];
  else S.versch[`${mo}|${id}`] = v;
  const alt = L.plus(iso(), -60);
  for (const k of Object.keys(S.versch)) if (k.slice(0, 10) < alt) delete S.versch[k];
  return sichere('versch');
};

/* ==================== Aktionen ==================== */
Object.assign(A, {
  naechst: ({ id, w }) => waehle(w, id, e => e.dataset.id === id),
  /* Termine */
  wahltraining: ({ w }) => oeffne('wahltraining', { datum: w || iso() }),
  verschieben: ({ id, mo }) => oeffne('verschieben', { id, mo }),
  schieben: () => {
    const mo = L.montag(iso()),
      da = V.plan === 'kalender' ? L.montag(V.tag) : mo;
    oeffne('schieben', { mo: da > mo ? da : mo, art: V.plan === 'wochenplan' ? 'immer' : 'woche', lage: {} });
  },
  'sw-art': ({ w }) => {
    const p = V.blatt.at(-1);
    if (p.art === w) return;
    Object.assign(p, { art: w, lage: {}, wahl: null });
    blatt();
  },
  'sw-wahl': ({ id }) => {
    const p = V.blatt.at(-1);
    p.wahl = p.wahl === id ? null : id;
    blatt();
  },
  'sw-tag': ({ w }) => schiebLeg(V.blatt.at(-1).wahl, Number(w)),
  'sw-ok': async () => {
    const p = V.blatt.at(-1),
      l = schiebListe(p).filter(
        x => !x.fest && p.lage[x.id] != null && (x.tag !== x.von || (!x.aus && S.versch[`${p.mo}|${x.id}`] === 'aus'))
      );
    if (!l.length) return zu();
    const planAlt = S.plan,
      verschAlt = { ...S.versch },
      mo = L.montag(iso());
    if (p.art === 'immer') {
      const neu = new Map(l.map(x => [x.id, x.tag]));
      S.plan = {
        ...S.plan,
        tage: S.plan.tage.map(t => {
          if (!neu.has(t.id)) return t;
          const { alt, ...z } = t,
            w = neu.get(t.id);
          return { ...z, wtag: w, ...(alt != null && alt !== w ? { alt } : {}) };
        }),
      };
      // Wer den festen Tag ändert, meint auch diese Woche. Einzeln verlegte Termine dieser Trainings gelten dann nicht mehr.
      for (const k of Object.keys(S.versch)) if (k.slice(0, 10) >= mo && neu.has(k.slice(11)) && S.versch[k] !== 'aus') delete S.versch[k];
      await Promise.all([sichere('plan'), sichere('versch')]);
    } else for (const x of l) await verschiebe(p.mo, x.id, L.plus(p.mo, x.tag));
    zu();
    zeichne();
    toast(l.length === 1 ? `${l[0].t.name} liegt jetzt auf ${L.TAGE[l[0].tag]}` : `${l.length} Trainings verschoben`, () => {
      S.plan = planAlt;
      S.versch = verschAlt;
      sichere('plan');
      sichere('versch');
      zeichne();
    });
  },
  legen: async ({ id, w, mo }) => {
    mo ||= L.montag(iso());
    const alt = S.versch[`${mo}|${id}`];
    await verschiebe(mo, id, L.plus(mo, Number(w)));
    alleZu();
    zeichne();
    toast(`${planTag(id).name} liegt jetzt auf ${L.TAGE[w]}`, () => {
      if (alt) S.versch[`${mo}|${id}`] = alt;
      else delete S.versch[`${mo}|${id}`];
      sichere('versch');
      zeichne();
    });
  },
  auslassen: async ({ id, mo }) => {
    const alt = S.versch[`${mo}|${id}`];
    S.versch[`${mo}|${id}`] = 'aus';
    sichere('versch');
    alleZu();
    zeichne();
    toast(`${planTag(id).name} fällt diese Woche aus`, () => {
      if (alt) S.versch[`${mo}|${id}`] = alt;
      else delete S.versch[`${mo}|${id}`];
      sichere('versch');
      zeichne();
    });
  },
  nachholen: async ({ id }) => {
    await verschiebe(L.montag(iso()), id, iso());
    zeichne();
    A.starten({ id });
  },
  /* Hantel */
  hstufe: ({ w }) => {
    const h = iso();
    V.hm = w === 'm' ? (gewaehlt(h)?.d || wahlJetzt(h)?.mo || h).slice(0, 7) : null;
    V.htag = null;
    zeichne();
    $('.stufen [aria-pressed=true]')?.focus({ preventScroll: true });
  },
  hmonat: ({ w }) => {
    V.hm = monatPlus(V.hm, w);
    zeichne();
  },
  htag: ({ w }) => {
    const h = iso(),
      mo = L.montag(w),
      l = scheibenVon(mo, h).filter(y => y.d === w),
      x = l.length === 1 ? l[0] : null;
    if (V.hm) V.hm = w.slice(0, 7);
    V.htag = x ? null : w;
    waehle(mo, x && w !== h ? x.id : null, e => e.dataset.w === w);
  },
  vber: ({ id, n, k, w }) => {
    const p = planTag(id).ueb[n];
    delete p.hand;
    if (k === 's') p.s = Number(w);
    else [p.von, p.bis] = BEREICHE.find(x => x[0] === Number(w));
    sichere('plan');
    zeichne();
  },
  vimmer: ({ id, n }) => {
    const t = planTag(id),
      p = t.ueb[n],
      q = t.t.ueb.find(x => x.id === p.id),
      alt = { ...q };
    vorabMit(t.t, () => Object.assign(q, { s: p.s, von: p.von, bis: p.bis }));
    sichere('plan');
    zeichne();
    toast(`${U(p.id).name} bleibt jetzt so im Plan`, () => {
      vorabMit(t.t, () => Object.assign(q, alt));
      sichere('plan');
      zeichne();
    });
  },
  uebhin: ({ id }) => {
    V.pueb = id;
    V.pauf = true;
    V.vfrei = V.voff = null;
    V.tab = 'plan';
    V.plan = 'wochenplan';
    zeichne(true);
    scrollTo(0, 0);
  },
  uebauf: ({ id }) => {
    V.pauf = !(V.pueb === id && V.pauf !== false);
    V.pueb = id;
    V.vfrei = V.voff = null;
    zeichne();
  },
  vfrei: ({ id }) => {
    V.vfrei = V.vfrei === id ? null : id;
    zeichne();
  },
  vauf: ({ id, n }) => {
    const k = `${id}|${n}`;
    V.voff = V.voff === k ? null : k;
    zeichne();
  },
  vsatzzahl: ({ id, n, r }) => {
    const p = handSaetze(id, n),
      l = p.hand;
    if (Number(r) > 0) {
      if (l.length < 10) l.push({ ...l.at(-1) });
    } else if (l.length > 1) l.pop();
    p.s = l.length;
    sichere('plan');
    zeichne();
  },
  vweg: async ({ id, n }) => {
    const [, mo, tid] = id.split('|'),
      basis = S.plan.tage.find(t => t.id === tid),
      p = (vorabVon(mo, basis)?.ueb || basis?.ueb)?.[n];
    if (!p) return;
    const name = U(p.id).name,
      wie = await loeschFrage(p.id, basis);
    if (!wie) return;
    const alt = structuredClone(S.plan),
      vor = vorabVon(mo, basis);
    if (wie === 'heute' || vor) {
      const t = planTag(id);
      SS.loese(t.ueb, Number(n));
      t.ueb.splice(n, 1);
    }
    if (wie === 'plan') ausPlan(basis, p.id);
    V.voff = null;
    sichere('plan');
    zeichne();
    toast(wie === 'plan' ? `${name} ist aus dem Plan raus` : `${name} ist dieses Mal raus`, () => {
      S.plan = alt;
      sichere('plan');
      zeichne();
    });
  },
  'vorab-immer': ({ id }) => {
    const k = id.slice(2),
      [mo, ...i] = k.split('|'),
      t = S.plan.tage.find(x => x.id === i.join('|')),
      v = vorabVon(mo, t),
      alt = structuredClone(S.plan);
    if (!v) return;
    const hand = v.ueb.some(x => x.hand);
    t.ueb = structuredClone(v.ueb).map(({ hand, ...x }) => x);
    if (hand) v.b = planStand(t);
    else delete S.plan.vorab[k];
    V.voff = V.vfrei = null;
    sichere('plan');
    zeichne();
    toast(`${t.name} ist jetzt immer so`, () => {
      S.plan = alt;
      sichere('plan');
      zeichne();
    });
  },
  'vorab-weg': ({ id }) => {
    const k = id.slice(2),
      alt = S.plan.vorab[k];
    delete S.plan.vorab[k];
    V.voff = null;
    sichere('plan');
    zeichne();
    toast('Wieder wie im Plan', () => {
      (S.plan.vorab ||= {})[k] = alt;
      sichere('plan');
      zeichne();
    });
  },
  scheibe: ({ id }) => {
    const v = wahlJetzt(iso());
    waehle(v?.mo || L.montag(iso()), v?.id === id ? null : id, e => e.dataset.id === id);
  },
  hwoche: ({ w }) =>
    waehle(
      L.plus(wahlJetzt(iso())?.mo || L.montag(iso()), 7 * w),
      null,
      e => e.dataset.a === 'hwoche' && (e.dataset.w === w || $(`.wzeile [data-w="${w}"]`).disabled)
    ),
  hheute: () => {
    V.htag = null;
    if (V.hm) V.hm = iso().slice(0, 7);
    return waehle(L.montag(iso()), null, e => e.id === 'wstand');
  },
});

Object.assign(I, {
  vsatz: (v, { id, n, j, k }, el) => {
    const z = zahl(v),
      leer = v.trim() === '';
    if (leer ? k === 'w' : !(z >= (k === 'w' ? 1 : 0) && z <= (k === 'w' ? 600 : 1000))) return;
    const p = handSaetze(id, n),
      l = p.hand,
      alt = l[j].kg,
      neu = leer ? null : k === 'w' ? Math.round(z) : z;
    if (k === 'w') l[j].w = neu;
    else
      for (let i = Number(j); i < l.length && (i === Number(j) || l[i].kg === alt); i++) {
        l[i].kg = neu;
        if (i > j) {
          const f = $(`[data-i=vsatz][data-n="${n}"][data-j="${i}"][data-k=kg]`);
          if (f) f.value = v;
        }
      }
    p.s = l.length;
    const t = el.closest('.uebung').querySelector('.vsum');
    if (t) t.textContent = (k => (k === mehrzahl(l.length, 'Satz', 'Sätze') ? '' : `, ${k}`))(vorgabe(U(p.id), l));
    vorabBald();
  },
});

Object.assign(W, {
  vsatz: el => {
    const { id, n, j, k } = el.dataset,
      x = planTag(id)?.ueb[n]?.hand?.[j];
    clearTimeout(vorabSpaet);
    sichere('plan');
    if (x) el.value = x[k] == null ? '' : fmt(x[k], 2).replace(/\./g, '');
    else if (zahl(el.value) !== zahl(el.defaultValue)) el.value = el.defaultValue;
  }, // Was nicht geht, springt auf die gespeicherte Zahl zurück
});
