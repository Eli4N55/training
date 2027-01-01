// Geräte und Übungen, Standorte und Training ohne Geräte
import * as L from './logik.js';
import { UEBUNGEN, MUSKELN, GRUPPEN, ARTEN } from './uebungen.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import * as T from './steigerung.js';
import * as PL from './planer.js';
import * as PS from './pause.js';
import * as JU from './jung.js';
import * as KT from './krafttest.js';
import { erklaerung } from './erklaerung.js';
import * as O from './standort.js';
import { iso, fmt, zahl, $, $$, esc, neuId, sym, mehrzahl, S, V, A, BL, I, W } from './zustand.js';
import {
  STAMM,
  orteDa,
  orteAn,
  ortJetzt,
  ortHeisst,
  ortW,
  UM,
  uebungenNeu,
  vorbild,
  U,
  alleW,
  sichere,
  sichereW,
  toast,
  frage,
  momentumMerken,
  bisherige,
  ortVerteilung,
  ortFertig,
  planAlter,
} from './daten.js';
import {
  segment,
  chip,
  feld,
  zahlfeld,
  muskelText,
  ohneRir,
  satzText,
  uebZeile,
  baby,
  figurTon,
  fbild,
  figurBilder,
  filmStart,
  koerperKlein,
  zeileKnopf,
} from './bausteine.js';
import { vorschlagFuer, filtere, neueUebung, planTag, aktivNeu, ktDa, dauerText, stufeFuer } from './vorschlag.js';
import { ortWechsel, zeichne, blatt, oeffne, zu, alleZu, neuzeichnen, ortZurueck } from './zeichnen.js';

// Zeigt unter den Feldern, mit welchen Gewichten die App wirklich rechnet
function gewSchau(id) {
  const g = S.gew[id] || {},
    G = T.gewichte(U(id), g),
    l = [];
  if (g.min > g.max) return 'Das kleinste Gewicht ist größer als das höchste. Bitte prüfen.';
  for (let k = G.min; k != null && l.length < 200; k = G.mehr(k)) l.push(fmt(k, 2));
  const t =
    G.max == null
      ? `${l.slice(0, 3).join(', ')} und so weiter`
      : l.length > 6
        ? `${l.slice(0, 3).join(', ')} … ${l.slice(-2).join(', ')}`
        : l.join(', ');
  return `Die App rechnet mit: ${t} kg.${
    G.liste
      ? ' Deine Liste zählt vor den Feldern oben.'
      : G.dazu.length
        ? ` Dazu kommen ${G.dazu.map(x => fmt(x, 2)).join(' und ')} kg.`
        : ''
  }`;
}

/* ==================== Geräteliste ==================== */
export function geraete() {
  return `<div class="stapel"><label class="suche">${sym('lupe')}<input type="search" data-i="gsuche" value="${esc(V.gsuche)}" placeholder="Gerät oder Muskel suchen" autocomplete="off" aria-label="Gerät oder Muskel suchen"></label>${gruppenChips(
    'ggruppe',
    V.ggruppe,
    chip('ggruppe', 'plan', 'Mein Plan', V.ggruppe === 'plan')
  )}</div><button class="tafel zeile" style="margin:12px 0 4px" data-a="blatt" data-w="gewichte"><span><b>Gewichte der Geräte</b><br><span class="leise klein">Schritte und höchstes Gewicht eintragen</span></span>${sym('stapel')}</button><div id="gliste">${geraeteListe()}</div><button class="knopf zwei" style="margin-top:14px" data-a="blatt" data-w="uebneu">Eigenes Gerät anlegen</button>`;
}
export const gruppenChips = (a, w, vorn = '') =>
  `<div class="chips">${vorn}${chip(a, '', 'Alle', !w)}${chip(a, 'ohne', 'Ohne Geräte', w === 'ohne')}${Object.entries(GRUPPEN)
    .filter(([k]) => k !== 'ei' || S.ueig.length)
    .map(([k, t]) => chip(a, k, t, w === k))
    .join('')}</div>`;
function geraeteListe() {
  // „Mein Plan“ zeigt nur die eigenen Geräte. Wer sucht, findet trotzdem alles.
  const meins = V.ggruppe === 'plan',
    plan = new Set(meins && !V.gsuche.trim() ? S.plan.tage.flatMap(t => t.ueb.map(p => p.id)) : []),
    l = filtere([...UM.values()], V.gsuche, meins ? '' : V.ggruppe).filter(u => !plan.size || plan.has(u.id)),
    an = l.filter(u => !S.uaus.includes(u.id)),
    aus = l.filter(u => S.uaus.includes(u.id));
  return `<p class="leise" style="margin:6px 0 10px">${
    plan.size
      ? `${mehrzahl(an.length, 'Übung', 'Übungen')} aus deinem Plan`
      : `${mehrzahl(an.length, 'Eintrag', 'Einträge')}${meins ? ' in allen Geräten' : ''}`
  }</p><ul class="liste">${an.map(u => uebZeile(u, 'geraet')).join('') || '<li class="r leise">Nichts gefunden</li>'}</ul>${
    aus.length
      ? `<h3 style="margin:22px 0 8px">Ausgeblendet</h3><ul class="liste">${aus.map(u => uebZeile(u, 'geraet')).join('')}</ul>`
      : ''
  }`;
}

/* ==================== Blätter ==================== */
Object.assign(BL, {
  // Mehrere Standorte: Schalter, Namen und wer sie noch nicht beantwortet hat, danach die Frage, wo bisher trainiert wurde
  orte() {
    const o = S.einst.orte,
      an = !!o?.an,
      l = o?.l || [],
      e = ortRaumDa => Object.entries(ortRaumDa?.ersatz || {});
    return {
      t: 'Mehrere Standorte',
      r: `<label class="schalter"><span>An mehreren Standorten trainieren<br><small class="leise">Vor dem Training fragt die App, wo du bist</small></span><input type="checkbox" data-i="orte" ${an ? 'checked' : ''}></label>${
        !an
          ? `<p class="leise" style="margin-top:12px">Dieselbe Maschine ist in jedem Studio anders. Mit mehreren Standorten merkt sich die App Gewichte, Höchstgewicht und Verlauf der Maschinen getrennt. Dein Plan bleibt für alle gleich.</p>${
              orteDa()
                ? '<p class="leise klein" style="margin-top:8px">Deine Standorte und ihre Gewichte bleiben gespeichert, auch wenn das hier aus ist.</p>'
                : ''
            }`
          : `
      <section class="block"><h2>Deine Standorte</h2><div class="stapel">${l
        .map(
          (x, i) =>
            `<div class="zeile ortzeile">${feld(
              `Standort ${i + 1}`,
              'ortname',
              x.n,
              `data-id="${esc(x.id)}" maxlength="30" autocomplete="off" placeholder="${
                ['z. B. Fulda', 'z. B. Frankfurt', 'z. B. zu Hause', 'z. B. Urlaub'][i]
              }"`
            )}${
              l.length > 2 && i
                ? `<button class="rund voll" data-a="ort-weg" data-id="${esc(x.id)}" aria-label="Standort ${i + 1} entfernen">${sym('tonne')}</button>`
                : ''
            }</div>`
        )
        .join('')}${
        l.length < O.HOECHSTENS
          ? `<button class="knopf zwei kl auto" data-a="ort-dazu">${sym('plus', 's')}Standort hinzufügen</button>`
          : ''
      }</div></section>
      ${
        bisherige().length
          ? `<section class="block"><h2>Bisherige Trainings</h2><ul class="liste">${zeileKnopf(
              'blatt',
              'Wo hast du bisher trainiert?',
              o.gefragt ? ortVerteilung() : 'Noch nicht beantwortet',
              'data-w="ortbisher"'
            )}</ul></section>`
          : ''
      }
      ${
        l.some(x => e(S.orte[x.id]).length)
          ? `<section class="block"><h2>Ersatz an einem Standort</h2><ul class="liste">${l
              .flatMap(x =>
                e(S.orte[x.id]).map(
                  ([a, b]) =>
                    `<li class="r"><span class="t"><b>${esc(U(b).name)}</b><span>in ${esc(ortHeisst(x.id))} statt ${esc(U(a).name)}</span></span><button class="rund" data-a="ort-ersatzweg" data-id="${esc(x.id)}" data-w="${esc(a)}" aria-label="Ersatz entfernen">${sym('kreuz')}</button></li>`
                )
              )
              .join('')}</ul></section>`
          : ''
      }
      <p class="leise klein" style="margin-top:16px">Kurzhanteln, Langhanteln und Übungen ohne Geräte zählen überall gemeinsam. Sätze pro Muskel und dein Zyklus auch.</p>`
      }`,
      f: '<button class="knopf" data-a="orte-fertig">Fertig</button>',
    };
  },
  ortbisher() {
    const o = S.einst.orte,
      l = bisherige();
    return {
      t: 'Wo hast du bisher trainiert?',
      r: `<p class="leise">Das weißt nur du. Danach vergleicht die App jede Maschine nur mit demselben Studio. ${mehrzahl(l.length, 'Training', 'Trainings')} ${l.length === 1 ? 'ist' : 'sind'} schon eingetragen.</p><div class="stapel" style="margin-top:18px">${o.l
        .map(x => `<button class="knopf zwei" data-a="ort-alles" data-w="${esc(x.id)}">Alles in ${esc(ortHeisst(x.id))}</button>`)
        .join('')}<button class="knopf zwei" data-a="blatt" data-w="ortliste">Verschieden, ich ordne zu</button></div>`,
    };
  },
  ortliste() {
    const o = S.einst.orte;
    return {
      t: 'Trainings zuordnen',
      r: `<p class="leise">Tippe bei jedem Training an, wo du warst. Es wird sofort gespeichert.</p><ul class="liste ortliste">${bisherige()
        .map(
          w =>
            `<li><p><b>${esc(w.name)}</b> <span class="leise">${L.langDatum(w.datum)}</span></p><div class="chips um">${o.l
              .map(x => chip('ort-w', x.id, esc(ortHeisst(x.id)), O.vonW(w, o) === x.id, `data-id="${esc(w.id)}"`))
              .join('')}</div></li>`
        )
        .join('')}</ul>`,
      f: '<button class="knopf" data-a="ortliste-ok">Fertig</button>',
    };
  },
  ort(p) {
    const o = S.einst.orte,
      da = p.id2 ? O.vonW(S.w.get(p.id2), o) : ortJetzt(),
      wann = x => (d => (d ? `Zuletzt ${L.relativ(d)}` : 'Hier war noch kein Training'))(bisherige().find(w => O.vonW(w, o) === x)?.datum);
    return {
      t: p.id2 || (p.d && p.d !== iso()) ? 'Wo hast du trainiert?' : p.laeuft ? 'Standort wechseln' : 'Wo trainierst du heute?',
      r: `<div class="ortwahl">${o.l
        .map(
          x =>
            `<button class="wahl" data-a="ort-nimm" data-w="${esc(x.id)}" aria-pressed="${x.id === da}"><span><b>${esc(ortHeisst(x.id))}</b><small>${wann(x.id)}</small></span></button>`
        )
        .join('')}</div>${
        p.laeuft
          ? '<p class="leise klein" style="margin-top:14px">Fertige Sätze bleiben, wie sie sind. Offene Übungen bekommen die Gewichte vom neuen Standort.</p>'
          : ''
      }`,
    };
  },
  // Aus dem laufenden Satz heraus: Welche Gewichte gibt es an diesem Gerät?
  gewger({ id }) {
    const u = U(id),
      g = S.gew[id] || {},
      l = g.liste?.length ? g.liste : g.dazu || [];
    return {
      t: `Gewichte: ${esc(u.name)}`,
      r: `<p class="leise">${ARTEN[u.art].text}. Mit Plus und Minus springst du dann genau auf diese Gewichte.</p>
      <section class="block"><h2>Einzelnes Gewicht dazu</h2><p class="leise klein" style="margin-bottom:10px">Zum Beispiel 62,5, wenn du eine kleine Zusatzscheibe auflegst. Mehrere trennst du mit Leerzeichen.</p>
        <div class="gewneu">${feld(
          'Gewicht in kg',
          'gewdazu',
          V.gewdazu,
          'inputmode="text" autocomplete="off" enterkeyhint="done"'
        )}<button class="knopf auto" data-a="gew-dazu" data-id="${esc(id)}">Hinzufügen</button></div>
        ${
          l.length
            ? `<div class="chips um" style="margin-top:12px">${[...l]
                .sort((a, b) => a - b)
                .map(
                  x =>
                    `<button class="chip" data-a="gew-raus" data-id="${esc(id)}" data-w="${x}" aria-label="${fmt(x, 2)} kg entfernen">${fmt(x, 2)} kg${sym('kreuz', 's')}</button>`
                )
                .join('')}</div>`
            : ''
        }</section>
      <section class="block"><h2>Schritte am Gerät</h2><div class="paar drei">${zahlfeld(
        'Kleinstes',
        'gew',
        g.min,
        `data-id="${esc(id)}" data-k="min" placeholder="${fmt(T.gewichte(u, { schritt: g.schritt }).min, 2)}"`
      )}${zahlfeld('Höchstes', 'gew', g.max, `data-id="${esc(id)}" data-k="max" placeholder="offen"`)}${zahlfeld(
        'Schritt',
        'gew',
        g.schritt,
        `data-id="${esc(id)}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}"`
      )}</div><p class="leise klein gewschau" style="margin-top:10px">${gewSchau(id)}</p></section>`,
      f: '<button class="knopf" data-a="zu">Fertig</button>',
    };
  },
  geraet({ id }) {
    const u = U(id),
      l = L.letztes(ortW(id), id),
      eigen = S.ueig.some(x => x.id === id),
      aus = S.uaus.includes(id),
      E = erklaerung(vorbild(id), baby() || S.einst.person?.alter >= 60),
      g = S.gew[id] || {},
      f = figurTon(u),
      frei = ohneRir(u),
      punkteL = (l, art) => l.map(x => `<li>${esc(x)}</li>`).join('');
    return {
      t: u.name,
      r: `${
        E
          ? `<div class="buehne" style="--f:${f}"><canvas aria-label="3D-Animation: ${esc(u.name)}"></canvas><p class="wort" aria-hidden="true"></p><div class="film"><button data-a="film-seite" aria-label="Figur umdrehen">${sym('drehen', 's')}</button><button data-a="film-langsam" aria-pressed="false">Langsam</button><button data-a="film-an" aria-label="Animation anhalten oder abspielen">${sym('pause', 's')}</button></div></div>`
          : koerperKlein(u)
      }
      ${
        u.prim.length
          ? `<p class="legende" style="--f:${f}"><span><i></i>${muskelText(u)}</span>${
              u.sek.length
                ? `<span class="leise"><i style="opacity:.45"></i>hilft mit: ${u.sek.map(m => MUSKELN[m][0]).join(', ')}</span>`
                : ''
            }</p>`
          : ''
      }
      ${u.hinweis ? `<p style="margin-top:14px"><b>${esc(u.hinweis)}</b></p>` : ''}
      ${ktImBlatt(id)}
      ${
        E
          ? `<section class="block"><h2>So geht’s</h2><ol class="schritte">${punkteL([...E.aufbau, ...E.ablauf])}</ol><p class="leise">${esc(E.atmung)}</p></section><section class="block"><h2>Häufige Fehler</h2><ul class="fehler">${punkteL(E.fehler)}</ul></section>`
          : ''
      }
      ${
        u.ohne
          ? stufenTafel(u)
          : frei
            ? ''
            : `<section class="block"><h2>Gewichte am Gerät${orteAn() ? ` in ${esc(ortHeisst())}` : ''}</h2>${
                orteAn() && !S.aktiv
                  ? segment(
                      'ort-sicht',
                      ortJetzt(),
                      S.einst.orte.l.map(x => [x.id, esc(ortHeisst(x.id))])
                    )
                  : ''
              }<p class="leise" style="margin-bottom:12px">${ARTEN[u.art].text}. Danach richten sich die Vorschläge.</p><div class="stapel"><div class="paar">${zahlfeld(
                'Kleinstes Gewicht',
                'gew',
                g.min,
                `data-id="${id}" data-k="min" placeholder="${fmt(T.gewichte(u, { schritt: g.schritt }).min, 2)}"`
              )}${zahlfeld(
                'Höchstes Gewicht',
                'gew',
                g.max,
                `data-id="${id}" data-k="max" placeholder="offen"`
              )}</div><div class="paar">${zahlfeld(
                'Schritt in kg',
                'gew',
                g.schritt,
                `data-id="${id}" data-k="schritt" placeholder="${fmt(u.schritt, 2)}"`
              )}${zahlfeld(
                'Startgewicht',
                'gew',
                g.start,
                `data-id="${id}" data-k="start" placeholder="${l ? 'nicht nötig' : 'geschätzt'}"`
              )}</div>${feld(
                'Ungleiche Schritte? Alle Gewichte auflisten',
                'gew',
                (g.liste || []).map(x => fmt(x, 2)).join('  '),
                `data-id="${id}" data-k="liste" placeholder="z. B. 5  10  15  22,5  30" inputmode="text" autocomplete="off"`
              )}<p class="leise klein gewschau">${gewSchau(id)}</p></div></section>`
      }
      <section class="block">${feld(
        u.ohne ? 'Deine Notiz' : 'Deine Einstellung am Gerät',
        'unotiz',
        S.unotiz[id],
        `data-id="${id}" maxlength="80" placeholder="${u.ohne ? 'z. B. Stuhl an die Wand' : 'z. B. Sitz 4, Lehne 2'}"`
      )}</section>
      <section class="block"><h2>Verlauf</h2>${
        l
          ? `<p class="leise">Zuletzt ${L.relativ(l.datum)}: ${l.saetze.map(s => satzText(u, s)).join(', ')}</p><button class="knopf zwei kl auto" style="margin-top:10px" data-a="kraft" data-id="${esc(O.kennung(id, ortJetzt(), u, S.einst.orte))}">Kurve ansehen</button>`
          : '<p class="leise">Noch nicht trainiert.</p>'
      }</section>
      <div class="stapel block">${
        eigen ? `<button class="knopf zwei" data-a="blatt" data-w="uebneu" data-id="${id}">Bearbeiten</button>` : ''
      }${
        u.ohne
          ? ''
          : `<button class="knopf zwei" data-a="ger-kopie" data-id="${id}">Gerät kopieren</button>${
              orteAn() ? '' : '<p class="leise klein">Für dieselbe Maschine in einem anderen Studio, mit eigenen Gewichten.</p>'
            }`
      }<button class="knopf leer" data-a="ausblenden" data-id="${id}">${
        aus
          ? 'Wieder einblenden'
          : u.ohne
            ? 'Nicht mehr vorschlagen'
            : orteAn()
              ? `Gibt es in ${esc(ortHeisst())} nicht`
              : 'Gibt es in meinem Studio nicht'
      }</button></div>`,
      immer: () => filmStart(id),
    };
  },
  uebneu({ id, kopie }) {
    const u = (V.uneu ||= id
      ? { ...U(id) }
      : { name: '', art: 'ges', prim: [], sek: [], von: 8, bis: 12, pause: 120, schritt: 2.5, hinweis: '' });
    return {
      t: id ? 'Gerät bearbeiten' : kopie ? 'Gerät kopieren' : 'Eigenes Gerät',
      r: `${
        kopie ? '<p class="leise" style="margin-bottom:14px">Alles ist übernommen. Gewichte und Verlauf zählen ab jetzt getrennt.</p>' : ''
      }<div class="stapel">${feld('Name', 'uneu', u.name, 'data-k="name" maxlength="60" placeholder="So, wie es am Gerät steht"')}
      <div class="feld"><span>So wird das Gewicht notiert</span><div class="chips um">${Object.entries(ARTEN)
        .map(([k, a]) => chip('uneu', k, a.text, u.art === k, 'data-k="art"'))
        .join('')}</div></div>
      <div class="feld"><span>Hauptmuskeln</span><div class="chips um">${Object.entries(MUSKELN)
        .map(([k, [n]]) => chip('umuskel', k, n, u.prim.includes(k)))
        .join('')}</div></div>
      ${feld('Notiz zur Ausführung', 'uneu', u.hinweis, 'data-k="hinweis" maxlength="140"')}</div>`,
      f: '<button class="knopf" data-a="ueb-sichern">Gerät speichern</button>',
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  ggruppe: ({ w }) => {
    V.ggruppe = w;
    zeichne();
  },
  wgruppe: ({ w }) => {
    V.blatt.at(-1).g = w;
    blatt();
  },
  wmuskel: () => {
    delete V.blatt.at(-1).m;
    blatt();
  },
  /* Geräte */
  geraet: ({ id }) => oeffne('geraet', { id }),
  ausblenden: ({ id }) => {
    const alt = S.uaus,
      aus = alt.includes(id);
    S.uaus = aus ? alt.filter(x => x !== id) : [...alt, id];
    sichere('uaus');
    zu();
    zeichne();
    toast(aus ? 'Wieder in der Liste' : 'Ausgeblendet', () => {
      S.uaus = alt;
      sichere('uaus');
      neuzeichnen();
    });
  },
  uneu: ({ k, w }) => {
    V.uneu[k] = w;
    blatt();
  },
  umuskel: ({ w }) => {
    const l = V.uneu.prim;
    V.uneu.prim = l.includes(w) ? l.filter(x => x !== w) : [...l, w];
    blatt();
  },
  'ger-kopie': ({ id }) => {
    const { name, art, prim, sek, von, bis, pause, schritt, hinweis } = U(id),
      da = new Set([...UM.values()].map(u => u.name.toLowerCase())),
      kern = name.replace(/ \d+$/, '').slice(0, 56);
    let n = 2;
    while (da.has(`${kern} ${n}`.toLowerCase())) n++;
    V.uneu = {
      name: `${kern} ${n}`,
      art,
      prim: [...prim],
      sek: [...sek],
      von,
      bis,
      pause,
      schritt,
      hinweis: hinweis || '',
      wie: vorbild(id),
    };
    oeffne('uebneu', { kopie: id });
  },
  // Schritte und Höchstgewicht kommen mit, das Startgewicht nicht. Verlauf hat die Kopie noch keinen.
  'kopie-ok': () => {
    const u = V.uneu,
      von = V.blatt.at(-1).kopie,
      id = `ei-${neuId()}`,
      { start, ...g } = S.gew[von] || {};
    if ((u.art === 'cardio') !== (U(von).art === 'cardio') || (u.art === 'zeit') !== (U(von).art === 'zeit'))
      Object.assign(
        u,
        u.art === 'cardio'
          ? { von: 10, bis: 30, pause: 0, schritt: 0 }
          : u.art === 'zeit'
            ? { von: 30, bis: 60, schritt: 0 }
            : { von: 8, bis: 12, pause: 120, schritt: u.schritt || 2.5 }
      );
    if (!UEBUNGEN.some(x => x.id === u.wie)) delete u.wie;
    S.ueig = [...S.ueig, { ...u, id, gruppe: 'ei' }];
    if (Object.keys(g).length && u.art === U(von).art) {
      S.gew = { ...S.gew, [id]: structuredClone(g) };
      sichere('gew');
    }
    V.uneu = null;
    uebungenNeu();
    sichere('ueig');
    V.blatt.splice(-2);
    oeffne('geraet', { id });
    zeichne();
    toast(`${u.name} ist angelegt`, () => {
      S.ueig = S.ueig.filter(x => x.id !== id);
      const { [id]: weg, ...rest } = S.gew;
      S.gew = rest;
      uebungenNeu();
      sichere('ueig');
      sichere('gew');
      if (V.blatt.at(-1)?.id === id) zu();
      zeichne();
    });
  },
  'ueb-sichern': () => {
    const u = V.uneu;
    u.name = u.name.trim();
    if (!u.name) return toast('Gib dem Gerät einen Namen.');
    if (V.blatt.at(-1).kopie) return A['kopie-ok']();
    const alt = u.id && S.ueig.find(x => x.id === u.id),
      andere = ['cardio', 'zeit'],
      passend =
        u.art === 'cardio'
          ? { von: 10, bis: 30, pause: 0, schritt: 0 }
          : u.art === 'zeit'
            ? { von: 30, bis: 60, schritt: 0, ...(alt?.art === 'cardio' ? { pause: 120 } : {}) }
            : andere.includes(alt?.art)
              ? { von: 8, bis: 12, pause: 120, schritt: u.schritt > 0 ? u.schritt : 2.5 }
              : {};
    if (u.id) S.ueig = S.ueig.map(x => (x.id === u.id ? { ...u, ...(alt?.art !== u.art ? passend : {}) } : x));
    else S.ueig.push({ ...u, id: `ei-${neuId()}`, gruppe: 'ei', ...passend });
    V.uneu = null;
    uebungenNeu();
    sichere('ueig');
    zu();
    zeichne();
    toast(`${u.name} gespeichert`);
  },
  'gew-dazu': ({ id }) => {
    const neu = String(V.gewdazu || '')
      .split(/[;\s]+/)
      .filter(Boolean)
      .map(zahl);
    if (!neu.length || neu.some(x => !(x >= 0 && x <= 1000))) return toast('Trag ein Gewicht in kg ein, zum Beispiel 62,5.');
    const g = { ...(S.gew[id] || {}) },
      k = g.liste?.length ? 'liste' : 'dazu';
    g[k] = [...new Set([...(g[k] || []), ...neu.map(x => Math.round(x * 100) / 100)])].sort((a, b) => a - b).slice(0, 200);
    S.gew[id] = g;
    V.gewdazu = '';
    sichere('gew');
    // Was in den Sätzen steht, bleibt immer. Nur wo noch gar kein Gewicht steht, kommt ein einzelnes neues gleich hinein.
    const e = neu.length === 1 && !S.aktiv?.bearb && S.aktiv?.ueb.find((x, i) => x.id === id && i === V.offen),
      kg = neu[0],
      leer = e ? e.saetze.filter(s => !s.ok && s.kg == null) : [];
    if (leer.length) {
      leer.forEach(s => {
        s.kg = kg;
      });
      e.eig = 1;
      sichere('aktiv');
    }
    blatt(true);
    toast(
      neu.length > 1
        ? 'Gewichte hinzugefügt'
        : leer.length
          ? `${fmt(kg, 2)} kg hinzugefügt und eingetragen`
          : `${fmt(kg, 2)} kg hinzugefügt`
    );
  },
  'gew-raus': ({ id, w }) => {
    const g = { ...(S.gew[id] || {}) },
      k = g.liste?.length ? 'liste' : 'dazu';
    g[k] = (g[k] || []).filter(x => x !== Number(w));
    if (!g[k].length || (k === 'liste' && g[k].length < 2)) delete g[k];
    if (Object.keys(g).length) S.gew[id] = g;
    else delete S.gew[id];
    sichere('gew');
    blatt(true);
  },
  stackvoll: ({ n, w }) => {
    const id = S.aktiv.ueb[n].id,
      g = { ...(S.gew[id] || {}) };
    if (w === '') delete g.max;
    else g.max = Number(w);
    if (Object.keys(g).length) S.gew[id] = g;
    else delete S.gew[id];
    sichere('gew');
    aktivNeu(id);
    alleZu();
    zeichne();
    toast(w === '' ? 'Grenze entfernt' : 'Gemerkt. Ab jetzt steigen hier die Wiederholungen.');
  },
  'orte-fertig': () => {
    const o = S.einst.orte;
    if (orteAn() && !o.gefragt && bisherige().length) return oeffne('ortbisher');
    zu();
  },
  'ort-dazu': () => {
    const o = S.einst.orte;
    if (o.l.length < O.HOECHSTENS) o.l.push({ id: neuId(), n: '' });
    ortFertig();
    blatt();
    $$('[data-i=ortname]').at(-1)?.focus();
  },
  'ort-weg': async ({ id }) => {
    const o = S.einst.orte,
      n = bisherige().filter(w => O.vonW(w, o) === id).length;
    if (S.aktiv && O.vonW(S.aktiv, o) === id) return toast('Dort läuft gerade ein Training.');
    if (
      n &&
      !(await frage(
        `${ortHeisst(id)} entfernen?`,
        `${n === 1 ? 'Ein Training bleibt' : `${n} Trainings bleiben`} im Verlauf, zählt aber nicht mehr für Vorschläge.`.replace(
          /bleiben im Verlauf, zählt/,
          'bleiben im Verlauf, zählen'
        ),
        'Entfernen'
      ))
    )
      return;
    o.l = o.l.filter(x => x.id !== id);
    delete S.orte[id];
    if (o.jetzt === id) o.jetzt = O.stamm(o);
    await ortFertig();
    neuzeichnen();
  },
  'ort-ersatzweg': ({ id, w }) => {
    delete S.orte[id]?.ersatz[w];
    ortFertig();
    blatt();
  },
  // Alles an einem Standort: Der wird zum Stamm, dann gehören ihm auch die Gewichte, die schon eingestellt sind
  'ort-alles': async ({ w: id }) => {
    const o = S.einst.orte,
      alt = O.stamm(o),
      um = bisherige().filter(w => w.ort);
    if (id !== alt) {
      const x = O.raum(S.orte[id]),
        y = O.raum(S.orte[alt]);
      if (!Object.keys(x.gew).length) {
        o.l = [...o.l.filter(z => z.id === id), ...o.l.filter(z => z.id !== id)];
        for (const w of um) await sichereW((({ ort, ...z }) => z)(w));
        S.orte = { ...S.orte, [id]: { ...x, unotiz: {}, uaus: [] }, [alt]: y };
        STAMM.unotiz = { ...STAMM.unotiz, ...x.unotiz };
        if (S.aktiv && !S.aktiv.ort) S.aktiv.ort = id;
      } else for (const w of bisherige()) await sichereW({ ...w, ort: id });
    } else for (const w of um) await sichereW((({ ort, ...z }) => z)(w));
    o.gefragt = 1;
    o.jetzt = id;
    await ortFertig();
    ortZurueck();
    toast(`Alles bisherige zählt zu ${ortHeisst(id)}`);
  },
  'ort-w': ({ id, w: x }) => {
    const w = S.w.get(id),
      o = S.einst.orte;
    if (!w) return;
    const { ort, ...z } = w;
    sichereW(x === O.stamm(o) ? z : { ...z, ort: x });
    $$(`[data-a=ort-w][data-id="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.w === x));
  },
  'ortliste-ok': async () => {
    S.einst.orte.gefragt = 1;
    await ortFertig();
    if (V.blatt.at(-2)?.typ === 'ortbisher') V.blatt.pop();
    ortZurueck();
  },
  'ort-auf': ({ id, w }) => oeffne('ort', id ? { id2: id } : { laeuft: w === 'laeuft' }),
  'ort-nimm': async ({ w: id }) => {
    const p = V.blatt.at(-1),
      o = S.einst.orte;
    if (p.id2) {
      const w = S.w.get(p.id2),
        { ort, ...z } = w;
      await sichereW(id === O.stamm(o) ? z : { ...z, ort: id });
      zu();
      zeichne();
      return;
    }
    if (p.laeuft) {
      alleZu();
      return ortWechsel(id);
    }
    o.jetzt = id;
    momentumMerken(null);
    sichere('einst');
    V.blatt.pop();
    const f = V.ortWeiter;
    V.ortWeiter = null;
    await f?.();
    if (V.blatt.at(-1)?.typ !== 'form') blatt(true);
    zeichne();
  },
  'ort-sicht': ({ w }) => {
    S.einst.orte.jetzt = w;
    momentumMerken(null);
    sichere('einst');
    neuzeichnen();
  },
});

/* ---------- Woche umstellen ---------- */
// Phase oder Gerät geändert: Übungen ohne erledigten Satz im laufenden Training neu vorschlagen
// Neue Gewichte am Gerät: Der Vorschlag rechnet neu, aber was von Hand eingetragen wurde, bleibt stehen
function gewNeu(id) {
  sichere('gew');
  aktivNeu(id);
}

let gewUhr, notizUhr;

/* ==================== Aktionen ==================== */
Object.assign(I, {
  gsuche: v => {
    V.gsuche = v;
    $('#gliste').innerHTML = geraeteListe();
    figurBilder();
  },
  ortname: (v, { id }) => {
    const x = S.einst.orte.l.find(x => x.id === id);
    if (!x) return;
    x.n = v.slice(0, 30);
    clearTimeout(notizUhr);
    notizUhr = setTimeout(() => {
      momentumMerken(null);
      sichere('einst');
    }, 400);
  },
  gew: (v, { id, k }) => {
    const g = { ...(S.gew[id] || {}) },
      z = zahl(v);
    if (k === 'liste') {
      const l = v
        .split(/[;\s]+/)
        .map(zahl)
        .filter(x => x >= 0);
      if (l.length > 1) g.liste = l;
      else delete g.liste;
    } else if (z > 0 || (z === 0 && k !== 'schritt')) g[k] = z;
    else delete g[k];
    if (Object.keys(g).length) S.gew[id] = g;
    else delete S.gew[id];
    const sch = $('.gewschau');
    if (sch) sch.textContent = gewSchau(id);
    clearTimeout(gewUhr);
    gewUhr = setTimeout(() => gewNeu(id), 400);
  },
  gewdazu: v => {
    V.gewdazu = v;
  },
  unotiz: (v, { id }) => {
    if (v.trim()) S.unotiz[id] = v;
    else delete S.unotiz[id];
    clearTimeout(notizUhr);
    notizUhr = setTimeout(() => sichere('unotiz'), 400);
  },
  uneu: (v, { k }) => {
    V.uneu[k] = v;
  },
});

Object.assign(W, {
  orte: async el => {
    const o = (S.einst.orte ||= {
      an: false,
      l: [
        { id: neuId(), n: '' },
        { id: neuId(), n: '' },
      ],
      jetzt: null,
    });
    if (S.aktiv && !S.aktiv.ort) S.aktiv.ort = O.stamm(o);
    o.an = el.checked;
    o.jetzt ||= O.stamm(o);
    await ortFertig();
    neuzeichnen();
  },
});
export const ktKnopf = (e, i, weg = '') =>
  `<button class="ktest${weg}" data-a="kt" data-n="${i}">${sym('ziel')}<span><b>Krafttest ${e.kt?.s.length ? 'fortsetzen' : 'starten'}</b><small>Findet dein Gewicht, höchstens ${KT.SAETZE} kurze Sätze</small></span>${sym('weiter', 's')}</button>`;
function ktImBlatt(id) {
  const i = S.aktiv && V.training ? S.aktiv.ueb.findIndex(e => e.id === id && ktDa(e)) : -1;
  return i < 0 ? '' : ktKnopf(S.aktiv.ueb[i], i);
}

/* ==================== Ohne Geräte ==================== */
// Nach dem Gewicht fragt die App hier nur, wenn schon welches dran ist oder man es will
export const ohneKg = (u, e) => !!u.ohne && !e.mitkg && !e.saetze.some(s => s.kg > 0);
export const mitKgKnopf = (u, e, i) =>
  !u.ohne || !(u.schritt > 0 || u.art === 'zeit') || e.saetze.some(s => s.kg > 0)
    ? ''
    : `<button class="pslink mitkg" data-a="mitkg" data-n="${i}">${e.mitkg ? 'Doch ohne Gewicht' : 'Mit Zusatzgewicht'}</button>`;
// Nach dem ersten Satz ist der Knopf nur noch blass, damit die Sätze darunter nicht hochrutschen
export const stufenKnopf = (e, i) => {
  const id = stufeFuer(e, AB.offen(e)),
    acht = U(e.id).ohne?.acht;
  return (
    (acht && L.letztes(alleW(), e.id, S.aktiv.id) ? `<p class="klein" style="margin-top:8px"><b>Wichtig:</b> ${esc(acht)}</p>` : '') +
    (id
      ? `<button class="knopf zwei kl stufe" data-a="variante" data-n="${i}" ${e.saetze.some(s => s.ok) ? 'disabled' : ''}>${e.art === 'variante' ? 'Ab jetzt' : 'Lieber'} ${esc(U(id).name)}</button>`
      : '')
  );
};
function stufenTafel(u) {
  const z = (id, t, text) =>
    id
      ? `<li><button class="r" data-a="geraet" data-id="${id}">${fbild(id)}<span class="t">${esc(U(id).name)}<span>${t}</span></span>${sym('weiter', 's')}</button></li>`
      : text
        ? `<li class="r"><span class="t">${t}<span>${esc(text)}</span></span></li>`
        : '';
  return `<section class="block"><h2>Leichter oder schwerer</h2><ul class="liste">${z(u.ohne.tief, 'Leichter', u.ohne.weniger)}${z(
    u.ohne.hoch,
    'Schwerer',
    u.ohne.mehr?.replace(/ jetzt\b/, '')
  )}</ul></section>`;
}
// Im neuen Plan: warum viele Wiederholungen reichen und was ohne Geräte zu kurz kommt. Die Grenzen sind die gleichen wie in planer.js.
export function ohneGeraete(v, ziele, n, stufe) {
  const jung = JU.leicht(planAlter(), stufe),
    mind = k => {
      const i = ziele.findIndex(z => PL.ZIELE[z][1].includes(k));
      return i < 0 ? (n === 1 ? 2 : 4) : Math.min(jung ? PL.JUNG[stufe].mind : 99, n === 1 ? 4 : n === 2 && i ? 8 : 10);
    },
    kurz = Object.keys(v)
      .filter(k => v[k] < mind(k))
      .map(k => PL.TEILE[k][0]);
  return `<section class="block"><h2>Ohne Geräte</h2><div class="stapel">${
    kurz.length
      ? `<div class="hinweis warn">Zu kurz ${kurz.length === 1 ? 'kommt' : 'kommen'} in diesem Plan: ${kurz.join(', ')}.</div>`
      : ''
  }<p>Muskeln wachsen auch mit vielen Wiederholungen, etwa 10 bis 30 pro Satz. Hör erst auf, wenn nur noch wenige gehen. Für die reine Kraft sind schwere Gewichte besser.</p><p>Schaffst du überall die meisten Wiederholungen, schlägt dir die App eine schwerere Übung vor.</p>
    <p>Rücken und Bizeps sind so am schwierigsten zu treffen, die seitliche Schulter geht kaum. Am meisten hilft Rudern unter einem schweren, festen Tisch. Hast du keinen, tausch es gegen Rudern im Türrahmen.</p><a class="quelle leise klein" href="https://pubmed.ncbi.nlm.nih.gov/33433148/" target="_blank" rel="noopener noreferrer">Lopez und andere 2021: Leichte und schwere Gewichte im Vergleich</a></div></section>`;
}
/* Schnell für unterwegs: ganzer Körper, der eigene Plan bleibt dabei, wie er ist */
export const schnellListe = datum =>
  PL.schnell(UM, { aus: S.uaus, zuletzt: id => L.letztes(alleW(), id)?.datum, rat: p => vorschlagFuer(p, null, datum).art });
export function ohneZuerst(datum, tage) {
  const l = schnellListe(datum),
    z = l.length
      ? [
          zeileKnopf(
            'ohne-start',
            'Ohne Geräte, ganzer Körper',
            `${mehrzahl(l.length, 'Übung', 'Übungen')}${dauerText(l, ', ')}`,
            `data-d="${datum}"`
          ),
        ]
      : [];
  return PS.am(S.pausen, datum) ? [...z, ...tage] : [...tage, ...z];
}

Object.assign(A, {
  mitkg: ({ n }) => {
    const e = S.aktiv.ueb[n];
    if (e.mitkg) delete e.mitkg;
    else e.mitkg = 1;
    sichere('aktiv');
    zeichne();
  },
  // Heute und im Plan zur schwereren oder leichteren Übung wechseln
  variante: ({ n }) => {
    const a = S.aktiv,
      e = a.ueb[n],
      id = stufeFuer(e);
    if (!id) return;
    const u = U(id),
      basis = { id, s: e.s, von: u.von, bis: u.bis, p: e.p },
      l = planTag(a.tag)?.ueb,
      i = l ? l.findIndex(x => x.id === e.id) : -1,
      alt = l?.[i],
      drin = i >= 0 && !l.some(x => x.id === id),
      neu = { ...basis, ...SS.mit(alt) }; // Der Supersatz bleibt, heute und im Plan
    a.ueb[n] = neueUebung(id, { ...basis, ...SS.mit(e) });
    sichere('aktiv');
    if (drin) {
      l[i] = neu;
      sichere('plan');
    }
    zeichne();
    toast(drin ? `Auch im Plan getauscht: ${u.name}` : `Heute: ${u.name}`, () => {
      if (S.aktiv === a) {
        a.ueb[a.ueb.findIndex(x => x.id === id)] = e;
        sichere('aktiv');
      }
      if (drin && l.includes(neu)) {
        l[l.indexOf(neu)] = alt;
        sichere('plan');
      }
      zeichne();
    });
  },
});
