// Fragen vor dem neuen Plan, Zeitlimit und Training kürzen. Gerechnet wird in planer.js.
import * as L from './logik.js';
import * as B from './bild.js';
import * as SS from './supersatz.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as PL from './planer.js';
import * as D from './dauer.js';
import * as JU from './jung.js';
import { iso, fmt, $, esc, sym, mehrzahl, S, V, A, BL, W, I, H } from './zustand.js';
import { UM, U, alleW, sichere, toast, frage, jugend, ohneKcal, planAlter } from './daten.js';
import { segment, chip, zahlfeld, wasSs, uhrzeit } from './bausteine.js';
import {
  BEREICHE,
  mitBereich,
  bereichAuf,
  bereichWahl,
  satzWahl,
  satzZahl,
  tagIds,
  planTag,
  tempoAus,
  tempoJetzt,
  mitMinuten,
  dauerVon,
  dauerText,
  ssDarf,
  ssKlasse,
  ssMarke,
  nurKoerper,
} from './vorschlag.js';
import { ichOk } from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, alleZu, hinweisWeg, planSpeichern } from './zeichnen.js';
import { persNeu, zahlPers } from './seite-koerper.js';
import { zuVieleTage, jungPlan, jungWarum } from './seite-jung.js';
import { setzeModus } from './seite-kalorien.js';
import { awNeu } from './seite-rezepte.js';
import { ichMerken } from './einfuegen.js';
import { ohneGeraete } from './seite-geraete.js';

Object.assign(BL, {
  planer() {
    const p = (V.pl ||= { schritt: 0, ziele: [], tage: [], stufe: 'neu', ort: 'studio', ich: {} }),
      s = p.schritt,
      n = p.tage.length,
      hoechst = PL.hoechstens(n),
      weiter = (t, an = true) => `<button class="knopf" data-a="pl-schritt" data-r="1" ${an ? '' : 'disabled'}>${t}</button>`,
      zurueck = s
        ? '<button class="knopf zwei" data-a="pl-schritt" data-r="-1">Zurück</button>'
        : V.frisch
          ? '<button class="knopf zwei" data-a="plan-spaeter">Später, erst mal umsehen</button>'
          : '';
    const kopf = plPunkte(s),
      fuss = b => `<div class="stapel">${b}${zurueck}</div>`;
    if (s === 0)
      return {
        t: V.frisch ? 'Willkommen bei Training' : 'Trainingsplan nach Wunsch',
        r: `${kopf}${
          V.frisch
            ? `<section class="ich"><h2>Wer bist du?</h2>${segment('pl-ich', p.ich.g, [
                ['m', 'Mann'],
                ['w', 'Frau'],
              ])}<div class="drei">${[
                ['alter', 'Alter'],
                ['cm', 'Größe in cm'],
                ['kg', 'Gewicht in kg'],
              ]
                .map(([k, t]) => zahlfeld(t, 'plich', p.ich[k], `data-k="${k}"`))
                .join('')}</div><p class="leise klein">Damit passen ${
                JU.stufe(p.ich.alter) ? 'Training und Essen' : 'Kalorien, Körperfett und Figur'
              } zu dir. Die Zahlen kannst du auch später eintragen.${
                p.ich.alter ? '' : ' Bist du unter 18, trag bitte dein Alter ein, dann passt die App Training und Essen an.'
              }</p></section>`
            : ''
        }<h2>An welchen Tagen trainierst du?</h2><p class="leise" style="margin:6px 0 14px">Tippe deine Tage an. ${
          JU.stufe(planAlter()) === 2
            ? 'Zwei oder drei reichen, mit einem freien Tag dazwischen.'
            : 'Zwei bis vier sind für die meisten ideal.'
        }</p><div class="wt gross">${L.KURZ.map(
          (k, i) => `<button data-a="pl-tag" data-w="${i}" aria-pressed="${p.tage.includes(i)}" aria-label="${L.TAGE[i]}">${k}</button>`
        ).join('')}</div>
      <p style="margin-top:14px">${
        n
          ? `<b>${mehrzahl(n, 'Tag', 'Tage')} pro Woche.</b> ${
              n === 1
                ? 'Das reicht für den Anfang. Mit zwei Tagen wirst du deutlich schneller stärker.'
                : n === 7
                  ? 'Lass mindestens einen Tag frei, Muskeln wachsen in der Pause.'
                  : n <= 3 && PL.nebeneinander(p.tage)
                    ? 'Du trainierst jedes Mal den ganzen Körper. Besser ist ein freier Tag dazwischen, wenn du das einrichten kannst.'
                    : n <= 3
                      ? 'Du trainierst jedes Mal den ganzen Körper.'
                      : `Oberkörper und Unterkörper wechseln sich ab${n === 5 ? ', am fünften Tag kommt der ganze Körper dran' : ''}.`
            }`
          : ''
      }</p>${
        V.frisch
          ? '<label class="knopf leer kl auto" style="margin-top:18px">Ich habe schon eine Sicherung<input type="file" data-i="einspielen" accept=".json,application/json" hidden></label>'
          : ''
      }`,
        f: fuss(weiter(n ? 'Weiter' : 'Erst deine Tage antippen', n > 0 && n < 7)),
      };
    if (s === 'ziel') return { t: 'Dein Ziel', r: `${kopf}${plZiel(p)}`, f: fuss(weiter('Weiter')) };
    if (s === 'zeit') return { t: 'Wie viel Zeit hast du?', r: `${kopf}${zeitFrage(p)}`, f: fuss(weiter('Weiter')) };
    if (s === 1)
      return {
        t: 'Was ist dir wichtig?',
        r: `${kopf}<h2>Was soll zuerst wachsen?</h2><p class="leise" style="margin:6px 0 14px">${
          hoechst === 1 ? 'Bei einem Trainingstag geht ein Schwerpunkt.' : `Tippe bis zu ${hoechst} an, das Wichtigste zuerst.`
        } Oder lass alles frei, dann wird der ganze Körper gleichmäßig trainiert.</p><div class="plziele">${Object.entries(PL.ZIELE)
          .map(([k, [t]]) => {
            const i = p.ziele.indexOf(k);
            return `<button data-a="pl-ziel" data-w="${k}" aria-pressed="${i >= 0}"><b>${t}</b>${i >= 0 ? `<i>${i + 1}</i>` : ''}</button>`;
          })
          .join(
            ''
          )}</div><p class="leise klein" style="margin-top:16px">Der Schwerpunkt kommt im Training zuerst dran und bekommt die meisten Sätze pro Woche. Alles andere bleibt dabei.</p>`,
        f: fuss(weiter(p.ziele.length ? 'Weiter' : 'Ganzen Körper gleichmäßig')),
      };
    if (s === 2) {
      const w = (k, v, t, u) =>
        `<button class="wahl" data-a="pl-wert" data-k="${k}" data-w="${v}" aria-pressed="${p[k] === v}"><span><b>${t}</b><small>${u}</small></span></button>`;
      return {
        t: 'Noch zwei Fragen',
        r: `${kopf}<h2>Wie viel Erfahrung hast du?</h2>${w(
          'stufe',
          'neu',
          'Neu dabei',
          'Weniger als ein halbes Jahr oder nach langer Pause'
        )}${w(
          'stufe',
          'geuebt',
          'Geübt',
          'Ich trainiere seit mindestens einem halben Jahr'
        )}<section class="block"><h2>Wo trainierst du?</h2>${w('ort', 'studio', 'Im Fitnessstudio', 'Mit Geräten und Kabelzügen')}${w(
          'ort',
          'zuhause',
          'Zu Hause',
          'Mit Kurzhanteln und einer Bank'
        )}${w(
          'ort',
          'ohne',
          'Ohne Geräte',
          'Nur dein Körper, dazu Stuhl, Tisch und Türrahmen'
        )}</section><p class="leise klein" style="margin-top:16px">Hast du Schmerzen, eine Krankheit oder bist schwanger, sprich vorher mit deiner Ärztin oder deinem Arzt.</p>`,
        f: fuss(weiter(plWeiter(2, 1) === 3 ? 'Plan ansehen' : 'Weiter')),
      };
    }
    if (s === 'menge')
      return {
        t: 'Wiederholungen und Sätze',
        r: `${kopf}${mengeFrage('bereich', (p.ber ||= { von: 8, bis: 12, s: 0 }), !!JU.stufe(p.ich.alter), p.ort === 'ohne')}`,
        f: fuss(weiter('Plan ansehen')),
      };
    if (V.frisch && !JU.stufe(p.ich.alter)) p.ber ||= { von: 8, bis: 12, s: 0 };
    const wunsch = p.ber || S.einst.bereich,
      T = (p.plan ||= mitBereichPlan(PL.erstelle(planWunsch(p), mitWunsch(wunsch)), wunsch, planWunsch(p).zeit)),
      v = PL.saetzeJeTeil(T, UM),
      fok = new Set(p.ziele.flatMap(z => PL.ZIELE[z][1])),
      max = Math.max(...Object.values(v));
    const rest = Math.max(
        0,
        ...Object.keys(v)
          .filter(k => !fok.has(k) && !(k === 'po' && fok.has('quads')))
          .map(k => v[k])
      ),
      mehrere = p.ziele.length > 1 || ['schulter', 'arme', 'beine'].includes(p.ziele[0]), // „Schultern kommen“, aber „Rücken kommt“
      meist = p.ziele.every(z => PL.ZIELE[z][1].some(k => v[k] >= rest));
    return {
      t: 'Dein Plan',
      r: `${kopf}<p>${
        p.ziele.length
          ? `<b>${esc(p.ziele.map(z => PL.ZIELE[z][0]).join(', '))}</b> ${mehrere ? 'kommen' : 'kommt'} zuerst${
              meist ? ` und ${mehrere ? 'bekommen' : 'bekommt'} die meisten Sätze` : ' dran'
            }.`
          : 'Der ganze Körper wird gleichmäßig trainiert.'
      }</p>${zeitErgebnis(p, T)}${plStart(p)}${
        V.frisch && !JU.stufe(p.ich.alter)
          ? `<p class="leise klein" style="margin-top:12px">Du startest in Woche 1${p.ort === 'ohne' ? '' : ' mit 8 bis 12 Wiederholungen'}. Ändern kannst du das später unter Plan.</p>`
          : ''
      }${T.some(t => t.ueb.some(x => x.ss)) ? wasSs('p') : ''}
      ${T.map(
        t =>
          `<section class="tafel" style="margin-top:12px"><div class="zeile"><h2>${L.TAGE[t.wtag]}</h2><span class="marke">${dauerText(t.ueb)}</span></div><p class="leise" style="margin:-8px 0 8px">${t.name}</p><ul class="uebersicht">${t.ueb
            .map(
              (x, i) =>
                `<li class="${ssKlasse(t.ueb, i)}"><span>${ssMarke(t.ueb, i)}${esc(U(x.id).name)}${x.f ? ' <i class="marke fok">Schwerpunkt</i>' : ''}</span><span class="z">${mehrzahl(x.s, 'Satz', 'Sätze')}</span></li>`
            )
            .join('')}</ul></section>`
      ).join('')}
      <section class="block"><h2>Sätze pro Woche</h2><p class="leise klein" style="margin-bottom:10px">Muskeln, die nur mithelfen, zählen halb.${
        fok.has('quads') && !fok.has('po') ? ' Der Po arbeitet bei fast allen Beinübungen voll mit, darum hat er hier so viele Sätze.' : ''
      }</p>${[
        ...Object.entries(v).map(([k, x]) => [PL.TEILE[k][0], x, fok.has(k)]),
        ...Object.entries(PL.saetzeKlein(T, UM))
          .filter(([, x]) => x)
          .map(([k, x]) => [PL.KLEIN[k][0], x]),
      ]
        .map(
          ([t, x, f]) =>
            `<div class="cwoche"><span>${t}</span><div class="spur"><i style="width:${(x / max) * 100}%;background:${f ? 'var(--akzent)' : 'var(--linie2)'}"></i></div><span class="z">${fmt(x, 1)}</span></div>`
        )
        .join('')}</section>
      ${JU.leicht(planAlter(), p.stufe) ? jungWarum() : ''}${p.ort === 'ohne' ? ohneGeraete(v, p.ziele, n, p.stufe) : ''}<section class="block"${JU.leicht(planAlter(), p.stufe) ? ' hidden' : ''}><h2>Warum so?</h2><div class="stapel"><p>Ab etwa zehn Sätzen pro Muskel und Woche wachsen Muskeln besonders gut, unter vier tut sich wenig. Darum bekommt dein Schwerpunkt am meisten, und der Rest fällt nicht zurück.</p><p>Bleibt an einem Tag Zeit übrig, kommen kleine Muskeln wie Waden und hintere Schulter dazu.</p><p>Was du zuerst trainierst, wird schneller stärker. Für das Wachstum allein ist die Reihenfolge egal.</p><p class="leise klein">Quellen: American College of Sports Medicine 2026, Pelland und andere 2026, Remmert und andere 2025.</p></div></section>`,
      f: `<div class="stapel"><button class="knopf" data-a="pl-ok">Diesen Plan nehmen</button>${zurueck}</div>`,
      immer: () => zeitHilft(p, T),
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  bereich: ({ k, w }) => {
    const b = V.blatt.at(-1)?.typ === 'planer' ? ((V.pl.plan = null), (V.pl.ber ||= { von: 8, bis: 12, s: 0 })) : V.ber;
    if (k === 's') b.s = Number(w);
    else [b.von, b.bis] = BEREICHE.find(x => x[0] === Number(w));
    blatt();
  },
  'bereich-ok': () => {
    const altE = S.einst.bereich,
      altT = S.plan.tage;
    S.einst.bereich = V.ber;
    V.ber = null;
    S.plan.tage = altT.map(t => ({ ...t, ueb: bereichAuf(t.ueb, S.einst.bereich) }));
    sichere('einst');
    sichere('plan');
    zu();
    zeichne();
    const lang = Math.max(0, ...S.plan.tage.map(t => (t.ueb.length ? dauerVon(t.ueb) : 0)));
    toast(
      S.einst.zeit && lang > S.einst.zeit
        ? `Gilt ab jetzt. Dein längstes Training dauert damit etwa ${lang} statt ${S.einst.zeit} Minuten`
        : 'Gilt ab jetzt für alle Trainings',
      () => {
        S.einst.bereich = altE;
        S.plan.tage = altT;
        sichere('einst');
        sichere('plan');
        zeichne();
      }
    );
  },
  'pl-tag': ({ w }) => {
    const p = V.pl,
      i = Number(w);
    if (!p.tage.includes(i) && zuVieleTage(p.tage.length + 1)) return;
    p.tage = p.tage.includes(i) ? p.tage.filter(x => x !== i) : [...p.tage, i];
    p.ziele = p.ziele.slice(0, PL.hoechstens(p.tage.length));
    p.plan = null;
    blatt();
  },
  'pl-ziel': ({ w }) => {
    const p = V.pl,
      m = PL.hoechstens(p.tage.length);
    if (p.ziele.includes(w)) p.ziele = p.ziele.filter(x => x !== w);
    else if (p.ziele.length < m) p.ziele = [...p.ziele, w];
    else if (m === 1) p.ziele = [w];
    else return toast(`Höchstens ${m} Schwerpunkte, sonst ist keiner mehr einer.`);
    p.plan = null;
    blatt();
  },
  'pl-wert': ({ k, w }) => {
    V.pl[k] = w;
    V.pl.plan = null;
    blatt();
  },
  'pl-ich': ({ w }) => {
    V.pl.ich.g = w;
    blatt();
  },
  'pl-schritt': ({ r }) => {
    if (!ichOk(Number(r)) || (!V.pl.schritt && r > 0 && zuVieleTage(V.pl.tage.length))) return;
    V.pl.schritt = plWeiter(V.pl.schritt, Number(r));
    blatt(true);
  },
  'plan-spaeter': () => {
    hinweisWeg('start');
    zeitMerken(V.pl || {});
    ichMerken();
    V.frisch = false;
    V.pl = null;
    alleZu();
    if (jugend() === 2 && !S.plan.wunsch) jungPlan();
    else if (S.einst.zeit && !S.plan.wunsch && !alleW().length) {
      const alt = S.plan.tage;
      S.plan.tage = alt.map((t, i) => ({
        ...t,
        ueb: PL.kuerze(alt, i, { zeit: S.einst.zeit, tempo: tempoJetzt(), alter: S.einst.person?.alter }, U).ueb,
      }));
      sichere('plan');
    }
    zeichne();
    if (jugend()) oeffne('jung');
  },
  'pl-ok': async () => {
    const { plan, ziele, stufe, ort, ber } = V.pl,
      berAlt = S.einst.bereich,
      modus = V.frisch && plSchritte().includes('ziel') ? V.pl.modus || (JU.stufe(V.pl.ich.alter) ? 'reko' : plEmpf()?.modus) : null,
      alt = S.plan,
      versch = S.versch;
    if (
      S.aktiv &&
      !(await frage('Es läuft gerade ein Training', 'Der neue Plan gilt ab dem nächsten Training. Das laufende bleibt.', 'Weiter'))
    )
      return;
    if (ber) {
      S.einst.bereich = ber;
      S.einst.weg.bereich = 1;
      sichere('einst');
    }
    S.plan = {
      tage: tagIds(
        plan.map(t => ({ ...t, ueb: (l => (S.einst.bereich ? bereichAuf(l, S.einst.bereich) : l))(t.ueb.map(({ f, ...x }) => x)) }))
      ),
      seit: iso(),
      wunsch: { ziele, stufe, ort },
    };
    S.versch = {};
    const zeitAlt = zeitMerken(V.pl);
    S.einst.weg.zeit = 1;
    ichMerken();
    if (S.zyk.an && !S.zyk.start) {
      S.zyk = T.zyklusAb(S.zyk, iso(), 0);
      sichere('zyk');
    }
    await Promise.all([sichere('plan'), sichere('versch')]);
    const neu = V.frisch;
    V.frisch = false;
    V.pl = null;
    hinweisWeg('planer');
    if (modus) {
      V.pers = persNeu(modus);
      V.zielneu = V.zielwahl = null;
      if (V.pers.alter && V.pers.cm && V.pers.kg) A['ziel-ok']();
      else {
        setzeModus(modus);
        sichere('einst');
      }
    }
    alleZu();
    if (!neu) {
      V.tab = 'plan';
      V.plan = 'wochenplan';
    }
    zeichne(true);
    if (neu && jugend()) oeffne('jung');
    toast(
      'Dein Plan steht',
      neu
        ? undefined
        : () => {
            S.plan = alt;
            S.versch = versch;
            if (ber) {
              S.einst.bereich = berAlt;
              sichere('einst');
            }
            sichere('plan');
            sichere('versch');
            zeitAlt();
            zeichne();
          }
    );
  },
});

Object.assign(I, {
  plich: (v, { k }) => {
    V.pl.ich[k] = v.trim() ? zahlPers(v, k) : undefined;
    V.pl.plan = null;
  },
});

Object.assign(W, {
  plich: el => {
    if (el.dataset.k === 'bauch') {
      delete V.pl.modus;
      blatt();
    }
  },
});

/* ---------- Uhr im Kopf ---------- */
// Wie lange schon und wie lange noch. Nach 45 Minuten ohne Satz hat wohl jemand das Beenden vergessen, dann steht hier nichts. Ist noch Cardio offen, zählt dessen Zeit dazu.
export const ruheGrenze = a =>
  27e5 + 6e4 * Math.max(0, ...a.ueb.flatMap(e => (U(e.id).art === 'cardio' ? e.saetze.map(s => (s.ok ? 0 : s.w || 0)) : [])));
const uhrRuht = a => {
  const jetzt = Date.now();
  return !a || a.nach || a.bearb || jetzt < a.start || jetzt - Math.max(a.start, a.letzt || 0) > ruheGrenze(a);
};
export function laufText(a = S.aktiv) {
  if (uhrRuht(a)) return '';
  const offen = D.offenSek(a.ueb, U),
    noch = offen
      ? D.runden((offen + (satzZahl(a) ? 0 : D.SEK.start)) * tempoJetzt() + Math.max(0, (V.timer?.ende || 0) - Date.now()) / 1000)
      : 0;
  return noch ? `noch etwa ${noch} Min.` : '';
}
// Die Gesamtzeit seit dem Start: 12:34, ab einer Stunde 1:02:34
export function gesamtText(a = S.aktiv) {
  if (uhrRuht(a)) return '';
  const n = Math.floor((Date.now() - a.start) / 1000),
    z = x => String(x).padStart(2, '0'),
    h = Math.floor(n / 3600);
  return h ? `${h}:${z(Math.floor(n / 60) % 60)}:${z(n % 60)}` : `${Math.floor(n / 60)}:${z(n % 60)}`;
}
// Einmal pro Sekunde und nur, solange die Zeit wirklich zu sehen ist. Sonst läuft nichts.
let laufTakt;
export function laufUhr() {
  clearTimeout(laufTakt);
  const el = $('#gesamt'),
    l = $('#lauf'),
    a = S.aktiv;
  if (!el || !a || document.hidden) return;
  const t = gesamtText(a);
  if (el.textContent !== t) el.textContent = t;
  if (l && (!t || t.endsWith(':00'))) {
    const x = laufText(a);
    if (l.textContent !== x) l.textContent = x;
  }
  if (t) laufTakt = setTimeout(laufUhr, 1005 - ((Date.now() - a.start) % 1000));
}

/* ---------- Wie viel Zeit hast du? ---------- */
const zeitWahl = o =>
  `<div class="zeiten" role="group" aria-label="Zeit pro Training">${[...D.ZEITEN, 0]
    .map(
      z =>
        `<button data-a="zeit" data-w="${z}" aria-pressed="${(o.zeit || 0) === z}"><b>${z || 'Egal'}</b>${z ? '<small>Minuten</small>' : ''}</button>`
    )
    .join('')}</div>${o.zeit && ssDarf() ? ssSchalter('zeit-ss', o.ss) : ''}`;
const ssSchalter = (i, an) =>
  `<label class="schalter zss"><span>Supersätze nutzen, wenn es sonst nicht passt<br><small class="leise">Zwei Übungen direkt hintereinander, erst dann Pause</small></span><input type="checkbox" data-i="${i}" ${an ? 'checked' : ''}></label><details class="squellen"><summary>Mehr zu Supersätzen</summary><p>${SS.INFO.text} ${SS.INFO.dazu}</p><p>Quelle: <a href="${SS.INFO.quelle.url}" target="_blank" rel="noopener noreferrer">${SS.INFO.quelle.titel}</a></p></details>`;
// Schritte beim Einrichten: Tage, Zeit, Schwerpunkt, Erfahrung und Ort, fertiger Plan. Nach Wiederholungen und Sätzen fragt die App nur mit 16 und 17.
// Erwachsene bekommen die empfohlenen Werte und Woche 1, beides steht danach unter Plan.
// Das Ziel fragt die App nur beim allerersten Einrichten, danach steht es unter „Ziel und Kalorien“. Wer noch ohne Kalorien rechnet, wird nicht gefragt.
const plSchritte = () => [
    0,
    ...(V.frisch && !ohneKcal({ alter: V.pl?.ich?.alter }) ? ['ziel'] : []),
    'zeit',
    1,
    2,
    ...(V.frisch && JU.stufe(V.pl?.ich?.alter) === 1 ? ['menge'] : []),
    3,
  ],
  plWeiter = (s, r) => {
    const l = plSchritte();
    return l[Math.max(0, Math.min(l.length - 1, l.indexOf(s) + r))];
  };
const plEmpf = () => {
  const i = V.pl.ich;
  return i.cm && i.kg && i.alter ? K.startModus({ ...i, g: i.g || 'm' }) : null;
};
// Womit die App anfängt zu rechnen, steht vor dem Bestätigen beim Plan
function plStart(p) {
  const i = p.ich;
  if (!plSchritte().includes('ziel') || !(i.alter && i.cm && i.kg)) return '';
  const modus = p.modus || (JU.stufe(i.alter) ? 'reko' : plEmpf()?.modus) || 'reko',
    person = { ...i, g: i.g || 'm', schritte: Number(p.schritte) || undefined, sport: p.tage.length, geuebt: p.stufe === 'geuebt' },
    kcal = K.formel(person),
    z = kcal && K.neuesZiel({ v: { kcal, sd: 250 }, modus, kg: i.kg, cm: i.cm, alter: i.alter, person, frei: true });
  return z
    ? `<section class="tafel" style="margin-top:12px"><h2>Zum Start ${fmt(z.kcal)} kcal am Tag</h2><p class="leise" style="margin-top:6px">${fmt(z.e)} g Eiweiß. Dein Verbrauch liegt geschätzt bei ${fmt(Math.round(kcal / 10) * 10)} kcal. Das kann einige hundert daneben liegen. Trag Essen und Gewicht ein, dann wird es jede Woche genauer.</p></section>`
    : '';
}
function plZiel(p) {
  const j = JU.stufe(p.ich.alter),
    e = j ? null : plEmpf(),
    w = p.modus || e?.modus || 'reko',
    T3 = {
      abnehmen: ['Abnehmen', 'Fett verlieren und die Kraft behalten'],
      aufbau: ['Zunehmen und stärker werden', 'Aufbau: etwas mehr essen, damit Muskeln wachsen'],
      reko: ['Rekomposition', 'Gewicht halten, Muskeln aufbauen und Fett abbauen'],
      halten: ['Halten', 'So bleiben, wie du bist'],
    };
  const knopf = (k, v, an, t, u, gut) =>
    `<button class="wahl" data-a="pl-wert" data-k="${k}" data-w="${v}" aria-pressed="${an}"><span><b>${t}</b><small>${u}</small></span>${gut ? '<i class="empf">Empfohlen</i>' : ''}</button>`;
  return `<h2>Was ist dein Ziel?</h2>${
    e
      ? `<p class="leise" style="margin:6px 0 14px">${esc(e.text)}</p>`
      : `<p class="leise" style="margin:6px 0 14px">${
          j
            ? 'Unter 18 plant die App kein Kaloriendefizit, dein Körper wächst noch.'
            : 'Mit Alter, Größe und Gewicht aus dem ersten Schritt empfiehlt dir die App, was passt.'
        }</p>`
  }
    ${
      e && p.ich.kg / (p.ich.cm / 100) ** 2 >= 25 && p.ich.kg / (p.ich.cm / 100) ** 2 < 30
        ? `<div style="margin-bottom:14px">${zahlfeld(
            'Bauchumfang in cm, zwischen Rippen und Hüfte',
            'plich',
            p.ich.bauch,
            'data-k="bauch" placeholder="wenn du es weißt"'
          )}</div>`
        : ''
    }${Object.entries(T3)
      .filter(([k]) => !j || k !== 'abnehmen')
      .map(([k, [t, u]]) => knopf('modus', k, w === k, t, u, e?.modus === k))
      .join('')}
    <section class="block"><h2>Wie viele Schritte gehst du am Tag?</h2><p class="leise" style="margin:6px 0 12px">Danach richten sich deine Kalorien zum Start. Dein iPhone zeigt es in der App Health.</p><div class="chips um">${L.SCHRITTE.map(
      ([n, t]) => chip('pl-wert', n, t, Number(p.schritte) === n, 'data-k="schritte"')
    ).join('')}</div></section>`;
}
const plPunkte = s => {
  const l = plSchritte(),
    n = l.indexOf(s);
  return `<div class="plschritte" role="img" aria-label="Schritt ${n + 1} von ${l.length}">${l
    .map((_, i) => `<i class="${i <= n ? 'an' : ''}"></i>`)
    .join('')}</div>`;
};
// Das Zeitlimit stimmt nur, wenn der Planer gleich mit dem gewählten Wiederholungsbereich rechnet: 15 bis 20 dauern länger als 8 bis 12
const mitWunsch = b =>
  b?.von && b.bis ? new Map([...UM].map(([id, u]) => [id, mitBereich({ id }) ? { ...u, von: b.von, bis: b.bis } : u])) : UM;
const planWunsch = p => ({
  ...p,
  aus: S.uaus,
  alter: planAlter(),
  zeit: p.zeit ?? S.einst.zeit,
  ss: ssDarf() && !!(p.ss ?? S.einst.ss),
  tempo: tempoJetzt(),
});
function zeitFrage(p) {
  p.zeit ??= S.einst.zeit;
  p.ss ??= S.einst.ss;
  return `<h2>Wie viel Zeit hast du pro Training?</h2><p class="leise" style="margin:6px 0 14px">Mit Aufwärmen und allen Pausen.</p>${zeitWahl(p)}${
    p.zeit ? '' : '<p class="leise" style="margin-top:14px">Dann richtet sich der Plan nur nach deinen Zielen.</p>'
  }`;
}
// Mit dem neuen Plan gilt auch die gewählte Zeit. Zurück kommt der Weg für „Rückgängig“.
function zeitMerken({ zeit, ss }) {
  const { zeit: z, ss: s } = S.einst,
    setze = (z, s) => {
      S.einst.zeit = z;
      S.einst.ss = s;
      sichere('einst');
    };
  setze(zeit ?? z, ss ?? s);
  return () => setze(z, s);
}
// Im fertigen Plan: was die App für die Zeit getan hat, was dabei zu kurz kommt und was helfen würde
function mitBereichPlan(l, b, zeit) {
  if (!b) return l;
  const T = l.map(t => ({ ...t, ueb: bereichAuf(t.ueb, b) })),
    m = b.s && zeit ? Math.max(...T.map(t => dauerVon(t.ueb))) : 0;
  if (l.info)
    T.info = {
      ...l.info,
      zuviel: m > zeit ? m : 0,
      ...(b.s
        ? {
            saetze: l.info.voll,
            fehlt: (v => Object.fromEntries(Object.entries(l.info.fehlt).filter(([k, n]) => v[k] < n)))(PL.saetzeJeTeil(T, UM)),
          }
        : {}),
    };
  return T; // zuviel: mit der gewünschten Zahl an Sätzen länger als geplant
}
function zeitErgebnis(p, T) {
  const i = T.info,
    z = planWunsch(p).zeit;
  if (!i) return '';
  const getan = [
      i.ss && mehrzahl(i.ss, 'Supersatz', 'Supersätze'),
      i.saetze < i.voll && `${i.saetze} statt ${i.voll} Sätze pro Woche`,
      i.pausen && 'kürzere Pausen',
    ].filter(Boolean),
    fehlt = Object.keys(i.fehlt).map(k => PL.TEILE[k][0]);
  return `${getan.length ? `<p class="leise" style="margin-top:8px">Damit es in ${z} Minuten passt: ${getan.join(', ')}.</p>` : ''}${
    i.zuviel
      ? `<div class="hinweis warn" style="margin-top:12px">Mit deiner Zahl an Sätzen dauert das längste Training etwa ${i.zuviel} statt ${z} Minuten.</div>`
      : i.passt
        ? ''
        : '<div class="hinweis warn" style="margin-top:12px">Kürzer geht es nicht. Bei deinem Tempo dauert es etwas länger als gewünscht.</div>'
  }
    ${
      fehlt.length
        ? `<div class="hinweis warn" style="margin-top:12px">Für alles reicht die Zeit nicht. Zu kurz ${fehlt.length === 1 ? 'kommt' : 'kommen'}: <b>${fehlt.join(', ')}</b>.<div id="plhilft">${hilftKnoepfe(i.hilft)}</div></div>`
        : ''
    }`;
}
const hilftKnoepfe = h => {
  const l = !h
    ? []
    : [
        h.zeit && ['zeit', h.zeit, `${h.zeit} Minuten`],
        h.tag != null && ['tag', h.tag, `${L.TAGE[h.tag]} dazu`],
        h.ss && ['ss', 1, 'Supersätze'],
      ].filter(Boolean);
  return l.length
    ? `<p style="margin-top:8px">Damit reicht es:</p><div class="chips um">${l
        .map(([k, w, t]) => chip('pl-hilft', w, t, false, `data-k="${k}"`))
        .join('')}</div>`
    : '';
};
// Jede Hilfe ist mit einem ganzen Plan nachgerechnet. Das dauert kurz, darum erst, wenn der Plan schon zu sehen ist.
function zeitHilft(p, T) {
  const i = T.info;
  if (!i || i.hilft || !Object.keys(i.fehlt).length) return;
  setTimeout(() => {
    if (V.pl !== p || p.plan !== T || i.hilft) return;
    i.hilft = PL.hilft(T, planWunsch(p), mitWunsch(p.ber || S.einst.bereich), ssDarf());
    const el = $('#plhilft');
    if (el) el.innerHTML = hilftKnoepfe(i.hilft);
  }, 60);
}
BL.zeit = () => {
  const n = tempoAus(D.tempoWerte).length,
    l = [...S.plan.tage].filter(t => t.ueb.length).sort((a, b) => a.wtag - b.wtag);
  return {
    t: 'Zeit pro Training',
    r: `<p class="leise" style="margin-bottom:14px">Wie viel Zeit hast du, mit Aufwärmen und allen Pausen?</p>${zeitWahl(S.einst)}
    ${
      l.length
        ? `<section class="block"><h2>Dein Plan</h2><ul class="liste">${l
            .map(
              t =>
                `<li class="r"><i class="punkt" style="background:${B.regionFarbe(t.region)}"></i><span class="t">${esc(t.name)}<span>${L.TAGE[t.wtag]}, ${dauerText(t.ueb)}</span></span>${
                  tagZuLang(t)
                    ? `<button class="knopf zwei kl" data-a="kuerzen" data-id="${t.id}" aria-label="${esc(t.name)} anpassen">Anpassen</button>`
                    : ''
                }</li>`
            )
            .join(
              ''
            )}</ul><p class="leise klein" style="margin-top:12px">Dein Plan ändert sich nie von allein. Neue Pläne richten sich nach deiner Zeit.</p></section>`
        : ''
    }
    <p class="leise klein" style="margin-top:12px">${
      n < D.TEMPO.ab
        ? 'Die Dauer ist geschätzt. Nach drei Trainings rechnet die App mit deinem eigenen Tempo.'
        : `Gerechnet mit deinem Tempo aus den letzten ${n} Trainings.`
    }</p>`,
  };
};

/* ---------- Ein Training kürzen ---------- */
// Kleiner Hinweis beim Tag, wenn er deutlich länger dauert als gewünscht. Nach „So lassen“ bleibt er in der Liste weg, bis das Training noch länger wird.
// Im Blatt zum Tag bleibt der Kasten stehen, auch wenn es wieder passt. Sonst rutscht beim Tippen auf Plus und Minus alles unter dem Finger weg.
const tagZuLang = t => {
  const z = S.einst.zeit,
    m = z && t.ueb.length ? dauerVon(t.ueb) : 0;
  return D.zuLang(m, z) ? m : 0;
};
export const listeZuLang = t => {
  const m = tagZuLang(t);
  return m && !(t.zeitok >= m) ? m : 0;
};
const zeitKasten = (t, m) =>
  `<div class="zlang ${m ? '' : 'ok'}"><p>Etwa ${m || dauerVon(t.ueb)} Minuten, ${m ? `du wolltest ${S.einst.zeit}` : 'das passt'}.</p>${
    m ? `<button class="knopf zwei kl" data-a="kuerzen" data-id="${t.id}" aria-label="${esc(t.name)} anpassen">Anpassen</button>` : ''
  }</div>`;
export const zeitHinweis = t => {
    const m = listeZuLang(t);
    return m ? zeitKasten(t, m) : '';
  },
  zeitImBlatt = t => {
    const p = V.blatt.at(-1),
      m = tagZuLang(t);
    if (m) p.zlang = true;
    return p.zlang && t.ueb.length ? zeitKasten(t, m) : '';
  };
BL.kuerzen = p => {
  const i = S.plan.tage.findIndex(t => t.id === p.id),
    t = S.plan.tage[i],
    zeit = S.einst.zeit,
    w = S.plan.wunsch || {};
  if (!t || !zeit) return { t: 'Training kürzen', r: '' };
  p.ss ??= ssDarf() && S.einst.ss;
  const k = (p.k = PL.kuerze(
      S.plan.tage.map(x => ({ ...x, ueb: mitMinuten(x.ueb) })),
      i,
      {
        zeit,
        tempo: tempoJetzt(),
        ss: p.ss,
        ziele: Array.isArray(w.ziele) ? w.ziele : [],
        stufe: w.stufe === 'neu' ? 'neu' : 'geuebt',
        alter: S.einst.person?.alter,
      },
      U
    )),
    neu = k.paare.length + k.saetze.length + k.pausen.length;
  const n = id => esc(U(id).name),
    teil = (titel, l) =>
      l.length
        ? `<section class="block"><h2>${titel}</h2><ul class="uebersicht">${l
            .map(([a, b]) => `<li><span>${a}</span>${b ? `<span class="z">${b}</span>` : ''}</li>`)
            .join('')}</ul></section>`
        : '',
    gross = (t, x, f = '') =>
      `<div><p class="leise klein">${t}</p><span class="gross" ${f}>${x}</span><p class="leise klein">Minuten</p></div>`;
  return {
    t: `${t.name} kürzen`,
    r: `<div class="wechsel" role="group" aria-label="Jetzt etwa ${k.vor} Minuten, danach etwa ${k.nach}">${gross('Jetzt etwa', k.vor)}${sym('weiter')}${gross('Dann etwa', k.nach, 'style="color:var(--gruen2)"')}</div>
    ${ssDarf() ? `<div style="margin-top:14px">${ssSchalter('kuerz-ss', p.ss)}</div>` : ''}${
      k.nach > zeit
        ? `<div class="hinweis warn" style="margin-top:14px">Kürzer geht es nicht, ohne eine Übung wegzulassen.${!p.ss && ssDarf() ? ' Supersätze sparen am meisten.' : ''}</div>`
        : ''
    }
    ${teil(
      'Als Supersatz',
      k.paare.map(([a, b]) => [`${n(a)} und ${n(b)}`])
    )}${teil(
      'Weniger Sätze',
      k.saetze.map(([id, a, b]) => [n(id), `${b} statt ${a}`])
    )}${teil(
      'Kürzere Pausen',
      k.pausen.map(([id, a, b]) => [n(id), `${uhrzeit(b)} statt ${uhrzeit(a)}`])
    )}
    ${
      neu
        ? '<p class="leise klein" style="margin-top:16px">Zwei Sätze je Übung und vier pro Muskel und Woche bleiben mindestens. Ändern kannst du danach alles.</p>'
        : ''
    }`,
    f: `<div class="stapel">${
      neu ? '<button class="knopf" data-a="kuerz-ok">Übernehmen</button>' : ''
    }<button class="knopf zwei" data-a="kuerz-lassen">So lassen, wie es ist</button></div>`,
  };
};

Object.assign(A, {
  // Im Planer gilt die Wahl erst mit dem neuen Plan, in den Einstellungen sofort
  zeit: ({ w }, el) => {
    const p = V.blatt.at(-1)?.typ === 'planer' && V.pl;
    Object.assign(p || S.einst, { zeit: Number(w) });
    if (p) p.plan = null;
    else {
      S.einst.weg.zeit = 1;
      sichere('einst');
      if (S.plan.tage.some(t => t.zeitok)) {
        S.plan.tage.forEach(t => delete t.zeitok);
        sichere('plan');
      }
      zeichne();
    }
    awNeu(el); // Eine neue Zeit heißt auch: neu hinsehen
  },
  'pl-hilft': ({ k, w }) => {
    const p = V.pl,
      n = Number(w);
    if (k === 'tag') p.tage = [...p.tage, n];
    else p[k] = k === 'ss' ? true : n;
    p.plan = null;
    blatt(true);
  },
  kuerzen: ({ id }) => oeffne('kuerzen', { id }),
  'kuerz-ok': () => {
    const { id, k } = V.blatt.at(-1),
      t = planTag(id),
      alt = t.ueb;
    t.ueb = k.ueb.map(({ w, ...x }) => x);
    V.planoffen = null;
    sichere('plan');
    zu();
    zeichne();
    toast(`${t.name} dauert jetzt etwa ${k.nach} Minuten`, () => {
      const x = planTag(id);
      if (x) {
        x.ueb = alt;
        V.planoffen = null;
        planSpeichern();
      }
    });
  },
  'kuerz-lassen': () => {
    const { id, k } = V.blatt.at(-1),
      t = planTag(id);
    if (t && k) {
      t.zeitok = k.vor;
      sichere('plan');
    }
    zu();
    zeichne();
    toast('Bleibt, wie es ist');
  },
});

Object.assign(W, {
  'zeit-ss': el => {
    const p = V.blatt.at(-1)?.typ === 'planer' && V.pl;
    Object.assign(p || S.einst, { ss: el.checked });
    if (p) p.plan = null;
    else {
      sichere('einst');
      zeichne();
    }
  },
  'kuerz-ss': el => {
    V.blatt.at(-1).ss = el.checked;
    awNeu(el);
  },
});

// Mit id geht es um einen Trainingstag im Plan, sonst um das laufende Training
// Ohne Geräte lässt sich das Gewicht nicht anpassen. Dort hat jede Übung ihren eigenen Bereich, eine Auswahl hätte keine Wirkung.
const mengeFrage = (a, b, j, ohne) => `${
  ohne
    ? '<h2>Wiederholungen</h2><p>Ohne Geräte gibt die Übung vor, wie viele Wiederholungen passen, zum Beispiel 8 bis 15 oder 15 bis 30. Du kannst ja kein Gewicht ändern. Wird eine Übung zu leicht, schlägt die App eine schwerere vor.</p>'
    : `<h2>Wie viele Wiederholungen?</h2>${bereichWahl(a, b, '', j)}<p class="leise klein">Muskeln wachsen in allen Bereichen ähnlich gut, wenn du nah ans Limit gehst. 8 bis 12 passt für die meisten am besten. Das Gewicht rechnet die App passend um.</p>`
}
    <section class="block"><h2>Wie viele Sätze je Übung?</h2><div class="bwahl plan"><button data-a="${a}" data-k="s" data-w="0" aria-pressed="${!b.s}"><b>Wie im Plan</b><small class="gold">Empfohlen</small></button></div><div class="bwahl">${satzWahl(a, b.s)}</div><p class="leise klein">Wie im Plan heißt meistens 2 bis 4 Sätze, je nach Übung. Mehr Sätze bringen mehr, dauern aber länger. Für einzelne Übungen kannst du es unter „Ändern“ anders einstellen.</p></section>`;
BL.bereich = () => ({
  t: 'Wie willst du trainieren?',
  r: mengeFrage(
    'bereich',
    (V.ber ||= { von: 8, bis: 12, s: 0, ...S.einst.bereich }),
    undefined,
    nurKoerper() && !S.plan.tage.some(t => t.ueb.some(mitBereich))
  ),
  f: '<button class="knopf" data-a="bereich-ok">Übernehmen</button>',
});

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { laufUhr });
