// Kalorienziel, Verbrauch und Wochen-Check-in. Gerechnet wird in kalorien.js.
import * as L from './logik.js';
import { GRUPPEN, ARTEN } from './uebungen.js';
import * as B from './bild.js';
import * as K from './kalorien.js';
import * as PS from './pause.js';
import * as JU from './jung.js';
import * as O from './standort.js';
import { iso, fmt, zahl, $, $$, esc, sym, mehrzahl, S, V, A, W, BL, I } from './zustand.js';
import {
  orteDa,
  mitOrt,
  U,
  alleW,
  sichere,
  sichereW,
  toast,
  frage,
  kgJetzt,
  geuebt,
  persVoll,
  jugend,
  ohneKcal,
  alterAnwenden,
} from './daten.js';
import { breite, chip, zahlfeld, balken, baby, BABYPAUSE } from './bausteine.js';
import { vorschlagFuer, vorgabe, phasenWochen } from './vorschlag.js';
import {
  momentumJetzt,
  checkErster,
  checkFaellig,
  kgAm,
  kfaJetzt,
  abgelehnt,
  bauchJetzt,
  empfehlung,
  tagesSumme,
  bonus,
  grundZiel,
  zielAm,
  fehltWas,
  mitListe,
  naehrSchnitt,
  etWunsch,
  startKcal,
  ICH,
} from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, alleZu, hinweisWeg } from './zeichnen.js';
import { kfaKnopf, kfaFehlt, kfaSetzen, gewichtSetzen, persNeu, zahlPers } from './seite-koerper.js';
import { jungEiweiss, jungSchalter, jungWert, jungZiel } from './seite-jung.js';

// Wann ist der nächste Check-in? Ohne Automatik gibt es keinen festen Termin.
const checkTermin = h => {
  const am = L.plus(
      [S.check?.letzter, checkErster()]
        .filter(d => d && d <= h)
        .sort()
        .at(-1) || h,
      7
    ),
    ab = PS.checkAb(S.pausen, h) || h;
  return am < ab ? ab : am;
};
export function checkinTafel(h) {
  if (!S.einst.ziel || S.einst.auto === false) return '';
  if (baby() || PS.checkAb(S.pausen, h) === '' || PS.krank(S.pausen, h))
    return `<section class="tafel mitring">${B.ring(0, { g: 58, s: 6, mitte: sym('pause', 's') })}<div class="t"><b>Der Check-in macht Pause</b><p class="leise klein">${
      baby() ? BABYPAUSE : 'Solange du krank bist, ändert die App dein Ziel nicht.'
    }</p></div></section>`;
  const am = checkTermin(h),
    n = L.abstand(h, am),
    da = checkFaellig(h),
    t = [...S.f.keys()].filter(d => d < h).length;
  return `<button class="tafel mitring" data-a="blatt" data-w="checkin">${B.ring(da ? 100 : n ? ((7 - n) / 7) * 100 : t * 20, {
    g: 58,
    s: 6,
    f: 'var(--gruen2)',
    mitte: da || !n ? sym('ziel', 's') : `${n}<small>${n === 1 ? 'Tag' : 'Tage'}</small>`,
  })}<span class="t"><b>${da ? 'Check-in ist fällig' : 'Nächster Check-in'}</b><br><span class="leise klein">${
    da
      ? 'Tippe hier, dann passt die App dein Ziel an.'
      : n > 0
        ? `<b class="wann">${L.langDatum(am)}.</b> ${K.MODI[S.einst.modus].name}, ${fmt(S.einst.ziel.kcal)} kcal`
        : `Dafür braucht die App fünf Tage mit Essen, ${t} ${t === 1 ? 'ist' : 'sind'} schon da.`
  }</span></span>${sym('weiter', 's')}</button>`;
}

/* ==================== Verbrauch ==================== */
// Krankheit und Urlaub ohne Einträge verfälschen den Verbrauch: Diese Tage fehlen, und der Gewichtstrend wird davor und danach getrennt gerechnet
// In Schwangerschaft und Stillzeit und eine Woche danach lernt die App nichts aus Essen und Gewicht
// Tage, an denen nach eigener Angabe etwas fehlt, zählen nicht
const verbrauchFuer = p => {
  const weg = PS.ohneLernen(S.pausen, d => !!S.f.get(d)?.length),
    ohne = L.istBaby(p) || baby() ? '9999' : /^\d{4}-\d\d-\d\d$/.test(p?.babyBis) ? L.plus(p.babyBis, 7) : '',
    da = d => d > ohne && !weg.some(x => d >= x.von && d <= x.bis);
  return K.verbrauch({
    tage: [...S.f.keys()]
      .filter(d => d >= L.plus(iso(), -40) && da(d) && !fehltWas(d))
      .map(d => {
        const ess = tagesSumme(d).kcal;
        return { d, ess, kcal: ess - bonus(d) };
      }),
    gewichte: weg.length || ohne ? S.kg.filter(x => da(x.d)) : S.kg,
    start: startKcal(p),
    startSd: S.verb?.sd || 250,
    heute: iso(),
    wechsel: [...K.wechselTage(S.einst, S.suppl.l), ...weg.flatMap(x => [x.von, L.plus(x.bis, 1)])],
  });
};
const SICHER = { gut: 'gut gemessen', mittel: 'wird genauer', niedrig: 'noch grob geschätzt' };
function verbrauchTafel() {
  if (ohneKcal()) return '';
  const v = verbrauchFuer({ ...S.einst.person, kg: kgJetzt() || S.einst.person?.kg });
  if (!v.kcal || baby()) return '';
  return `<section class="tafel" style="margin-bottom:18px"><div class="zeile"><h2>Dein Verbrauch</h2><span class="marke">${SICHER[v.sicher]}</span></div><p><span class="gross">${fmt(Math.round(v.kcal / 10) * 10)}</span> <span class="leise">kcal am Tag</span></p><p class="leise klein" style="margin-top:8px">${
    v.gemessen
      ? 'Gerechnet aus dem, was du isst, und wie sich dein Gewicht bewegt.'
      : 'Startwert. Mit sieben Tagen Essen und drei Mal Wiegen rechnet die App deinen echten Verbrauch aus.'
  }</p>${
    S.einst.ziel
      ? '<button class="knopf zwei kl auto" style="margin-top:12px" data-a="blatt" data-w="checkin">Wochen-Check-in</button>'
      : ''
  }</section>`;
}
export function vEssen() {
  const h = iso(),
    t = Array.from({ length: 14 }, (_, i) => {
      const d = L.plus(h, i - 13);
      return { d, ...tagesSumme(d) };
    }),
    z = S.einst.ziel,
    da = t.filter(x => x.kcal > 0),
    voll = da.filter(x => x.d !== h),
    mit = voll.length ? voll : da,
    m = k => mit.reduce((a, x) => a + x[k], 0) / (mit.length || 1),
    zm = k => z && mit.reduce((a, x) => a + zielAm(x.d)[k], 0) / (mit.length || 1);
  if (!mit.length) return `${verbrauchTafel()}<section class="tafel"><p>In den letzten 14 Tagen ist nichts eingetragen.</p></section>`;
  if (ohneKcal())
    return `<h2>Letzte 14 Tage</h2><div class="balken" style="margin-top:14px">${balken(
      'Eiweiß im Schnitt',
      m('e'),
      jungEiweiss(),
      'var(--blau)'
    )}</div>${mitListe('naehrschnitt', naehrSchnitt)}`;
  return `${verbrauchTafel()}<h2>Letzte 14 Tage</h2><p style="margin-top:8px"><span class="gross">${fmt(m('kcal'))}</span> <span class="leise">kcal pro Tag im Schnitt aus ${mehrzahl(mit.length, 'Tag', 'Tagen')}${voll.length && da.length > voll.length ? ', ohne heute' : ''}</span></p>${B.saeulen(
    'kcal',
    t.map(x => ({ d: x.d, v: x.kcal, z: zielAm(x.d)?.kcal, g: grundZiel(x.d)?.kcal })),
    { b: breite(), ziel: z?.kcal }
  )}${z ? '<p class="leise klein">Kräftig: höchstens 10 % vom Ziel entfernt.</p>' : ''}
    <div class="balken" style="margin-top:18px">${balken('Eiweiß im Schnitt', m('e'), zm('e'), 'var(--blau)')}${balken(
      'Kohlenhydrate im Schnitt',
      m('k'),
      zm('k'),
      'var(--gelb)'
    )}${balken('Fett im Schnitt', m('f'), zm('f'), 'var(--rot)')}</div>${mitListe('naehrschnitt', naehrSchnitt)}`;
}

/* ==================== Ziel und Check-in ==================== */
Object.assign(BL, {
  ziel() {
    const p = (V.pers ||= persNeu()),
      j = JU.stufe(p.alter);
    if (ohneKcal(p)) return jungZiel(p);
    return {
      t: 'Ziel und Kalorien',
      r: `<div class="stapel"><div class="segment">${[
        ['m', 'Mann'],
        ['w', 'Frau'],
      ]
        .map(([k, t]) => `<button data-a="pers" data-k="g" data-w="${k}" aria-pressed="${p.g === k}">${t}</button>`)
        .join('')}</div>
      <div class="paar">${zahlfeld('Alter', 'pers', p.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'pers', p.cm, 'data-k="cm"')}</div><div class="paar">${zahlfeld('Körpergewicht in kg', 'pers', p.kg, 'data-k="kg"')}${
        j || L.istBaby(p) ? '' : zahlfeld('Körperfett in %', 'pers', p.kfa, 'data-k="kfa" placeholder="wenn bekannt"')
      }</div>${
        j || L.istBaby(p)
          ? ''
          : zahlfeld('Bauchumfang in cm, zwischen Rippen und Hüfte', 'pers', p.bauch, 'data-k="bauch" placeholder="wenn bekannt"')
      }${
        p.alter < 18 || L.istBaby(p)
          ? ''
          : '<button class="knopf zwei kl auto" data-a="kfas-auf" data-w="ziel">Körperfett schätzen</button>'
      }
      ${
        L.istBaby(p) || (p.g === 'w' && !(p.alter < 14 || p.alter > 55))
          ? `<div class="feld"><span>Schwanger oder stillend?</span><div class="chips um">${[['', ['Nein']], ...Object.entries(L.BABY)]
              .map(([k, [t]]) => chip('pers', k, t, (L.istBaby(p) ? String(p.baby) : '') === k, 'data-k="baby"'))
              .join('')}</div></div>`
          : ''
      }${
        L.vorBaby(p)
          ? `${zahlfeld(
              'Gewicht vor der Schwangerschaft in kg',
              'pers',
              p.kgVor,
              'data-k="kgVor" placeholder="wenn bekannt"'
            )}<p class="leise klein">Damit rechnet die App deine Kalorien. Ohne Angabe nimmt sie dein Gewicht von heute, dann kommt etwas zu viel heraus.</p>`
          : ''
      }${
        L.istBaby(p)
          ? `<div class="hinweis"><p>${['essen', 'training', 'arzt']
              .map(k => K.babyText(p)[k])
              .join('</p><p style="margin-top:8px">')}</p></div>`
          : ''
      }
      <div class="feld"><span>Schritte am Tag, im Schnitt</span><div class="chips um">${L.SCHRITTE.map(([n, t]) =>
        chip('pers', n, t, L.schrittStufe(p.schritte) === n, 'data-k="schritte"')
      ).join('')}</div></div>
      <div class="feld"><span>Trainings pro Woche</span><div class="chips um">${[0, 1, 2, 3, 4, 5, 6]
        .map(n => chip('pers', n, n === 6 ? '6 oder mehr' : n, Math.min(6, p.sport ?? S.plan.tage.length) === n, 'data-k="sport"'))
        .join('')}</div></div>
      <label class="schalter"><span>Körperlich harte Arbeit<br><small class="leise">Zum Beispiel auf dem Bau oder in der Pflege</small></span><input type="checkbox" data-i="hart" ${p.hart ? 'checked' : ''}></label></div>
      <section class="block"><h2>Dein Ziel</h2><div id="modi">${modi()}</div></section>
      <div id="zielwerte" class="block">${zielwerte()}</div>${j ? jungSchalter() : ''}
      <label class="schalter" style="margin-top:14px"><span>Ziel jede Woche anpassen<br><small class="leise">Der Check-in schlägt vor, du entscheidest</small></span><input type="checkbox" data-i="auto" ${S.einst.auto !== false ? 'checked' : ''}></label>`,
      f: '<button class="knopf" data-a="ziel-ok">Speichern</button>',
    };
  },
  checkin() {
    if (baby())
      return {
        t: 'Wochen-Check-in',
        r: `<p>${BABYPAUSE} ${K.babyText().ziel}</p>`,
        f: '<button class="knopf zwei" data-a="zu">Schließen</button>',
      };
    const h = iso(),
      kp = PS.checkAb(S.pausen, h),
      jetzt = S.einst.auto === false ? kp == null && K.checkinFaellig(S.check, h, '2000-01-01') : checkFaellig(h),
      c = (V.check = checkinRechnen()),
      d = c.neu ? c.neu.kcal - (c.alt?.kcal || 0) : 0,
      e = S.einst.person?.alter && S.einst.person?.cm ? empfehlung() : null,
      w = (c.phase = jetzt && e && e.modus !== S.einst.modus && !abgelehnt(e.modus) ? checkinRechnen(e.modus) : null),
      zurPhase = w?.neu && w.neu.modus === e.modus;
    const luecke =
      kp === '' || PS.krank(S.pausen, h)
        ? ''
        : K.fehltageText(
            K.fehltage({
              hat: d => !!S.f.get(d)?.length && !fehltWas(d),
              heute: h,
              erster: [...S.f.keys()].sort()[0] || h,
              frei: d => !!PS.am(S.pausen, d),
            })
          );
    return {
      t: 'Wochen-Check-in',
      r: `${
        jetzt
          ? ''
          : `<div class="hinweis" style="margin-bottom:16px">${
              kp === '' || PS.krank(S.pausen, h)
                ? 'Solange du krank bist, macht der Check-in Pause. Dein Ziel bleibt, wie es ist.'
                : `Das ist ein Zwischenstand. ${
                    checkTermin(h) > h
                      ? `Der nächste Check-in ist am <b>${L.langDatum(checkTermin(h))}</b>, erst dann ändert sich dein Ziel.`
                      : 'Für den Check-in braucht die App fünf Tage mit Essen.'
                  }`
            }</div>`
      }<div class="stapel">${c.text
        .slice(0, jetzt && !(zurPhase && c.alt) ? 9 : c.v.einnahme ? 3 : 2)
        .map(t => `<p>${esc(t)}</p>`)
        .join('')}</div>${luecke ? `<div class="hinweis" style="margin-top:16px">${luecke}</div>` : ''}${
        c.neu && !zurPhase
          ? `<section class="tafel" style="margin-top:20px"><div class="wechsel"><div><p class="leise klein">Bisher</p><span class="gross">${c.alt ? fmt(c.alt.kcal) : '–'}</span></div>${sym('weiter')}<div><p class="leise klein">${jetzt ? 'Neu' : 'Stand heute'}</p><span class="gross" style="color:var(--gruen2)">${fmt(c.neu.kcal)}</span></div></div><ul class="uebersicht" style="margin-top:14px">${[
              ['Eiweiß', 'e'],
              ['Kohlenhydrate', 'k'],
              ['Fett', 'f'],
            ]
              .map(
                ([t, k]) =>
                  `<li><span>${t}</span><span class="z">${c.alt ? `${c.alt[k]} → ` : ''}<b style="color:var(--text)">${c.neu[k]} g</b></span></li>`
              )
              .join('')}</ul></section>`
          : ''
      }
      ${
        zurPhase
          ? `<section class="tafel phasenneu"><p class="leise klein">Zeit für die nächste Phase</p><h2>${K.MODI[S.einst.modus].name} ${sym('weiter', 's')} ${K.MODI[e.modus].name}</h2><p>${esc(e.text)}</p><div class="wechsel" style="margin-top:16px"><div><p class="leise klein">Bisher</p><span class="gross">${c.alt ? fmt(c.alt.kcal) : '–'}</span></div>${sym('weiter')}<div><p class="leise klein">Neu</p><span class="gross" style="color:var(--gruen2)">${fmt(w.neu.kcal)}</span></div></div><p class="leise" style="margin-top:10px">${makroText(w.neu)}</p></section>${kfaFehlt() ? kfaKnopf('', 'style="margin-top:14px"') : ''}`
          : e
            ? `<p class="leise" style="margin-top:18px">${esc(e.text)}</p>${kfaFehlt() ? kfaKnopf('', 'style="margin-top:12px"') : ''}`
            : `<div class="hinweis" style="margin-top:18px">Mit Alter und Größe sagt dir die App auch, wann sich ein anderes Ziel lohnt.<button class="knopf zwei kl" data-a="blatt" data-w="ziel">Eintragen</button></div>`
      }
      ${
        S.check?.liste?.length
          ? `<section class="block"><h2>Frühere Check-ins</h2><ul class="liste">${[...S.check.liste]
              .reverse()
              .slice(0, 12)
              .map(
                x =>
                  `<li class="r"><span class="t"><b class="wann">${L.langDatum(x.d)}</b><span>Verbrauch etwa ${fmt(x.v)} kcal</span></span><span class="w">${fmt(x.kcal)}<small>kcal Ziel</small></span></li>`
              )
              .join('')}</ul></section>`
          : ''
      }`,
      f:
        c.neu && !jetzt
          ? '<button class="knopf zwei" data-a="zu">Schließen</button>'
          : c.neu && zurPhase
            ? `<div class="stapel"><button class="knopf" data-a="checkin-ok" data-w="phase">Zu ${K.MODI[e.modus].name} wechseln</button><button class="knopf zwei" data-a="checkin-ok" data-w="neu">${
                c.modus === S.einst.modus ? `Bei ${K.MODI[c.modus].name} bleiben` : `Lieber ${K.MODI[c.modus].name}`
              }, ${fmt(c.neu.kcal)} kcal</button></div>`
            : c.neu
              ? `<div class="stapel"><button class="knopf" data-a="checkin-ok" data-w="neu">${d ? 'Neues Ziel übernehmen' : 'Passt, weiter so'}</button>${
                  d || !c.alt ? '<button class="knopf zwei" data-a="checkin-ok" data-w="alt">Beim alten Ziel bleiben</button>' : ''
                }</div>`
              : '<button class="knopf" data-a="blatt" data-w="ziel">Ziel eintragen</button>',
    };
  },
  startwerte() {
    const ids = [...new Set(S.plan.tage.flatMap(t => t.ueb.map(p => p.id)))];
    V.start ||= {};
    return {
      t: 'Startgewichte',
      r: `<p class="leise" style="margin-bottom:12px">Was hast du zuletzt geschafft? Lass leer, was du nicht weißt.</p><ul class="liste">${ids
        .map(id => {
          const u = U(id),
            a = V.start[id] || {};
          return `<li style="padding:10px 0"><p>${esc(u.name)} <span class="leise klein">${GRUPPEN[u.gruppe]}</span></p><div class="paar" style="margin-top:6px">${
            u.ohne
              ? ''
              : zahlfeld(ARTEN[u.art].kg, 'start', a.kg, `data-id="${id}" data-k="kg" aria-label="${esc(u.name)}, ${ARTEN[u.art].kg}"`)
          }${zahlfeld(
            ARTEN[u.art].wdh || 'Wdh.',
            'start',
            a.w,
            `data-id="${id}" data-k="w" aria-label="${esc(u.name)}, ${{ zeit: 'Sekunden', cardio: 'Minuten' }[u.art] || 'Wiederholungen'}"`
          )}</div></li>`;
        })
        .join('')}</ul>`,
      f: '<button class="knopf" data-a="start-ok">Startgewichte speichern</button>',
    };
  },
});
function modi() {
  if (L.istBaby(V.pers)) return `<p>${K.babyText().ziel}</p>`;
  const p = V.pers,
    e =
      p.cm > 0 && p.alter > 0 && p.kg > 0
        ? (S.einst.ziel ? K.empfehleModus : K.startModus)({
            ...p,
            modus: S.einst.modus || p.modus,
            vorher: S.einst.vorher,
            kfa:
              p.kfa > 3 && p.kfa !== S.kfa.at(-1)?.v
                ? K.kfaHeute([...S.kfa.filter(x => x.d !== iso()), { d: iso(), v: p.kfa }], iso(), p.kg, kgAm, p.g)
                : kfaJetzt(),
            wochen: phasenWochen(),
            progression: momentumJetzt().progression.streng,
            bauch: p.bauch !== S.einst.person?.bauch ? p.bauch : bauchJetzt(),
            ...etWunsch(),
          })
        : null;
  const j = JU.stufe(p.alter);
  return `${Object.entries(K.MODI)
    .map(
      ([k, m]) =>
        `<button class="wahl" data-a="pers" data-k="modus" data-w="${k}" aria-pressed="${p.modus === k}"><span><b>${m.name}</b><small>${j ? JU.KURZ[k] : m.kurz}</small></span>${e?.modus === k && !j ? '<i class="empf">Empfohlen</i>' : ''}</button>`
    )
    .join('')}${e ? `<p class="leise klein" style="margin-top:12px">${esc(e.text)}</p>` : ''}`;
}
// Vorschlag für das nächste Mal, nur bei der neuesten Einheit eines Plantages
export function naechsteVorgabe(w, id) {
  const t = S.plan.tage.find(x => x.id === w.tag),
    p = t?.ueb.find(x => x.id === id);
  if (!p || L.abstand(w.datum, iso()) > 1 || alleW().some(x => x.tag === w.tag && x.datum > w.datum)) return '';
  return mitOrt(orteDa() ? O.vonW(w, S.einst.orte) : null, () => vorgabe(U(id), vorschlagFuer(p, w.tag, L.plus(w.datum, 7)).saetze));
}
function zielRechnung(p) {
  const v = verbrauchFuer(p);
  if (!v.kcal || !(p.kg > 25)) return null;
  const z = K.neuesZiel({
    v,
    modus: p.modus,
    kg: p.kg,
    cm: p.cm,
    alter: p.alter,
    person: (p.alter && p.cm) || L.istBaby(p) ? persVoll(p) : null,
    frei: true,
  });
  return z && { ...z, v };
}
// Wechselt die Phase und merkt sich, was davor war
// Mehrere Wechsel am selben Tag zählen wie einer: heutemodus merkt sich, was am Morgen galt. So setzt ein Vertippen die Wochen der Phase nicht zurück.
export function setzeModus(m) {
  const { d, ...frueh } = S.einst.heutemodus || {};
  if (d === iso()) Object.assign(S.einst, frueh);
  S.einst.heutemodus = null;
  if (m !== S.einst.modus) {
    const { modus, modusSeit = null, vorher = null, phasen = [] } = S.einst;
    S.einst.heutemodus = { d: iso(), modus, modusSeit, vorher, phasen };
    S.einst.phasen = K.phasenDazu(S.einst, m, iso());
    if (S.einst.modus) S.einst.vorher = S.einst.modus;
    S.einst.modusSeit = iso();
    S.einst.nein = null;
  }
  S.einst.modusSeit ||= S.einst.zielSeit || iso();
  S.einst.modus = m;
}
function checkinRechnen(m = S.einst.modus) {
  const p = S.einst.person || {},
    kg = kgJetzt(),
    v = verbrauchFuer({ ...p, kg: kg || p.kg }),
    alt = S.einst.ziel,
    neu =
      kg && v.kcal
        ? K.neuesZiel({
            v,
            modus: m,
            frei: m !== S.einst.modus,
            kg,
            cm: p.cm,
            alter: p.alter,
            altes: alt,
            person: (p.alter && p.cm) || baby() ? persVoll({ ...p, kg, kfa: kfaJetzt()?.v }) : null,
          })
        : null,
    modus = neu?.modus || m;
  return { v, neu, alt, modus, text: K.checkinText(v, modus, alt, neu) };
}
const MAKRO = ['kcal', 'e', 'k', 'f'],
  makroText = z => `${z.e} g Eiweiß, ${z.k} g Kohlenhydrate, ${z.f} g Fett`;
// Welche Zahlen gelten gerade im Blatt: von Hand, das bisherige Ziel oder frisch gerechnet?
function zielStand() {
  const p = V.pers,
    z = zielRechnung(p),
    alt = S.einst.ziel,
    anders = !!(z && alt) && !(L.istBaby(p) && alt.kcal < K.mindestens(p)) && MAKRO.some(k => Math.abs(z[k] - alt[k]) > 2),
    wahl =
      V.zielwahl ||
      (S.verb && p.modus === S.einst.modus && L.babyPlus(p) === L.babyPlus(S.einst.person) && L.istBaby(p) === baby() ? 'alt' : 'neu');
  return { z, alt, anders, wahl, w: V.zielneu || (alt && (wahl === 'alt' || !z) ? alt : z) };
}
function zielwerte() {
  const p = V.pers,
    { z, alt, anders, wahl, w } = zielStand(),
    t = L.umsatzTeile(persVoll(p)),
    r10 = x => fmt(Math.round(x / 10) * 10),
    ab = p.modus === 'abnehmen' && !L.istBaby(p);
  const woher = !z
    ? 'Trag Alter, Größe und Gewicht ein, dann rechnet die App dein Ziel aus.'
    : L.istBaby(p)
      ? `Die App rechnet mit etwa ${r10(z.kcal)} kcal am Tag${t?.plus ? `, davon ${t.plus} für dein Baby` : ''}. Das ist ein Richtwert, dein Hunger zählt mehr.`
      : z.v.gemessen || S.verb
        ? `Dein Verbrauch liegt nach ${z.v.gemessen ? 'deinen Einträgen' : 'deinem bisherigen Ziel'} bei etwa ${r10(z.v.kcal)} kcal am Tag.${
            t
              ? ` Die Formel schätzt ${r10(t.umsatz)}. Genauer als jede Formel ist dein Gewicht: ${
                  { aufbau: 'Steigt es langsam', abnehmen: 'Sinkt es langsam' }[z.modus] || 'Bleibt es über zwei bis drei Wochen gleich'
                }, stimmt dein Ziel.`
              : ''
          }`
        : `Dein Verbrauch liegt geschätzt bei ${r10(z.v.kcal)} kcal am Tag${
            t ? `: ${r10(t.alltag)} für Körper und Alltag, ${r10(t.gehen)} für Schritte und ${r10(t.training)} fürs Training` : ''
          }. Das kann um einige hundert kcal danebenliegen. Mit Essen und Wiegen wird es jede Woche genauer.`;
  const grenze =
    ab && z && z.modus !== 'abnehmen'
      ? z.leicht
        ? ' Für deine Größe bist du schon leicht, darum plant die App kein Defizit.'
        : p.alter
          ? ' Unter 18 rechnet die App kein Kaloriendefizit. Wenn du abnehmen willst, besprich das mit einer Ärztin oder einem Arzt.'
          : ' Für ein Kaloriendefizit braucht die App dein Alter.'
      : '';
  const karte = (k, titel, x) =>
    `<button class="wahl" data-a="zielwahl" data-w="${k}" aria-pressed="${!V.zielneu && wahl === k}"><span><b>${titel}: ${fmt(x.kcal)} kcal</b><small>${makroText(x)}</small></span></button>`;
  return `<h2 style="margin-bottom:8px">Ziel pro Tag</h2><p class="leise" style="margin-bottom:12px">${woher}${grenze}</p>${
    anders ? `<div style="margin-bottom:14px">${karte('alt', 'Behalten', alt)}${karte('neu', 'Neu gerechnet', z)}</div>` : ''
  }
    <div class="paar">${zahlfeld('Kalorien', 'zielneu', w?.kcal, 'data-k="kcal"')}${zahlfeld('Eiweiß in g', 'zielneu', w?.e, 'data-k="e"')}</div><div class="paar" style="margin-top:10px">${zahlfeld(
      'Kohlenhydrate in g',
      'zielneu',
      w?.k,
      'data-k="k"'
    )}${zahlfeld('Fett in g', 'zielneu', w?.f, 'data-k="f"')}</div><p class="leise klein" style="margin-top:10px">Du kannst jeden Wert von Hand ändern, zum Beispiel auf dein Ziel aus einer anderen App. Die App rechnet dann damit weiter.</p><div id="zielhinweis">${zielHinweis(w, t)}</div>${K.achtung(
      p,
      z
    )
      .map(x => `<p class="leise klein" style="margin-top:10px">${x}</p>`)
      .join('')}`;
}
// Nur melden, was wirklich auffällt
function zielHinweis(w, t) {
  if (!(w?.kcal > 0)) return '';
  const l = [],
    q = (w.f * 9) / w.kcal;
  if (t?.jung && w.kcal < t.umsatz * 0.85)
    l.push('Für dein Alter ist das eher wenig. Unter 18 solltest du nicht abnehmen: Sinkt dein Gewicht, iss mehr.');
  else if (t && w.kcal < t.grund)
    l.push(`Das ist weniger, als dein Körper schon in Ruhe braucht (${fmt(Math.round(t.grund / 10) * 10)} kcal).`);
  if (w.f > 0 && q < 0.195)
    l.push(
      `Fett macht hier nur ${Math.round(q * 100)} % der Kalorien aus. In der Sportmedizin gelten 20 bis 30 % als Richtwert, das wären mindestens ${Math.round((w.kcal * 0.2) / 9)} g.`
    );
  const zus = w.e * 4 + w.k * 4 + w.f * 9;
  if (Math.abs(zus - w.kcal) > Math.max(100, w.kcal * 0.07))
    l.push(
      `Eiweiß, Kohlenhydrate und Fett ergeben zusammen ${fmt(Math.round(zus / 10) * 10)} kcal, nicht ${fmt(w.kcal)}. Pass die Kohlenhydrate an, dann stimmt es wieder.`
    );
  return l.map(x => `<div class="hinweis" style="margin-top:12px">${x}</div>`).join('');
}

/* ==================== Aktionen ==================== */
Object.assign(A, {
  /* Kalorienziel und Gewicht */
  pers: ({ k, w }) => {
    V.pers[k] = k === 'schritte' || k === 'sport' ? Number(w) : w;
    if (k === 'modus' || k === 'baby') V.zielwahl = null;
    V.zielneu = null;
    blatt();
  },
  modus: ({ w }) => {
    V.pers = persNeu(w);
    V.zielneu = V.zielwahl = null;
    oeffne('ziel');
  },
  zielwahl: ({ w }) => {
    V.zielwahl = w;
    V.zielneu = null;
    $('#zielwerte').innerHTML = zielwerte();
    $(`[data-a=zielwahl][data-w=${w}]`)?.focus();
  },
  'ziel-ok': async () => {
    if (ohneKcal(V.pers)) return A['jung-ok']();
    if (jugend() && !V.pers.alter) return toast('Trag dein Alter ein.');
    const p = V.pers,
      { z: frisch, alt, w: z } = zielStand(),
      falsch = [
        ['alter', 10, 100, 'dein Alter in Jahren'],
        ['cm', 120, 230, 'deine Größe in cm'],
        ['kg', 25, 300, 'dein Gewicht in kg'],
        ['kgVor', 30, 300, 'dein Gewicht vor der Schwangerschaft'],
      ].find(([k, a, b]) => p[k] != null && !(p[k] >= a && p[k] <= b));
    if (falsch) return toast(`Prüf ${falsch[3]}.`);
    if (p.alter < 18 && !(p.cm && p.kg))
      return toast('Unter 18 braucht die App deine Größe und dein Gewicht, damit dein Ziel nicht zu niedrig ist.');
    if (!z || MAKRO.some(k => !(z[k] >= 0)) || !(z.kcal > 0 && z.kcal <= 8000))
      return toast('Trag Kalorien und Nährstoffe als Zahlen ein.');
    // Auch von Hand nie unter das Minimum und unter 18 kein Defizit
    const unten = Math.min(K.mindestens(persVoll(p)), frisch?.kcal ?? Infinity);
    if (z.kcal < unten)
      return toast(
        `${
          p.alter < 18 ? 'Unter 18 plant die App kein Defizit. ' : 'Das ist zu wenig für dich und dein Training. '
        }Nimm mindestens ${fmt(unten)} kcal.`
      );
    if (
      kgJetzt() &&
      p.kg > 0 &&
      Math.abs(p.kg / kgJetzt() - 1) > 0.06 &&
      !(await frage('Stimmt das Gewicht?', `Zuletzt waren es ${fmt(kgJetzt(), 1)} kg, jetzt ${fmt(p.kg, 1)} kg.`, 'Ja, speichern'))
    )
      return;
    const { modus: m0, kfa, kfas, ...person } = p,
      modus = frisch?.modus || (m0 === 'abnehmen' && !(p.alter >= 18) ? 'halten' : m0),
      neu = Object.fromEntries(MAKRO.map(k => [k, Math.round(z[k])]));
    if (person.bauch !== S.einst.person?.bauch) person.bauchD = iso();
    if (L.istBaby(person)) delete person.babyBis;
    else if (baby()) person.babyBis = iso();
    if (!L.vorBaby(person)) delete person.kgVor;
    // Schritte oder Trainings geändert: Der gelernte Verbrauch wandert mit
    const mit = S.verb?.kcal ? startKcal(p) - S.verb.kcal : 0;
    if (Math.abs(mit) > 1) {
      S.verb = { ...S.verb, kcal: S.verb.kcal + mit };
      sichere('verb');
    }
    // Ziel von Hand, zum Beispiel aus einer anderen App: Daraus lernt die App den Verbrauch
    if (V.zielneu && (!S.verb || S.verb.hand) && Math.abs(neu.kcal - (frisch?.kcal || 0)) > 40) {
      S.verb = { kcal: K.verbrauchAus(neu.kcal, modus, p.alter, geuebt()), sd: 180, d: iso(), hand: true };
      sichere('verb');
    }
    if (!alt || modus !== S.einst.modus || MAKRO.some(k => neu[k] !== alt[k])) S.einst.zielSeit = iso();
    setzeModus(modus);
    delete person.alterD;
    S.einst.person = person;
    S.einst.ziel = neu;
    alterAnwenden();
    if (p.kg > 25 && p.kg <= 300 && (!S.kg.length || Math.abs(p.kg - kgJetzt()) > 0.06)) {
      gewichtSetzen(iso(), p.kg);
      sichere('kg');
    }
    if (kfa > 3 && kfa < 60 && (kfas || kfa !== S.kfa.at(-1)?.v)) kfaSetzen(iso(), kfa, kfas);
    if (S.eplan?.art === 'vorlage') ((S.eplan = null), sichere('eplan'));
    sichere('einst');
    zu();
    zeichne();
    toast('Gespeichert');
  },
  'checkin-ok': ({ w }) => {
    const c = V.check,
      z = w === 'phase' ? c.phase.neu : w === 'neu' ? c.neu : c.alt;
    if (w === 'phase') setzeModus(c.phase.neu.modus);
    else if (c.phase?.neu) S.einst.nein = { m: c.phase.neu.modus, d: iso(), immer: S.einst.modus === 'halten' };
    const anders = w === 'neu' && c.modus !== S.einst.modus,
      vor = S.einst.ziel || {};
    if (anders) {
      const { nein } = S.einst;
      setzeModus(c.modus);
      S.einst.nein = nein;
    }
    S.einst.ziel = { kcal: z.kcal, e: z.e, k: z.k, f: z.f };
    S.check = {
      letzter: iso(),
      liste: [...(S.check?.liste || []), { d: iso(), kcal: z.kcal, v: Math.round(c.v.kcal / 10) * 10 }].slice(-60),
    };
    if (c.v.gemessen) S.verb = { kcal: c.v.kcal, sd: Math.max(150, c.v.sd), d: iso() };
    if (S.eplan?.art === 'vorlage' && w !== 'alt' && z.kcal !== c.alt?.kcal) ((S.eplan = null), sichere('eplan'));
    ['einst', 'check', 'verb'].forEach(k => sichere(k));
    alleZu();
    zeichne();
    toast(
      w === 'phase' || anders
        ? `${K.MODI[S.einst.modus].name}: ${fmt(z.kcal)} kcal`
        : w === 'neu' && MAKRO.some(k => Math.round(z[k]) !== Math.round(vor[k]))
          ? Math.round(z.kcal) === Math.round(vor.kcal)
            ? `Weiter ${fmt(z.kcal)} kcal, die Nährstoffe sind neu verteilt`
            : `Neues Ziel: ${fmt(z.kcal)} kcal`
          : 'Dein Ziel bleibt, wie es ist'
    );
  },
  'start-ok': async () => {
    const ueb = Object.entries(V.start)
      .filter(([id, x]) => x.w > 0 && (x.kg > 0 || ['zusatz', 'zeit', 'cardio', 'hilfe'].includes(U(id).art)))
      .map(([id, x]) => ({ id, saetze: [{ kg: x.kg || 0, w: Math.round(x.w), ok: true }] }));
    if (!ueb.length) return toast('Trag mindestens eine Übung mit Gewicht und Wiederholungen ein.');
    const alt = S.w.get('start'),
      ids = new Set(ueb.map(e => e.id));
    await sichereW({
      id: 'start',
      start0: true,
      name: 'Startgewichte',
      region: 'g',
      tag: null,
      datum: iso(),
      start: 1,
      ende: 1,
      ueb: [...(alt?.ueb || []).filter(e => !ids.has(e.id)), ...ueb],
    });
    hinweisWeg('alt');
    alleZu();
    zeichne();
    toast(`${mehrzahl(ueb.length, 'Startgewicht', 'Startgewichte')} gespeichert`);
  },
});

Object.assign(I, {
  pers: (v, { k }) => {
    const z = zahlPers(v, k);
    V.pers[k] = z > 0 ? z : undefined;
    V.zielneu = null;
    if (!$('#zielwerte')) {
      const o = $('#jungwert');
      if (o) o.innerHTML = jungWert(V.pers);
      return;
    }
    $('#zielwerte').innerHTML = zielwerte();
    $('#modi').innerHTML = modi();
  },
  zielneu: (v, { k }) => {
    const z = zielStand().w || {};
    V.zielneu = { ...Object.fromEntries(MAKRO.map(m => [m, z[m]])), [k]: L.zahlGross(v) };
    $$('[data-a=zielwahl]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    $('#zielhinweis').innerHTML = zielHinweis(V.zielneu, L.umsatzTeile(persVoll(V.pers)));
  },
  hart: (v, d, el) => {
    V.pers.hart = el.checked || undefined;
    V.zielneu = null;
    $('#zielwerte').innerHTML = zielwerte();
  },
  start: (v, { id, k }) => {
    (V.start[id] ||= {})[k] = zahl(v);
  },
});

Object.assign(W, {
  // Ändert sich mit dem Alter, was auf der Seite steht, baut sie sich nach dem Verlassen des Feldes neu auf. Wer schon im nächsten Feld steht, bleibt dort.
  pers: el => {
    if (el.dataset.k !== 'alter' || !(V.pers.alter >= ICH.alter[0])) return;
    const j = JU.stufe(V.pers.alter),
      da = $('#zielwerte') ? ($('[data-i=pers][data-k=kfa]') ? 0 : 1) : 2;
    if (ohneKcal(V.pers) ? da !== 2 : da !== j)
      setTimeout(() => {
        if (V.blatt.at(-1)?.typ !== 'ziel') return;
        const { i, k } = document.activeElement?.dataset || {};
        blatt();
        const f = i && $(`#blatt [data-i="${i}"]${k ? `[data-k="${k}"]` : ''}`);
        f?.focus();
        f?.select?.();
      });
  },
});
