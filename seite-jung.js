// Ansichten unter 18 Jahren. Die Regeln stehen in jung.js.
import * as PL from './planer.js';
import * as JU from './jung.js';
import { iso, fmt, $, esc, sym, S, V, BL, A, W } from './zustand.js';
import { UM, sichere, toast, kgJetzt, jugend, planAlter, alterAnwenden } from './daten.js';
import { zahlfeld, balken } from './bausteine.js';
import { tagIds } from './vorschlag.js';
import { ICH } from './tageswerte.js';
import { zeichne, blatt, zu, hinweisWeg } from './zeichnen.js';
import { gewichtSetzen } from './seite-koerper.js';

/* ==================== Kinder und Jugendliche ==================== */
export const zuVieleTage = n =>
  JU.stufe(planAlter()) === 2 && n > JU.TAGE && (toast('Unter 16 reichen zwei bis drei Tage in der Woche.'), true);
// Wer den Plan erst später machen will, bekommt unter 16 nicht den Startplan für Erwachsene
export function jungPlan() {
  S.plan = { tage: tagIds(PL.erstelle({ tage: [0, 3], aus: S.uaus, alter: S.einst.person.alter }, UM)), seit: iso() };
  S.versch = {};
  sichere('plan');
  sichere('versch');
}
export const jungEiweiss = () => JU.eiweiss(kgJetzt(), S.einst.person?.cm);
export const jungText = (t, art) => {
  const c = ['frage', 'plan', 'essensplan'].includes(art) ? JU.coach(S.einst.person?.alter) : '';
  return c ? t.replace('\n\n', () => `\n\n${c}\n\n`) : t;
};
export const jungBand = () =>
  '<section class="tafel" style="margin-bottom:16px"><h2>Jede Woche gleich</h2><p>3 in Reserve lassen.</p><p class="leise klein" style="margin-top:8px">Hör mit dem Satz auf, wenn du noch drei saubere Wiederholungen schaffen würdest. Eine Woche bis ans Limit plant die App unter 16 nicht. Stärker wirst du auch so, und die Technik bleibt sauber.</p></section>';
export const jungWarum = () =>
  '<section class="block"><h2>Warum so?</h2><div class="stapel"><p>In deinem Alter zählt zuerst die Technik. Darum sind die Gewichte leicht, am Anfang mit 10 bis 15 Wiederholungen und mit etwas Übung mit 8 bis 12.</p><p>Zwei bis drei Sätze je Übung und zwei bis drei Tage in der Woche reichen. In Studien wurden Kinder und Jugendliche so in zwei bis fünf Monaten etwa 30 % stärker.</p><p>Trainier mit jemandem, der sich auskennt. Viele Geräte im Studio sind für Erwachsene gebaut. Passt eins nicht zu deiner Größe, nimm ein anderes.</p><p class="leise klein">Quelle: National Strength and Conditioning Association, Faigenbaum und andere 2009.</p></div></section>';
// Statt Kalorien: Eiweiß aus den Einträgen, Gemüse und Obst zum Antippen
export function gutTafel(s, d) {
  const x = S.gut[d] || {},
    z = (k, t, soll, was) => {
      const n = x[k] || 0;
      return `<div class="gutz"><span><b>${t}</b><small>${n} von ${soll} ${was}</small></span><button class="rund voll" data-a="gut" data-k="${k}" data-r="-1" data-w="${d}" aria-label="${t}: eins weniger" ${n ? '' : 'disabled'}>${sym('minus', 's')}</button><button class="rund voll" data-a="gut" data-k="${k}" data-r="1" data-w="${d}" aria-label="${t}: eins mehr">${sym('plus', 's')}</button><div class="spur"><i style="width:${Math.min(100, (n / soll) * 100)}%;background:var(--gruen2)"></i></div></div>`;
    };
  return `<div class="balken">${balken('Eiweiß', s.e, jungEiweiss(), 'var(--blau)')}</div>${z('g', 'Gemüse und Obst', JU.HAENDE, 'Portionen')}<p class="leise klein" style="margin-top:12px">Eine Portion passt in deine Hand. Trink dazu am Tag etwa ${JU.glaeser(S.einst.person?.alter)} Gläser Wasser. Kalorien zählt die App ${jugend() === 2 ? 'bei dir ' : ''}nicht: Iss, bis du satt bist.</p>`;
}
// Unter 18 fragt die App jedes halbe Jahr, ob das Alter noch stimmt. Einen Geburtstag speichert sie nicht.
export function alterTafel(h) {
  const p = S.einst.person;
  if (!JU.alterFragen(p, h) || S.aktiv) return '';
  return `<section class="tafel"><h2>Bist du noch ${fmt(p.alter)}?</h2><p class="leise">Danach richten sich Training und Essen. Prüf auch gleich deine Größe und dein Gewicht.</p><div class="paar" style="margin-top:14px"><button class="knopf zwei kl" data-a="alter-ok">Stimmt alles noch</button><button class="knopf kl" data-a="blatt" data-w="ziel">Ändern</button></div></section>`;
}
export const jungSchalter = () =>
  `<label class="schalter" style="margin-top:14px"><span>Ohne Kalorien<br><small class="leise">Zeigt Eiweiß, Gemüse und Obst statt eines Ziels</small></span><input type="checkbox" data-i="ohnekcal" ${S.einst.ohneKcal ? 'checked' : ''}></label>`;
export const jungWert = p => {
  const e = JU.eiweiss(p.kg, p.cm);
  return e
    ? `<p>Ein guter Wert für dich sind etwa <b>${e} g Eiweiß</b> am Tag, dazu fünf Hände voll Gemüse und Obst und ${JU.glaeser(p.alter)} Gläser Wasser.</p>`
    : '<p class="leise">Mit Größe und Gewicht sagt dir die App, wie viel Eiweiß du brauchst.</p>';
};
export function jungZiel(p) {
  const u16 = JU.stufe(p.alter) === 2;
  return {
    t: 'Über dich',
    r: `<div class="stapel"><div class="segment">${[
      ['m', u16 ? 'Junge' : 'Mann'],
      ['w', u16 ? 'Mädchen' : 'Frau'],
    ]
      .map(([k, t]) => `<button data-a="pers" data-k="g" data-w="${k}" aria-pressed="${p.g === k}">${t}</button>`)
      .join('')}</div>
      <div class="paar">${zahlfeld('Alter', 'pers', p.alter, 'data-k="alter"')}${zahlfeld('Größe in cm', 'pers', p.cm, 'data-k="cm"')}</div>${zahlfeld('Gewicht in kg', 'pers', p.kg, 'data-k="kg"')}</div>
      <section class="block"><h2>Essen</h2><div class="stapel"><p>${
        u16
          ? 'Unter 16 rechnet die App kein Kalorienziel aus. Du wächst noch, da ist genug essen wichtiger als genau zählen.'
          : 'Die Kalorien sind ausgeschaltet.'
      }</p><div id="jungwert">${jungWert(p)}</div></div></section>${u16 ? '' : jungSchalter()}`,
    f: '<button class="knopf" data-a="jung-ok">Speichern</button>',
  };
}

Object.assign(BL, {
  jung() {
    const j = jugend(),
      u16 = j === 2,
      teil = (t, l) => `<section class="block"><h2>${t}</h2><ul class="jungliste">${l.map(x => `<li>${x}</li>`).join('')}</ul></section>`;
    if (!j) return { t: 'Unter 18', r: '<p class="leise">Diese Seite gilt nur unter 18.</p>' };
    return {
      t: 'Für dich und deine Eltern',
      r: `<p>${u16 ? 'Zeig diese Seite deinen Eltern. ' : ''}Dein Körper wächst noch, darum macht die App unter ${u16 ? 16 : 18} einiges anders.</p>
      ${teil(
        'Training',
        u16
          ? [
              'Krafttraining tut dir gut, wenn jemand dabei ist, der sich auskennt, zum Beispiel eine Trainerin.',
              'Technik geht vor Gewicht. Nach jedem Satz sollen noch drei saubere Wiederholungen gehen.',
              'Zwei bis drei Trainings in der Woche reichen, mit einem freien Tag dazwischen.',
              'Wärm dich erst 5 bis 10 Minuten auf. Tut etwas weh, hör auf und sag Bescheid.',
            ]
          : [
              'Dein Training läuft fast wie bei Erwachsenen. Nur ganz ans Limit geht es nie: Eine Wiederholung bleibt immer übrig, auch in der Peak Week.',
              'Bist du neu dabei, lass dir jede Übung von jemandem zeigen, der sich auskennt.',
              'Tut etwas weh, hör auf und sag Bescheid.',
            ]
      )}
      ${teil('Essen', [
        ...(u16
          ? [
              'Die App zählt bei dir keine Kalorien. Du siehst Eiweiß, Gemüse und Obst. Iss, bis du satt bist.',
              'Abnehmen plant die App nicht, und wiegen musst du dich auch nicht.',
            ]
          : [
              'Dein Kalorienziel ist ein Richtwert, damit du genug isst. Mehr ist in Ordnung. Ein Defizit plant die App nicht, und sie senkt dein Ziel nie von selbst.',
              'Stresst dich das Zählen, schalte es unter „Ziel und Kalorien“ aus.',
            ]),
        'Für mehr Leistung brauchst du keine Supplemente. Isst du vegan oder fehlt dir etwas, klär das mit einer Ärztin.',
        'Machst du dir Sorgen um dein Gewicht oder ums Essen, sprich mit deinen Eltern oder einer Ärztin.',
      ])}
      ${teil('Für Eltern', [
        'Hat euer Kind eine Krankheit, zum Beispiel hohen Blutdruck, etwas am Herzen oder Epilepsie, fragt vor dem Krafttraining in der Arztpraxis nach.',
        'Esst oft zusammen und redet über gutes Essen statt über Gewicht. In Studien machten Jugendliche dann seltener Diäten.',
        'Alle Einträge bleiben auf diesem Gerät.',
      ])}
      <details class="squellen" data-a="-"><summary>Quellen</summary><ul>${JU.QUELLEN.map(
        q => `<li><a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a></li>`
      ).join('')}</ul></details>`,
      f: '<button class="knopf" data-a="jung-zu">Verstanden</button>',
    };
  },
});

Object.assign(A, {
  gut: ({ k, r, w }) => {
    S.gut = JU.zaehle(S.gut, w, k, Number(r));
    sichere('gut');
    zeichne();
    const l = [r, 1].map(x => $(`[data-a=gut][data-k=${k}][data-r="${x}"]`));
    (l[0]?.disabled ? l[1] : l[0])?.focus({ preventScroll: true });
  },
  'jung-zu': () => {
    hinweisWeg('jung');
    zu();
    zeichne();
  },
  'alter-ok': () => {
    S.einst.person = { ...S.einst.person, alterD: iso() };
    sichere('einst');
    zeichne();
  },
  'jung-ok': () => {
    const { modus, kfa, kfas, alterD, ...p } = V.pers,
      falsch = Object.entries(ICH).find(([k, [a, b]]) => (k === 'alter' || p[k] != null) && !(p[k] >= a && p[k] <= b));
    if (falsch) return toast(`Prüf ${falsch[1][2]}.`);
    S.einst.person = p;
    if (p.kg && (!S.kg.length || Math.abs(p.kg - kgJetzt()) > 0.06)) {
      gewichtSetzen(iso(), p.kg);
      sichere('kg');
    }
    alterAnwenden();
    sichere('einst');
    zu();
    zeichne();
    toast('Gespeichert');
  },
});

Object.assign(W, {
  ohnekcal: el => {
    S.einst.ohneKcal = el.checked || undefined;
    alterAnwenden();
    sichere('einst');
    V.zielneu = V.zielwahl = null;
    blatt();
    zeichne();
  },
});
