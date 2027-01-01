// Training beenden, Zusammenfassung, Bild zum Teilen und gespeicherte Trainings ändern
import * as L from './logik.js';
import * as SS from './supersatz.js';
import * as D from './dauer.js';
import * as KB from './koerper.js';
import { iso, fmt, $, $$, esc, sym, S, V, BL, A, I } from './zustand.js';
import { UM, U, sichere, sichereW, loesche, toast, frage, momentumMerken } from './daten.js';
import { segment, figurArt } from './bausteine.js';
import { satzZahl, rekorde } from './vorschlag.js';
import { serien, flammeNeu } from './tageswerte.js';
import { zeichne, oeffne, alleZu } from './zeichnen.js';
import { etJung, etVorschau, zahlPers } from './seite-koerper.js';
import { gesamtText } from './seite-planer.js';
import { wachbleiben } from './pausenuhr.js';
import { kannWeiter, alsLive, alsAktiv, endeVon } from './seite-plan.js';
import { teilVorschau, werteReihe, werteVomTraining } from './hantel.js';
import { weiterMachen } from './seite-training.js';

/* ==================== Blätter ==================== */
Object.assign(BL, {
  // Einmal nach dem Beenden: erst die Flamme, dann baut sich der Körper auf, dann die Muskeln mit ihren Sätzen. Darunter die ganze Übersicht
  abschluss({ id }) {
    const w = S.w.get(id),
      p = V.blatt.at(-1),
      neu = !p.da;
    if (!w) return { t: 'Training', r: '' };
    p.da = 1;
    const fl = flammeNeu(p),
      n = p.flamme,
      t = KB.trainiert(w, UM),
      rk = rekorde(w),
      da = t.haupt.length || t.hilft.length;
    p.flamme = 0;
    const rest = BL.training({ id }).r;
    p.flamme = n;
    return {
      t: `${w.name} geschafft`,
      r: `<div class="abschluss ${neu ? 'neu' : ''} ${fl ? '' : 'ohnef'}" style="--fest:${
        341 +
        (fl ? 104 : 0) +
        (rk.length ? 72 : 0) +
        Math.ceil(t.haupt.length / 2) * 34 +
        (t.hilft.length ? 12 + 20 * Math.ceil(KB.inWorten(t.hilft).length / 38) : 0) +
        (t.ohne.length ? 28 : 0)
      }px">${fl}<div class="kacheln">${werteVomTraining(w)
        .map(([z, e]) => `<p><b>${z}</b>${e}</p>`)
        .join('')}</div>${
        rk.length
          ? `<div class="goldig">${sym('stern')}<p><b>${
              rk.length === 1 ? 'Neuer Bestwert' : `${rk.length} neue Bestwerte`
            }</b><span>${esc(rk.join(', '))}</span></p></div>`
          : ''
      }${KB.trainingsBild(t, { ...figurArt(), tipp: 1 })}
      <p class="mutipp leise klein" aria-live="polite">${
        da
          ? 'Sätze je Muskel. Tippe auf einen für die Übungen.'
          : t.cardio.length && !t.ohne.length
            ? `Heute war Ausdauer dran: ${esc(t.cardio.join(', '))}.`
            : 'Zu diesem Training sind keine Muskeln eingetragen.'
      }</p>
      <div class="mliste">${KB.muskelSaetze(t)}${
        t.ohne.length ? `<p class="leise klein">Ohne Muskelangabe: ${esc(t.ohne.join(', '))}.</p>` : ''
      }</div>
      <button class="knopf zwei kl" data-a="alle-saetze">Alle Sätze ansehen</button></div><div class="absaetze">${rest}</div>`,
      f: `<div class="paar"><button class="knopf zwei" data-a="bild-teilen" data-id="${id}">Als Bild teilen</button><button class="knopf" data-a="zu">Fertig</button></div>`,
    };
  },
  teilen: p => ({
    t: 'Mit Freunden teilen',
    r: `${segment('teil-art', p.art, [
      ['muskeln', 'Nur Muskeln'],
      ['zahlen', 'Mit Übungen'],
    ])}<div class="teilrahmen"><img class="teilbild" alt="Vorschau vom Bild zum Teilen" hidden></div>`,
    f: '<button class="knopf" data-a="teil-los" disabled>Teilen</button>',
    immer: teilVorschau,
  }),
  fertig() {
    const w = S.aktiv,
      n = satzZahl(w),
      g = w.ueb.reduce((a, e) => a + e.saetze.length, 0),
      rk = rekorde(w),
      to = L.tonnage(w, UM);
    return {
      t: w.bearb ? 'Änderungen speichern' : 'Training beenden',
      r: `${werteReihe([
        ...(w.nach || w.bearb ? [] : [gesamtText(w) ? [gesamtText(w), 'Gesamtzeit'] : werteVomTraining({ ...w, ende: endeVon(w) })[0]]),
        [`${n}<small> von ${g}</small>`, 'Sätze'],
        ...(to >= 50 ? [(x => [x, x === '1' ? 'Tonne' : 'Tonnen'])(fmt(to / 1000, 1))] : []),
      ])}${n < g ? '<p class="leise" style="margin-top:12px">Offene Sätze werden nicht gespeichert.</p>' : ''}${
        rk.length ? `<div class="hinweis block"><b>Neue Bestwerte</b><br>${rk.map(esc).join('<br>')}</div>` : ''
      }<button class="knopf weg" style="margin-top:28px" data-a="verwerfen">${
        w.bearb || w.wieder ? 'Änderungen verwerfen' : 'Training löschen'
      }</button>`,
      f: `<div class="stapel"><button class="knopf" data-a="speichern-training" ${n ? '' : 'disabled'}>Training speichern</button><button class="knopf zwei" data-a="zu">Weiter ${w.bearb ? 'bearbeiten' : 'trainieren'}</button></div>`,
    };
  },
});

/* ==================== Aktionen ==================== */
Object.assign(A, {
  beenden: () => {
    V.flamme = serien(iso()).training;
    oeffne('fertig');
    KB.vorab(figurArt());
  },
  'speichern-training': async () => {
    if (!S.aktiv) return; // Zweimal schnell getippt: Es ist schon gespeichert
    const a = S.aktiv,
      w = {
        ...a,
        ueb: a.ueb
          .map((e, i) => ({
            id: e.id,
            ...(SS.partner(a.ueb, i) < 0 ? {} : SS.mit(e)),
            ...(e.schon ? { schon: true } : {}),
            ...(e.weg ? { weg: 1 } : {}),
            saetze: e.saetze.filter(s => s.ok).map(({ kg, w: r, rir }) => ({ kg, w: r, ...(rir == null ? {} : { rir }), ok: true })),
          }))
          .filter(e => e.saetze.length),
        ende: a.bearb ? a.endeAlt : a.nach ? a.start + 1 : endeVon(a),
      };
    delete w.bearb;
    delete w.endeAlt;
    delete w.letzt;
    delete w.pe;
    delete w.wieder;
    // Hat das Speichern nicht geklappt, bleibt das Training offen
    w.schaetz = a.bearb || a.nach ? 0 : Math.round(D.fertigSek(a.ueb, U, id => U(id).pause)); // siehe tempo() in dauer.js
    const davor = S.w.get(w.id);
    if (!(await sichereW(w))) {
      if (davor) S.w.set(w.id, davor);
      else S.w.delete(w.id);
      return;
    }
    S.aktiv = null;
    V.timer = null;
    V.training = false;
    await sichere('aktiv');
    alleZu();
    V.tab = 'heute';
    zeichne(true);
    wachbleiben();
    oeffne(a.bearb || a.nach ? 'training' : 'abschluss', { id: w.id });
  },
  // Aus Versehen gestartet: Ohne Sätze ist es gleich weg, mit Sätzen fragt die App erst. Beides lässt sich zurücknehmen.
  verwerfen: async () => {
    const alt = S.aktiv;
    if (!alt) return;
    const b = alt.bearb || alt.wieder;
    if (
      satzZahl(alt) &&
      !(await frage(
        b ? 'Änderungen verwerfen?' : 'Training löschen?',
        b ? 'Das gespeicherte Training bleibt, wie es war.' : 'Die eingetragenen Sätze gehen verloren.',
        b ? 'Verwerfen' : 'Löschen'
      ))
    )
      return;
    S.aktiv = null;
    V.timer = V.satz = V.gestoppt = null;
    V.training = false;
    sichere('aktiv');
    alleZu();
    zeichne(true);
    wachbleiben();
    if (!b)
      toast('Training gelöscht', () => {
        if (S.aktiv) return;
        S.aktiv = alt;
        V.training = true;
        sichere('aktiv');
        zeichne(true);
        weiterMachen();
        wachbleiben();
      });
  },
  training: ({ id }) => oeffne('training', { id }),
  'alle-saetze': () => $('.absaetze').scrollIntoView({ block: 'start' }),
  // Das Bild entsteht schon in der Vorschau. Das iPhone teilt nur, wenn zwischen Tipp und Teilen nichts mehr gerechnet wird.
  'bild-teilen': ({ id }) => oeffne('teilen', { id, art: 'muskeln' }),
  'teil-art': ({ w }) => {
    const p = V.blatt.at(-1);
    if (p?.typ !== 'teilen' || p.art === w) return;
    p.art = w;
    $$('[data-a=teil-art]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w));
    teilVorschau(p);
  },
  'teil-los': async () => {
    const datei = V.teil?.datei;
    if (!datei) return;
    try {
      if (navigator.canShare?.({ files: [datei] })) return await navigator.share({ files: [datei] });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(datei);
    a.download = datei.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast('Das Bild liegt in deinen Downloads');
  },
  'training-weiter': ({ id }) => {
    if (S.aktiv) return toast('Es läuft schon ein Training.');
    const w = S.w.get(id);
    if (!kannWeiter(w)) return toast('Das Training ist schon zu lange her. Du kannst es bearbeiten.');
    S.aktiv = alsLive(alsAktiv(structuredClone(w)), w.ende);
    V.training = true;
    V.offen = -1;
    V.timer = V.satz = V.zu = V.gestoppt = V.waehl = null;
    V.fauf = false;
    sichere('aktiv');
    alleZu();
    zeichne(true);
    wachbleiben();
    oeffne('waehle', { zweck: 'dazu' });
  },
  bearbeiten: async ({ id, n }) => {
    if (
      S.aktiv &&
      !(await frage('Es läuft gerade ein Training', `${S.aktiv.name} wird verworfen, wenn du ein altes bearbeitest.`, 'Bearbeiten'))
    )
      return;
    const w = structuredClone(S.w.get(id));
    S.aktiv = { ...alsAktiv(w), bearb: true, endeAlt: w.ende, ende: undefined };
    V.training = true;
    V.offen = Number(n) || 0;
    V.timer = V.satz = V.zu = V.gestoppt = null;
    V.fauf = false;
    sichere('aktiv');
    alleZu();
    zeichne(true);
  },
  'training-weg': ({ id }) => {
    const w = S.w.get(id);
    S.w.delete(id);
    momentumMerken(null);
    loesche(`w:${id}`);
    alleZu();
    zeichne();
    toast('Training gelöscht', () => {
      sichereW(w);
      zeichne();
    });
  },
});

Object.assign(I, {
  etwas: (v, { k }) => {
    V.et[k] = zahlPers(v, k);
    $('#etvor').innerHTML = etVorschau();
    $('#etrest').hidden = etJung();
    $('[data-a=etappe-ok]').textContent = etJung() ? 'Schließen' : 'Speichern';
  },
});
