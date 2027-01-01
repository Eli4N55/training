// Urlaub, Pause und Krankheit. Gerechnet wird in pause.js.
import * as L from './logik.js';
import * as B from './bild.js';
import * as PS from './pause.js';
import { iso, $, $$, esc, neuId, sym, S, V, BL, A, I } from './zustand.js';
import { toast } from './daten.js';
import { chip, feld, liste, zeileKnopf } from './bausteine.js';
import { phaseAm, pausenSetzen } from './vorschlag.js';
import { zeichne, blatt, oeffne, zu, alleZu, neuzeichnen } from './zeichnen.js';
import { danach } from './seite-plan.js';

/* ==================== Urlaub, Krankheit, Pause ==================== */
export function auszeitHeld(p, h, fertig) {
  const a = PS.ARTEN[p.art];
  return `<section class="held auszeit ${p.art}">${B.scheibeGross()}<span class="auszeitbild">${sym(a.sym)}</span><div class="heldtext"><h1>${a.gruss}</h1><p class="leise"><b>${PS.dauerText(p, h)}</b></p></div><p class="leise">${
    fertig ? `${esc(fertig.name)} hast du heute trotzdem geschafft. ` : ''
  }Trainings sind so lange frei, deine Flammen bleiben.</p>
    <button class="knopf" data-a="wieder-da">Ich bin wieder da</button><div class="paar"><button class="knopf zwei" data-a="auszeit" data-id="${p.id}">Ändern</button><button class="knopf zwei" data-a="wahltraining">Trotzdem trainieren</button></div></section>`;
}
// In den Wochen nach der Pause: warum es leichter ist und wie es weitergeht
export const einstiegTafel = ph =>
  ph.art !== 'einstieg' || S.aktiv
    ? ''
    : `<section class="tafel einstieg"><div class="zeile"><h2>Wiedereinstieg</h2><span class="marke">bis ${L.tagMonat(ph.b.einBis)}</span></div>${
        ph.b.krank
          ? `<p><b>Trainiere erst, wenn du ${
              PS.REGELN.krank[ph.b.krank === 'schwer' ? 'schwer' : 'leicht'].symptomfrei
            } Tage ganz ohne Beschwerden warst.</b></p>`
          : ''
      }<p>${PS.warum(ph.b)}</p><p class="leise klein">${PS.wieLeicht(ph, ph.rir)} ${danach(ph)}</p><button class="knopf zwei kl auto" data-a="blatt" data-w="zurueck">Mehr dazu</button></section>`;

Object.assign(BL, {
  auszeit() {
    const p = V.ps,
      h = iso(),
      l = [...S.pausen]
        .reverse()
        .filter(x => x.id !== p.id)
        .slice(0, 12),
      tage = p.bis && p.von ? L.abstand(p.von, p.bis) + 1 : 0;
    return {
      t: p.id ? `${PS.ARTEN[p.art].als} ändern` : 'Urlaub, krank oder Pause',
      r: `<div class="pskarten">${Object.entries(PS.ARTEN)
        .map(
          ([k, a]) =>
            `<button data-a="ps-art" data-w="${k}" class="${k}" aria-pressed="${p.art === k}">${sym(a.sym)}<b>${a.name}</b></button>`
        )
        .join('')}</div>
      ${
        p.art === 'krank'
          ? `<section class="block"><h2>Was hast du?</h2>${[
              ['', 'Nur Nase und Hals', 'Schnupfen, Halsweh, heiser'],
              ['1', 'Fieber, Husten, Gliederschmerzen oder Magen-Darm', 'Auch, wenn nur eins davon stimmt'],
            ]
              .map(
                ([w, t, u]) =>
                  `<button class="wahl" data-a="ps-schwer" data-w="${w}" aria-pressed="${p.schwer != null && p.schwer === !!w}"><span><b>${t}</b><small>${u}</small></span></button>`
              )
              .join('')}</section>`
          : ''
      }
      ${
        p.art
          ? `<section class="block"><h2>Wie lange?</h2><div class="paar">${feld('Von', 'psvon', p.von, 'type="date"')}${feld('Bis', 'psbis', p.bis, 'type="date"')}</div><div class="chips um" style="margin-top:10px">${[
              ['', 'Ende offen'],
              [3, '3 Tage'],
              [7, '1 Woche'],
              [14, '2 Wochen'],
            ]
              .map(([w, t]) => chip('ps-lang', w, t, Number(w) === tage))
              .join('')}</div>
      <p class="leise klein" style="margin-top:12px">Trainings in der Zeit sind frei, deine Flammen bleiben. Bist du wieder da, tippst du auf der Startseite einmal drauf.</p></section>`
          : '<p class="leise" style="margin-top:16px">Tippe an, was es ist. Geplante Trainings sind dann frei, und nichts gilt als verpasst.</p>'
      }
      ${p.id ? `<button class="knopf weg" style="margin-top:14px" data-a="ps-weg" data-id="${p.id}">Eintrag löschen</button>` : ''}
      ${
        l.length
          ? `<section class="block"><h2>Schon eingetragen</h2>${liste(
              l.map(x =>
                zeileKnopf(
                  'auszeit',
                  `${PS.ARTEN[x.art].name}${x.schwer ? ' mit Fieber oder Ähnlichem' : ''}`,
                  `${PS.zeitraum(x, h)}`,
                  `data-id="${x.id}"`
                )
              )
            )}</section>`
          : ''
      }`,
      f: p.art ? `<button class="knopf" data-a="ps-ok">${p.id ? 'Speichern' : 'Eintragen'}</button>` : '',
    };
  },
  // Vor der Rückkehr nach Fieber und Ähnlichem, später als Erklärung zum Wiedereinstieg
  zurueck() {
    const h = iso(),
      p = PS.am(S.pausen, h),
      ph = phaseAm(h),
      b = ph.b,
      R = PS.REGELN,
      krank = p ? p.art === 'krank' : b?.krank,
      k = R.krank[p?.schwer || b?.krank === 'schwer' ? 'schwer' : 'leicht'],
      punkte = l => `<ul class="fehler">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
    return {
      t: p ? 'Bist du wieder fit?' : 'Wiedereinstieg',
      r: `<div class="stapel">${
        krank
          ? `<p><b>${
              p
                ? `Fang erst wieder an, wenn du ${k.symptomfrei} Tage ganz ohne Beschwerden bist`
                : `Trainiere erst, wenn du ${k.symptomfrei} Tage ganz ohne Beschwerden warst`
            }.</b> Das zählt nur ohne Mittel gegen Fieber oder Schmerzen.</p>${k.check ? `<p>${k.check}</p>` : ''}`
          : ''
      }
      ${
        p
          ? '<p>Danach steigst du sanft wieder ein. Die App passt Sätze, Gewicht und Reserve von selbst an.</p>'
          : b
            ? `<p>${PS.warum(b)} ${PS.wieLeicht(ph, ph.rir)}</p>${
                b.regel.woche2 ? `<p>In der zweiten Woche ist es schon etwas mehr.</p>` : ''
              }<p>${danach(ph)}</p>${krank ? '<p>Kommen Beschwerden beim ersten Training zurück, hör auf und zähl die Tage neu.</p>' : ''}`
            : ''
      }</div>
      ${
        krank
          ? `<section class="block"><h2>Damit zum Arzt</h2>${punkte(R.arzt)}<div class="hinweis warn" style="margin-top:12px">${R.notfall}</div></section>`
          : ''
      }
      <section class="block"><details class="squellen"><summary>Quellen</summary><p>Wie viel leichter genau, ist aus Leitlinien und Studien abgeleitet und keine feste Regel. Einen Arzt ersetzt die App nicht.</p><ul>${R.quellen
        .map(q => `<li><a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.titel)}</a></li>`)
        .join('')}</ul></details></section>`,
      f: p
        ? `<div class="stapel"><button class="knopf" data-a="wieder-da" data-w="1">Ja, ich bin wieder da</button><button class="knopf zwei" data-a="ps-warten" data-w="${k.symptomfrei}">Noch ${k.symptomfrei} Tage warten</button></div>`
        : b
          ? '<button class="knopf zwei" data-a="einstieg-weg">Lieber gleich normal trainieren</button>'
          : '',
    };
  },
});
const pausenUndo = alt => () => {
  pausenSetzen(alt);
  neuzeichnen();
};

Object.assign(A, {
  auszeit: ({ id, w }) => {
    const p = S.pausen.find(x => x.id === id);
    V.ps = p ? { ...p, schwer: !!p.schwer } : { art: null, von: w || iso(), bis: null, schwer: null };
    if (V.blatt.at(-1)?.typ === 'auszeit') blatt(true);
    else oeffne('auszeit');
  },
  'ps-art': ({ w }) => {
    V.ps.art = w;
    blatt();
  },
  'ps-schwer': ({ w }) => {
    V.ps.schwer = !!w;
    blatt();
  },
  'ps-lang': ({ w }) => {
    const p = V.ps;
    p.n = Number(w);
    p.bis = p.n && p.von ? L.plus(p.von, p.n - 1) : null;
    blatt();
  },
  'ps-ok': () => {
    const { id, art, von, bis, schwer, sofort } = V.ps,
      f = PS.fehler(V.ps);
    if (f) return toast(f);
    const alt = S.pausen,
      h = iso();
    pausenSetzen(
      PS.speichere(alt, {
        id: id || neuId(),
        art,
        von,
        bis,
        ...(art === 'krank' && schwer ? { schwer: true } : {}),
        ...(sofort ? { sofort } : {}),
        am: alt.find(x => x.id === id)?.am || h,
      })
    );
    alleZu();
    zeichne(V.tab === 'heute');
    toast(
      !id && PS.am(S.pausen, h)?.art === art ? PS.ARTEN[art].gruss : id ? 'Geändert' : `${PS.ARTEN[art].als} eingetragen`,
      pausenUndo(alt)
    );
  },
  'ps-weg': ({ id }) => {
    const alt = S.pausen;
    pausenSetzen(alt.filter(x => x.id !== id));
    alleZu();
    zeichne();
    toast('Eintrag gelöscht', pausenUndo(alt));
  },
  // Nach Fieber und Ähnlichem kommt erst der Hinweis, sonst reicht ein Tipp
  'wieder-da': ({ w }) => {
    const h = iso(),
      p = PS.am(S.pausen, h),
      alt = S.pausen;
    if (!p) return zeichne();
    if (p.schwer && !w) return oeffne('zurueck');
    pausenSetzen(PS.zurueck(alt, h));
    alleZu();
    V.tab = 'heute';
    zeichne(true);
    toast(
      PS.am(S.pausen, h)
        ? `${PS.ARTEN[p.art].als} beendet`
        : phaseAm(h).b
          ? 'Schön, dass du wieder da bist'
          : `Willkommen zurück. ${PS.REGELN.pause[0].text}`,
      pausenUndo(alt)
    );
  },
  'ps-warten': ({ w }) => {
    const h = iso(),
      alt = S.pausen,
      bis = L.plus(h, Number(w) - 1);
    pausenSetzen(PS.ordne(alt.map(x => (x.art === 'krank' && x.von <= h && (x.bis == null || x.bis >= h) ? { ...x, bis } : x))));
    alleZu();
    zeichne(true);
    toast(`Gute Besserung. Ab ${L.tagMonat(L.plus(bis, 1))} geht es sanft weiter.`, pausenUndo(alt));
  },
  'einstieg-weg': () => {
    const alt = S.pausen,
      b = phaseAm(iso()).b;
    if (!b) return zu();
    pausenSetzen(alt.map(x => (b.teile.some(y => y.id === x.id) ? { ...x, sofort: true } : x)));
    alleZu();
    zeichne(true);
    toast('Ab jetzt wieder normal. Hör auf deinen Körper.', pausenUndo(alt));
  },
});

Object.assign(I, {
  // Nach „1 Woche“ wandert das Ende mit dem Anfang mit
  psvon: v => {
    const p = V.ps;
    p.von = v;
    if (p.n && v) {
      p.bis = L.plus(v, p.n - 1);
      const e = $('[data-i=psbis]');
      if (e) e.value = p.bis;
    }
  },
  psbis: v => {
    const p = V.ps;
    p.bis = v || null;
    p.n = 0;
    const t = v && p.von ? L.abstand(p.von, v) + 1 : 0;
    $$('[data-a=ps-lang]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.w) === t));
  },
});
