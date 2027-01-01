// Coach: der Text für die KI. Die Textbausteine stehen in coach.js.
import * as L from './logik.js';
import { MUSKELN } from './uebungen.js';
import * as C from './coach.js';
import * as SU from './suppl.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as AK from './aktiv.js';
import * as PS from './pause.js';
import * as AW from './auswaerts.js';
import * as O from './standort.js';
import { iso, fmt, zahl, $, esc, sym, S, V, BL, A, I } from './zustand.js';
import { UM, voll, alleW, da, toast, jugend, ohneKcal } from './daten.js';
import { einstKnopf, zahlfeld, baby, zeileKnopf } from './bausteine.js';
import { phaseAm, reserveZiel, ssDarf, nurKoerper } from './vorschlag.js';
import { momentumJetzt, tagesSumme, aktAm, grundZiel, supplJung } from './tageswerte.js';
import { oeffne } from './zeichnen.js';
import { jungText } from './seite-jung.js';

export function coach() {
  return `<div class="kopf"><h1>Coach</h1>${einstKnopf()}</div><p style="margin-bottom:16px">Die App schreibt den Text für dich. Füg ihn in eine KI-App deiner Wahl ein, dort kommt die Antwort.</p>${
    jugend()
      ? '<div class="hinweis" style="margin-bottom:12px">Viele KI-Apps sind nicht für dein Alter gedacht. Mach das hier zusammen mit deinen Eltern.</div>'
      : ''
  }
    <ul class="liste">${Object.entries(C.THEMEN)
      .filter(([k]) => k !== 'essensplan' || !ohneKcal())
      .map(
        ([k, t]) =>
          `<li><button class="r" data-a="coach" data-w="${k}"><span class="t">${t.titel}<span>${t.kurz}</span></span>${sym('weiter', 's')}</button></li>`
      )
      .join('')}${zeileKnopf('auswaerts', 'Auswärts gegessen', 'Kurz beschreiben, die KI schätzt', 'data-t="text"')}</ul>
    <button class="knopf zwei" style="margin-top:16px" data-a="blatt" data-w="einfuegen">Antwort einfügen</button>`;
}
export function coachText(art, wunsch, gesamt) {
  if (art === 'auswaerts') return AW.text({ was: wunsch, ...gesamt });
  const h = iso(),
    ab = L.plus(h, -91),
    v = L.volumen(alleW(), L.plus(h, -6), h, UM),
    z = S.einst.ziel,
    g = L.glatt(S.kg).filter(x => x.d >= ab),
    e = (l => (l.length > 1 && l[0].i === 0 ? l.slice(1) : l))(
      Array.from({ length: 7 }, (_, i) => ({ i, ...tagesSumme(L.plus(h, -i)) })).filter(x => x.kcal)
    ),
    o = ohneKcal();
  return jungText(
    C.text(art, {
      wunsch,
      gesamt,
      heute: h,
      plan: C.planText(S.plan, UM, voll),
      leistung: (g => C.leistungText(g.ws, g.map, S.kg, voll, ab))(O.getrennt(alleW(), UM, S.einst.orte)),
      geraete:
        art === 'plan' && nurKoerper()
          ? C.geraeteListe(
              da().filter(u => u.ohne),
              voll,
              'Ich trainiere ohne Geräte, nur mit dem eigenen Körper. Diese Übungen kennt meine App'
            )
          : C.geraeteListe(da(), voll),
      phase:
        S.zyk.an && S.zyk.start
          ? (p =>
              p.b
                ? `Gerade ist ${
                    p.art === 'pause' ? 'Trainingspause' : `Wiedereinstieg nach einer Pause, Ziel ${reserveZiel(p.rir)}`
                  }. Danach geht es mit Woche ${p.nr} von ${p.von} weiter.`
                : `Diese Woche ist Woche ${p.nr} von ${p.von} (${T.PHASEN[p.art].name}), Ziel ${reserveZiel(p.rir)}.`)(phaseAm(h))
          : '',
      baby: baby() ? (String(S.einst.person.baby) === '4' ? 'still' : 'schwanger') : '',
      modus: K.MODI[S.einst.modus]?.name,
      momentum: (m =>
        m.wert == null
          ? ''
          : `${m.wert} von 100 (Volumen ${m.volumen.wert ?? '–'}, Progression ${m.progression.wert ?? '–'}, Körpergewicht ${m.gewicht.wert ?? '–'})`)(
        momentumJetzt()
      ),
      ziel: z ? `${z.kcal} kcal, ${z.e} g Eiweiß, ${z.k} g Kohlenhydrate, ${z.f} g Fett` : '2500 kcal, 140 g Eiweiß',
      zeit: S.einst.zeit,
      ss: !ssDarf() ? 'nie' : S.einst.ss && S.einst.zeit ? 'ja' : 'nein',
      suppl: SU.coachZeile(S.suppl, supplJung()),
      pause: PS.coachZeile(S.pausen, h),
      volumen: Object.entries(v)
        .map(([m, n]) => `${MUSKELN[m][0]} ${fmt(n, 1)}`)
        .join(', '),
      aktiv: Array.from({ length: 7 }, (_, i) => aktAm(L.plus(h, -i)))
        .flat()
        .map(a => `${AK.ARTEN[a.art][0]} ${a.min} Minuten`)
        .join(', '),
      essen:
        e.length && o
          ? `im Schnitt ${fmt(e.reduce((a, x) => a + x.e, 0) / e.length)} g Eiweiß pro Tag`
          : e.length
            ? `im Schnitt ${fmt(e.reduce((a, x) => a + x.kcal, 0) / e.length)} kcal und ${fmt(e.reduce((a, x) => a + x.e, 0) / e.length)} g Eiweiß pro Tag${
                z
                  ? `, Ziel ${z.kcal} kcal und ${z.e} g${(d =>
                      Math.abs(d - z.kcal) < 10 ? '' : ` (neu, an diesen Tagen im Schnitt noch ${fmt(d)} kcal)`)(
                      e.reduce((a, x) => a + grundZiel(L.plus(h, -x.i)).kcal, 0) / e.length
                    )}`
                  : ''
              }`
            : '',
      gewicht:
        g.length && jugend() < 2
          ? `${fmt(g.at(-1).m, 1)} kg${g.length > 1 ? `, seit ${g[0].d} ${fmt(g.at(-1).m - g[0].m, 1)} kg` : ''}`
          : '',
    }),
    art
  );
}

Object.assign(BL, {
  coach({ art, wunsch = '', gesamt = '' }) {
    const T = C.THEMEN[art],
      foto = art === 'teller' ? ' und das Foto dazu' : art === 'altdaten' ? ' und die Screenshots dazu' : '';
    return {
      t: T.titel,
      r: `<div class="stapel">${
        art === 'teller'
          ? zahlfeld('Gewicht des Essens in g, ohne Teller', 'cgesamt', gesamt || null, 'placeholder="Macht das Ergebnis deutlich genauer"')
          : ''
      }<label class="feld"><span>${T.feld}</span><textarea data-i="cwunsch" rows="3" placeholder="${esc(T.beispiel)}">${esc(wunsch)}</textarea></label></div>
      <ol class="schritte" style="margin-top:20px"><li><button class="knopf" data-a="c-kopieren">Text kopieren</button>${
        navigator.share
          ? '<button class="knopf leer kl" style="margin-top:8px;width:100%" data-a="c-teilen">Oder direkt teilen</button>'
          : ''
      }</li><li>Öffne deine KI-App, füge den Text ein${foto} und schick alles ab.</li>${
        T.antwort
          ? '<li>Kopiere die ganze Antwort und komm hierher zurück.<button class="knopf zwei" style="margin-top:8px" data-a="blatt" data-w="einfuegen">Antwort einfügen</button></li>'
          : '<li>Lies die Antwort dort. Hier musst du nichts einfügen.</li>'
      }</ol>
      <h3 style="margin:10px 0 8px">Das wird kopiert</h3><div class="vorschau" id="ctext" tabindex="0">${esc(coachText(art, wunsch, gesamt))}</div>`,
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  /* Coach */
  coach: ({ w }) => oeffne('coach', { art: w }),
  'c-kopieren': async () => {
    const p = V.blatt.at(-1);
    try {
      await navigator.clipboard.writeText(coachText(p.art, p.wunsch, p.gesamt));
      toast('Text kopiert. Jetzt in deiner KI-App einfügen.');
    } catch {
      $('#ctext').closest('details')?.setAttribute('open', '');
      const r = document.createRange();
      r.selectNodeContents($('#ctext'));
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      toast('Markiert. Tippe auf Kopieren.');
    }
  },
  'c-teilen': async () => {
    const p = V.blatt.at(-1);
    try {
      await navigator.share({ text: coachText(p.art, p.wunsch, p.gesamt) });
    } catch (e) {
      if (e.name !== 'AbortError') toast('Teilen geht hier nicht. Nimm „Text kopieren“.');
    }
  },
});

Object.assign(I, {
  cwunsch: v => {
    const p = V.blatt.at(-1);
    p.wunsch = v;
    $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt);
  },
  cgesamt: v => {
    const p = V.blatt.at(-1),
      z = zahl(v);
    p.gesamt = z > 0 ? z : '';
    $('#ctext').textContent = coachText(p.art, p.wunsch, p.gesamt);
  },
});
