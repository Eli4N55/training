// Essen: Tagebuch, Essensplan, Monat und Jahr
import * as L from './logik.js';
import { MAHLZEITEN, STUECK } from './vorlagen.js';
import * as B from './bild.js';
import * as K from './kalorien.js';
import * as NW from './naehrwerte.js';
import * as PS from './pause.js';
import { iso, fmt, $, esc, sym, mehrzahl, S, V, A, BL } from './zustand.js';
import { BLS, sichere, sichereF, toast, jugend, ohneKcal } from './daten.js';
import { einstKnopf, segment, feld, klappe, balken, MZ, MZANTEIL, MZSYM, mzJetzt, baby, monatPlus } from './bausteine.js';
import { stufen } from './vorschlag.js';
import {
  flammeOben,
  checkFaellig,
  werteVon,
  zaehlWerte,
  tagesSumme,
  zielAm,
  bonusText,
  fehltWas,
  richtAm,
  mitListe,
  essenTage,
  essW,
  blsName,
  essenLaden,
} from './tageswerte.js';
import { zeichne, oeffne, alleZu, leisteNeu } from './zeichnen.js';
import { gutTafel } from './seite-jung.js';
import { checkinTafel } from './seite-kalorien.js';
import { trefferListe, eintragen, essenTag, mzTeile, porWahl } from './lebensmittel.js';

/* ==================== Kalorien am Tag ==================== */
// Liegt ein Tag deutlich unter dem Üblichen, fragt die App einmal nach. tag: nur für diesen Tag im Tagebuch, sonst für Heute.
const halbFrage = h =>
  ohneKcal() || baby() || PS.am(S.pausen, h)
    ? null
    : K.halberTag({
        tage: Array.from({ length: 28 }, (_, i) => {
          const d = L.plus(h, -1 - i);
          return { d, kcal: tagesSumme(d).kcal };
        }),
        heute: h,
        ok: S.halb,
        frei: d => !!PS.am(S.pausen, d),
        ziel: d => zielAm(d)?.kcal || 0,
      });
export function halbTafel(h, tag) {
  const q = halbFrage(h),
    kasten = (t, u, a, b) => `<div class="hinweis halb"><b>${t}</b><p class="leise klein">${u}</p><div class="paar">${a}${b}</div></div>`,
    kn = (w, d, t) => `<button class="knopf zwei kl" data-a="halb" data-w="${w}" data-id="${d}">${t}</button>`,
    wann = d => (d === L.plus(h, -1) ? 'gestern' : `am ${L.TAGE[L.wtag(d)]}`);
  if (q && (!tag || tag === q.d))
    return kasten(
      `Hast du ${wann(q.d)} alles eingetragen?`,
      `Es sind ${fmt(q.kcal)} kcal, weniger als sonst. Beides ist in Ordnung. Fehlt etwas, zählt der Tag nicht für deinen Verbrauch.`,
      kn('ja', q.d, 'Ja, das war alles'),
      kn('nein', q.d, 'Nein, da fehlt etwas')
    );
  if (ohneKcal() || baby()) return '';
  const d = tag || V.halb;
  if (!d || !fehltWas(d)) return '';
  return tag
    ? `<div class="hinweis halb"><b>Hier fehlt noch etwas</b><p class="leise klein">Darum zählt der Tag nicht für deinen Verbrauch. Du kannst es nachtragen, auch grob geschätzt.</p>${kn('doch', d, 'Doch, das war alles')}</div>`
    : kasten(
        'Weißt du noch, was fehlt?',
        `Du kannst es ${wann(d) === 'gestern' ? 'für gestern' : `für ${L.TAGE[L.wtag(d)]}`} nachtragen, auch grob geschätzt.`,
        `<button class="knopf zwei kl" data-a="halb-tag" data-id="${d}">Nachtragen</button>`,
        '<button class="knopf leer kl" data-a="halb-lass">Nicht nötig</button>'
      );
}
export function kalorien(s, z, d) {
  if (ohneKcal()) return gutTafel(s, d);
  const r = z ? z.kcal - Math.round(s.kcal) : 0,
    zuviel = z && s.kcal > z.kcal * 1.1 && !jugend(); // Wer wächst, darf mehr essen
  return `<div class="energie">${B.ring(z ? (s.kcal / z.kcal) * 100 : 0, {
    g: 124,
    s: 12,
    f: zuviel ? 'var(--eg2)' : 'var(--eg)',
    mitte: `${z ? fmt(Math.abs(r)) : fmt(s.kcal)}<small>kcal ${z ? (r >= 0 ? 'übrig' : 'darüber') : 'gegessen'}</small>`,
  })}
    <div class="balken">${balken('Eiweiß', s.e, z?.e, 'var(--blau)')}${balken('Kohlenhydrate', s.k, z?.k, 'var(--gelb)')}${balken('Fett', s.f, z?.f, 'var(--rot)')}</div></div>${
      z ? `<p class="leise klein gegessen">${fmt(s.kcal)} von ${fmt(z.kcal)} kcal gegessen</p>` : ''
    }`;
}

export function essen() {
  return `<div class="kopf"><h1>Essen</h1>${flammeOben('essen')}${einstKnopf()}</div>${
    ohneKcal()
      ? tagebuch()
      : `${segment('essenteil', V.essen, [
          ['tagebuch', 'Tagebuch'],
          ['plan', 'Essensplan'],
        ])}${V.essen === 'plan' ? essensplanAnsicht() : tagebuch()}`
  }`;
}

/* ---------- Zucker, Ballaststoffe, Salz, gesättigte Fettsäuren ---------- */
function naehrFelder(d) {
  if (!S.f.get(d)?.length) return '';
  const s = tagesSumme(d);
  return L.MEHR.every(k => NW.luecke(s, k) > 0.999)
    ? '<p class="leise klein nwleer">Zu Zucker, Ballaststoffen, Salz und gesättigten Fettsäuren gibt es an diesem Tag keine Angaben.</p>'
    : klappe('nw', `<b>Zucker, Salz und mehr</b><small>${NW.kurz(s, richtAm(d))}</small>`, NW.felder(s, richtAm(d), d));
}
const essHilfe = '<p class="leise klein">Kräftig: höchstens 10&nbsp;% vom Ziel entfernt. Blass: weiter&nbsp;weg.</p>',
  ESTUFEN = [
    ['w', 'Woche'],
    ['m', 'Monat'],
    ['j', 'Jahr'],
  ];
const essMitte = l => {
  const v = l.filter(x => x.kcal > 0),
    m = k => v.reduce((a, x) => a + x[k], 0) / v.length;
  return v.length
    ? { n: v.length, kcal: m('kcal'), ziel: v.every(x => x.ziel) ? m('ziel') : 0, gut: v.filter(x => x.art === 'gut').length }
    : null;
};
function essMonatTage(m, h) {
  const l = [];
  let d = L.montag(`${m}-01`);
  while (d.slice(0, 7) <= m) {
    l.push(essW(d, h));
    d = L.plus(d, 7);
  }
  return l;
}
function essKopf(t, k, wort, vor) {
  return `<div class="wkopf"><p><b>${t}</b>${k ? `<small>${k}</small>` : ''}</p><button class="rund" data-a="emonat" data-w="-1" aria-label="${wort} zurück">${sym('zurueck')}</button><button class="rund" data-a="emonat" data-w="1" aria-label="${wort} vor" ${vor ? '' : 'disabled'}>${sym('weiter')}</button></div>`;
}
function essMonat(d, h) {
  const m = V.em || d.slice(0, 7),
    [j, k] = m.split('-').map(Number),
    o = ohneKcal(),
    w = essMonatTage(m, h),
    s = essMitte(w.flatMap(x => x.tage).filter(x => x.d.slice(0, 7) === m && (x.d < h || (o && x.d === h))));
  return `${essKopf(
    `${L.MONATE[k - 1]} ${j}`,
    !s
      ? ''
      : o
        ? `${mehrzahl(s.n, 'Tag', 'Tage')} eingetragen`
        : `Schnitt ${fmt(s.kcal)}${s.ziel ? `, ${s.gut} von ${mehrzahl(s.n, 'Tag', 'Tagen')} im Ziel` : ' kcal'}`,
    'Monat',
    m < h.slice(0, 7)
  )}<div class="emonat">${w.map(x => B.wochenleiste(x, d, h, o, m)).join('')}</div>${s && !o ? essHilfe : ''}`;
}
function essJahr(d, h) {
  const j = (V.em || d).slice(0, 4),
    o = ohneKcal(),
    l = L.MONATE.map((t, i) => {
      const m = `${j}-${String(i + 1).padStart(2, '0')}`;
      return {
        t,
        m,
        s:
          m > h.slice(0, 7)
            ? null
            : (t => (!o && essMitte(t.filter(x => x.d < h))) || essMitte(t))(
                essMonatTage(m, h)
                  .flatMap(x => x.tage)
                  .filter(x => x.d.slice(0, 7) === m && x.d <= h)
              ),
      };
    }),
    max = Math.max(1, ...l.map(x => x.s?.kcal || 0));
  return `${essKopf(j, o ? 'Tage mit Einträgen' : 'Schnitt pro Tag in kcal', 'Jahr', j < h.slice(0, 4))}<div class="ejahr">${l
    .map(({ t, m, s }) => {
      const v = !s ? 0 : o ? s.n / 31 : s.ziel ? Math.min(1, s.kcal / s.ziel / L.SAEULE_BIS) : s.kcal / max,
        art = !s ? '' : s.ziel ? (Math.abs(s.kcal - s.ziel) <= s.ziel * 0.1 ? 'gut' : 'daneben') : 'ohne';
      return `<button class="${art}${m === h.slice(0, 7) ? ' heute' : ''}" data-a="ejmonat" data-w="${m}" ${m > h.slice(0, 7) ? 'disabled' : ''} aria-label="${t}, ${
        !s ? 'nichts eingetragen' : o ? mehrzahl(s.n, 'Tag', 'Tage') : `im Schnitt ${fmt(s.kcal)} kcal`
      }"><i>${
        s ? `<b style="height:${Math.max(6, v * 100).toFixed(1)}%"></b>` : ''
      }</i><span>${t.slice(0, 3)}</span><small>${!s ? '–' : fmt(o ? s.n : s.kcal)}</small></button>`;
    })
    .join('')}</div>`;
}
// Oben im Tagebuch: Woche, Monat oder Jahr. Runterziehen zeigt mehr, hochziehen wieder weniger.
function essLeiste(d, h) {
  const o = ohneKcal(),
    n = L.abstand(L.montag(h), L.montag(d)) / 7,
    stufe = V.estufe || 'w';
  let kern;
  if (stufe === 'w') {
    const w = essW(d, h),
      s = o ? null : w.schnitt,
      pfeil = (r, t, i) =>
        `<button class="rund" data-a="ewoche" data-w="${r}" aria-label="${t}" ${L.wocheWeiter(d, r, h) ? '' : 'disabled'}>${sym(i)}</button>`;
    kern = `<div class="wkopf"><p><b>${
      { 0: 'Diese Woche', '-1': 'Letzte Woche', 1: 'Nächste Woche' }[n] ||
      `${L.tagMonat(w.mo)} bis ${L.tagMonat(w.so)}${w.mo.slice(0, 4) === h.slice(0, 4) ? '' : w.so.slice(0, 4)}`
    }</b>${
      s ? `<small>Schnitt ${fmt(s.kcal)}${s.ziel ? ` von ${fmt(s.ziel)}` : ''} kcal</small>` : ''
    }</p>${pfeil(-1, 'Woche zurück', 'zurueck')}${pfeil(1, 'Woche vor', 'weiter')}</div>${B.wochenleiste(w, d, h, o)}${
      w.tage.some(x => ['gut', 'daneben'].includes(x.art)) ? essHilfe : ''
    }`;
  } else kern = stufe === 'm' ? essMonat(d, h) : essJahr(d, h);
  return `<section class="wleiste ziehbar" data-zieh="e" aria-label="${{ w: 'Woche', m: 'Monat', j: 'Jahr' }[stufe]}">${kern}${stufen('estufe', stufe, ESTUFEN)}</section>
    <div class="zeile wtagname"><h2 class="tag">${
      d === h ? 'Heute' : d === L.plus(h, -1) ? 'Gestern' : L.langDatum(d).replace(/\d.*/, '<span>$&</span>')
    }</h2>${n || (stufe !== 'w' && d !== h) ? `<button class="knopf zwei kl" data-a="etag" data-w="${h}">Heute</button>` : ''}</div>`;
}
// Mahlzeiten, die heute schon vorbei sind, stehen in einer Zeile. Was gerade dran ist oder eben geändert wurde, bleibt offen.
const mzListe = (d, k, e, ul) =>
  d === iso() && k !== mzJetzt() ? klappe(`mz-${d}-${k}`, esc(e.map(x => x.n).join(', ')), ul, { kurz: true, art: 'eine' }) : ul;
// Dieselbe Mahlzeit vom letzten Tag, an dem sie eingetragen ist, höchstens sechs Tage zurück
export const letzteMz = (d, k) => {
  for (let i = 1; i < 7; i++) {
    const t = L.plus(d, -i),
      l = (S.f.get(t) || []).filter(x => x.mz === k);
    if (l.length) return { l, wann: t === L.plus(iso(), -1) ? 'gestern' : `am ${L.TAGE[L.wtag(t)]}` };
  }
  return null;
};
export function tagebuch() {
  const d = V.etag,
    h = iso(),
    zt = zielAm(d),
    l = S.f.get(d) || [];
  return `${essLeiste(d, h)}
    <section class="tafel">${kalorien(tagesSumme(d), zielAm(d), d)}${bonusText(d)}${mitListe('naehrfelder', () => naehrFelder(V.etag))}</section>${
      S.einst.ziel || ohneKcal()
        ? ''
        : '<button class="knopf leer kl" style="margin-top:12px" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button>'
    }${d < h ? halbTafel(h, d) : ''}
    <div class="paar" style="margin-top:18px"><button class="knopf" data-a="scannen">${sym('scan')}Scannen</button><button class="knopf zwei" data-a="suchen">${sym('lupe')}Suchen</button></div><button class="awlink" data-a="auswaerts">Auswärts gegessen?</button>${
      d === h && (checkFaellig(h) || PS.krank(S.pausen, h) || baby()) ? checkinTafel(h) : ''
    }
    ${l
      .filter(x => x.mz === 'mci')
      .map(
        x =>
          `<section class="tafel mahl"><div class="zeile"><div><h3>Aus der alten App</h3><p class="leise">${fmt(x.p.kcal)} kcal, ${fmt(x.p.e)} g Eiweiß, ${fmt(x.p.k)} g Kohlenhydrate, ${fmt(x.p.f)} g Fett</p></div><button class="rund" data-a="alt-weg" data-id="${x.id}" aria-label="Summe aus der alten App löschen">${sym('kreuz', 's')}</button></div></section>`
      )
      .join('')}
    ${Object.entries(MZ)
      .map(([k, t]) => {
        const e = l.filter(x => x.mz === k),
          s = L.addiere(e.map(x => L.naehr(x.p, x.g))),
          alt = letzteMz(d, k),
          ge = alt?.l || [],
          soll = zt ? Math.round((zt.kcal * MZANTEIL[k]) / 10) * 10 : 0;
        return `<section class="tafel mahl"><div class="mitring">${B.ring(soll ? (s.kcal / soll) * 100 : 0, {
          g: 52,
          s: 5,
          f: soll && s.kcal > soll * 1.25 ? 'var(--eg2)' : 'var(--eg)',
          mitte: sym(MZSYM[k], 's'),
        })}<div class="t"><h3>${t}</h3><p class="leise klein">${
          ohneKcal()
            ? e.length
              ? `${fmt(s.e)} g Eiweiß`
              : 'Noch nichts eingetragen'
            : `${soll ? `${fmt(s.kcal)} von etwa ${fmt(soll)} kcal` : `${fmt(s.kcal)} kcal`}${e.length ? `<br>${fmt(s.e)} g Eiweiß` : ''}`
        }</p></div>${
          e.length ? `<button class="rund" data-a="mzmenue" data-w="${k}" aria-label="Mehr zu ${t}">${sym('punkte')}</button>` : ''
        }<button class="rund voll" data-a="suchen" data-w="${k}" aria-label="Zu ${t} hinzufügen">${sym('plus')}</button></div>
        ${
          e.length
            ? mzListe(
                d,
                k,
                e,
                `<ul class="liste">${e
                  .map(
                    x =>
                      `<li><button class="r" data-a="eintrag" data-id="${x.id}"><span class="t">${esc(x.n)}<span>${fmt(x.g, 1)} ${x.eh || 'g'}${x.marke ? `, ${esc(x.marke)}` : ''}${x.ca ? ', geschätzt' : ''}</span></span><span class="w">${
                        ohneKcal()
                          ? `${fmt(((x.p.e || 0) * x.g) / 100)}<small>g Eiweiß</small>`
                          : `${fmt((x.p.kcal * x.g) / 100)}<small>${fmt(((x.p.e || 0) * x.g) / 100)} g Eiweiß</small>`
                      }</span></button></li>`
                  )
                  .join('')}</ul>`
              )
            : ge.length
              ? `<button class="wie" data-a="wiegestern" data-w="${k}"><span class="t"><b>Wie ${alt.wann}: </b><small>${esc(ge.map(x => x.n).join(', '))}</small></span>${sym('plus')}</button>`
              : ''
        }</section>`;
      })
      .join('')}`;
}
export function essensplanAnsicht() {
  const z = S.einst.ziel;
  if (!z && !S.eplan)
    return '<div class="stapel"><p>Der Essensplan richtet sich nach deinem Kalorienziel. Rechne es zuerst aus.</p><button class="knopf" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button></div>';
  if (!S.eplan)
    return `<div class="stapel"><p>Sieben Tage mit einfachen Gerichten, die Mengen passend zu ${fmt(z.kcal)} kcal. Beim Eiweiß kann es an manchen Tagen mehr oder weniger als dein Ziel von ${z.e} g sein. Was nicht passt, tauschst du aus.</p><button class="knopf" data-a="eplan-neu">Essensplan erstellen</button><button class="knopf zwei" data-a="coach" data-w="essensplan">Mit KI nach deinen Wünschen</button></div>`;
  const t = S.eplan.tage[V.pwt],
    s = L.addiere(t.flatMap(m => m.t.map(x => L.naehr(x.p, x.g))));
  return `<div class="wt" style="margin-bottom:16px">${L.KURZ.map(
    (k, i) => `<button data-a="pwt" data-w="${i}" aria-pressed="${i === V.pwt}" aria-label="${L.TAGE[i]}">${k}</button>`
  ).join('')}</div>
    <p class="leise">Zusammen <b class="z" style="color:var(--text)">${fmt(s.kcal)} kcal</b>, ${fmt(s.e)} g Eiweiß, ${fmt(s.k)} g Kohlenhydrate, ${fmt(s.f)} g Fett</p>
    ${
      t
        .map((m, i) => {
          const x = L.addiere(m.t.map(y => L.naehr(y.p, y.g)));
          return `<section class="mahlzeit"><div class="zeile"><h3>${esc(m.n)}</h3><span class="z leise">${fmt(x.kcal)} kcal</span></div><p class="leise" style="margin:2px 0 8px"><b class="wann">${MZ[m.mz]}:</b> ${m.t
            .map(y => `<span class="ganz">${fmt(y.g, y.g < 20 ? 1 : 0)} g</span> ${esc(y.n)}`)
            .join(', ')}</p><div class="zeile"><button class="knopf zwei kl" data-a="eplan-essen" data-n="${i}">Heute eintragen</button>${
            z && S.eplan.art === 'vorlage'
              ? `<button class="knopf leer kl" data-a="eplan-tausch" data-n="${i}">${sym('tausch', 's')}Tauschen</button>`
              : ''
          }</div></section>`;
        })
        .join('') || '<p class="leise" style="margin-top:14px">Für diesen Tag ist nichts geplant.</p>'
    }
    <div class="stapel block"><button class="knopf zwei" data-a="coach" data-w="essensplan">Mit KI neu erstellen</button>${
      z
        ? '<button class="knopf weg" data-a="eplan-neu">Neuer Plan aus Vorlagen</button>'
        : '<button class="knopf leer" data-a="blatt" data-w="ziel">Kalorienziel ausrechnen</button>'
    }</div>`;
}
const alsPlan = tage =>
  tage.map(t =>
    t.map(m => ({ mz: m.mz, k: m.k, n: m.n, t: m.t.map(x => ({ c: x.c, g0: x.g0, r: x.r, g: x.g, n: blsName(x.c), p: BLS.get(x.c).p })) }))
  );

Object.assign(BL, {
  // Ein Wert im Einzelnen, für einen Tag (d) oder als Schnitt der letzten 14 Tage
  naehrwert({ k, d }) {
    const R = NW.RICHT[k],
      h = iso(),
      alle = d ? [d] : essenTage(),
      tage = d ? alle : alle.filter(t => NW.reicht(tagesSumme(t), k)),
      r = richtAm(d)[k],
      a = NW.anzeige(k, d ? tagesSumme(d) : NW.schnitt(alle.map(tagesSumme)), r),
      ziel = `${fmt(r.wert, 1)} g`;
    const { top, fehlt } = NW.beitraege(
      tage.flatMap(t => (S.f.get(t) || []).map(e => ({ ...e, n: e.mz === 'mci' ? 'Summe aus der alten App' : e.n, p: zaehlWerte(e) }))),
      k,
      tage.length
    );
    return {
      t: R.name,
      r: `<p class="${d ? 'tag' : 'leise'}">${
        d === h
          ? 'Heute'
          : !d
            ? `Im Schnitt am Tag, aus ${mehrzahl(tage.length, 'Tag', 'Tagen')}`
            : d === L.plus(h, -1)
              ? 'Gestern'
              : L.langDatum(d)
      }</p><p>${
        a.art === 'mindestens' ? '<span class="leise">mindestens</span> ' : ''
      }<span class="gross">${a.text}</span> <span class="leise">${a.hoch ? 'von höchstens' : 'Ziel: mindestens'} ${ziel}</span></p><div class="nwgross">${NW.spur(a)}</div><p>${NW.satz(a, !!d)}</p>
      ${
        top.length
          ? `<section class="block"><h2>${d === h ? 'Das meiste kommt heute von' : 'Das meiste kam von'}</h2><ul class="uebersicht">${top
              .map(
                x =>
                  `<li><span>${esc(x.n)}${
                    d ? `<small class="leise">, ${fmt(x.g, 1)} ${esc(x.eh)}</small>` : ''
                  }</span><span class="z"><b style="color:var(--text)">${NW.gramm(k, x.v)}</b></span></li>`
              )
              .join('')}</ul></section>`
          : ''
      }
      ${
        d && fehlt.length
          ? `<p class="leise klein" style="margin-top:12px">Ohne Angabe: ${esc(fehlt.slice(0, 3).join(', '))}${fehlt.length > 3 ? ` und ${fehlt.length - 3} weitere` : ''}. In Wahrheit ist es also eher mehr.</p>`
          : ''
      }
      <section class="block"><h2>Was ist das?</h2><div class="stapel"><p>${R.was} ${R.kurz}</p><p>${R.tipp}</p></div></section>
      <section class="block"><h2>Woher der Richtwert kommt</h2><div class="stapel"><p>${R.woher}${
        S.einst.person?.alter < 18 && R.unter18 ? ` ${R.unter18}` : ''
      }${r.bis ? ` Bis ${r.bis} Jahre gelten ${ziel}.` : ''}${
        r.jeKcal
          ? ohneKcal()
            ? r.standard
              ? ' Gerechnet mit einem üblichen Tagesbedarf, denn dein Gewicht fehlt noch.'
              : ' Gerechnet für dein Alter und dein Gewicht.'
            : r.standard
              ? ` Gerechnet mit ${fmt(r.kcal)} kcal, weil du noch kein Kalorienziel hast.`
              : ` Gerechnet mit deinem Ziel von ${fmt(r.kcal)} kcal.`
          : ''
      }</p>${R.quellen
        .map(q => `<a class="quelle leise klein" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a>`)
        .join('')}</div></section>`,
    };
  },
  mzmenue(p) {
    const { mz } = p;
    return {
      t: MZ[mz],
      r: `<div class="stapel"><button class="knopf" data-a="suchen" data-w="${mz}">Lebensmittel hinzufügen</button>${feld(
        'Als eigene Mahlzeit speichern',
        'mzname',
        '',
        'placeholder="z. B. Mein Frühstück" maxlength="50"'
      )}${porWahl(
        (p.por ||= 1),
        mzTeile(mz),
        'Hast du das ganze Rezept eingetragen? Dann stell hier die Portionen ein. Dein Tagebuch bleibt, wie es ist.'
      )}<button class="knopf zwei" data-a="mz-merken" data-w="${mz}">Mahlzeit speichern</button><button class="knopf weg" data-a="mz-leeren" data-w="${mz}">Alle Einträge löschen</button></div>`,
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  essenteil: ({ w }) => {
    V.essen = w;
    zeichne();
  },
  etag: ({ w }, el, e) => {
    V.etag = w;
    if (V.em) V.em = w.slice(0, 7);
    leisteNeu(`.wtage [data-w="${w}"]`, el, e);
  },
  ewoche: ({ w }, el, e) => {
    V.etag = L.wocheWeiter(V.etag, Number(w), iso()) || V.etag;
    leisteNeu(`[data-a=ewoche][data-w="${w}"]:enabled`, el, e);
  },
  pwt: ({ w }) => {
    V.pwt = Number(w);
    zeichne();
  },
  // „Nein“ merkt sich die Grenze, ab der der Tag wieder zählt
  halb: ({ id, w }) => {
    const alt = S.halb,
      q = halbFrage(iso());
    if (w !== 'doch' && q?.d !== id) return zeichne();
    S.halb = K.halbPruefe({ ...alt, [id]: w === 'nein' ? q.grenze : 0 }, iso());
    V.halb = w === 'nein' ? id : null;
    sichere('halb');
    zeichne();
    toast(w === 'nein' ? 'Der Tag zählt nicht für deinen Verbrauch' : 'Alles klar, danke', () => {
      S.halb = alt;
      V.halb = null;
      sichere('halb');
      zeichne();
    });
  },
  'halb-tag': ({ id }) => {
    V.tab = 'essen';
    V.essen = 'tagebuch';
    V.etag = id;
    V.em = V.halb = null;
    V.estufe = 'w';
    zeichne(true);
  },
  'halb-lass': () => {
    V.halb = null;
    zeichne();
  },
  estufe: ({ w }) => {
    V.em = w === 'w' ? null : V.em || V.etag.slice(0, 7);
    V.estufe = w;
    zeichne();
    $('.stufen [aria-pressed=true]')?.focus({ preventScroll: true });
  },
  emonat: ({ w }) => {
    V.em = monatPlus(V.em || V.etag.slice(0, 7), V.estufe === 'j' ? 12 * w : w);
    if (V.em > iso().slice(0, 7)) V.em = iso().slice(0, 7);
    zeichne();
  },
  ejmonat: ({ w }) => {
    V.em = w;
    V.estufe = 'm';
    zeichne();
  },
  eintrag: ({ id }) => {
    const e = S.f.get(V.etag).find(x => x.id === id),
      ei = e.q === 'eigen' && S.eigen.find(y => y.id === e.ref || (y.code && y.code === e.ref)),
      g = fmt(e.g, 1).replace(/\./g, '');
    V.menge = {
      x: {
        n: e.n,
        marke: e.marke,
        p: werteVon(e),
        einheit: e.eh,
        pg: e.pg,
        ...(e.tr ? { tr: 1 } : {}),
        ...(e.q === 'bls' && e.ref
          ? { c: e.ref }
          : ei
            ? { eigen: true, id: ei.id, code: ei.code }
            : e.q === 'off' && e.ref
              ? { code: e.ref }
              : {}),
      },
      g,
      roh: [g, e.g],
      neu: true,
      mz: e.mz,
      d: V.etag,
      id,
      ca: e.ca,
    };
    oeffne('menge');
  },
  'eintrag-weg': async () => {
    const { d, id } = V.menge,
      l = S.f.get(d) || [],
      i = l.findIndex(x => x.id === id);
    if (i < 0) return alleZu();
    const [e] = l.splice(i, 1);
    await sichereF(d);
    alleZu();
    zeichne();
    toast(`${e.n} gelöscht`, () => {
      const t = S.f.get(d) || [];
      t.splice(i, 0, e);
      S.f.set(d, t);
      sichereF(d);
      zeichne();
    });
  },
  naehrwert: ({ k, d }) => oeffne('naehrwert', { k, d }),
  mzmenue: ({ w }) => oeffne('mzmenue', { mz: w }),
  wiegestern: async ({ w }) => {
    const d = essenTag(),
      m = letzteMz(d, w),
      vor = [...(S.f.get(d) || [])];
    if (!m) return;
    await eintragen(
      d,
      w,
      m.l.map(({ id, t, mz, ...x }) => x)
    );
    zeichne();
    toast(`${MZ[w]} von ${m.wann.replace('am ', '')} übernommen`, () => {
      S.f.set(d, vor);
      sichereF(d);
      zeichne();
    });
  },
  'mz-leeren': async ({ w }) => {
    const d = V.etag,
      alt = S.f.get(d) || [];
    S.f.set(
      d,
      alt.filter(x => x.mz !== w)
    );
    await sichereF(d);
    alleZu();
    zeichne();
    toast(`${MZ[w]} geleert`, () => {
      S.f.set(d, alt);
      sichereF(d);
      zeichne();
    });
  },
  'eplan-neu': async () => {
    await essenLaden();
    if (!BLS.size) return;
    const alt = S.eplan,
      start = ((S.eplan?.start ?? -1) + 1) % 60;
    S.eplan = { art: 'vorlage', start, tage: alsPlan(L.essensplan(S.einst.ziel, MAHLZEITEN, BLS, STUECK, start).tage) };
    sichere('eplan');
    zeichne(true);
    if (alt)
      toast('Neuer Essensplan erstellt', () => {
        S.eplan = alt;
        sichere('eplan');
        zeichne();
      });
  },
  'eplan-tausch': async ({ n }) => {
    await essenLaden();
    if (!BLS.size) return;
    const t = S.eplan.tage[V.pwt],
      m = t[n],
      l = MAHLZEITEN[m.k || m.mz],
      v = l[(l.findIndex(x => x.n === m.n) + 1) % l.length],
      roh = t.map((y, i) =>
        i === Number(n)
          ? { mz: y.mz, k: y.k, n: v.n, t: v.t.map(([c, g, r]) => ({ c, g0: g, g, r })) }
          : { mz: y.mz, k: y.k, n: y.n, t: y.t.map(z => ({ c: z.c, g0: z.g0, g: z.g, r: z.r })) }
      );
    S.eplan.tage[V.pwt] = alsPlan([L.skaliere(roh, S.einst.ziel, BLS, STUECK)])[0];
    sichere('eplan');
    zeichne();
  },
  'eplan-essen': async ({ n }) => {
    const m = S.eplan.tage[V.pwt][n],
      d = iso(),
      vor = [...(S.f.get(d) || [])];
    if (!m.t.length) return toast('Hier sind keine Zutaten dabei.');
    await eintragen(
      d,
      m.mz,
      m.t.map(x => ({ n: x.n, marke: '', q: x.c ? 'bls' : 'claude', ref: x.c || '', eh: 'g', g: x.g, p: NW.fuerEintrag(x.p) }))
    );
    zeichne();
    toast(`${m.n} für heute eingetragen`, () => {
      S.f.set(d, vor);
      sichereF(d);
      zeichne();
    });
  },
  'mehr-zeigen': ({ k, n }) => {
    const p = V.blatt.at(-1);
    p.mehr = { ...p.mehr, [k]: 1 };
    $('#treffer').innerHTML = trefferListe(p);
    $(`#l-${k} > :nth-child(${Number(n) + 1}) button`)?.focus({ preventScroll: true });
  },
});
