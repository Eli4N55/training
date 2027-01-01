// Krafttest im laufenden Training. Gerechnet wird in krafttest.js.
import { ARTEN } from './uebungen.js';
import * as AB from './ablauf.js';
import * as T from './steigerung.js';
import * as JU from './jung.js';
import * as KT from './krafttest.js';
import { fmt, zahl, $, sym, S, V, BL, A, I } from './zustand.js';
import { U, sichere, aktivBald, toast, kgJetzt, jugend } from './daten.js';
import { ktEin, ktDa, ktRein, satzMit, feldWert } from './vorschlag.js';
import { blatt, oeffne, alleZu, ruhig } from './zeichnen.js';
import { ktKnopf } from './seite-geraete.js';
import { sag } from './pausenuhr.js';

Object.assign(I, {
  kt: (v, { k }) => {
    const x = ktVon()?.kt,
      z = zahl(v);
    if (!x) return;
    x[k] = v.trim() === '' || !(z >= 0 && z <= (k === 'w' ? 60 : 1000)) ? null : k === 'w' ? Math.round(z) : z;
    aktivBald();
  },
});

/* ==================== Krafttest ==================== */
// Wer selbst ein Gewicht einträgt, sieht das Angebot nicht mehr. Der Platz bleibt frei, bis weit genug gescrollt ist, um ihn unbemerkt wegzunehmen. So rutscht nichts unter dem Finger weg.
// Übersprungen heißt: In der Übung kommt das Angebot nicht wieder. Im Blatt zum Gerät steht es weiter, falls man es sich anders überlegt.
const ktSkip = id => !!S.einst.ktskip?.includes(id);
export function ktKarte(e, i) {
  if (ktSkip(e.id) && !e.kt) return '';
  const mit = weg =>
    `<div class="ktreihe${weg}">${ktKnopf(e, i, weg)}${
      e.kt?.s.length
        ? ''
        : `<button class="ktskip" data-a="kt-skip" data-n="${i}" aria-label="Krafttest überspringen">Überspringen</button>`
    }</div>`;
  if (ktDa(e)) return mit('');
  if (V.ktLeer !== e.saetze || scrollY > 100) {
    V.ktLeer = null;
    return '';
  }
  return mit(' weg');
}
export function ktZeigen(e, n) {
  const k = $(`.ktest[data-n="${n}"]`);
  if (!k) return;
  const da = ktDa(e);
  k.classList.toggle('weg', !da);
  k.closest('.ktreihe')?.classList.toggle('weg', !da);
  V.ktLeer = da ? null : e.saetze;
}
const KTART = {
  passt: '',
  luft: 'Du hast noch viel Luft. Die App steigert mit dir weiter.',
  sprung: 'Das nächste Gewicht wäre ein großer Sprung. Mach hier lieber mehr Wiederholungen.',
  voll: 'Mehr gibt es an diesem Gerät nicht.',
  min: 'Das ist das leichteste Gewicht. Weniger Wiederholungen sind völlig in Ordnung.',
  schwer: 'Auch das leichteste Gewicht ist heute noch zu schwer. Nimm lieber eine andere Übung für den Muskel.',
};
BL.krafttest = ({ n }) => {
  const e = S.aktiv?.ueb[n],
    k = e?.kt,
    E = e && ktEin(e);
  if (!k || !E.R) return { t: 'Krafttest', r: '<p class="leise">Der Krafttest passt gerade nicht.</p>' };
  const { u, p, rir, R, koerper, saetze } = E,
    einheit = ARTEN[u.art].kg,
    erg = saetze.length ? KT.weiter(E) : null,
    w0 = KT.wdhTest(p, rir, R),
    weg = '<button class="ktweg" data-a="kt-weg">Test abbrechen</button>',
    zur = saetze.length ? '<button class="ktweg" data-a="kt-zur">Letzte Antwort ändern</button>' : '';
  const war = saetze.length
    ? `<p class="leise klein ktwar">Bisher: ${saetze.map(x => `<span class="ganz">${satzMit(u, x)}</span>`).join(', ')}</p>`
    : '';
  if (erg?.fertig) {
    const x = KT.satz(u, p, rir, koerper, saetze.at(-1), erg.kg),
      nein = erg.art === 'schwer';
    return {
      t: u.name,
      r: `${
        nein
          ? `<h2>Noch zu schwer</h2><p style="margin-top:8px">${KTART.schwer}</p>`
          : `<p class="leise">Dein Startgewicht</p><p class="gross ktgross">${fmt(erg.kg, 2)} <small>${einheit}</small></p><p>Mach damit <b>etwa ${x.w} Wiederholungen</b>, so dass ${
              rir ? `noch ${rir} ${rir === 1 ? 'geht' : 'gehen'}` : 'keine mehr geht'
            }.</p>${KTART[erg.art] ? `<p style="margin-top:8px">${KTART[erg.art]}</p>` : ''}`
      }<p class="leise klein ktwar">Testsätze: ${saetze
        .map(y => `<span class="ganz">${satzMit(u, y)}</span>`)
        .join(', ')}. Sie zählen nicht zum Training.</p><div class="ktlinks">${zur}${nein ? '' : weg}</div>`,
      f: nein
        ? '<button class="knopf" data-a="kt-weg">Test beenden</button>'
        : `<button class="knopf" data-a="kt-ok" data-w="${erg.kg}">Übernehmen</button>`,
    };
  }
  const zeile = (z, w) => {
    const taste = r =>
      `<button data-a="kt-stell" data-k="${z.k}" data-r="${r}" aria-label="${r > 0 ? 'Mehr' : 'Weniger'} ${z.l}">${sym(r > 0 ? 'plus' : 'minus')}</button>`;
    return `<div class="swert"><span>${z.n}<small>${z.s}</small></span><div class="steller">${taste(-1)}<input data-i="kt" data-k="${z.k}" inputmode="${z.k === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${feldWert(w)}" placeholder="–" aria-label="${z.l}">${taste(1)}</div></div>`;
  };
  const [zk, zw] = AB.zeilen(u, einheit, false, false);
  return {
    t: u.name,
    r: `<p class="leise">Krafttest, Satz ${saetze.length + 1} von höchstens ${KT.SAETZE}${saetze.length ? '. Ruh dich erst eine Minute aus.' : ''}</p>${zeile(zk, k.kg)}<p class="ktsagt"><b>Mach ${w0} ruhige Wiederholungen.</b> Hör früher auf, wenn nur noch ${R.halt} gingen. Tut etwas weh, hör sofort auf.${jugend() === 2 ? ` ${JU.RUHIG.dabei}` : ''}</p>${zeile({ ...zw, n: 'Geschafft', s: 'Wiederholungen' }, k.w)}${war}<div class="ktlinks">${zur}${weg}</div>`,
    f: `<p class="ktfrage" id="ktfrage">Wie viele hättest du noch geschafft?</p><div class="ktant" role="group" aria-labelledby="ktfrage">${KT.ANTWORTEN.map(
      ([r, t]) => `<button data-a="kt-r" data-r="${r}">${t}</button>`
    ).join('')}</div>`,
  };
};
const ktVon = () => S.aktiv?.ueb[V.blatt.at(-1)?.n];

Object.assign(A, {
  kt: ({ n }) => {
    const e = S.aktiv.ueb[n];
    if (!e || !ktDa(e)) return;
    const p = S.einst.person,
      E = ktEin(e);
    if (!e.kt?.s.length)
      e.kt = {
        s: [],
        kg: KT.start(E.u, E.G, { koerper: E.koerper, frau: p?.g === 'w', alter: p?.alter, rat: e.kgs }),
        w: KT.wdhTest(e, E.rir, E.R),
      };
    sichere('aktiv');
    oeffne('krafttest', { n: Number(n) });
  },
  'kt-stell': ({ k, r }) => {
    const e = ktVon(),
      z = e?.kt;
    if (!z) return;
    r = Number(r);
    const G = T.gewichte(U(e.id), S.gew[e.id]);
    if (k === 'w') z.w = Math.min(30, Math.max(0, (z.w || 0) + r));
    else {
      const x = z.kg == null ? G.min : r > 0 ? G.mehr(z.kg) : G.wenig(z.kg);
      if (x == null)
        return toast(r > 0 ? `${fmt(z.kg, 2)} kg ist das höchste Gewicht an diesem Gerät.` : 'Weniger geht an diesem Gerät nicht.');
      z.kg = x;
    }
    $(`#blatt input[data-k="${k}"]`).value = feldWert(z[k]);
    aktivBald();
    sag(`${fmt(z[k], 2)} ${k === 'w' ? 'Wiederholungen' : ARTEN[U(e.id).art].kg}`);
  },
  'kt-r': ({ r }) => {
    const e = ktVon(),
      k = e?.kt;
    if (!k) return;
    const u = U(e.id);
    if (k.kg == null || !(T.last(u, k.kg, kgJetzt()) > 0) || k.w == null)
      return toast(k.w == null ? 'Trag erst die Wiederholungen ein.' : 'Trag erst das Gewicht ein.');
    k.s.push({ kg: k.kg, w: k.w, r: k.w ? Number(r) : 0 });
    const E = ktEin(e),
      x = KT.weiter(E);
    if (!x.fertig) {
      k.kg = x.kg;
      k.w = KT.wdhTest(e, E.rir, E.R);
    }
    sichere('aktiv');
    ruhig('.uebung.auf .saetze');
    blatt(true);
    sag(x.fertig ? 'Krafttest fertig' : `Nächster Testsatz mit ${fmt(x.kg, 2)} ${ARTEN[u.art].kg}`);
  },
  'kt-zur': () => {
    const k = ktVon()?.kt,
      x = k?.s.pop();
    if (!x) return;
    k.kg = x.kg;
    k.w = x.w;
    sichere('aktiv');
    ruhig('.uebung.auf .saetze');
    blatt(true);
  },
  'kt-ok': ({ w }) => {
    const e = ktVon();
    if (!e?.kt) return;
    const alt = structuredClone({ ...e }),
      kg = Number(w);
    ktRein(e, kg);
    sichere('aktiv');
    alleZu();
    ruhig('.uebung.auf .saetze');
    toast(`${fmt(kg, 2)} ${ARTEN[U(e.id).art].kg} eingetragen`, () => {
      const i = S.aktiv ? S.aktiv.ueb.indexOf(e) : -1;
      if (i < 0 || e.saetze.some(x => x.ok)) return;
      S.aktiv.ueb[i] = alt;
      V.satz = null;
      sichere('aktiv');
      ruhig('.uebung.auf .saetze');
    });
  },
  'kt-skip': ({ n }) => {
    const id = S.aktiv?.ueb[n]?.id;
    if (!id || ktSkip(id)) return;
    S.einst.ktskip = [...(S.einst.ktskip || []), id].slice(-300);
    V.ktLeer = null;
    sichere('einst');
    ruhig('.uebung.auf .saetze');
    toast('Krafttest übersprungen', () => {
      S.einst.ktskip = (S.einst.ktskip || []).filter(x => x !== id);
      sichere('einst');
      ruhig('.uebung.auf .saetze');
    });
  },
  'kt-weg': () => {
    const e = ktVon(),
      k = e?.kt;
    if (!e) return;
    delete e.kt;
    sichere('aktiv');
    alleZu();
    ruhig('.uebung.auf .saetze');
    if (k?.s.length)
      toast('Krafttest beendet', () => {
        if (!S.aktiv?.ueb.includes(e) || e.kt) return;
        e.kt = k;
        sichere('aktiv');
        ruhig('.uebung.auf .saetze');
      });
  },
});
