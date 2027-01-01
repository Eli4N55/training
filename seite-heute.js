// Heute: Startseite mit Tipps und Hinweisen
import * as L from './logik.js';
import { HAEUFIG } from './vorlagen.js';
import * as DB from './speicher.js';
import * as B from './bild.js';
import * as K from './kalorien.js';
import * as EZ from './ersatz.js';
import * as PS from './pause.js';
import * as AW from './auswaerts.js';
import * as JU from './jung.js';
import * as MA from './mahlzeit.js';
import { iso, fmt, $, esc, sym, mehrzahl, S, V, A } from './zustand.js';
import { STAMM, BLS, U, alleW, sichere, toast, kgJetzt, momentumMerken, jugend, ohneKcal } from './daten.js';
import { escN, einstKnopf, klappe, MZ, mzJetzt, baby, fbild } from './bausteine.js';
import {
  wochenstand,
  naechstes,
  phaseAm,
  reserveKlar,
  akku,
  reserveText,
  phasenMarke,
  vorschlagFuer,
  soHeute,
  leichteWoche,
  satzZahl,
  dauerText,
  ssDarf,
  nurKoerper,
} from './vorschlag.js';
import {
  momentumJetzt,
  checkFaellig,
  abgelehnt,
  empfehlung,
  aktivStand,
  tagesSumme,
  aktAm,
  gut,
  krankPlus,
  zielAm,
  aktZeile,
  bonusText,
  serienTafel,
  supplJung,
} from './tageswerte.js';
import { zeichne, hinweisWeg } from './zeichnen.js';
import { kfaKnopf, kfaFehlt, etappeKurz, etAngebot } from './seite-koerper.js';
import { alterTafel } from './seite-jung.js';
import { alsEintrag, jeText } from './lebensmittel.js';
import { halbTafel, kalorien, letzteMz } from './seite-essen.js';
import { supplTafel } from './seite-suppl.js';
import { laufText, gesamtText } from './seite-planer.js';
import { held, uebKurz, modusName, kannWeiter, zyklusFrage, auszeitKnopf } from './seite-plan.js';
import { gleich, gewaehlt, wocheOben, tagKarte } from './hantel.js';
import { auszeitHeld, einstiegTafel } from './seite-auszeit.js';
import { momentumKurz, rbKarte } from './seite-verlauf.js';

/* ==================== Heute ==================== */
// Bis Version 2.8.5 standen in den Plänen Hammer-Strength-Geräte mit „kg je Seite“. Viele nutzen aber das normale Gerät und haben die Zahl am Pin eingetragen.
// Einmal fragen, dann ziehen Plan, Verlauf und Einstellungen um. Die Zahlen bleiben, wie sie sind. Nicht dabei ist, was es im Plan oder Verlauf schon als normales Gerät gibt, sonst mischen sich zwei Geräte.
const pinPaare = () => {
  const plan = new Set(S.plan.tage.flatMap(t => t.ueb.map(x => x.id))),
    alle = new Set([...plan, ...alleW().flatMap(w => w.ueb.map(e => e.id))]),
    m = new Map();
  for (const id of plan) {
    const neu = EZ.BLOCK[id];
    if (neu && !alle.has(neu) && ![...m.values()].includes(neu)) m.set(id, neu);
  }
  return m;
};
function pinFrage() {
  if (S.aktiv || S.einst.weg.pin) return '';
  const l = [...pinPaare().keys()].map(id => U(id).name);
  if (!l.length) return '';
  return `<div class="hinweis warn" style="margin-top:12px"><b>Trainierst du an Geräten mit Pin?</b><br>In deinem Plan ${l.length === 1 ? 'steht' : 'stehen'} ${esc(
    l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l[0]
  )} noch als Hammer Strength mit Scheiben je Seite. Hast du das Gewicht am Pin eingetragen, stell um. Deine Zahlen bleiben gleich.<div class="paar"><button class="knopf zwei kl" data-a="pin-ja">Ja, mit Pin</button><button class="knopf leer kl" data-a="pin-nein">Nein, Scheiben</button></div></div>`;
}
async function pinUmstellen(m) {
  const id = x => m.get(x) || x,
    um = l => l.map(x => (m.has(x.id) ? { ...x, id: id(x.id) } : x)),
    feld = o => {
      const n = { ...o };
      for (const [a, b] of m)
        if (a in n) {
          n[b] ??= n[a];
          delete n[a];
        }
      return n;
    };
  S.plan = {
    ...S.plan,
    tage: S.plan.tage.map(t => ({ ...t, ueb: um(t.ueb) })),
    ...(S.plan.vorab
      ? {
          vorab: Object.fromEntries(
            Object.entries(S.plan.vorab).map(([k, v]) => [
              k,
              { ...v, b: [...m].reduce((b, [x, y]) => b.replaceAll(`"${x}"`, `"${y}"`), v.b), ueb: um(v.ueb) },
            ])
          ),
        }
      : {}),
  };
  for (const x of [STAMM, ...Object.values(S.orte)]) {
    x.gew = feld(x.gew);
    x.unotiz = feld(x.unotiz);
  }
  const ws = alleW()
    .filter(w => w.ueb.some(e => m.has(e.id)) || w.ohne?.some(e => m.has(e.id)))
    .map(w => ({ ...w, ueb: um(w.ueb), ...(w.ohne ? { ohne: um(w.ohne) } : {}) }));
  for (const w of ws) S.w.set(w.id, w);
  momentumMerken(null);
  // Alles in einem Zug, damit nie die Hälfte umgestellt ist
  await DB.schreibeAlle([
    ['plan', S.plan],
    ['gew', STAMM.gew],
    ['unotiz', STAMM.unotiz],
    ['orte', S.orte],
    ...ws.map(w => [`w:${w.id}`, w]),
  ]);
}
export function heute() {
  const h = iso(),
    st = wochenstand(L.montag(h)),
    dran = st.find(t => t.datum === h && !t.aus && !t.w),
    fertig = L.sortiert(alleW().filter(w => !w.start0 && w.datum === h)).at(-1),
    ph = phaseAm(h),
    an = (S.zyk.an && S.zyk.start) || ph.art === 'einstieg',
    pz = PS.am(S.pausen, h);
  const erster = alleW().reduce((a, w) => (w.ende && !w.start0 && w.datum < a ? w.datum : a), '9999'),
    offen = ph.b ? [] : st.filter(t => t.datum < h && t.datum >= erster && !t.aus && !t.w),
    next = naechstes(dran ? L.plus(h, 1) : h),
    g = gewaehlt(h),
    karte = tagKarte(g, h, dran);
  let k;
  if (S.aktiv)
    k = held(
      S.aktiv.region,
      S.aktiv.ueb[Math.max(0, V.offen)]?.id,
      `<h1>${esc(S.aktiv.name)} ${S.aktiv.bearb ? 'bearbeiten' : 'läuft'}</h1><p class="leise">${aktivStand()}</p><p class="gzeile leise"><b id="gesamt" role="timer" aria-label="Gesamtzeit">${gesamtText()}</b><span id="lauf">${laufText()}</span></p>`,
      `<button class="knopf" data-a="fortsetzen">Weiter ${S.aktiv.bearb ? 'bearbeiten' : 'trainieren'}</button>${
        S.aktiv.bearb
          ? ''
          : `<button class="knopf zwei" style="margin-top:10px" data-a="verwerfen">${S.aktiv.wieder ? 'Änderungen verwerfen' : 'Training löschen'}</button>`
      }`
    );
  else if (pz) k = auszeitHeld(pz, h, fertig);
  else if (dran) {
    const v = dran.t.ueb.map(p => ({ p, u: U(p.id), v: vorschlagFuer(p, dran.id, h) })),
      sz = v.reduce((a, x) => a + x.v.saetze.length, 0);
    k =
      held(
        dran.t.region,
        dran.t.ueb[0]?.id,
        `${an ? phasenMarke(ph.art, ph.nr) : ''}<h1>${esc(dran.t.name)}</h1><p class="leise">${mehrzahl(dran.t.ueb.length, 'Übung', 'Übungen')}, ${mehrzahl(sz, 'Satz', 'Sätze')}${
          dauerText(
            v.map(x => soHeute(x.p, x.v)),
            ', '
          ) || '.'
        }<br>${akku(ph.rir)}${reserveText(ph.rir)}<small>${reserveKlar(ph)}</small></p>`,
        `<button class="knopf" data-a="starten" data-id="${dran.id}">Training starten</button>
      <div class="paar">${
        dran.t.alt > L.wtag(h)
          ? `<button class="knopf zwei kl" data-a="legen" data-id="${dran.id}" data-w="${dran.t.alt}">Auf ${L.TAGE[dran.t.alt]} legen</button>`
          : `<button class="knopf zwei kl" data-a="verschieben" data-id="${dran.id}" data-mo="${L.montag(h)}">Verschieben</button>`
      }${auszeitKnopf(h)}</div>`
      ) + uebKurz(dran, h);
  } else
    k = held(
      fertig ? 'fertig' : 'ruhe',
      null,
      `${an && !fertig ? phasenMarke(ph.art, ph.nr) : ''}<h1>${fertig ? 'Training geschafft' : 'Heute ist Ruhetag'}</h1><p class="leise">${
        fertig ? `${esc(fertig.name)}, ${mehrzahl(satzZahl(fertig), 'Satz', 'Sätze')}. ` : ''
      }${next ? '' : 'Diese Woche ist nichts mehr geplant.'}</p>`,
      `${next ? naechsteZeile(next, h) : ''}${
        kannWeiter(fertig)
          ? `<button class="knopf zwei kl" style="width:100%;margin-bottom:10px" data-a="training-weiter" data-id="${fertig.id}">Weiter trainieren</button>`
          : ''
      }<div class="paar"><button class="knopf zwei kl" data-a="wahltraining">${fertig ? 'Noch ein Training' : 'Trotzdem trainieren'}</button>${auszeitKnopf(h)}</div>`
    );
  const naechste = !S.aktiv && pz?.bis && !dran && next ? `<section class="tafel naechst">${naechsteZeile(next, h)}</section>` : '',
    tl = S.einst.tipps === false ? [] : tipps(h),
    schritte = einrichten(),
    eilig = ['jung', 'planer', 'ziel'].includes(schritte[0]?.[0]);
  return `<div class="kopf kopfheute"><div><p class="datumklein">${L.langDatum(h)}</p><h1>Heute</h1></div>${einstKnopf()}</div>${supplTafel(h, true)}
    ${wocheOben(h)}${rbKarte()}
    ${karte ? '' : zyklusFrage(ph) + einstiegTafel(ph)}${S.aktiv || !karte ? k : ''}${karte}${karte && gleich(g, next) ? '' : naechste}
    ${pinFrage()}${
      offen.length && !S.aktiv && !gleich(g, offen[0])
        ? `<div class="hinweis warn" style="margin-top:12px">${esc(offen[0].t.name)} vom ${L.TAGE[L.wtag(offen[0].datum)]} ist noch offen.<div class="paar"><button class="knopf zwei kl" data-a="nachholen" data-id="${offen[0].id}">Heute nachholen</button><button class="knopf leer kl" data-a="auslassen" data-id="${offen[0].id}" data-mo="${L.montag(h)}">Auslassen</button></div></div>`
        : ''
    }
    <div class="unten">${momentumKurz()}${alterTafel(h)}${eilig ? schritteTafel(schritte) : ''}${essenKurz(h, tl)}${supplTafel(h)}${tippTafel(tl)}<div class="stand">${serienTafel(h)}</div><div class="eintr">${gewichtKurz(h)}${aktivKurz(h)}</div>${etAngebot()}${eilig ? '' : schritteTafel(schritte)}</div>${sicherungHinweis()}`;
}
const naechsteZeile = (x, h) => {
  const n = L.abstand(h, x.datum),
    u = x.t.ueb[0];
  return `<button class="nzeile" data-a="naechst" data-id="${esc(x.id)}" data-w="${L.montag(x.datum)}">${
    u ? fbild(u.id) : `<i class="punkt" style="background:${B.regionFarbe(x.t.region)}"></i>`
  }<span><small>Als Nächstes: </small><b>${escN(x.t.name)}</b> ${
    n < 1 ? 'heute' : n === 1 ? 'morgen' : `am ${n > 6 ? L.tagMonat(x.datum) : L.TAGE[L.wtag(x.datum)]}`
  }</span>${sym('weiter', 's')}</button>`;
};

/* ---------- Empfehlungen ---------- */
function tipps(h) {
  if (PS.am(S.pausen, h)) return []; // in Urlaub, Krankheit und Pause mahnt nichts
  const l = [],
    z = zielAm(h),
    s = tagesSumme(h),
    g = L.glatt(S.kg).at(-1),
    p = S.einst.person;
  if (checkFaellig(h))
    l.push([
      'gruen2',
      'ziel',
      'Zeit für den Wochen-Check-in',
      'Die App vergleicht Essen und Gewicht und passt dein Ziel an.',
      '<button class="knopf kl auto" data-a="blatt" data-w="checkin">Ansehen</button>',
    ]);
  const rt = restTipp(h, z, s);
  if (rt) l.push(rt);
  if (baby() && z && s.kcal > 0 && new Date().getHours() >= 15 && z.e - s.e > 25) {
    const q = BLS.get('M713100'),
      r = z.e - s.e;
    l.push([
      'blau2',
      'besteck',
      `Noch ${fmt(r)} g Eiweiß bis zum Ziel`,
      q
        ? `Zum Beispiel ${fmt(Math.min(500, Math.round((r / 2 / q.p.e) * 10) * 10))}\u00a0g Magerquark${
            (r / 2 / q.p.e) * 100 <= 500 ? ', dann fehlt nur noch die Hälfte' : ''
          }.`
        : 'Quark, Skyr, Hähnchen oder Eier helfen am schnellsten.',
      '',
    ]);
  }
  if (!jugend() && !baby() && (S.kg.length ? L.abstand(g.d, h) >= 3 : z))
    l.push([
      'gelb2',
      'waage',
      'Morgen früh wiegen',
      `${g ? `Dein letzter Eintrag ist ${L.abstand(g.d, h)} Tage alt. ` : ''}Mit drei Einträgen pro Woche treffen Ziel und Momentum genauer.`,
      '',
    ]);
  const m = momentumJetzt(),
    w = m.volumen.gruppen.filter(x => x.wert != null && x.wert < 80 && x.soll - x.ist >= 2).sort((a, b) => a.wert - b.wert)[0];
  if (w && !m.volumen.fehlt.length)
    l.push([
      'rot2',
      'hantel',
      `${w.name}: ${fmt(w.soll - w.ist, 1)} Sätze zu wenig`,
      `In den letzten 7 Tagen waren es ${fmt(w.ist, 1)} von ${fmt(w.soll, 1)}.`,
      '',
    ]);
  const x = leichteWoche(h) ? null : m.progression.uebungen.find(y => y.steht);
  if (x)
    l.push([
      'gelb2',
      'verlauf',
      `${x.name} steht seit drei Wochen still`,
      jugend() === 2
        ? 'Das kommt vor. Probier eine andere Übung und achte auf saubere Technik.'
        : 'Tausch die Übung oder nimm einen Satz mehr dazu.',
      '',
    ]);
  if (z && p?.cm && S.kg.length) {
    const e = empfehlung();
    if (e.modus !== S.einst.modus && !abgelehnt(e.modus))
      l.push([
        'gruen2',
        'ziel',
        `Passender wäre: ${modusName(e.modus)}`,
        e.text,
        `<button class="knopf kl auto" data-a="modus" data-w="${e.modus}">Jetzt wechseln</button>`,
      ]);
  }
  if (z && p?.cm && kfaFehlt() && S.kfa.length)
    l.push(['gelb2', 'figur', 'Körperfett neu schätzen', 'Deine letzte Schätzung ist über zwei Monate alt.', kfaKnopf('')]); // Das erste Mal steht unter „Noch einrichten“
  return l;
}
const tippZeile = ([f, i, t, x, k]) =>
  `<div class="tipp" style="--f:var(--${f})"><i>${sym(i, 's')}</i><div><b>${esc(t)}</b><p>${esc(x)}</p>${k}</div></div>`;
// Zu sehen ist nur die erste, darum kommt alles zum Ziel vor den kleinen Hinweisen
const tippTafel = alle => {
  const l = alle
      .filter(x => x[1] !== 'besteck')
      .sort((a, b) => (b[1] === 'ziel') - (a[1] === 'ziel'))
      .slice(0, 3),
    n = l.length - 1;
  return n < 0
    ? ''
    : `<section class="tafel" aria-label="Empfehlungen">${tippZeile(l[0])}${
        n ? klappe('tipps', n > 1 ? `${n} weitere Empfehlungen` : 'Eine weitere Empfehlung', l.slice(1).map(tippZeile).join('')) : ''
      }</section>`;
};

function einrichten() {
  const w = S.einst.weg,
    j = jugend(),
    pj = S.einst.person || {},
    l = [
      j && !w.jung && ['jung', 'Für dich und deine Eltern', `Was die App unter ${j === 2 ? 16 : 18} anders macht`],
      j === 2 && S.plan.tage.length > JU.TAGE
        ? ['planer', 'Neuen Plan machen', 'Unter 16 reichen zwei bis drei Trainings pro Woche']
        : !w.planer &&
          !S.plan.wunsch &&
          !alleW().length && ['planer', 'Trainingsplan nach Wunsch', 'Deine Tage und Schwerpunkte, den Rest macht die App'],
      ohneKcal()
        ? !(pj.cm && kgJetzt()) && !w.ziel && ['ziel', 'Größe und Gewicht eintragen', 'Daraus rechnet die App, wie viel Eiweiß du brauchst']
        : !(S.einst.ziel && S.einst.person?.alter && S.einst.person.schritte) &&
          !w.ziel && [
            'ziel',
            S.einst.ziel ? (S.einst.person?.alter ? 'Schritte eintragen' : 'Alter und Schritte eintragen') : 'Kalorienziel ausrechnen',
            S.einst.ziel ? 'Nötig für Verbrauch und den Wechsel zwischen Aufbau und Abnehmen' : 'Größe, Gewicht und Ziel eintragen',
          ],
      !S.einst.zeit &&
        !w.zeit &&
        alleW().some(x => x.ende && !x.start0) && [
          'zeit',
          'Zeit pro Training wählen',
          ssDarf() ? 'Zu lange Trainings kürzen, auf Wunsch mit Supersätzen' : 'Zu lange Trainings kürzen',
        ], // wer schon vor Version 2.4 dabei war, wurde beim Einrichten nicht danach gefragt
      !S.zyk.start && S.zyk.an && !w.zyklus && ['zyklus', 'Wochenphasen festlegen', 'Drei normale Wochen, zwei schwere, dann eine leichte'],
      !Object.keys(S.gew).length &&
        !w.gewichte &&
        !nurKoerper() && ['gewichte', 'Gewichte der Geräte eintragen', 'Schritte und höchstes Gewicht, für genaue Vorschläge'],
      S.einst.ziel &&
        pj.cm &&
        kfaFehlt() &&
        !S.kfa.length &&
        !w.kfa && ['kfa', 'Körperfett schätzen', 'Damit weiß die App besser, wann Aufbau oder Abnehmen dran ist'],
      !S.suppl.l.length &&
        !S.suppl.weg &&
        !w.suppl &&
        !supplJung() && ['suppl', 'Supplemente aussuchen', 'Zum Abhaken, falls du welche nimmst'],
      !w.alt &&
        !alleW().some(x => x.alt || x.start0) && [
          'alt',
          'Bisherige Daten übernehmen',
          'Aus Screenshots, als Startgewichte oder als Tabelle',
        ],
      !w.geraete && !nurKoerper() && ['geraete', 'Geräte prüfen', 'Ausblenden, was es in deinem Studio nicht gibt'],
    ].filter(Boolean);
  return l;
}
// Zu sehen ist nur der nächste Schritt, der Rest klappt auf. Sind es nur zwei, stehen beide da
function schritteTafel(l) {
  const li = ([k, t, u]) =>
      `<li class="r"><button class="t" data-a="einrichten" data-w="${k}">${t}<span>${u}</span></button><button class="rund" data-a="weglassen" data-w="${k}" aria-label="${t} ausblenden">${sym('kreuz', 's')}</button></li>`,
    n = l.length < 3 ? 0 : l.length - 1;
  return !l.length
    ? ''
    : `<section class="tafel einr"><h2>Noch einrichten</h2><ul class="liste">${l
        .slice(0, n ? 1 : 2)
        .map(li)
        .join('')}</ul>${
        n
          ? klappe(
              'einr',
              `${n} weitere Schritte`,
              `<ul class="liste">${l.slice(1).map(li).join('')}</ul><button class="still" data-a="einr-weg">Alles ausblenden</button>`
            )
          : ''
      }</section>`;
}
function sicherungHinweis() {
  if (alleW().filter(w => !w.start0).length < 4 || (S.einst.sicherung && L.abstand(S.einst.sicherung, iso()) <= 30)) return '';
  return `<div class="hinweis warn block">Deine Daten liegen nur auf diesem Handy. ${
    S.einst.sicherung ? 'Die letzte Sicherung ist über 30 Tage alt.' : 'Es gibt noch keine Sicherung.'
  }<button class="knopf zwei kl" data-a="sichern">Jetzt sichern</button></div>`;
}

/* ---------- Aktivitäten und Serien ---------- */
const aktivKurz = h => {
  const l = aktAm(h),
    b = gut(l);
  return `<section class="tafel zeile"><div><h2>Aktivität</h2><p class="leise">${
    l.length
      ? `${esc(l.map(aktZeile).join('. '))}${S.einst.ziel && b ? `. ${fmt(b)} kcal mehr zu essen` : ''}`
      : 'Skifahren, Laufen, Fußball und mehr'
  }</p></div><button class="knopf zwei kl auto" data-a="blatt" data-w="aktiv" aria-label="Aktivität eintragen">Eintragen</button></section>`;
};
function essenKurz(h, tl = []) {
  const mz = mzJetzt(),
    alt = (S.f.get(h) || []).some(x => x.mz === mz || x.mz === 'mci') ? null : letzteMz(h, mz),
    ei = tl.find(x => x[1] === 'besteck');
  return `<section class="tafel esh"><div class="zeile"><h2>Essen heute</h2>${
    krankPlus(h) ? `<span class="marke">${K.MODI.halten.name}</span>` : ''
  }</div>${kalorien(tagesSumme(h), zielAm(h), h)}${bonusText(h)}<div id="resttipp">${restTafel(ei)}</div>
    ${
      alt
        ? `<button class="wie" data-a="wiegestern" data-w="${mz}"><span class="t"><b>${MZ[mz]} wie ${alt.wann}</b><small>${esc(alt.l.map(x => x.n).join(', '))}</small></span>${sym('plus')}</button>`
        : ''
    }<div class="paar"><button class="knopf zwei kl" data-a="scannen">${sym('scan', 's')}Scannen</button><button class="knopf zwei kl" data-a="suchen">${sym('lupe', 's')}Suchen</button></div>${S.einst.tipps === false ? '' : halbTafel(h)}</section>`;
}
function gewichtKurz(h) {
  if (jugend() === 2) return '';
  const g = L.glatt(S.kg).at(-1),
    l = L.glatt(S.kg)
      .filter(x => L.abstand(x.d, h) <= 60)
      .map(x => ({ d: x.d, v: x.m }));
  const zeile = `<div><h2>Körpergewicht</h2><p class="leise">${
      g
        ? `<span class="z" style="color:var(--text);font-weight:700">${fmt(g.kg, 1)} kg</span> ${L.relativ(g.d, h)}`
        : 'Noch nichts eingetragen'
    }</p></div>${l.length > 2 ? B.mini(l, 'var(--gruen2)') : ''}<button class="knopf zwei kl auto" data-a="blatt" data-w="wiegen" aria-label="Körpergewicht eintragen">Eintragen</button>`,
    et = etappeKurz(h);
  return et
    ? `<section class="tafel etkarte"><div class="zeile">${zeile}</div>${et}</section>`
    : `<section class="tafel zeile">${zeile}</section>`;
}

/* ==================== Aktionen ==================== */
Object.assign(A, {
  'einr-weg': () => {
    const alt = { ...S.einst.weg };
    einrichten().forEach(([k]) => {
      S.einst.weg[k] = 1;
    });
    sichere('einst');
    zeichne();
    toast('Ausgeblendet. Alles davon findest du in den Einstellungen und im Plan.', () => {
      S.einst.weg = alt;
      sichere('einst');
      zeichne();
    });
  },
  einrichten: ({ w }) => {
    if (w === 'geraete') {
      hinweisWeg('geraete');
      V.tab = 'plan';
      V.plan = 'geraete';
      V.ggruppe = '';
      zeichne(true);
    } else if (w === 'suppl') A['suppl-auf']();
    else if (w === 'kfa') A['kfas-auf']({ w: '' });
    else A.blatt({ w });
  },
  weglassen: ({ w }) => {
    hinweisWeg(w);
    zeichne();
    toast('Ausgeblendet', () => {
      delete S.einst.weg[w];
      sichere('einst');
      zeichne();
    });
  },
  'pin-ja': async () => {
    const m = pinPaare(),
      zurueck = new Map([...m].map(([a, b]) => [b, a]));
    if (!m.size || S.aktiv) return;
    try {
      await pinUmstellen(m);
    } catch (e) {
      console.error(e);
      return toast('Speichern hat nicht geklappt. Bitte versuch es noch einmal.');
    }
    hinweisWeg('pin');
    zeichne();
    toast('Umgestellt. Deine Gewichte sind übernommen.', async () => {
      if (S.aktiv) return;
      await pinUmstellen(zurueck);
      delete S.einst.weg.pin;
      sichere('einst');
      zeichne();
    });
  },
  'pin-nein': () => {
    hinweisWeg('pin');
    zeichne();
    toast('Bleibt, wie es ist. Tauschen kannst du jederzeit im Plan.');
  },
});

/* ==================== Rezepte, Rest des Tages, eigene Zeiten ==================== */
// Ab 15 Uhr und nur, wenn heute schon etwas im Tagebuch steht. In Schwangerschaft und Stillzeit bleibt der einfache Hinweis aus tipps().
function restTipp(h, z, s) {
  if (ohneKcal() || baby() || !z || !(s.kcal > 0) || new Date().getHours() < 15) return null;
  const rest = { kcal: z.kcal - s.kcal, e: z.e - s.e },
    abnehmen = S.einst.modus === 'abnehmen' && !krankPlus(h),
    o = MA.offen(rest, z, abnehmen);
  if (!o) return null;
  const ab = L.plus(h, -28),
    haeufig = c => HAEUFIG.find(x => x.c === c);
  // Auswärtsessen (geschätzt oder als solches gemerkt) schlägt die App nicht vor
  const awn = new Set([...AW.GERICHTE.map(g => g.n), ...S.mahl.filter(m => m.aw).map(m => m.n)]);
  const eigene = MA.oftGegessen(
    [...S.f].filter(([d]) => d >= ab && d <= h).map(([d, l]) => [d, l.filter(x => !x.ca && !awn.has(x.n))]),
    x => S.merk[x.q === 'bls' ? `b${x.ref}` : `${x.q === 'eigen' ? 'e' : 'o'}${x.ref}`]?.g,
    haeufig
  );
  const dazu = MA.DAZU.flatMap(([c, n]) => {
    const x = haeufig(c),
      b = BLS.get(c);
    return b ? [{ ...alsEintrag({ ...x, p: b.p }, x.pg * n), pn: x.pn }] : [];
  });
  const l = MA.vorschlaege({
    rest,
    ziel: z,
    abnehmen,
    eigene,
    mahl: S.mahl.filter(m => !m.aw),
    dazu,
    heute: (S.f.get(h) || []).map(x => x.n),
  });
  if (!l.length) return null;
  return ['blau2', 'besteck', o.e ? `Noch ${fmt(rest.e)} g Eiweiß bis zum Ziel` : 'Noch Hunger?', 'Das passt noch in deinen Tag:', '', l];
}
function restTafel(t) {
  V.rest = t?.[5] || null;
  if (!t) return '';
  const p = `<p class="eitipp">${sym('besteck', 's')}<span>${esc(t[2])}${t[2].endsWith('?') ? '' : '.'} ${esc(t[3])}</span></p>`;
  return (
    p +
    (V.rest
      ? `<ul class="restl">${V.rest
          .map(
            (x, i) =>
              `<li><button data-a="rest-dazu" data-n="${i}" aria-label="${esc(x.n)}, ${esc(x.text)}, ${jeText(x)}, zu ${MZ[mzJetzt()]} eintragen"><span class="t"><b>${esc(x.n)}</b><small>${esc(x.text)}</small></span><span class="w">${fmt(x.kcal)} kcal<small>${fmt(x.e)} g Eiweiß</small></span>${sym('plus', 's')}</button></li>`
          )
          .join('')}</ul>`
      : '')
  );
}
// Beim Öffnen ist die Lebensmittelliste noch nicht da. Danach kommen die Vorschläge dazu.
export function restNeu() {
  const o = $('#resttipp');
  if (o && S.einst.tipps !== false) o.innerHTML = restTafel(tipps(iso()).find(x => x[1] === 'besteck'));
}
