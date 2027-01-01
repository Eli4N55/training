// Rezepte, eigene Zeiten für Mahlzeiten und auswärts essen
import * as L from './logik.js';
import * as NW from './naehrwerte.js';
import * as AW from './auswaerts.js';
import * as MA from './mahlzeit.js';
import { iso, fmt, zahl, $, esc, neuId, sym, mehrzahl, S, V, BL, A, I, W } from './zustand.js';
import { BLS, sichere, sichereF, toast, ohneKcal } from './daten.js';
import { segment, chip, feld, MZ, mzJetzt } from './bausteine.js';
import { tellerSumme, essenLaden } from './tageswerte.js';
import { zeichne, blatt, oeffne, zu, alleZu, neuzeichnen } from './zeichnen.js';
import { eintragen, essenTag, mzTeile, porText } from './lebensmittel.js';
import { coachText } from './seite-coach.js';

Object.assign(A, {
  'mz-merken': ({ w }) => {
    const n = ($('[data-i=mzname]').value || '').trim(),
      t = mzTeile(w);
    if (!n) return toast('Gib der Mahlzeit einen Namen.');
    if (!t.length) return zu();
    const { por } = V.blatt.at(-1);
    zu();
    mahlSetzen({ id: neuId(), n, t, por });
  },
  'mahl-dazu': ({ id }) => {
    const m = S.mahl.find(x => x.id === id),
      { mz } = V.blatt.at(-1);
    if (!m) return;
    return MA.porVon(m) > 1 ? oeffne('mport', { id, mz, k: 1 }) : mahlEintragen(m, mz);
  },
});

/* ==================== Auswärts essen ==================== */
// Unter 16 stehen Bier und Wein nicht in der Liste
const awRund = x => Math.round(x / 10) * 10,
  awAlk = () => !(S.einst.person?.alter < 16),
  awKcal = l => L.addiere(l.map(x => L.naehr(x.p, x.g))).kcal,
  awName = p =>
    p.wahl
      .map(x => AW.GERICHTE[x.i].n.split(' oder ')[0])
      .join(' und ')
      .slice(0, 50);
const awCa = (m, z) => (z.of ? AW.OFFIZIELL : z.et ? 0 : m.ca);
export const awTeller = m => m.d.map(z => ({ kcal: L.naehr(z.tab && z.bls ? z.bls.p : z.p, z.g).kcal, ca: awCa(m, z) }));
export const awSpanne = l => {
  const s = ohneKcal() ? null : AW.spanne(l);
  return s
    ? `<p class="awspanne"><b>Etwa ${fmt(awRund(s.kcal))} kcal</b><br>Eher zwischen ${fmt(s.von)} und ${fmt(s.bis)}. Ohne Waage geht es nicht genauer.</p>`
    : '';
};
// Unter „Teller prüfen“ und bei den angetippten Gerichten: Name, merken und auf Wunsch alles als ein Eintrag
const awSchalter = (i, t, u, an) =>
  `<label class="schalter"><span>${t}${u ? `<br><small class="leise">${u}</small>` : ''}</span><input type="checkbox" data-i="${i}" ${an ? 'checked' : ''}></label>`;
export const awMerk = (o, name, mehrere) =>
  `<div class="awmerk">${mehrere ? awSchalter('aweins', 'Als ein Eintrag ins Tagebuch', '', o.eins) : ''}${awSchalter(
    'awmerk',
    'Fürs nächste Mal merken',
    'Steht dann bei „Auswärts gegessen“ ganz oben',
    o.merk
  )}${
    o.merk || (o.eins && mehrere)
      ? feld('Name', 'awname', name, 'maxlength="50" autocomplete="off" placeholder="z. B. Döner am Bahnhof"')
      : ''
  }</div>`;
// Neu zeichnen, aber mit Tastatur und Vorlesen auf demselben Knopf bleiben
export const awNeu = el => {
  const { a, i, w } = el.dataset,
    da = el === document.activeElement;
  blatt();
  if (da) $(`#blatt ${i ? `[data-i="${i}"]` : `[data-a="${a}"]`}${w ? `[data-w="${w}"]` : ''}`)?.focus({ preventScroll: true });
};
const awOrt = () => (V.blatt.at(-1)?.typ === 'vorschau' ? V.imp : V.aw);
function awMerken(o, n, l) {
  if (!o.merk) return false;
  const alt = S.mahl;
  S.mahl = [...alt.filter(m => m.n !== n), { id: neuId(), n, t: l, aw: 1 }];
  sichere('mahl');
  return alt;
} // der alte Stand, falls es schon etwas mit diesem Namen gab

async function awEintragen(l, mz, was, gemerkt) {
  const d = essenTag(),
    vor = [...(S.f.get(d) || [])],
    oben = V.tab !== 'essen',
    bleib = V.tab === 'heute' && V.blatt.some(x => x.typ === 'auswaerts');
  await eintragen(d, mz, l);
  V.aw = null;
  alleZu();
  if (!bleib) {
    V.tab = 'essen';
    V.essen = 'tagebuch';
    V.etag = d;
  }
  zeichne(oben && !bleib);
  toast(`${was} eingetragen${gemerkt ? ' und gemerkt' : ''}`, () => {
    S.f.set(d, vor);
    sichereF(d);
    if (gemerkt) {
      S.mahl = gemerkt;
      sichere('mahl');
    }
    zeichne();
  });
}
// Was der Datenblock zusätzlich mitbringt. Von hier geöffnet gilt die Mahlzeit, die schon gewählt war.
export const awImp = (o, d) => {
  const b = AW.ausBlock(
    o,
    V.blatt.some(x => x.typ === 'coach' && x.gesamt > 0)
  );
  return {
    ...b,
    eins: !!b.name && d.length > 1,
    merk: false,
    weg: Math.max(0, Math.min(40, o.zutaten.length) - d.length),
    mz: V.blatt.find(x => x.typ === 'auswaerts')?.mz || mzJetzt(),
  };
};
export async function tellerEintragen(m) {
  const n = (m.name || '').trim(),
    eins = m.eins && m.d.length > 1;
  if ((eins || m.merk) && !n) return toast('Gib dem Gericht einen Namen.');
  let l = m.d
    .filter(z => z.g > 0)
    .map(z => {
      const ca = awCa(m, z);
      return {
        n: z.n,
        marke: '',
        q: z.tab ? 'bls' : 'claude',
        ref: z.tab ? z.bls.c : '',
        eh: 'g',
        g: z.g,
        p: NW.fuerEintrag(z.tab ? z.bls.p : z.p),
        ...(ca ? { ca } : {}),
      };
    });
  if (!l.length) return toast('Trag bei mindestens einer Zutat Gramm ein.');
  if (eins) {
    const t = awTeller(m),
      k = t.reduce((a, x) => a + x.kcal, 0);
    l = [AW.alsEins(n, l, k ? Math.round(t.reduce((a, x) => a + x.kcal * x.ca, 0) / k) : m.ca)];
  }
  await awEintragen(l, m.mz, n || 'Teller', awMerken(m, n, l));
}
function awListe(p) {
  const gem = S.mahl
      .filter(m => m.aw)
      .slice(-8)
      .reverse(),
    gruppe = (t, l) => (l.length ? `<h3>${t}</h3><div class="chips um">${l.join('')}</div>` : '');
  return `<p class="leise">Tipp an, was es war. Wie groß es war, wählst du danach.</p>${gruppe(
    'Gemerkt',
    gem.map(
      m =>
        `<button class="chip" data-a="mahl-dazu" data-id="${m.id}">${esc(m.n)}${
          ohneKcal()
            ? ''
            : `<small>${
                m.t.some(x => x.ca) ? `etwa ${fmt(awRund(awKcal(MA.anteil(m))))}` : fmt(awKcal(MA.anteil(m)))
              } kcal${MA.porVon(m) > 1 ? ' je Portion' : ''}</small>`
        }</button>`
    )
  )}
    ${AW.GRUPPEN.map((t, j) =>
      gruppe(
        t,
        AW.GERICHTE.flatMap((g, i) =>
          g.gruppe === j && (!g.alk || awAlk())
            ? [
                chip(
                  'aw-dazu',
                  i,
                  g.n,
                  p.wahl.some(x => x.i === i)
                ),
              ]
            : []
        )
      )
    ).join('')}
    <div class="hinweis" style="margin-top:22px">Nicht dabei? Beschreib es kurz, dann schätzt eine KI.<button class="knopf zwei kl" data-a="aw-teil" data-w="text">Beschreiben</button></div>
    <details class="squellen" style="margin-top:14px"><summary>Woher die Zahlen kommen</summary><p>Die Nährwerte kommen aus dem Bundeslebensmittelschlüssel, manche Gerichte sind aus mehreren Einträgen zusammengesetzt. Die Portionen sind übliche Größen und nicht nachgewogen. Dein Teller kann größer oder fetter sein, darum zeigt die App ${AW.VORGABE} % Spielraum nach oben und unten.</p><p style="margin-top:8px">Auch KI trifft eine einzelne Mahlzeit nicht genau. In einer Studie mit 802 abgewogenen Mahlzeiten lag sie im Schnitt 17 bis 25 % daneben, und das mit Fotos vor und nach dem Essen. Die Studie ist neu und noch nicht von anderen Fachleuten geprüft.</p><ul><li><a href="https://arxiv.org/pdf/2610.26538" target="_blank" rel="noopener noreferrer">Li 2026: Small Average Error, Wide Individual Error</a></li></ul></details>`;
}
const awGroesse = x => {
  const g = AW.GERICHTE[x.i];
  return `${g.n}${x.s === g.std ? '' : `, ${g.st[x.s].n}`}`;
};
const awKennt = p => {
  const l = AW.erkannt(p.wunsch, awAlk());
  return l.length
    ? `<div class="hinweis" style="margin-top:10px">Das geht auch ohne KI:<br>${l
        .map(x => `<span class="marke">${awGroesse(x)}</span>`)
        .join(' ')}<button class="knopf zwei kl" data-a="aw-direkt">Aus der Liste nehmen</button></div>`
    : '';
};
function awText(p) {
  const { gr, foto } = p.gesamt;
  return `<label class="feld"><span>Was gab es?</span><textarea data-i="awtext" rows="3" maxlength="1000" placeholder="z. B. Döner mit allem und eine große Cola">${esc(p.wunsch)}</textarea></label><div id="awkennt" aria-live="polite">${awKennt(p)}</div>
    <div class="feld" style="margin-top:14px"><span>Wie groß war die Portion?</span>${segment('aw-port', gr, AW.PORTION)}</div>${awSchalter(
      'awfoto',
      'Foto habe ich auch',
      'Ist etwas übrig, mach auch davon eins',
      foto
    )}
    <p style="margin:16px 0 14px">Das macht eine KI-App deiner Wahl. Du kopierst den Text dorthin und die Antwort wieder zurück.</p>
    <ol class="schritte"><li><button class="knopf" data-a="aw-kopieren">Text kopieren</button>${
      navigator.share
        ? '<button class="knopf leer kl" style="margin-top:8px;width:100%" data-a="aw-teilen">Oder direkt teilen</button>'
        : ''
    }</li><li>Öffne deine KI-App, füge den Text ein${foto ? ' und das Foto dazu' : ''} und schick alles ab.</li><li>Kopiere die ganze Antwort und komm zurück.<button class="knopf zwei" style="margin-top:8px" data-a="aw-einfuegen">Antwort einfügen</button></li></ol>
    <details class="squellen"><summary>Das wird kopiert</summary><div class="vorschau" id="ctext" tabindex="0">${esc(coachText(p.art, p.wunsch, p.gesamt))}</div></details>`;
}

Object.assign(BL, {
  auswaerts: p => ({
    t: 'Auswärts gegessen',
    r: `${segment('aw-teil', p.teil, [
      ['liste', 'Antippen'],
      ['text', 'Beschreiben'],
    ])}<div class="aw">${p.teil === 'text' ? awText(p) : BLS.size ? awListe(p) : '<p class="leise">Lebensmittelliste wird geladen …</p>'}</div>`,
    f:
      p.teil !== 'text' && p.wahl.length
        ? `<button class="knopf" data-a="aw-weiter">Weiter mit ${
            p.wahl.length === 1 ? esc(AW.GERICHTE[p.wahl[0].i].n) : `${p.wahl.length} Sachen`
          }</button>`
        : '',
    nach: () => {
      if (!BLS.size)
        essenLaden().then(() => {
          if (BLS.size && V.blatt.at(-1) === p) blatt();
        });
    },
  }),
  // Angetippte Gerichte: Größe wählen, etwas dazu, eintragen
  awahl() {
    const p = V.aw,
      l = p.wahl.map(x => ({ ...x, g: AW.GERICHTE[x.i], e: AW.alsEintrag(AW.GERICHTE[x.i], x.s, BLS) })),
      s = L.addiere(l.map(x => L.naehr(x.e.p, x.e.g))),
      dazu = AW.DAZU.filter(i => !p.wahl.some(x => x.i === i) && (!AW.GERICHTE[i].alk || awAlk()));
    return {
      t: 'Wie groß war es?',
      r: `${l
        .map(
          (x, j) =>
            `<section class="awteil"><div class="zeile"><div><h3>${x.g.n}</h3><p class="leise klein">${fmt(x.e.g)} ${x.e.eh}${
              ohneKcal() ? '' : `, ${x.g.ca ? `etwa ${fmt(awRund(awKcal([x.e])))}` : fmt(awKcal([x.e]))} kcal`
            }${x.g.teile.length > 1 ? `<br>${AW.woraus(x.g, x.s)}` : ''}</p></div><button class="rund" data-a="aw-weg" data-n="${j}" aria-label="${x.g.n} entfernen">${sym('kreuz', 's')}</button></div><div role="group" aria-label="Größe von ${x.g.n}">${segment(
              'aw-gr',
              `${j}-${x.s}`,
              x.g.st.map((y, k) => [`${j}-${k}`, y.n])
            )}</div></section>`
        )
        .join('')}
      <div class="chips um" role="group" aria-label="Noch etwas dazu">${dazu
        .map(i => `<button class="chip" data-a="aw-dazu" data-w="${i}">+ ${AW.GERICHTE[i].n}</button>`)
        .join('')}<button class="chip" data-a="zu">+ Etwas anderes</button></div>
      ${awSpanne(l.map(x => ({ kcal: awKcal([x.e]), ca: x.g.ca })))}<div class="vier" style="margin:16px 0 20px" id="awsumme">${tellerSumme(
        { ...s, kcal: l.some(x => x.g.ca) ? awRund(s.kcal) : s.kcal }
      )}</div><div class="chips um">${Object.entries(MZ)
        .map(([k, t]) => chip('aw-mz', k, t, p.mz === k))
        .join('')}</div>${awMerk(p, p.name ?? awName(p))}`,
      f: '<button class="knopf" data-a="aw-ok">Eintragen</button>',
    };
  },
});

Object.assign(A, {
  // Die letzte Beschreibung bleibt stehen, falls man zwischendurch alles zumacht
  auswaerts: ({ w, t }) => {
    if (V.tab !== 'essen') V.etag = iso();
    const v = V.aw || {};
    oeffne('auswaerts', {
      art: 'auswaerts',
      teil: t || v.teil || 'liste',
      wunsch: v.wunsch || '',
      gesamt: v.gesamt || { gr: 0, foto: false },
      wahl: [],
      name: null,
      merk: false,
      mz: w || V.blatt.at(-1)?.mz || mzJetzt(),
    });
    V.aw = V.blatt.at(-1);
  },
  'aw-teil': ({ w }) => {
    V.aw.teil = w;
    V.aw.y = 0;
    blatt(true);
    if (w === 'text' && !V.aw.wunsch) $('[data-i=awtext]').focus();
  },
  'aw-dazu': ({ w }) => {
    const i = Number(w),
      p = V.aw;
    if (!p.wahl.some(x => x.i === i)) p.wahl.push({ i, s: AW.GERICHTE[i].std });
    if (V.blatt.at(-1).typ === 'awahl') blatt();
    else oeffne('awahl');
  },
  'aw-weiter': () => oeffne('awahl'),
  'aw-direkt': async () => {
    await essenLaden();
    if (!BLS.size) return;
    V.aw.wahl = AW.erkannt(V.aw.wunsch, awAlk());
    if (V.aw.wahl.length) oeffne('awahl');
  },
  'aw-gr': ({ w }, el) => {
    const [j, s] = w.split('-').map(Number);
    V.aw.wahl[j].s = s;
    awNeu(el);
  },
  'aw-mz': ({ w }, el) => {
    V.aw.mz = w;
    awNeu(el);
  },
  'aw-weg': ({ n }) => {
    V.aw.wahl.splice(n, 1);
    if (V.aw.wahl.length) blatt();
    else zu();
  },
  'aw-ok': async () => {
    const p = V.aw,
      n = (p?.name ?? (p ? awName(p) : '')).trim();
    if (!p?.wahl.length) return;
    if (p.merk && !n) return toast('Gib dem Gericht einen Namen.');
    const l = p.wahl.map(x => AW.alsEintrag(AW.GERICHTE[x.i], x.s, BLS)),
      was = l.length > 1 ? `${l.length} Sachen` : l[0].n;
    p.wahl = [];
    await awEintragen(l, p.mz, was, awMerken(p, n, l)); // Gleich geleert, damit ein zweiter Tipp nichts doppelt einträgt
  },
  'aw-port': ({ w }, el) => {
    V.aw.gesamt = { ...V.aw.gesamt, gr: Number(w) };
    awNeu(el);
  },
  'aw-kopieren': () => {
    const p = V.aw;
    if (!p.wunsch.trim() && !p.gesamt.foto) {
      $('[data-i=awtext]').focus();
      return toast('Schreib kurz auf, was es gab.');
    }
    return A['c-kopieren']();
  },
  'aw-teilen': () => {
    const p = V.aw;
    if (!p.wunsch.trim() && !p.gesamt.foto) return toast('Schreib kurz auf, was es gab.');
    return A['c-teilen']();
  },
  'aw-einfuegen': () => {
    oeffne('einfuegen');
    return A.ablage();
  },
});

Object.assign(I, {
  awtext: v => {
    const p = V.aw;
    p.wunsch = v;
    $('#ctext').textContent = coachText(p.art, v, p.gesamt);
    const k = awKennt(p),
      o = $('#awkennt');
    if (o.innerHTML !== k) o.innerHTML = k;
  },
  awname: v => {
    awOrt().name = v;
  },
});

Object.assign(W, {
  awfoto: el => {
    V.aw.gesamt = { ...V.aw.gesamt, foto: el.checked };
    awNeu(el);
  },
  awmerk: el => {
    awOrt().merk = el.checked;
    awNeu(el);
  },
  aweins: el => {
    awOrt().eins = el.checked;
    awNeu(el);
  },
});

/* ==================== Rezepte, Rest des Tages, eigene Zeiten ==================== */
// Gleicher Name oder gleiche Nummer wird ersetzt und bleibt an seinem Platz
function mahlSetzen(m) {
  const alt = S.mahl,
    neu = m.por > 1 ? m : MA.ohnePor(m),
    i = alt.findIndex(x => x.id === m.id),
    j = i < 0 ? alt.findIndex(x => x.n === m.n) : i;
  S.mahl = j < 0 ? [...alt, neu] : alt.flatMap((x, k) => (k === j ? [neu] : x.n === m.n ? [] : [x]));
  sichere('mahl');
  toast(`${m.n} gespeichert`, () => {
    S.mahl = alt;
    sichere('mahl');
    neuzeichnen();
  });
}
async function mahlEintragen(m, mz, k = 1) {
  const d = essenTag(),
    vor = [...(S.f.get(d) || [])];
  await eintragen(d, mz, MA.anteil(m, k));
  alleZu();
  zeichne();
  toast(`${m.n}${MA.porVon(m) > 1 ? `, ${k === 0.5 ? 'halbe Portion' : mehrzahl(k, 'Portion', 'Portionen')}` : ''} eingetragen`, () => {
    S.f.set(d, vor);
    sichereF(d);
    zeichne();
  });
}
// V.rez: das Rezept, das gerade offen ist. Gespeichert wird erst mit dem Knopf.
const rezInfo = () => {
  const r = V.rez;
  return r.t.length ? `<div class="vier">${tellerSumme(MA.summeVon(MA.anteil(r)))}</div>` : '<p class="leise">Noch keine Zutaten.</p>';
};
function rezNeu() {
  const o = $('#rezinfo');
  if (o) o.innerHTML = rezInfo();
}
export function rezWeg() {
  const r = V.rez;
  V.rez = null;
  if (r?.neu)
    toast('Rezept nicht gespeichert', () => {
      V.rez = r;
      oeffne('rezept');
    });
}
export const mzabStand = () => {
  const z = S.einst.mzab || MA.ZEITEN0;
  return `Mittag ab ${MA.zeitText(z.mittag)}, Snacks ab ${MA.zeitText(z.snack)}, Abend ab ${MA.zeitText(z.abend)}`;
};
function mzabSetzen(z, t) {
  const alt = S.einst.mzab,
    setze = x => {
      S.einst.mzab = x;
      sichere('einst');
      V.mzt = null;
      neuzeichnen();
    };
  if (V.blatt.at(-1)?.typ === 'mzzeiten') V.blatt.pop();
  setze(z);
  toast(t, () => setze(alt));
}

Object.assign(BL, {
  rezept() {
    const r = (V.rez ||= { n: '', por: 1, t: [] });
    return {
      t: r.id ? 'Mahlzeit ändern' : 'Rezept anlegen',
      r: `<div class="stapel">${feld('Name', 'rezn', r.n, 'maxlength="50" autocomplete="off" placeholder="z. B. Chili für die Woche"')}
      <section><h3>Zutaten für das ganze Rezept</h3>${
        r.t.length
          ? `<ul class="liste rezl">${r.t
              .map(
                (x, i) =>
                  `<li><span class="t">${esc(x.n)}${
                    x.marke ? `<small class="leise">${esc(x.marke)}</small>` : ''
                  }</span><input data-i="rezg" data-n="${i}" inputmode="decimal" autocomplete="off" value="${fmt(x.g, 1).replace(/\./g, '')}" aria-label="Menge ${esc(x.n)} in ${x.eh === 'ml' ? 'Milliliter' : 'Gramm'}"><span class="leise">${esc(x.eh || 'g')}</span><button class="rund" data-a="rez-raus" data-n="${i}" aria-label="${esc(x.n)} entfernen">${sym('kreuz', 's')}</button></li>`
              )
              .join('')}</ul>`
          : ''
      }<button class="knopf zwei kl" style="margin-top:12px" data-a="rez-dazu">${sym('plus', 's')}Zutat hinzufügen</button></section>
      <div class="zeile porz"><span>Für wie viele Portionen ist das?</span><div class="steller"><button data-a="por" data-r="-1" aria-label="Eine Portion weniger">${sym('minus')}</button><b id="porn" aria-live="polite">${r.por}</b><button data-a="por" data-r="1" aria-label="Eine Portion mehr">${sym('plus')}</button></div></div>
      <section><h3>In einer Portion</h3><div id="rezinfo" style="margin-top:8px">${rezInfo()}</div></section>${
        r.id ? '<button class="knopf weg" data-a="rez-weg">Mahlzeit löschen</button>' : ''
      }</div>`,
      f: `<button class="knopf" data-a="rez-ok">${r.id ? 'Änderung speichern' : 'Rezept speichern'}</button>`,
    };
  },
  mport(p) {
    const m = S.mahl.find(x => x.id === p.id);
    if (!m) return { t: 'Portionen', r: '<p>Diese Mahlzeit gibt es nicht mehr.</p>' };
    const n = MA.porVon(m);
    return {
      t: m.n,
      r: `<p class="leise">Das Rezept ist für ${n} Portionen. Wie viel hast du gegessen?</p><div class="chips um" style="margin:12px 0 16px">${MA.auswahl(
        n
      )
        .map(k =>
          chip(
            'mport-k',
            k,
            `${k === 0.5 ? 'Halbe Portion' : mehrzahl(k, 'Portion', 'Portionen')}${k === n ? '<small>alles</small>' : ''}`,
            p.k === k
          )
        )
        .join('')}</div><div class="vier">${tellerSumme(MA.summeVon(MA.anteil(m, p.k)))}</div>
      <p class="leise klein" style="margin:14px 0">${MA.anteil(m, p.k)
        .map(x => `<span class="ganz">${fmt(x.g, x.g < 10 ? 1 : 0)} ${esc(x.eh || 'g')}</span> ${esc(x.n)}`)
        .join(', ')}</p><div class="chips um">${Object.entries(MZ)
        .map(([k, t]) => chip('mport-mz', k, t, p.mz === k))
        .join('')}</div>`,
      f: '<button class="knopf" data-a="mport-ok">Eintragen</button>',
    };
  },
  mzzeiten() {
    const z = (V.mzt ||= Object.fromEntries(Object.entries(S.einst.mzab || MA.ZEITEN0).map(([k, m]) => [k, MA.zeitText(m)])));
    return {
      t: 'Zeiten für Mahlzeiten',
      r: `<div class="stapel"><p class="leise">Beim Eintragen wählt die App die Mahlzeit nach der Uhrzeit. Stell hier ein, ab wann welche gilt.</p>${Object.keys(
        MA.ZEITEN0
      )
        .map(
          k => `<label class="zeile mzab"><span>${MZ[k]} ab</span><input type="time" data-i="mzab" data-k="${k}" value="${z[k]}"></label>`
        )
        .join(
          ''
        )}<p class="leise klein">Bei Nachtschicht geht auch Frühstück ab 15:00 und Abendessen ab 03:00. Ein neuer Tag beginnt im Tagebuch weiter um Mitternacht.</p>${
        S.einst.mzab ? '<button class="knopf zwei" data-a="mzab-null">Übliche Zeiten nehmen</button>' : ''
      }</div>`,
      f: '<button class="knopf" data-a="mzab-ok">Speichern</button>',
    };
  },
});

Object.assign(A, {
  por: ({ r }) => {
    const p = V.blatt.at(-1),
      rez = p.typ === 'rezept',
      o = rez ? V.rez : p;
    o.por = MA.porOk(o.por + Number(r));
    $('#porn').textContent = o.por;
    if (rez) {
      o.neu = true;
      rezNeu();
    } else $('#porinfo').textContent = porText(mzTeile(p.mz), o.por);
  },
  'rez-neu': () => {
    V.rez = null;
    oeffne('rezept');
  },
  'rez-auf': ({ id }) => {
    const m = S.mahl.find(x => x.id === id);
    if (!m) return;
    V.rez = { id, n: m.n, por: MA.porVon(m), t: m.t.map(x => ({ ...x })) };
    oeffne('rezept');
  },
  'rez-dazu': () => {
    oeffne('suche', { rez: true, mz: mzJetzt() });
    $('[data-i=esuche]').focus();
  },
  'rez-raus': ({ n }) => {
    const r = V.rez,
      alt = [...r.t],
      [x] = r.t.splice(n, 1);
    r.neu = true;
    blatt();
    toast(`${x.n} entfernt`, () => {
      if (V.rez !== r) return;
      r.t = alt;
      if (V.blatt.at(-1)?.typ === 'rezept') blatt();
    });
  },
  'rez-ok': () => {
    const r = V.rez,
      n = r.n.trim();
    if (!n) return toast('Gib dem Rezept einen Namen.');
    if (!r.t.length) return toast('Nimm mindestens eine Zutat dazu.');
    if (r.t.some(x => !(x.g > 0))) return toast('Trag bei jeder Zutat eine Menge ein.');
    V.rez = null;
    zu();
    mahlSetzen({ ...S.mahl.find(m => m.id === r.id), id: r.id || neuId(), n, t: r.t, por: r.por });
    blatt();
  },
  'rez-weg': () => {
    const alt = S.mahl,
      { id, n } = V.rez;
    V.rez = null;
    S.mahl = alt.filter(x => x.id !== id);
    sichere('mahl');
    zu();
    toast(`${n} gelöscht`, () => {
      S.mahl = alt;
      sichere('mahl');
      neuzeichnen();
    });
  },
  'mport-k': ({ w }, el) => {
    V.blatt.at(-1).k = Number(w);
    awNeu(el);
  },
  'mport-mz': ({ w }, el) => {
    V.blatt.at(-1).mz = w;
    awNeu(el);
  },
  'mport-ok': () => {
    const p = V.blatt.at(-1),
      m = S.mahl.find(x => x.id === p.id);
    return m ? mahlEintragen(m, p.mz, p.k) : zu();
  },
  'rest-dazu': async ({ n }) => {
    const x = V.rest?.[n],
      d = iso(),
      mz = mzJetzt();
    if (!x) return;
    const m = x.mahl && S.mahl.find(y => y.id === x.mahl),
      vor = [...(S.f.get(d) || [])];
    const { id, t, mz: _, pn, tage, ...e } = x.x || {};
    await eintragen(d, mz, m ? MA.anteil(m) : [{ ...e, g: x.g }]);
    zeichne();
    toast(`${x.n} bei ${MZ[mz]} eingetragen`, () => {
      S.f.set(d, vor);
      sichereF(d);
      zeichne();
    });
  },
  'mzab-ok': () => {
    const z = Object.fromEntries(Object.entries(V.mzt).map(([k, t]) => [k, MA.zeitZahl(t)])),
      f = MA.zeitenFehler(z);
    if (f) return toast(f);
    mzabSetzen(MA.zeitenPruefe(z), 'Zeiten gespeichert');
  },
  'mzab-null': () => mzabSetzen(undefined, 'Es gelten wieder die üblichen Zeiten'),
});

Object.assign(I, {
  rezn: v => {
    V.rez.n = v;
    V.rez.neu = true;
  },
  rezg: (v, { n }) => {
    const g = L.zahlGross(v);
    V.rez.t[n].g = g > 0 && g <= 20000 ? g : 0;
    V.rez.neu = true;
    rezNeu();
  },
  mzab: (v, { k }) => {
    V.mzt[k] = v;
  },
});
